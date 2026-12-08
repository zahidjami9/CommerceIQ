import { MigrationInterface, QueryRunner } from 'typeorm';
export class SaasTenancy1764115200000 implements MigrationInterface {
 async up(q:QueryRunner):Promise<void>{
  await q.query(`CREATE TABLE organizations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name varchar(150) NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
  await q.query(`INSERT INTO organizations (id,name) VALUES ('00000000-0000-4000-8000-000000000001','Legacy workspace')`);
  await q.query(`ALTER TABLE users ADD COLUMN organization_id uuid REFERENCES organizations(id) ON DELETE RESTRICT`);
  await q.query(`UPDATE users u SET organization_id='00000000-0000-4000-8000-000000000001' FROM roles r WHERE u.role_id=r.id AND r.name <> 'SUPER_ADMIN'`);
  await q.query(`ALTER TABLE stores ADD COLUMN organization_id uuid REFERENCES organizations(id) ON DELETE RESTRICT`);
  await q.query(`UPDATE stores SET organization_id='00000000-0000-4000-8000-000000000001'`);
  await q.query(`ALTER TABLE stores ALTER COLUMN organization_id SET NOT NULL`);
  await q.query(`ALTER TABLE stores DROP CONSTRAINT uq_store_slug`);
  await q.query(`ALTER TABLE stores ADD CONSTRAINT uq_store_org_slug UNIQUE (organization_id,slug)`);
  await q.query(`CREATE INDEX ix_users_org ON users(organization_id)`);
  await q.query(`CREATE INDEX ix_stores_org ON stores(organization_id)`);
  await q.query(`ALTER TABLE roles DROP CONSTRAINT ck_role_name`);
  await q.query(`ALTER TABLE roles ADD CONSTRAINT ck_role_name CHECK (name IN ('SUPER_ADMIN','BUSINESS_OWNER','STORE_MANAGER','INVENTORY_STAFF'))`);
  await q.query(`CREATE TABLE team_invitations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT, email varchar(254) NOT NULL, role varchar(40) NOT NULL CHECK (role IN ('STORE_MANAGER','INVENTORY_STAFF')), token_hash varchar(64) NOT NULL CONSTRAINT uq_invitation_hash UNIQUE, expires_at timestamptz NOT NULL, used_at timestamptz, created_at timestamptz NOT NULL DEFAULT now())`);
 }
 async down(_q:QueryRunner):Promise<void>{throw new Error('Restore the pre-upgrade database backup to revert this migration safely.');}
}
