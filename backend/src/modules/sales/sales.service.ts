import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { Store } from '../../database/entities/store.entity';
import { StoreMember } from '../../database/entities/store-member.entity';
import { Customer } from '../../database/entities/customer.entity';
import { Product } from '../../database/entities/product.entity';
import { Inventory } from '../../database/entities/inventory.entity';
import { Order } from '../../database/entities/order.entity';
import { OrderItem } from '../../database/entities/order-item.entity';
import { StockMovement } from '../../database/entities/stock-movement.entity';
import { AuditLog } from '../../database/entities/audit-log.entity';
import { RoleName } from '../../common/enums/role.enum';
import type { AuthUser } from '../auth/auth.types';
import { CustomerDto, SalesQuery, CreateOrderDto, StatusDto } from './sales.dto';
export interface CustomerRow {id:string;fullName:string;email:string|null;phone:string|null;address:string|null;orderCount:number;}
export interface OrderRow {id:string;orderNumber:string;customerName:string|null;status:string;totalAmount:string;currency:string;createdAt:Date;}
export interface LineRow {productId:string;name:string;sku:string;quantity:number;unitPrice:string;}
export interface OrderDetail extends OrderRow {storeName:string;storeAddress:string|null;customerEmail:string|null;customerAddress:string|null;items:LineRow[];}
export interface Page<T> {rows:T[];total:number;page:number;limit:number;}
export interface LookupProduct {id:string;name:string;sku:string;price:string;quantity:number;}
export interface Lookup {customers:{id:string;fullName:string}[];products:LookupProduct[];}
export interface Result {id:string;}
const next:Record<string,string[]>={PENDING:['CONFIRMED','CANCELLED'],CONFIRMED:['SHIPPED','CANCELLED'],SHIPPED:['DELIVERED'],DELIVERED:[],CANCELLED:[]};
const cents=(value:string):bigint=>{if(!/^\d{1,12}(\.\d{1,2})?$/.test(value))throw new BadRequestException('Invalid stored price');const [a,b='']=value.split('.');return BigInt(a)*100n+BigInt(b.padEnd(2,'0'));};
const decimal=(v:bigint):string=>`${v/100n}.${String(v%100n).padStart(2,'0')}`;
const pattern=(q?:string)=>'%'+(q??'').trim().replace(/[\\%_]/g,'\\$&')+'%';
const orderSelect='o.id,o.order_number AS "orderNumber",c.full_name AS "customerName",o.status,o.total_amount::text AS "totalAmount",o.currency,o.created_at AS "createdAt"';
@Injectable()
export class SalesService {
 constructor(private readonly db:DataSource){}
 private async lockStore(em:EntityManager,a:AuthUser,s:string):Promise<Store>{
  const store=await em.getRepository(Store).findOne({where:{id:s},lock:{mode:'pessimistic_write'}});
  if(!store||!store.isActive||store.approvalStatus!=='APPROVED')throw new ForbiddenException('Approved active store required');
  if(a.role===RoleName.SUPER_ADMIN)return store;
  if(!a.organizationId||a.organizationId!==store.organizationId)throw new ForbiddenException('Store unavailable');
  if(a.role===RoleName.BUSINESS_OWNER)return store;
  const m=await em.getRepository(StoreMember).findOne({where:{storeId:s,userId:a.id,isActive:true},relations:{role:true}});
  if(a.role!==RoleName.STORE_MANAGER||!m||m.role.name!==a.role)throw new ForbiddenException('Manager assignment required');return store;
 }
 private async audit(em:EntityManager,a:AuthUser,s:string,action:string,entityType:string,id:string,details:Record<string,unknown>){await em.getRepository(AuditLog).save({userId:a.id,storeId:s,action,entityType,entityId:id,details});}
 async customers(s:string,q:SalesQuery):Promise<Page<CustomerRow>>{
  const page=q.page??1,limit=12,params=[s,pattern(q.q)];
  const where='WHERE c.store_id=$1 AND (c.full_name ILIKE $2 OR COALESCE(c.email,\'\') ILIKE $2 OR COALESCE(c.phone,\'\') ILIKE $2)';
  const [rows,total]=await Promise.all([this.db.query(`SELECT c.id,c.full_name AS "fullName",c.email,c.phone,c.address,(SELECT COUNT(*)::int FROM orders o WHERE o.customer_id=c.id AND o.store_id=c.store_id) AS "orderCount" FROM customers c ${where} ORDER BY c.full_name,c.id LIMIT $3 OFFSET $4`,[...params,limit,(page-1)*limit]),this.db.query(`SELECT COUNT(*)::int AS total FROM customers c ${where}`,params)]);return {rows,total:total[0].total,page,limit};
 }
 async saveCustomer(a:AuthUser,s:string,d:CustomerDto,id?:string):Promise<Result>{return this.db.transaction(async em=>{
  await this.lockStore(em,a,s);const r=em.getRepository(Customer),name=d.fullName.trim();if(name.length<2)throw new BadRequestException('Customer name required');
  const c=id?await r.findOneBy({id,storeId:s}):r.create({storeId:s});if(!c)throw new NotFoundException('Customer not found');Object.assign(c,{fullName:name,email:d.email?.trim()||null,phone:d.phone?.trim()||null,address:d.address?.trim()||null});const saved=await r.save(c);await this.audit(em,a,s,id?'CUSTOMER_UPDATED':'CUSTOMER_CREATED','customer',saved.id,{});return {id:saved.id};
 });}
 async deleteCustomer(a:AuthUser,s:string,id:string):Promise<Result>{return this.db.transaction(async em=>{
  await this.lockStore(em,a,s);const r=em.getRepository(Customer);if(!await r.findOneBy({id,storeId:s}))throw new NotFoundException('Customer not found');if(await em.getRepository(Order).countBy({customerId:id,storeId:s}))throw new ConflictException('Customer has order history and cannot be deleted');await r.delete({id,storeId:s});await this.audit(em,a,s,'CUSTOMER_DELETED','customer',id,{});return {id};
 });}
 async orders(s:string,q:SalesQuery):Promise<Page<OrderRow>>{
  const page=q.page??1,limit=12;const params:unknown[]=[s,pattern(q.q)];let where='WHERE o.store_id=$1 AND (o.order_number ILIKE $2 OR COALESCE(c.full_name,\'\') ILIKE $2)';if(q.status){params.push(q.status);where+=` AND o.status=$${params.length}`;}
  const from=`FROM orders o LEFT JOIN customers c ON c.id=o.customer_id AND c.store_id=o.store_id ${where}`;
  const [rows,total]=await Promise.all([this.db.query(`SELECT ${orderSelect} ${from} ORDER BY o.created_at DESC,o.id LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,limit,(page-1)*limit]),this.db.query(`SELECT COUNT(*)::int AS total ${from}`,params)]);return {rows,total:total[0].total,page,limit};
 }
 async lookup(s:string,q?:string):Promise<Lookup>{const p=pattern(q);const [customers,products]=await Promise.all([this.db.query('SELECT id,full_name AS "fullName" FROM customers WHERE store_id=$1 AND full_name ILIKE $2 ORDER BY full_name,id LIMIT 50',[s,p]),this.db.query('SELECT p.id,p.name,p.sku,p.price::text AS price,i.quantity FROM products p JOIN inventory i ON i.product_id=p.id WHERE p.store_id=$1 AND p.is_active=true AND i.quantity>0 AND (p.name ILIKE $2 OR p.sku ILIKE $2) ORDER BY p.name,p.id LIMIT 50',[s,p])]);return {customers,products};}
 async detail(s:string,id:string):Promise<OrderDetail>{const rows=await this.db.query(`SELECT ${orderSelect},st.name AS "storeName",st.address AS "storeAddress",c.email AS "customerEmail",c.address AS "customerAddress" FROM orders o JOIN stores st ON st.id=o.store_id LEFT JOIN customers c ON c.id=o.customer_id AND c.store_id=o.store_id WHERE o.store_id=$1 AND o.id=$2`,[s,id]);if(!rows.length)throw new NotFoundException('Order not found');const items=await this.db.query('SELECT p.id AS "productId",p.name,p.sku,oi.quantity,oi.unit_price::text AS "unitPrice" FROM order_items oi JOIN products p ON p.id=oi.product_id WHERE oi.order_id=$1 AND p.store_id=$2 ORDER BY p.name,p.id',[id,s]);return {...rows[0],items};}
 async create(a:AuthUser,s:string,d:CreateOrderDto):Promise<Result>{return this.db.transaction(async em=>{
  const store=await this.lockStore(em,a,s);if(d.customerId&&!await em.getRepository(Customer).findOneBy({id:d.customerId,storeId:s}))throw new BadRequestException('Customer does not belong to this store');
  if(new Set(d.items.map(x=>x.productId)).size!==d.items.length)throw new BadRequestException('Duplicate products are not allowed');
  const lines:{product:Product;stock:Inventory;quantity:number}[]=[];let total=0n;
  for(const line of [...d.items].sort((x,y)=>x.productId.localeCompare(y.productId))){const product=await em.getRepository(Product).findOneBy({id:line.productId,storeId:s,isActive:true});if(!product)throw new BadRequestException('Invalid or inactive product');const stock=await em.getRepository(Inventory).findOne({where:{productId:product.id},lock:{mode:'pessimistic_write'}});if(!stock||stock.quantity<line.quantity)throw new ConflictException(`Insufficient stock for ${product.name}`);total+=cents(product.price)*BigInt(line.quantity);lines.push({product,stock,quantity:line.quantity});}
  if(total>99999999999999n)throw new BadRequestException('Order total exceeds database limit');
  const order=await em.getRepository(Order).save({storeId:s,customerId:d.customerId??null,createdById:a.id,orderNumber:`CQ-${randomUUID().toUpperCase()}`,status:'PENDING',totalAmount:decimal(total),currency:store.currency});
  for(const line of lines){await em.getRepository(OrderItem).save({orderId:order.id,productId:line.product.id,quantity:line.quantity,unitPrice:line.product.price});line.stock.quantity-=line.quantity;await em.getRepository(Inventory).save(line.stock);await em.getRepository(StockMovement).save({inventoryId:line.stock.id,performedById:a.id,orderId:order.id,purchaseOrderId:null,type:'SALE',quantityChange:-line.quantity,quantityAfter:line.stock.quantity,reason:'Order created'});}
  await this.audit(em,a,s,'ORDER_CREATED','order',order.id,{orderNumber:order.orderNumber,totalAmount:order.totalAmount});return {id:order.id};
 });}
 async status(a:AuthUser,s:string,id:string,d:StatusDto):Promise<Result>{return this.db.transaction(async em=>{
  await this.lockStore(em,a,s);const r=em.getRepository(Order);const order=await r.findOne({where:{id,storeId:s},lock:{mode:'pessimistic_write'}});if(!order)throw new NotFoundException('Order not found');if(!(next[order.status]??[]).includes(d.status))throw new ConflictException('Invalid order status transition');const previous=order.status;
  if(d.status==='CANCELLED'){const items=await em.getRepository(OrderItem).find({where:{orderId:id},order:{productId:'ASC'}});for(const line of items){if(!await em.getRepository(Product).findOneBy({id:line.productId,storeId:s}))throw new ConflictException('Invalid order item');const stock=await em.getRepository(Inventory).findOne({where:{productId:line.productId},lock:{mode:'pessimistic_write'}});if(!stock||stock.quantity+line.quantity>1000000000)throw new ConflictException('Unable to restore stock safely');stock.quantity+=line.quantity;await em.getRepository(Inventory).save(stock);await em.getRepository(StockMovement).save({inventoryId:stock.id,performedById:a.id,orderId:id,purchaseOrderId:null,type:'RETURN',quantityChange:line.quantity,quantityAfter:stock.quantity,reason:'Order cancelled'});}}
  order.status=d.status;await r.save(order);await this.audit(em,a,s,'ORDER_STATUS_CHANGED','order',id,{from:previous,to:d.status});return {id};
 });}
}
