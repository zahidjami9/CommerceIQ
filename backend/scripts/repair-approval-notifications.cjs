'use strict';
// Run from the backend directory using its existing pg and dotenv dependencies.
require('dotenv').config({ quiet: true });
const { Client } = require('pg');
const env = process.env;
const client = new Client({host:env.DB_HOST,port:Number(env.DB_PORT || 5432),user:env.DB_USERNAME,password:env.DB_PASSWORD,database:env.DB_NAME});
const legacy = '00000000-0000-4000-8000-000000000001';
const businessSql = `
WITH registrations AS (
 SELECT u.id,u.full_name,o.name, MIN(a.created_at) AS registered_at
 FROM users u JOIN roles r ON r.id=u.role_id JOIN organizations o ON o.id=u.organization_id
 JOIN audit_logs a ON a.user_id=u.id AND a.action='USER_REGISTERED'
 WHERE r.name='BUSINESS_OWNER' AND u.is_active AND o.id<>$1::uuid
 GROUP BY u.id,u.full_name,o.name
), candidates AS (
 SELECT admin.id AS recipient, b.registered_at,
 b.name || ' (' || b.full_name || ') has registered. Store applications will appear separately for approval.' AS message
 FROM registrations b CROSS JOIN users admin JOIN roles ar ON ar.id=admin.role_id
 WHERE admin.is_active AND ar.name='SUPER_ADMIN'
)
INSERT INTO notifications(user_id,store_id,type,title,message)
SELECT DISTINCT c.recipient,NULL,'BUSINESS_REGISTERED','New business registered',c.message FROM candidates c
WHERE NOT EXISTS (SELECT 1 FROM notifications n WHERE n.user_id=c.recipient AND n.type='BUSINESS_REGISTERED' AND (n.message=c.message OR n.created_at=c.registered_at))`;
const pendingSql = `
INSERT INTO notifications(user_id,store_id,type,title,message)
SELECT u.id,s.id,'STORE_APPROVAL_REQUEST','New store approval request',s.name || ' (' || o.name || ') is awaiting approval. Open Stores & approvals to review the business details.'
FROM stores s JOIN organizations o ON o.id=s.organization_id CROSS JOIN users u JOIN roles r ON r.id=u.role_id
WHERE s.approval_status='PENDING' AND u.is_active AND r.name='SUPER_ADMIN'
AND NOT EXISTS(SELECT 1 FROM notifications n WHERE n.user_id=u.id AND n.store_id=s.id AND n.type='STORE_APPROVAL_REQUEST')`;
const reviewedSql = `
WITH candidates AS (
 SELECT u.id AS recipient,s.id AS store_id,s.name,s.review_reason,s.is_active,
 CASE WHEN s.approval_status='APPROVED' THEN 'STORE_APPROVED' ELSE 'STORE_REJECTED' END AS type
 FROM stores s JOIN users u ON u.organization_id=s.organization_id JOIN roles r ON r.id=u.role_id
 WHERE s.reviewed_at IS NOT NULL AND s.reviewed_by IS NOT NULL AND s.approval_status IN ('APPROVED','REJECTED')
 AND u.is_active AND r.name='BUSINESS_OWNER'
)
INSERT INTO notifications(user_id,store_id,type,title,message)
SELECT c.recipient,c.store_id,c.type,
 CASE WHEN c.type='STORE_APPROVED' THEN 'Your store has been approved by admin' ELSE 'Your store request was rejected' END,
 CASE WHEN c.type='STORE_APPROVED' THEN c.name || CASE WHEN c.is_active THEN ' is approved and active. You can now start managing your store.' ELSE ' was approved. Check the store page for its current availability.' END ELSE c.name || ': ' || COALESCE(NULLIF(c.review_reason,''),'Please review your business details.') || ' You can edit and resubmit your request.' END
FROM candidates c WHERE NOT EXISTS(SELECT 1 FROM notifications n WHERE n.user_id=c.recipient AND n.store_id=c.store_id AND n.type=c.type)`;
async function run(){
 for(const key of ['DB_HOST','DB_USERNAME','DB_PASSWORD','DB_NAME']) if(!env[key]) throw new Error('Missing database configuration: '+key);
 await client.connect();
 try {
  await client.query('BEGIN');
  await client.query('SELECT pg_advisory_xact_lock(732602)');
  const b=await client.query(businessSql,[legacy]);
  const p=await client.query(pendingSql);
  const r=await client.query(reviewedSql);
  await client.query('COMMIT');
  console.log(`Recovered business registrations: ${b.rowCount}; pending requests: ${p.rowCount}; reviewed stores: ${r.rowCount}`);
  const totals=await client.query(`SELECT r.name AS role,n.type,count(*)::int AS total,count(*) FILTER(WHERE n.read_at IS NULL)::int AS unread FROM notifications n JOIN users u ON u.id=n.user_id JOIN roles r ON r.id=u.role_id WHERE n.type IN ('BUSINESS_REGISTERED','STORE_APPROVAL_REQUEST','STORE_APPROVED','STORE_REJECTED') GROUP BY r.name,n.type ORDER BY r.name,n.type`);
  console.table(totals.rows);
 } catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;} finally{await client.end();}
}
if(require.main===module)run().catch(e=>{console.error('Notification recovery failed:',e.message);process.exitCode=1;});
