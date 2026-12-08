import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, QueryFailedError } from 'typeorm';
import { Store } from '../../database/entities/store.entity';
import { StoreMember } from '../../database/entities/store-member.entity';
import { Category } from '../../database/entities/category.entity';
import { Product } from '../../database/entities/product.entity';
import { Inventory } from '../../database/entities/inventory.entity';
import { StockMovement } from '../../database/entities/stock-movement.entity';
import { AuditLog } from '../../database/entities/audit-log.entity';
import { RoleName } from '../../common/enums/role.enum';
import type { AuthUser } from '../auth/auth.types';
import { CatalogQuery, CategoryDto, ProductDto, StockDto } from './catalog.dto';
export interface CatalogRow {id:string;name:string;sku:string;categoryId:string|null;categoryName:string|null;description:string|null;imageUrl:string|null;isActive:boolean;quantity:number;reorderLevel:number;price?:string;costPrice?:string;}
export interface CatalogPage {rows:CatalogRow[];total:number;page:number;limit:number;categories:{id:string;name:string;description:string|null}[];}
export interface Result {id:string;}
export interface MovementRow {id:string;type:string;quantityChange:number;quantityAfter:number;reason:string|null;createdAt:Date;}
@Injectable()
export class CatalogService {
 constructor(private readonly db:DataSource){}
 private async lockStore(em:EntityManager, actor:AuthUser, storeId:string){
  const store=await em.getRepository(Store).findOne({where:{id:storeId},lock:{mode:'pessimistic_write'}});
  if(!store||!store.isActive||store.approvalStatus!=='APPROVED')throw new ForbiddenException('Store is unavailable or awaiting approval');
  if(actor.role===RoleName.SUPER_ADMIN)return;
  if(!actor.organizationId||actor.organizationId!==store.organizationId)throw new ForbiddenException('Store unavailable');
  if(actor.role===RoleName.BUSINESS_OWNER)return;
  const member=await em.getRepository(StoreMember).findOne({where:{storeId,userId:actor.id,isActive:true},relations:{role:true}});
  if(!member||member.role.name!==actor.role)throw new ForbiddenException('Store assignment required');
 }
 private async audit(em:EntityManager,actor:AuthUser,storeId:string,action:string,entityType:string,entityId:string,details:Record<string,unknown>){
  await em.getRepository(AuditLog).save({userId:actor.id,storeId,action,entityType,entityId,details});
 }
 private async write<T>(fn:(em:EntityManager)=>Promise<T>):Promise<T>{try{return await this.db.transaction(fn);}catch(e){if(e instanceof QueryFailedError && (e.driverError as {code?:string}).code==='23505')throw new ConflictException('A record with this name or SKU already exists in this store');throw e;}}
 async list(actor:AuthUser,storeId:string,q:CatalogQuery):Promise<CatalogPage>{
  const page=q.page??1,limit=q.limit??12;const params:unknown[]=[storeId];const conditions=['p.store_id=$1'];
  if(actor.role===RoleName.INVENTORY_STAFF)conditions.push('p.is_active=true');
  if(q.q?.trim()){params.push('%'+q.q.trim().replace(/[\\%_]/g,'\\$&')+'%');conditions.push(`(p.name ILIKE $${params.length} OR p.sku ILIKE $${params.length})`);}
  if(q.categoryId){params.push(q.categoryId);conditions.push(`p.category_id=$${params.length}`);}
  if(q.status==='active')conditions.push('p.is_active=true');if(q.status==='archived')conditions.push('p.is_active=false');
  if(q.status==='low')conditions.push('p.is_active=true AND COALESCE(i.quantity,0)<=COALESCE(i.reorder_level,10) AND COALESCE(i.quantity,0)>0');
  if(q.status==='out')conditions.push('p.is_active=true AND COALESCE(i.quantity,0)=0');
  const from=`FROM products p LEFT JOIN inventory i ON i.product_id=p.id LEFT JOIN categories c ON c.id=p.category_id AND c.store_id=p.store_id WHERE ${conditions.join(' AND ')}`;
  const sort=q.sort==='sku'?'p.sku ASC':q.sort==='quantity'?'COALESCE(i.quantity,0) ASC':q.sort==='newest'?'p.created_at DESC':'p.name ASC';
  const money=actor.role===RoleName.INVENTORY_STAFF?'':', p.price::text AS price,p.cost_price::text AS "costPrice"';
  const [rows,total,categories]=await Promise.all([
   this.db.query(`SELECT p.id,p.name,p.sku,p.category_id AS "categoryId",c.name AS "categoryName",p.description,p.image_url AS "imageUrl",p.is_active AS "isActive",COALESCE(i.quantity,0) AS quantity,COALESCE(i.reorder_level,10) AS "reorderLevel"${money} ${from} ORDER BY ${sort},p.id LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,limit,(page-1)*limit]),
   this.db.query(`SELECT COUNT(*)::int AS total ${from}`,params),
   this.db.getRepository(Category).find({where:{storeId},select:{id:true,name:true,description:true},order:{name:'ASC'}})
  ]);return {rows,total:total[0].total,page,limit,categories};
 }
 async saveCategory(actor:AuthUser,storeId:string,dto:CategoryDto,id?:string):Promise<Result>{return this.write(async em=>{
  await this.lockStore(em,actor,storeId);const repo=em.getRepository(Category);const name=dto.name.trim();if(!name)throw new BadRequestException('Category name required');
  const category=id?await repo.findOneBy({id,storeId}):repo.create({storeId});if(!category)throw new NotFoundException('Category not found');
  category.name=name;category.description=dto.description?.trim()||null;const saved=await repo.save(category);await this.audit(em,actor,storeId,id?'CATEGORY_UPDATED':'CATEGORY_CREATED','category',saved.id,{name});return {id:saved.id};
 });}
 async deleteCategory(actor:AuthUser,storeId:string,id:string):Promise<Result>{return this.write(async em=>{
  await this.lockStore(em,actor,storeId);const repo=em.getRepository(Category);if(!await repo.findOneBy({id,storeId}))throw new NotFoundException('Category not found');
  if(await em.getRepository(Product).countBy({categoryId:id,storeId}))throw new ConflictException('Move products to another category before deleting this category');await repo.delete({id,storeId});await this.audit(em,actor,storeId,'CATEGORY_DELETED','category',id,{});return {id};
 });}
 async saveProduct(actor:AuthUser,storeId:string,dto:ProductDto,id?:string):Promise<Result>{return this.write(async em=>{
  await this.lockStore(em,actor,storeId);const repo=em.getRepository(Product);const name=dto.name.trim();if(!name)throw new BadRequestException('Product name required');
  if(dto.categoryId&&!await em.getRepository(Category).findOneBy({id:dto.categoryId,storeId}))throw new BadRequestException('Invalid category for this store');
  const product=id?await repo.findOneBy({id,storeId}):repo.create({storeId});if(!product)throw new NotFoundException('Product not found');
  Object.assign(product,{name,sku:dto.sku.toUpperCase(),categoryId:dto.categoryId??null,description:dto.description?.trim()||null,price:dto.price,costPrice:dto.costPrice,imageUrl:dto.imageUrl||null,isActive:dto.isActive});
  const saved=await repo.save(product);const stock=em.getRepository(Inventory);if(!await stock.findOneBy({productId:saved.id}))await stock.save({productId:saved.id,quantity:0,reorderLevel:10});
  await this.audit(em,actor,storeId,id?'PRODUCT_UPDATED':'PRODUCT_CREATED','product',saved.id,{sku:saved.sku,isActive:saved.isActive});return {id:saved.id};
 });}
 async adjust(actor:AuthUser,storeId:string,id:string,dto:StockDto):Promise<Result>{return this.write(async em=>{
  await this.lockStore(em,actor,storeId);const product=await em.getRepository(Product).findOneBy({id,storeId,isActive:true});if(!product)throw new NotFoundException('Active product not found');
  const repo=em.getRepository(Inventory);let item=await repo.findOne({where:{productId:id},lock:{mode:'pessimistic_write'}});if(!item)item=await repo.save({productId:id,quantity:0,reorderLevel:10});
  const next=item.quantity+dto.delta;if(next<0||next>1000000000)throw new BadRequestException('Stock would be outside allowed range');if(!dto.reason.trim()||dto.reason.trim().length<3)throw new BadRequestException('Adjustment reason required');
  item.quantity=next;item.reorderLevel=dto.reorderLevel;await repo.save(item);
  if(dto.delta!==0)await em.getRepository(StockMovement).save({inventoryId:item.id,performedById:actor.id,orderId:null,purchaseOrderId:null,type:'ADJUSTMENT',quantityChange:dto.delta,quantityAfter:next,reason:dto.reason.trim()});
  await this.audit(em,actor,storeId,'STOCK_ADJUSTED','inventory',item.id,{delta:dto.delta,quantityAfter:next,reorderLevel:dto.reorderLevel,reason:dto.reason.trim()});return {id:item.id};
 });}
 async history(storeId:string,id:string):Promise<MovementRow[]>{
  if(!await this.db.getRepository(Product).findOneBy({id,storeId}))throw new NotFoundException('Product not found');
  return this.db.query('SELECT m.id,m.type,m.quantity_change AS "quantityChange",m.quantity_after AS "quantityAfter",m.reason,m.created_at AS "createdAt" FROM stock_movements m JOIN inventory i ON i.id=m.inventory_id JOIN products p ON p.id=i.product_id WHERE p.id=$1 AND p.store_id=$2 ORDER BY m.created_at DESC,m.id LIMIT 50',[id,storeId]);
 }
}
