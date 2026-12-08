import type { EntityManager } from 'typeorm';
import type { Store } from '../database/entities/store.entity';

// Called using the same transaction as the underlying approval event.
async function notifyAdmins(m: EntityManager, storeId: string | null, type: string, title: string, message: string): Promise<void> {
  await m.query(`INSERT INTO notifications (user_id,store_id,type,title,message)
    SELECT u.id,$1,$2,$3,$4 FROM users u JOIN roles r ON r.id=u.role_id
    WHERE u.is_active AND r.name='SUPER_ADMIN'`, [storeId,type,title,message]);
}
export async function notifyBusinessRegistered(m: EntityManager, business: string, owner: string): Promise<void> {
  await notifyAdmins(m,null,'BUSINESS_REGISTERED','New business registered',`${business} (${owner}) has registered. Store applications will appear separately for approval.`);
}
export async function notifyStoreRequested(m: EntityManager, store: Store, owner: string): Promise<void> {
  await notifyAdmins(m,store.id,'STORE_APPROVAL_REQUEST','New store approval request',`${store.name} has been submitted for approval by ${owner}. Open Stores & approvals to review the business details.`);
}
export async function notifyStoreReviewed(m: EntityManager, store: Store): Promise<void> {
  const approved=store.approvalStatus==='APPROVED';
  const type=approved?'STORE_APPROVED':'STORE_REJECTED';
  const title=approved?'Your store has been approved by admin':'Your store request was rejected';
  const message=approved?`${store.name} is approved and active. You can now start managing your store.`:`${store.name}: ${store.reviewReason || 'Please review your business details.'} You can edit and resubmit your request.`;
  await m.query(`INSERT INTO notifications (user_id,store_id,type,title,message)
    SELECT u.id,$1,$2,$3,$4 FROM users u JOIN roles r ON r.id=u.role_id
    WHERE u.is_active AND r.name='BUSINESS_OWNER' AND u.organization_id=$5`,[store.id,type,title,message,store.organizationId]);
}
