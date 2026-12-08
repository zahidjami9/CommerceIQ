import {BadRequestException,Injectable,Logger,ServiceUnavailableException} from '@nestjs/common';
import {DataSource} from 'typeorm';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import * as bcrypt from 'bcryptjs';
import * as nodemailer from 'nodemailer';
import {CODE_TTL_MINUTES,MAX_CODE_ATTEMPTS,newCode,codeDigest,codeMatches} from './verification-code';
const digest=(token:string)=>createHash('sha256').update(token).digest('hex');
@Injectable()
export class AccountRecoveryService {
 private readonly log=new Logger(AccountRecoveryService.name);
 constructor(private readonly db:DataSource){}
 assertEmailConfigured(){if(!process.env.SMTP_HOST||!process.env.SMTP_FROM||!process.env.JWT_SECRET)throw new ServiceUnavailableException('Account email service is not configured. Please contact the administrator.');}
 private transport(){const port=Number(process.env.SMTP_PORT||587);return nodemailer.createTransport({host:process.env.SMTP_HOST,port,secure:port===465,requireTLS:port!==465,connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000,...(process.env.SMTP_USER?{auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD||''}}:{})});}
 async sendVerification(email:string):Promise<boolean>{
  this.assertEmailConfigured();const code=newCode(),id=randomUUID(),secret=process.env.JWT_SECRET!;
  const user=await this.db.transaction(async m=>{
   const [u]=await m.query('SELECT id,email,email_verified_at FROM users WHERE email=$1 AND is_active FOR UPDATE',[email.trim().toLowerCase()]);
   if(!u||u.email_verified_at)return null;
   const [recent]=await m.query("SELECT id FROM account_tokens WHERE user_id=$1 AND kind='VERIFY' AND created_at>now()-interval '60 seconds'",[u.id]);if(recent)return null;
   const [quota]=await m.query("SELECT count(*)::int AS count FROM account_tokens WHERE user_id=$1 AND kind='VERIFY' AND created_at>now()-interval '1 hour'",[u.id]);if(quota.count>=10)return null;
   await m.query("UPDATE account_tokens SET used_at=now() WHERE user_id=$1 AND kind='VERIFY' AND used_at IS NULL",[u.id]);
   await m.query("INSERT INTO account_tokens(id,user_id,kind,token_hash,expires_at) VALUES($1,$2,'VERIFY',$3,now()+($4::int*interval '1 minute'))",[id,u.id,codeDigest(secret,id,code),CODE_TTL_MINUTES]);return u;
  });
  if(!user)return true; // Generic public response, including cooldown or unknown account.
  try{await this.transport().sendMail({from:process.env.SMTP_FROM,to:user.email,subject:'Your CommerceIQ verification code',text:`Your CommerceIQ verification code is ${code}. It expires in ${CODE_TTL_MINUTES} minutes. Do not share this code. If you did not sign up, ignore this message.`,html:`<div style="font-family:Arial,sans-serif;padding:32px;background:#eff6f3;color:#142b23"><h2>CommerceIQ</h2><p>Verify your email address to activate your workspace.</p><p style="font-size:32px;letter-spacing:8px;font-weight:bold">${code}</p><p>Expires in ${CODE_TTL_MINUTES} minutes. Do not share this code.</p></div>`});return true;}
  catch{this.log.warn('Verification email could not be sent. Check SMTP configuration.');await this.db.query('UPDATE account_tokens SET used_at=now() WHERE id=$1 AND used_at IS NULL',[id]);return false;}
 }
 async verifyCode(email:string,code:string):Promise<{ok:true}>{
  const secret=process.env.JWT_SECRET;if(!secret)throw new ServiceUnavailableException('Verification unavailable');
  const verified=await this.db.transaction(async m=>{
   const [u]=await m.query('SELECT id FROM users WHERE email=$1 AND is_active AND email_verified_at IS NULL FOR UPDATE',[email.trim().toLowerCase()]);if(!u)return false;
   const [t]=await m.query("SELECT id,token_hash,attempts FROM account_tokens WHERE user_id=$1 AND kind='VERIFY' AND used_at IS NULL AND expires_at>now() ORDER BY created_at DESC LIMIT 1 FOR UPDATE",[u.id]);if(!t||t.attempts>=MAX_CODE_ATTEMPTS)return false;
   if(!codeMatches(secret,t.id,code,t.token_hash)){await m.query('UPDATE account_tokens SET attempts=attempts+1,used_at=CASE WHEN attempts+1 >= $2 THEN now() ELSE used_at END WHERE id=$1',[t.id,MAX_CODE_ATTEMPTS]);return false;}
   await m.query('UPDATE users SET email_verified_at=now() WHERE id=$1',[u.id]);await m.query("UPDATE account_tokens SET used_at=now() WHERE user_id=$1 AND kind='VERIFY' AND used_at IS NULL",[u.id]);return true;
  });
  if(!verified)throw new BadRequestException('Invalid or expired code. Request a new code if needed.');return {ok:true};
 }
 async request(email:string,kind:'RESET'):Promise<{ok:true}>{
  const host=process.env.SMTP_HOST,from=process.env.SMTP_FROM;
  if(!host||!from)throw new ServiceUnavailableException('Email delivery is not configured. Contact the administrator.');
  const token=randomBytes(32).toString('hex');
  const user=await this.db.transaction(async m=>{
   const [u]=await m.query('SELECT id,email,email_verified_at FROM users WHERE email=$1 AND is_active FOR UPDATE',[email.trim().toLowerCase()]);
   if(!u)return null;
   const [recent]=await m.query("SELECT id FROM account_tokens WHERE user_id=$1 AND kind=$2 AND created_at>now()-interval '60 seconds'",[u.id,kind]);if(recent)return null;
   await m.query('UPDATE account_tokens SET used_at=now() WHERE user_id=$1 AND kind=$2 AND used_at IS NULL',[u.id,kind]);
   await m.query("INSERT INTO account_tokens(user_id,kind,token_hash,expires_at) VALUES($1,$2,$3,now()+($4::int * interval '1 minute'))",[u.id,kind,digest(token),30]);return u;
  });
  if(user){try{
   const port=Number(process.env.SMTP_PORT||587);const transport=nodemailer.createTransport({host,port,secure:port===465,requireTLS:port!==465,connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000,...(process.env.SMTP_USER?{auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD||''}}:{})});
   const url=new URL('/reset-password',process.env.FRONTEND_URL||'http://localhost:5173');url.hash=token;
   await transport.sendMail({from,to:user.email,subject:'CommerceIQ password recovery',text:`Use this one-time link: ${url.toString()}\nIf you did not request this, ignore this email.`});
  }catch{this.log.warn('Account email delivery failed; check SMTP configuration.');}}
  return {ok:true as const};
 }
 async consume(token:string,kind:'RESET',password?:string):Promise<{ok:true}>{
  if(kind==='RESET'&&(!password||Buffer.byteLength(password)<8||Buffer.byteLength(password)>72))throw new BadRequestException('Password must be 8–72 UTF-8 bytes');
  const hash=kind==='RESET'?await bcrypt.hash(password!,12):null;
  return this.db.transaction(async m=>{
   const [candidate]=await m.query('SELECT user_id FROM account_tokens WHERE token_hash=$1 AND kind=$2',[digest(token),kind]);if(!candidate)throw new BadRequestException('Invalid or expired link');
   const [u]=await m.query('SELECT id FROM users WHERE id=$1 AND is_active FOR UPDATE',[candidate.user_id]);if(!u)throw new BadRequestException('Invalid or expired link');
   const [t]=await m.query('SELECT id FROM account_tokens WHERE token_hash=$1 AND kind=$2 AND used_at IS NULL AND expires_at>now() FOR UPDATE',[digest(token),kind]);if(!t)throw new BadRequestException('Invalid or expired link');
   await m.query('UPDATE users SET password_hash=$2, token_version=token_version+1 WHERE id=$1',[u.id,hash]);
   await m.query('UPDATE account_tokens SET used_at=now() WHERE user_id=$1 AND kind=$2 AND used_at IS NULL',[u.id,kind]);return {ok:true as const};
  });
 }
}
