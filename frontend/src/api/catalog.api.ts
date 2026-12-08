import {api} from './client';
export interface Category {id:string;name:string;description:string|null}
export interface Product {id:string;name:string;sku:string;categoryId:string|null;categoryName:string|null;description:string|null;imageUrl:string|null;isActive:boolean;quantity:number;reorderLevel:number;price?:string;costPrice?:string}
export interface Page {rows:Product[];total:number;page:number;limit:number;categories:Category[]}
export interface Movement {id:string;type:string;quantityChange:number;quantityAfter:number;reason:string|null;createdAt:string}
export interface ProductInput {name:string;sku:string;categoryId:string|null;description:string;price:string;costPrice:string;imageUrl:string|null;isActive:boolean}
const base=(store:string)=>`/stores/${store}/catalog`;
const auth=(token:string)=>({headers:{Authorization:`Bearer ${token}`}});
export const catalogApi={
 list:async(t:string,s:string,params:Record<string,string|number>,signal:AbortSignal)=>(await api.get<Page>(base(s),{...auth(t),params,signal})).data,
 category:(t:string,s:string,d:{name:string;description:string},id?:string)=>id?api.put(`${base(s)}/categories/${id}`,d,auth(t)):api.post(`${base(s)}/categories`,d,auth(t)),
 removeCategory:(t:string,s:string,id:string)=>api.delete(`${base(s)}/categories/${id}`,auth(t)),
 product:(t:string,s:string,d:ProductInput,id?:string)=>id?api.put(`${base(s)}/products/${id}`,d,auth(t)):api.post(`${base(s)}/products`,d,auth(t)),
 stock:(t:string,s:string,id:string,d:{delta:number;reorderLevel:number;reason:string})=>api.post(`${base(s)}/products/${id}/stock`,d,auth(t)),
 history:async(t:string,s:string,id:string)=>(await api.get<Movement[]>(`${base(s)}/products/${id}/history`,auth(t))).data,
};
