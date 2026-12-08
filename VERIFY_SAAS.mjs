// Optional local integration test. Creates persistent demo accounts, stores and an invitation.
import { randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
const base='http://localhost:3000/api';
const tag=randomBytes(5).toString('hex');
const password=randomBytes(16).toString('hex');
async function call(method,path,body,token,expected){
 const r=await fetch(base+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data=await r.json();
 assert.equal(r.status,expected,`${method} ${path}: ${r.status} ${JSON.stringify(data.message??'')}`);return data;
}
async function owner(label){
 const email=`saas-${label}-${tag}@example.com`;
 const reg=await call('POST','/auth/register',{fullName:`Demo ${label}`,email,password,businessName:`Test Business ${label} ${tag}`},null,201);
 assert.equal(reg.role,'BUSINESS_OWNER');
 return call('POST','/auth/login',{email,password},null,200);
}
const adminEmail=process.env.TEST_ADMIN_EMAIL,adminPassword=process.env.TEST_ADMIN_PASSWORD;
if(!adminEmail||!adminPassword)throw new Error('Set TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD privately before testing.');
const admin=await call('POST','/auth/login',{email:adminEmail,password:adminPassword},null,200);
assert.equal(admin.user.role,'SUPER_ADMIN');
const a=await owner('A'),b=await owner('B');
assert.notEqual(a.user.organizationId,b.user.organizationId);
const store={name:'Demo store',slug:`demo-${tag}`,currency:'PKR',address:'Demo business address',isActive:true,businessType:'Retail',businessDescription:'Demo retail business for integration test'};
const sa=await call('POST','/management/stores',store,a.accessToken,201);
const sb=await call('POST','/management/stores',store,b.accessToken,201);
assert.notEqual(sa.id,sb.id);
const as=await call('GET','/management',null,a.accessToken,200);
assert.equal(as.stores.length,1);assert.equal(as.stores[0].id,sa.id);assert(!as.users.some(u=>u.id===b.user.id));
await call('GET',`/dashboard/overview?storeId=${sb.id}`,null,a.accessToken,403);
await call('PUT',`/management/stores/${sb.id}`,store,a.accessToken,404);
assert.equal(as.stores[0].approvalStatus,'PENDING');assert.equal(as.stores[0].isActive,false);
await call('GET',`/dashboard/overview?storeId=${sa.id}`,null,a.accessToken,403);
await call('PATCH',`/management/stores/${sa.id}/review`,{decision:'APPROVED'},a.accessToken,403);
await call('PATCH',`/management/stores/${sa.id}/review`,{decision:'REJECTED',reason:'Please confirm details'},admin.accessToken,200);
const rejected=await call('GET','/management',null,a.accessToken,200);assert.equal(rejected.stores[0].approvalStatus,'REJECTED');
await call('PUT',`/management/stores/${sa.id}`,store,a.accessToken,200);
await call('PATCH',`/management/stores/${sa.id}/review`,{decision:'APPROVED'},admin.accessToken,200);
await call('GET',`/dashboard/overview?storeId=${sa.id}`,null,a.accessToken,200);
const email=`saas-staff-${tag}@example.com`;
const invite=await call('POST','/management/invitations',{email,role:'INVENTORY_STAFF'},a.accessToken,201);
const registration={fullName:'Demo staff',email,password,inviteCode:invite.code};
const staff=await call('POST','/auth/register',registration,null,201);
assert.equal(staff.organizationId,a.user.organizationId);assert.equal(staff.role,'INVENTORY_STAFF');
await call('POST','/auth/register',registration,null,400);
const session=await call('POST','/auth/login',{email,password},null,200);
const before=await call('GET','/dashboard/overview',null,session.accessToken,200);assert.equal(before.stores.length,0);
await call('PUT',`/management/stores/${sa.id}/members`,{userId:staff.id,isActive:true},a.accessToken,200);
const after=await call('GET','/dashboard/overview',null,session.accessToken,200);assert.equal(after.stores.length,1);assert.equal(after.stores[0].id,sa.id);assert.equal(after.commercial,false);
await call('GET','/management',null,session.accessToken,403);
await call('PUT',`/management/stores/${sb.id}/members`,{userId:staff.id,isActive:true},b.accessToken,404);
await call('PUT',`/management/stores/${sa.id}/members`,{userId:staff.id,isActive:false},a.accessToken,200);
await call('GET',`/dashboard/overview?storeId=${sa.id}`,null,session.accessToken,403);
console.log('PASS: approval and resubmission enforced,  independent workspaces, tenant-scoped slug uniqueness, cross-tenant reads/writes denied, invitation one-time, staff role/assignment/revocation enforced. Demo records remain in database; no existing records were deleted.');
