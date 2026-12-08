import {BadRequestException,ConflictException,ForbiddenException,Injectable,NotFoundException,ServiceUnavailableException} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {DataSource} from 'typeorm';
import {Prediction} from '../../database/entities/prediction.entity';
import {Store} from '../../database/entities/store.entity';
import {StoreMember} from '../../database/entities/store-member.entity';
import {Product} from '../../database/entities/product.entity';
import {Inventory} from '../../database/entities/inventory.entity';
import {AuditLog} from '../../database/entities/audit-log.entity';
import {RoleName} from '../../common/enums/role.enum';
import type {AuthUser} from '../auth/auth.types';
import {ForecastDto} from './forecast.dto';
const DAY=86400000;
const iso=(t:number)=>new Date(t).toISOString().slice(0,10);
interface Point {date:string;demand:number}
interface Score {mae:number;rmse:number}
interface Ready {status:'READY';modelVersion:string;historyDays:number;nonzeroDays:number;forecast:Point[];evaluation:{randomForest:Score;movingAverage:Score;trainingDays:number;testDays:number;method:string}}
const finite=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
function valid(r:unknown,h:number,end:number):r is Ready {
 if(!r||typeof r!=='object')return false;
 const v=r as Ready;const e=v.evaluation;
 return v.status==='READY'&&v.modelVersion==='random-forest-lag-v1'&&Array.isArray(v.forecast)&&v.forecast.length===h&&v.forecast.every((p,i)=>p?.date===iso(end+i*DAY)&&finite(p.demand)&&p.demand<=1e9)&&!!e&&finite(e.randomForest?.mae)&&finite(e.randomForest?.rmse)&&finite(e.movingAverage?.mae)&&finite(e.movingAverage?.rmse)&&Number.isInteger(e.trainingDays)&&Number.isInteger(e.testDays)&&e.testDays>=14;
}
@Injectable()
export class ForecastService {
 private busy=new Set<string>();
 constructor(private readonly db:DataSource,private readonly config:ConfigService){}
 async products(s:string,q:string):Promise<unknown>{const pattern='%'+q.trim().replace(/[\\%_]/g,'\\$&')+'%';return this.db.query(`SELECT p.id,p.name,p.sku,COALESCE(i.quantity,0) AS quantity FROM products p LEFT JOIN inventory i ON i.product_id=p.id WHERE p.store_id=$1 AND p.is_active=true AND (p.name ILIKE $2 OR p.sku ILIKE $2) ORDER BY p.name,p.id LIMIT 100`,[s,pattern]);}
 async run(a:AuthUser,s:string,d:ForecastDto):Promise<unknown>{
  const key=s+':'+d.productId;if(this.busy.has(key)||this.busy.size>=2)throw new ConflictException('Forecast already running or service busy. Retry shortly.');this.busy.add(key);
  try{
   const p=await this.db.getRepository(Product).findOneBy({id:d.productId,storeId:s,isActive:true});if(!p)throw new NotFoundException('Active product not found');
   const today=Date.parse(new Date().toISOString().slice(0,10)+'T00:00:00Z');const created=Date.parse(p.createdAt.toISOString().slice(0,10)+'T00:00:00Z');const start=Math.max(created,today-365*DAY);
   const sales:{day:string;units:string}[]=await this.db.query(`SELECT to_char(o.created_at AT TIME ZONE 'UTC','YYYY-MM-DD') AS day,SUM(oi.quantity)::text AS units FROM order_items oi JOIN orders o ON o.id=oi.order_id JOIN products p ON p.id=oi.product_id AND p.store_id=o.store_id WHERE o.store_id=$1 AND p.id=$2 AND o.status='DELIVERED' AND o.created_at >= $3 AND o.created_at < $4 GROUP BY 1 ORDER BY 1`,[s,p.id,new Date(start),new Date(today)]);
   const map=new Map(sales.map(x=>[x.day,Number(x.units)]));const history:Point[]=[];for(let t=start;t<today;t+=DAY)history.push({date:iso(t),demand:map.get(iso(t))??0});
   if(history.some(x=>!Number.isSafeInteger(x.demand)||x.demand<0||x.demand>1e9))throw new BadRequestException('Historical sales exceed supported quantity limits');
   const nonzeroDays=history.filter(x=>x.demand>0).length;
   if(history.length<42||nonzeroDays<8)return {status:'INSUFFICIENT_DATA',historyDays:history.length,nonzeroDays,minDays:42,minNonzeroDays:8,history};
   let result:unknown;
   try{const base=new URL(this.config.get<string>('AI_SERVICE_URL')||'http://127.0.0.1:8000');if(base.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(base.hostname)||base.username||base.password)throw new Error('Local AI URL required');const res=await fetch(new URL('/forecast',base),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({start:iso(start),values:history.map(x=>x.demand),horizon:d.horizon}),signal:AbortSignal.timeout(45000)});if(!res.ok)throw new Error('AI service failed');result=await res.json();}catch{throw new ServiceUnavailableException('Local AI service unavailable or busy. Start the AI server on port 8000 and retry.');}
   if(!valid(result,d.horizon,today))throw new ServiceUnavailableException('Unexpected AI response');const model=result;
   return await this.db.transaction(async em=>{
    const store=await em.getRepository(Store).findOne({where:{id:s},lock:{mode:'pessimistic_write'}});if(!store?.isActive||store.approvalStatus!=='APPROVED')throw new ForbiddenException('Store unavailable');
    if(a.role!==RoleName.SUPER_ADMIN){if(!a.organizationId||a.organizationId!==store.organizationId)throw new ForbiddenException('Store unavailable');if(a.role!==RoleName.BUSINESS_OWNER){const member=await em.getRepository(StoreMember).findOne({where:{storeId:s,userId:a.id,isActive:true},relations:{role:true}});if(a.role!==RoleName.STORE_MANAGER||member?.role.name!==a.role)throw new ForbiddenException('Store assignment required');}}
    if(!await em.getRepository(Product).findOneBy({id:p.id,storeId:s,isActive:true}))throw new ConflictException('Product no longer active');
    const inventory=await em.getRepository(Inventory).findOne({where:{productId:p.id},lock:{mode:'pessimistic_write'}});if(!inventory)throw new ConflictException('Inventory record required');
    const generatedAt=new Date(), quantity=inventory.quantity, safetyStock=inventory.reorderLevel;let cumulative=0,previous=0;let stockoutDate:string|null=null;
    const rows=model.forecast.map(x=>{cumulative+=Math.round(x.demand*100);if(stockoutDate===null&&cumulative>quantity*100)stockoutDate=x.date;const target=Math.max(0,Math.ceil(cumulative/100)+safetyStock-quantity);const recommendedReorder=target-previous;previous=target;return {productId:p.id,forecastDate:x.date,generatedAt,predictedDemand:x.demand.toFixed(2),recommendedReorder,modelVersion:model.modelVersion};});
    await em.getRepository(Prediction).save(rows);
    await em.getRepository(AuditLog).save({userId:a.id,storeId:s,action:'FORECAST_GENERATED',entityType:'product',entityId:p.id,details:{horizon:d.horizon,model:model.modelVersion,historyDays:history.length}});
    return {...model,history,generatedAt:generatedAt.toISOString(),quantity,safetyStock,totalDemand:cumulative/100,recommendedReorder:previous,stockoutDate};
   });
  }finally{this.busy.delete(key);}
 }
}
