import { createHash, randomBytes } from 'crypto';
import { Organization, LEGACY_ORGANIZATION_ID } from '../../database/entities/organization.entity';
import { TeamInvitation } from '../../database/entities/team-invitation.entity';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, QueryFailedError } from 'typeorm';
import { Store, type StoreApprovalStatus } from '../../database/entities/store.entity';
import { StoreMember } from '../../database/entities/store-member.entity';
import { User } from '../../database/entities/user.entity';
import { Role } from '../../database/entities/role.entity';
import { AuditLog } from '../../database/entities/audit-log.entity';
import { RoleName } from '../../common/enums/role.enum';
import { notifyStoreRequested, notifyStoreReviewed } from '../../common/approval-notifications';
import type { AuthUser } from '../auth/auth.types';
import { StoreDto, UserUpdateDto, AssignmentDto, InvitationDto, OrganizationDto, StoreReviewDto } from './management.dto';

export interface ManagementStore { id:string; organizationId:string; name:string; slug:string; currency:string; address:string|null; isActive:boolean; approvalStatus:StoreApprovalStatus; businessType:string|null; businessDescription:string|null; reviewReason:string|null; reviewedAt:string|null; }
export interface ManagementUser { id:string; organizationId:string|null; fullName:string; email:string; role:string; isActive:boolean; }
export interface ManagementAssignment { id:string; storeId:string; userId:string; role:string; isActive:boolean; }
export interface OrganizationSummary {id:string;name:string;}
export interface InvitationResult {code:string;expiresAt:string;}
export interface ManagementSnapshot { organizations:OrganizationSummary[]; stores:ManagementStore[]; users:ManagementUser[]; assignments:ManagementAssignment[]; }
export interface MutationResult { id:string; }
@Injectable()
export class ManagementService {
  constructor(private readonly db: DataSource) {}
  async snapshot(actor:AuthUser): Promise<ManagementSnapshot> {
    return this.db.transaction('REPEATABLE READ', async m => {
      const org=this.scope(actor);
      const where=org?{organizationId:org}:{};
      const organizations=await m.getRepository(Organization).find({where:org?{id:org}:{},order:{name:'ASC'}});
      const stores = await m.getRepository(Store).find({where,order:{name:'ASC',id:'ASC'}});
      const users = await m.getRepository(User).find({where,relations:{role:true},order:{fullName:'ASC',id:'ASC'}});
      const assignments = await m.getRepository(StoreMember).find({where:org?{store:{organizationId:org},user:{organizationId:org}}:{},relations:{role:true}});
      return { organizations:organizations.map(({id,name})=>({id,name})), stores: stores.map(({id,organizationId,name,slug,currency,address,isActive,approvalStatus,businessType,businessDescription,reviewReason,reviewedAt})=>({id,organizationId,name,slug,currency,address,isActive,approvalStatus,businessType,businessDescription,reviewReason,reviewedAt:reviewedAt?.toISOString()??null})), users:users.map(u=>({id:u.id,organizationId:u.organizationId,fullName:u.fullName,email:u.email,role:u.role.name,isActive:u.isActive})), assignments:assignments.map(a=>({id:a.id,storeId:a.storeId,userId:a.userId,role:a.role.name,isActive:a.isActive})) };
    });
  }
  private scope(actor:AuthUser):string|null {
    if(actor.role===RoleName.SUPER_ADMIN) return null;
    if(actor.role!==RoleName.BUSINESS_OWNER||!actor.organizationId) throw new ForbiddenException('Business owner access required');
    return actor.organizationId;
  }
  private assertScope(actor:AuthUser,org:string|null){const scope=this.scope(actor);if(scope&&scope!==org) throw new NotFoundException('Record not found');}
  async invite(actor:AuthUser,dto:InvitationDto):Promise<InvitationResult>{
    const org=this.scope(actor); if(!org) throw new ForbiddenException('Use a business owner account to invite staff');
    return this.mutate(async m=>{
      if(await m.getRepository(User).existsBy({email:dto.email})) throw new ConflictException('This email already has an account');
      const code=randomBytes(32).toString('hex'),expiresAt=new Date(Date.now()+24*60*60*1000);
      const invitation=await m.getRepository(TeamInvitation).save({organizationId:org,email:dto.email,role:dto.role,tokenHash:createHash('sha256').update(code).digest('hex'),expiresAt,usedAt:null});
      await this.audit(m,actor,'TEAM_INVITED','TeamInvitation',invitation.id,null,{role:dto.role});
      return {code,expiresAt:expiresAt.toISOString()};
    });
  }
  async rename(actor:AuthUser,dto:OrganizationDto):Promise<MutationResult>{
    const org=this.scope(actor);if(!org)throw new ForbiddenException('Business owner access required');
    return this.mutate(async m=>{const organization=await m.getRepository(Organization).findOneByOrFail({id:org});
      if(organization.name!==dto.name){await m.getRepository(Organization).update(org,{name:dto.name});const affected=await m.getRepository(Store).findBy({organizationId:org,approvalStatus:'APPROVED'});await m.getRepository(Store).update({organizationId:org,approvalStatus:'APPROVED'},{approvalStatus:'PENDING',isActive:false,reviewReason:null,reviewedAt:null,reviewedBy:null});for(const store of affected) await notifyStoreRequested(m,store,actor.fullName);await this.audit(m,actor,'ORGANIZATION_UPDATED','Organization',org,null,{name:dto.name,storesRequireReview:true});}return {id:org};});
  }
  private async audit(m:EntityManager, actor:AuthUser, action:string, entityType:string, entityId:string, storeId:string|null, details:Record<string,unknown>) {
    await m.getRepository(AuditLog).save({userId:actor.id,action,entityType,entityId,storeId,details});
  }
  private async mutate<T>(fn:(m:EntityManager)=>Promise<T>):Promise<T> {
    try { return await this.db.transaction(async m=>{ await m.query('SELECT pg_advisory_xact_lock(732602)'); return fn(m); }); }
    catch (error) { if(error instanceof QueryFailedError && (error.driverError as {code?:string}).code==='23505') throw new ConflictException('A store with this slug or assignment already exists'); throw error; }
  }
  async saveStore(actor:AuthUser,dto:StoreDto,id?:string):Promise<MutationResult> {
    return this.mutate(async m=>{
      const repo=m.getRepository(Store);
      const store=id?await repo.findOneBy({id}):repo.create();
      if(!store) throw new NotFoundException('Store not found');
      if(id) this.assertScope(actor,store.organizationId); else store.organizationId=this.scope(actor)??LEGACY_ORGANIZATION_ID;
      // Currency remains immutable after creation so historical order currencies remain consistent.
      if(id && store.currency!==dto.currency) throw new BadRequestException('Store currency cannot be changed after creation');
      const owner=actor.role===RoleName.BUSINESS_OWNER;
      const address=dto.address||null;
      const businessType=dto.businessType??store.businessType??null;
      const businessDescription=dto.businessDescription??store.businessDescription??null;
      if(owner&&(!address||address.length<5||!businessType||businessType.length<2||!businessDescription||businessDescription.length<10)) throw new BadRequestException('Provide an address, business type and description (at least 10 characters)');
      const changed=id&&(store.name!==dto.name||store.slug!==dto.slug||store.address!==address||store.businessType!==businessType||store.businessDescription!==businessDescription);
      const requestSubmitted=owner&&(!id||Boolean(changed)||store.approvalStatus==='REJECTED');
      if(!id) store.approvalStatus=owner?'PENDING':'APPROVED';
      if(owner&&id&&(changed||store.approvalStatus==='REJECTED')) {store.approvalStatus='PENDING';store.reviewReason=null;store.reviewedAt=null;store.reviewedBy=null;}
      Object.assign(store,{name:dto.name,slug:dto.slug,currency:dto.currency,address,businessType,businessDescription,isActive:store.approvalStatus==='APPROVED'&&dto.isActive});
      const saved=await repo.save(store);
      await this.audit(m,actor,id?'STORE_UPDATED':'STORE_CREATED','Store',saved.id,saved.id,{name:saved.name,slug:saved.slug,isActive:saved.isActive,approvalStatus:saved.approvalStatus});
      if(requestSubmitted) await notifyStoreRequested(m,saved,actor.fullName);
      return {id:saved.id};
    });
  }
  async review(actor:AuthUser,id:string,dto:StoreReviewDto):Promise<MutationResult>{
    if(actor.role!==RoleName.SUPER_ADMIN) throw new ForbiddenException('Only the platform administrator may review stores');
    return this.mutate(async m=>{
      const repo=m.getRepository(Store),store=await repo.findOneBy({id});
      if(!store) throw new NotFoundException('Store not found');
      if(store.approvalStatus!=='PENDING') throw new ConflictException('Only pending stores can be reviewed');
      if(dto.decision==='REJECTED'&&!dto.reason?.trim()) throw new BadRequestException('A rejection reason is required');
      if(dto.decision==='APPROVED'&&store.organizationId!==LEGACY_ORGANIZATION_ID&&(!store.address||store.address.length<5||!store.businessType||store.businessType.length<2||!store.businessDescription||store.businessDescription.length<10)) throw new BadRequestException('Business details are incomplete; ask the owner to update or reject with a reason');
      store.approvalStatus=dto.decision;store.isActive=dto.decision==='APPROVED';store.reviewReason=dto.reason?.trim()||null;store.reviewedAt=new Date();store.reviewedBy=actor.id;
      await repo.save(store);await this.audit(m,actor,dto.decision==='APPROVED'?'STORE_APPROVED':'STORE_REJECTED','Store',id,id,{reason:store.reviewReason});await notifyStoreReviewed(m,store);return {id};
    });
  }
  async updateUser(actor:AuthUser,id:string,dto:UserUpdateDto):Promise<MutationResult> {
    return this.mutate(async m=>{
      const repo=m.getRepository(User);
      const u=await repo.findOne({where:{id},relations:{role:true}});
      if(!u) throw new NotFoundException('User not found');
      this.assertScope(actor,u.organizationId);
      if(u.id===actor.id||![RoleName.STORE_MANAGER,RoleName.INVENTORY_STAFF].includes(u.role.name as RoleName)) throw new ForbiddenException('Administrator accounts cannot be modified here');
      const role=await m.getRepository(Role).findOneByOrFail({name:dto.role});
      const changed=u.roleId!==role.id;
      await repo.update(id,{roleId:role.id,isActive:dto.isActive});
      if(changed||!dto.isActive) await m.getRepository(StoreMember).update({userId:id},{isActive:false});
      await this.audit(m,actor,'USER_UPDATED','User',id,null,{role:dto.role,isActive:dto.isActive,assignmentsRevoked:changed||!dto.isActive});
      return {id};
    });
  }
  async assign(actor:AuthUser,storeId:string,dto:AssignmentDto):Promise<MutationResult> {
    return this.mutate(async m=>{
      const store=await m.getRepository(Store).findOneBy({id:storeId});
      if(!store) throw new NotFoundException('Store not found');
      this.assertScope(actor,store.organizationId);
      const u=await m.getRepository(User).findOne({where:{id:dto.userId},relations:{role:true}});
      if(!u) throw new NotFoundException('User not found');
      this.assertScope(actor,u.organizationId);
      if(store.organizationId!==u.organizationId) throw new BadRequestException('Store and user must belong to the same business');
      if(![RoleName.STORE_MANAGER,RoleName.INVENTORY_STAFF].includes(u.role.name as RoleName)) throw new BadRequestException('Only managers and inventory staff can be assigned');
      if(dto.isActive&&(!u.isActive||!store.isActive||store.approvalStatus!=='APPROVED')) throw new BadRequestException('Both store and user must be active');
      const repo=m.getRepository(StoreMember);
      const member=await repo.findOneBy({storeId,userId:u.id});
      if(!dto.isActive&&!member) throw new NotFoundException('Assignment not found');
      const saved=await repo.save(Object.assign(member??repo.create(),{storeId,userId:u.id,roleId:u.roleId,isActive:dto.isActive}));
      await this.audit(m,actor,dto.isActive?'STORE_MEMBER_ASSIGNED':'STORE_MEMBER_REVOKED','StoreMember',saved.id,storeId,{userId:u.id,role:u.role.name});
      return {id:saved.id};
    });
  }
}
