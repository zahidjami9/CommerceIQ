import { MigrationInterface, QueryRunner } from 'typeorm';
export class StoreApproval1764115201000 implements MigrationInterface {
 async up(q:QueryRunner):Promise<void>{
  await q.query(`ALTER TABLE stores ADD COLUMN approval_status varchar(12) NOT NULL DEFAULT 'PENDING', ADD COLUMN business_type varchar(100), ADD COLUMN business_description text, ADD COLUMN review_reason text, ADD COLUMN reviewed_at timestamptz, ADD COLUMN reviewed_by uuid REFERENCES users(id) ON DELETE RESTRICT`);
  // Existing admin-created legacy stores retain their current active/inactive state.
  await q.query(`UPDATE stores SET approval_status='APPROVED' WHERE organization_id='00000000-0000-4000-8000-000000000001'`);
  // Previously self-created stores require review too; preserve all records.
  await q.query(`UPDATE stores SET is_active=false WHERE approval_status='PENDING'`);
  await q.query(`ALTER TABLE stores ALTER COLUMN is_active SET DEFAULT false, ADD CONSTRAINT ck_store_approval_status CHECK (approval_status IN ('PENDING','APPROVED','REJECTED')), ADD CONSTRAINT ck_store_approval_active CHECK (NOT is_active OR approval_status='APPROVED')`);
  await q.query(`CREATE INDEX ix_store_approval_status ON stores(approval_status)`);
 }
 async down(_q:QueryRunner):Promise<void>{throw new Error('Restore the pre-upgrade database backup to revert safely.');}
}
