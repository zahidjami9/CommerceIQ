import { MigrationInterface, QueryRunner } from 'typeorm';
export class FinalEnhancements1764115203000 implements MigrationInterface {
 async up(q:QueryRunner):Promise<void>{await q.query(`
 ALTER TABLE users ADD COLUMN email_verified_at timestamptz, ADD COLUMN email_verification_required boolean NOT NULL DEFAULT false, ADD COLUMN token_version integer NOT NULL DEFAULT 0;
 CREATE TABLE account_tokens(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,kind varchar(12) NOT NULL CHECK(kind IN ('VERIFY','RESET')),token_hash char(64) NOT NULL UNIQUE,expires_at timestamptz NOT NULL,used_at timestamptz,created_at timestamptz NOT NULL DEFAULT now());
 CREATE INDEX ix_account_tokens_user ON account_tokens(user_id,kind,created_at);
 ALTER TABLE suppliers ADD COLUMN marketplace_supplier_id uuid REFERENCES marketplace_suppliers(user_id);
 CREATE UNIQUE INDEX uq_supplier_marketplace_store ON suppliers(store_id,marketplace_supplier_id);
 CREATE TABLE marketplace_quotes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),thread_id uuid NOT NULL REFERENCES marketplace_threads(id),proposed_by uuid NOT NULL REFERENCES users(id),quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 100000000),unit_price numeric(14,2) NOT NULL CHECK(unit_price>0),currency varchar(3) NOT NULL,status varchar(12) NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','ACCEPTED','REJECTED','SUPERSEDED','CONVERTED')),purchase_order_id uuid UNIQUE REFERENCES purchase_orders(id),created_at timestamptz NOT NULL DEFAULT now());
 CREATE UNIQUE INDEX uq_quote_pending ON marketplace_quotes(thread_id) WHERE status='PENDING';
 CREATE INDEX ix_quote_thread ON marketplace_quotes(thread_id,created_at);
 `);}
 async down():Promise<void>{throw new Error('Restore the pre-upgrade database backup to revert.');}
}
