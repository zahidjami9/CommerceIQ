import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync,unlinkSync,openSync,closeSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:net';
const here=dirname(fileURLToPath(import.meta.url));
const project=resolve(process.argv[2]||'D:\\CommerceIQ');
const backend=join(project,'backend');
const require=createRequire(join(backend,'package.json'));
const run=randomBytes(6).toString('hex');
const dbName='commerceiq_qa_'+run;
const out=join(project,'QA-auto-evidence-'+run);mkdirSync(out,{recursive:true});
const reportPath=join(out,'launcher-status.json');
const status={scope:'Isolated local QA database; production schema and migration metadata only; no copied customer records',database:dbName,stages:[]};
const save=()=>writeFileSync(reportPath,JSON.stringify(status,null,2));
const note=(label,detail='')=>{status.stages.push({label,detail});save();console.log(label,detail)};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const {Client}=require('pg');
const c=require('dotenv').parse(readFileSync(join(backend,'.env')));
const bcrypt=require('bcryptjs');
let source,fixture,child,created=false,logFd;
const schemaFile=join(out,'schema-temporary.sql'), migrationFile=join(out,'migration-temporary.sql');
const assert=(cond,msg)=>{if(!cond)throw Error(msg)};
function pgExe(name){const bin=process.platform==='win32'?name+'.exe':name;for(const d of (process.env.PATH||'').split(process.platform==='win32'?';':':')){if(d&&existsSync(join(d.replace(/^"|"$/g,''),bin)))return join(d.replace(/^"|"$/g,''),bin);}if(process.platform==='win32'){const parent=join(process.env.ProgramFiles||'C:\\Program Files','PostgreSQL');if(existsSync(parent)){for(const v of readdirSync(parent).sort((a,b)=>Number(b)-Number(a))){const p=join(parent,v,'bin',bin);if(existsSync(p))return p;}}}throw Error(name+' not found. Install/use existing PostgreSQL command-line tools.');}
function pgRun(exe,args){const env={...process.env,PGPASSWORD:c.DB_PASSWORD,PGCONNECT_TIMEOUT:'10'};delete env.PGSERVICE;delete env.PGOPTIONS;const r=spawnSync(exe,args,{env,encoding:'utf8',windowsHide:true,maxBuffer:4*1024*1024,timeout:120000});if(r.status!==0)throw Error('PostgreSQL tool failed: '+(r.error?.code||String(r.stderr||'').slice(0,800).replaceAll(c.DB_PASSWORD||'\u0000','[redacted]')));}
function freePort(){return new Promise((ok,no)=>{const s=createServer();s.on('error',no);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>ok(p));});});}
function childExit(p){return new Promise(resolve=>p.once('exit',(code)=>resolve(code??1)));}
try{
 assert(['localhost','127.0.0.1','::1'].includes(c.DB_HOST),'Only local PostgreSQL is supported');
 assert(c.DB_NAME&&c.DB_USERNAME&&typeof c.DB_PASSWORD==='string','Existing backend .env DB settings required');
 assert(c.DB_NAME!==dbName&&!c.DB_NAME.startsWith('commerceiq_qa_'),'Select the original local database in .env');
 assert(existsSync(join(backend,'dist','app.module.js')),'Compile backend first: npm run build');
 const dump=pgExe('pg_dump'),psql=pgExe('psql');
 const config={host:c.DB_HOST,port:Number(c.DB_PORT||5432),user:c.DB_USERNAME,password:c.DB_PASSWORD,connectionTimeoutMillis:10000};
 const args=['--host',config.host,'--port',String(config.port),'--username',config.user,'--no-password'];
 source=new Client({...config,database:c.DB_NAME});await source.connect();
 const migration=await source.query("SELECT to_regclass('public.migrations') AS t");assert(migration.rows[0].t,'TypeORM migration ledger not found; no test DB created');
 await source.query('CREATE DATABASE "'+dbName+'"');created=true;note('Created empty disposable QA database',dbName);
 pgRun(dump,[...args,'--dbname',c.DB_NAME,'--schema-only','--no-owner','--no-privileges','--file',schemaFile]);
 pgRun(dump,[...args,'--dbname',c.DB_NAME,'--data-only','--table=public.migrations','--no-owner','--no-privileges','--file',migrationFile]);
 pgRun(psql,[...args,'--dbname',dbName,'-X','-v','ON_ERROR_STOP=1','-f',schemaFile]);
 pgRun(psql,[...args,'--dbname',dbName,'-X','-v','ON_ERROR_STOP=1','-f',migrationFile]);
 unlinkSync(schemaFile);unlinkSync(migrationFile);
 fixture=new Client({...config,database:dbName});await fixture.connect();
 const guard=await fixture.query('SELECT current_database() AS db,(SELECT count(*) FROM users)::int AS n');assert(guard.rows[0].db===dbName&&guard.rows[0].n===0,'Fixture safety guard failed');
 const loginEnv={};
 await fixture.query('BEGIN');
 try{
 for(const role of ['SUPER_ADMIN','BUSINESS_OWNER','STORE_MANAGER','INVENTORY_STAFF','SUPPLIER'])await fixture.query('INSERT INTO roles(name) VALUES($1) ON CONFLICT(name) DO NOTHING',[role]);
 const orgs={};for(const key of ['A','B','SUPPLIER'])orgs[key]=(await fixture.query('INSERT INTO organizations(name) VALUES($1) RETURNING id',['Synthetic QA '+key])).rows[0].id;
 for(const [key,role,org] of [['ADMIN','SUPER_ADMIN',null],['OWNER_A','BUSINESS_OWNER','A'],['OWNER_B','BUSINESS_OWNER','B'],['STAFF','INVENTORY_STAFF','A'],['SUPPLIER','SUPPLIER','SUPPLIER']]){
 const email=`qa-${key.toLowerCase().replace('_','-')}-${run}@example.com`,pw=randomBytes(24).toString('hex');
 const hash=await bcrypt.hash(pw,12);
 const r=await fixture.query(`INSERT INTO users(full_name,email,password_hash,role_id,organization_id,is_active,email_verified_at,email_verification_required,token_version) VALUES($1,$2,$3,(SELECT id FROM roles WHERE name=$4),$5,true,now(),true,0) RETURNING id`,['Synthetic QA '+key,email,hash,role,org?orgs[org]:null]);
 if(role==='SUPPLIER')await fixture.query('INSERT INTO marketplace_suppliers(user_id,company_name) VALUES($1,$2)',[r.rows[0].id,'Synthetic QA Wholesale']);
 loginEnv[`CQ_QA_${key}_EMAIL`]=email;loginEnv[`CQ_QA_${key}_PASSWORD`]=pw;
 }
 await fixture.query('COMMIT');}catch(e){await fixture.query('ROLLBACK');throw e;}
 await fixture.end();fixture=null;note('Five isolated fixture accounts generated','Real login via generated random passwords; no live OTP or user accounts used');
 const port=await freePort();assert(port!==3000,'Unexpected port');
 const env={...process.env,...c,DB_NAME:dbName,DB_HOST:config.host,DB_PORT:String(config.port),DB_USERNAME:config.user,DB_PASSWORD:config.password,JWT_SECRET:randomBytes(48).toString('hex'),PORT:String(port),PUBLIC_API_URL:`http://127.0.0.1:${port}/api`,FRONTEND_URL:'http://localhost:5173',AI_SERVICE_URL:'http://127.0.0.1:8000',SMTP_HOST:'',SMTP_USER:'',SMTP_PASSWORD:'',SMTP_FROM:'',BOOTSTRAP_ADMIN_EMAIL:'',BOOTSTRAP_ADMIN_PASSWORD:''};
 logFd=openSync(join(out,'isolated-backend.log'),'w');
 child=spawn(process.execPath,[join(here,'qa-server.cjs'),project],{env,cwd:out,stdio:['ignore',logFd,logFd],windowsHide:true});
 child.on('error',()=>{});let ready=false;
 for(let i=0;i<60;i++){if(child.exitCode!==null)break;try{const r=await fetch(`http://127.0.0.1:${port}/api/health/database`,{signal:AbortSignal.timeout(1500)});if(r.ok&&(await r.json()).status==='ok'){ready=true;break;}}catch{}await wait(1000);}
 assert(ready,'Isolated backend startup failed. Inspect isolated-backend.log');note('Isolated backend ready',`127.0.0.1:${port}`);
 const tester=spawn(process.execPath,[join(here,'checks.mjs'),project],{env:{...process.env,...loginEnv,CQ_QA_PORT:String(port),CQ_QA_DB_NAME:dbName,CQ_QA_EVIDENCE:out},cwd:here,stdio:'inherit',windowsHide:true});
 const exit=await childExit(tester);note('QA checks finished',`Exit ${exit}; see QA-results.json (blocked browser-only cases are expected)`);status.result=exit===0?'PASS':'REVIEW';if(exit!==0)process.exitCode=1;
}catch(e){status.result='BLOCKED';note('QA setup blocked',String(e.message).replaceAll(c.DB_PASSWORD||'\u0000','[redacted]'));process.exitCode=1;}
finally{
 if(child&&child.exitCode===null){const done=childExit(child);child.kill();await Promise.race([done,wait(5000)]);}
 if(logFd!==undefined)closeSync(logFd);
 if(fixture)await fixture.end().catch(()=>{});
 if(source&&created){try{assert(/^commerceiq_qa_[0-9a-f]{12}$/.test(dbName)&&dbName!==c.DB_NAME,'Cleanup guard');await source.query('DROP DATABASE "'+dbName+'" WITH (FORCE)');note('Disposable QA database removed','Original database untouched');}catch{note('Cleanup needs attention','Only generated database '+dbName+' remains; do not delete the original database.');}}
 if(source)await source.end().catch(()=>{});
 for(const p of [schemaFile,migrationFile])if(existsSync(p))unlinkSync(p);
 save();console.log('Evidence:',out);
}
