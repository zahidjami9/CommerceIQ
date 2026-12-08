import {api} from './client';
export interface SupplierInput{name:string;email:string|null;phone:string|null;address:string|null;isActive:boolean}
export interface Supplier extends SupplierInput{id:string;purchaseCount:number}
export interface Purchase{id:string;purchaseNumber:string;supplierName:string;status:string;totalAmount:string;currency:string;createdAt:string}
export interface Detail extends Purchase{items:{productId:string;name:string;sku:string;quantity:number;receivedQuantity:number;unitCost:string}[]}
export interface Page<T>{rows:T[];total:number;page:number;limit:number}
export interface PickProduct{id:string;name:string;sku:string;costPrice:string}
export interface Lookup{suppliers:{id:string;name:string}[];products:PickProduct[]}
const base=(s:string)=>`/stores/${s}/procurement`,auth=(t:string)=>({headers:{Authorization:`Bearer ${t}`}});
export const procurementApi={
 suppliers:async(t:string,s:string,q:string,page:number,signal:AbortSignal)=>(await api.get<Page<Supplier>>(`${base(s)}/suppliers`,{...auth(t),params:{q,page},signal})).data,
 purchases:async(t:string,s:string,q:string,page:number,status:string,signal:AbortSignal)=>(await api.get<Page<Purchase>>(`${base(s)}/purchases`,{...auth(t),params:{q,page,...(status?{status}:{})},signal})).data,
 saveSupplier:(t:string,s:string,d:SupplierInput,id?:string)=>id?api.put(`${base(s)}/suppliers/${id}`,d,auth(t)):api.post(`${base(s)}/suppliers`,d,auth(t)),
 lookup:async(t:string,s:string,q:string,signal:AbortSignal)=>(await api.get<Lookup>(`${base(s)}/lookup`,{...auth(t),params:{q},signal})).data,
 create:(t:string,s:string,supplierId:string,items:{productId:string;quantity:number;unitCost:string}[])=>api.post(`${base(s)}/purchases`,{supplierId,items},auth(t)),
 detail:async(t:string,s:string,id:string)=>(await api.get<Detail>(`${base(s)}/purchases/${id}`,auth(t))).data,
 change:(t:string,s:string,id:string,status:string)=>api.patch(`${base(s)}/purchases/${id}/status`,{status},auth(t)),
 receive:(t:string,s:string,id:string,items:{productId:string;quantity:number;expectedReceived:number}[])=>api.post(`${base(s)}/purchases/${id}/receive`,{items},auth(t))
};
