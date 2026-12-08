import {api} from './client';
export interface Customer {id:string;fullName:string;email:string|null;phone:string|null;address:string|null;orderCount:number}
export interface CustomerInput {fullName:string;email:string|null;phone:string|null;address:string|null}
export interface Order {id:string;orderNumber:string;customerName:string|null;status:string;totalAmount:string;currency:string;createdAt:string}
export interface Detail extends Order {storeName:string;storeAddress:string|null;customerEmail:string|null;customerAddress:string|null;items:{productId:string;name:string;sku:string;quantity:number;unitPrice:string}[]}
export interface Page<T> {rows:T[];total:number;page:number;limit:number}
export interface PickProduct {id:string;name:string;sku:string;price:string;quantity:number}
export interface Lookup {customers:{id:string;fullName:string}[];products:PickProduct[]}
const base=(s:string)=>`/stores/${s}/sales`;
const auth=(t:string)=>({headers:{Authorization:`Bearer ${t}`}});
export const salesApi={
 customers:async(t:string,s:string,q:string,page:number,signal:AbortSignal)=>(await api.get<Page<Customer>>(`${base(s)}/customers`,{...auth(t),params:{q,page},signal})).data,
 orders:async(t:string,s:string,q:string,page:number,status:string,signal:AbortSignal)=>(await api.get<Page<Order>>(`${base(s)}/orders`,{...auth(t),params:{q,page,...(status?{status}:{})},signal})).data,
 saveCustomer:(t:string,s:string,d:CustomerInput,id?:string)=>id?api.put(`${base(s)}/customers/${id}`,d,auth(t)):api.post(`${base(s)}/customers`,d,auth(t)),
 deleteCustomer:(t:string,s:string,id:string)=>api.delete(`${base(s)}/customers/${id}`,auth(t)),
 lookup:async(t:string,s:string,q:string,signal:AbortSignal)=>(await api.get<Lookup>(`${base(s)}/lookup`,{...auth(t),params:{q},signal})).data,
 create:(t:string,s:string,customerId:string|null,items:{productId:string;quantity:number}[])=>api.post<{id:string}>(`${base(s)}/orders`,{customerId,items},auth(t)),
 detail:async(t:string,s:string,id:string)=>(await api.get<Detail>(`${base(s)}/orders/${id}`,auth(t))).data,
 status:(t:string,s:string,id:string,status:string)=>api.patch(`${base(s)}/orders/${id}/status`,{status},auth(t)),
};
