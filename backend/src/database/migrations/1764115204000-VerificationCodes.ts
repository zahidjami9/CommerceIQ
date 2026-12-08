import {MigrationInterface,QueryRunner} from 'typeorm';
export class VerificationCodes1764115204000 implements MigrationInterface {
 async up(q:QueryRunner):Promise<void>{await q.query("ALTER TABLE account_tokens ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0 CHECK (attempts>=0); UPDATE account_tokens SET used_at=now() WHERE kind='VERIFY' AND used_at IS NULL;");}
 async down(q:QueryRunner):Promise<void>{await q.query('ALTER TABLE account_tokens DROP COLUMN attempts');}
}
