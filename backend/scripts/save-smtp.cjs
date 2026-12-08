const fs=require('node:fs');
const dotenv=require('dotenv');
const keys=['SMTP_HOST','SMTP_PORT','SMTP_USER','SMTP_PASSWORD','SMTP_FROM'];
const values=keys.map(k=>{const v=process.env[k]??'';if(/[\r\n]/.test(v))throw new Error('SMTP setting cannot contain line breaks');const quote=['"',"'",'`'].find(q=>!v.includes(q));if(!quote)throw new Error('Enter SMTP settings without mixed quote characters.');return `${k}=${quote}${v}${quote}`;});
const original=fs.readFileSync('.env','utf8');const next=original.split(/\r?\n/).filter(line=>!/^\s*(?:export\s+)?(?:SMTP_HOST|SMTP_PORT|SMTP_USER|SMTP_PASSWORD|SMTP_FROM)\s*=/.test(line)).join('\n').trimEnd()+'\n'+values.join('\n')+'\n';
const parsed=dotenv.parse(next);for(const key of keys)if(parsed[key]!==process.env[key])throw new Error('SMTP value could not be safely represented in .env');
fs.writeFileSync('.env.smtp-tmp',next,{mode:0o600});fs.renameSync('.env.smtp-tmp','.env');
