import { api } from './client';
export interface StoreInput {name:string;slug:string;currency:string;address:string;isActive:boolean;businessType:string;businessDescription:string;}
export interface StoreRecord extends Omit<StoreInput,'address'|'businessType'|'businessDescription'>{id:string;organizationId:string;address:string|null;businessType:string|null;businessDescription:string|null;approvalStatus:'PENDING'|'APPROVED'|'REJECTED';reviewReason:string|null;reviewedAt:string|null;}
export type StaffRole='STORE_MANAGER'|'INVENTORY_STAFF';
export interface UserRecord {id:string;organizationId:string|null;fullName:string;email:string;role:string;isActive:boolean;}
export interface AssignmentRecord {id:string;storeId:string;userId:string;role:string;isActive:boolean;}
export interface Snapshot {organizations:{id:string;name:string}[];stores:StoreRecord[];users:UserRecord[];assignments:AssignmentRecord[];}
const auth=(token:string)=>({headers:{Authorization:`Bearer ${token}`}});
export const managementApi={
  review:async(token:string,id:string,decision:'APPROVED'|'REJECTED',reason:string)=>api.patch(`/management/stores/${id}/review`,{decision,reason},auth(token)),
  invite:async(token:string,email:string,role:StaffRole)=>(await api.post<{code:string;expiresAt:string}>('/management/invitations',{email,role},auth(token))).data,
  rename:async(token:string,name:string)=>api.patch('/management/organization',{name},auth(token)),
  snapshot:async(token:string)=>(await api.get<Snapshot>('/management',auth(token))).data,
  saveStore:async(token:string,input:StoreInput,id?:string)=>id?api.put(`/management/stores/${id}`,input,auth(token)):api.post('/management/stores',input,auth(token)),
  updateUser:async(token:string,id:string,role:StaffRole,isActive:boolean)=>api.patch(`/management/users/${id}`,{role,isActive},auth(token)),
  assign:async(token:string,storeId:string,userId:string,isActive:boolean)=>api.put(`/management/stores/${storeId}/members`,{userId,isActive},auth(token)),
};
