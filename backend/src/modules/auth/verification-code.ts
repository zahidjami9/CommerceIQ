import {createHmac,randomInt,timingSafeEqual} from 'node:crypto';
export const CODE_TTL_MINUTES=10;
export const MAX_CODE_ATTEMPTS=5;
export function newCode(){return String(randomInt(0,1000000)).padStart(6,'0');}
export function codeDigest(secret:string,id:string,code:string){return createHmac('sha256',secret).update(`commerceiq:verify:${id}:${code}`).digest('hex');}
export function codeMatches(secret:string,id:string,code:string,hash:string){const a=Buffer.from(codeDigest(secret,id,code),'hex'),b=Buffer.from(hash,'hex');return a.length===b.length&&timingSafeEqual(a,b);}
