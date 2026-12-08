import {Server} from 'node:http';
import {WebSocket,WebSocketServer} from 'ws';
import {JwtService} from '@nestjs/jwt';
import {AuthService} from '../auth/auth.service';
import {isUUID} from 'class-validator';
const sessions=new Map<WebSocket,{id:string;expires:number;version:number;auth:AuthService}>();
// Only send invalidation signals; all actual chat data is fetched through authorized REST endpoints.
export function chatChanged(ids:string[]){for(const [ws,s] of sessions){if(!ids.includes(s.id))continue;void s.auth.getActiveUser(s.id,s.version).then(()=>{if(ws.readyState===WebSocket.OPEN&&s.expires>Date.now())ws.send(JSON.stringify({type:'chat-changed'}));else ws.close();}).catch(()=>ws.close());}}
export function attachChat(server:Server,jwt:JwtService,auth:AuthService,origin:string){
 const wss=new WebSocketServer({noServer:true,maxPayload:4096});
 server.on('upgrade',(req,socket,head)=>{if(req.url!=='/api/chat-live'||req.headers.origin!==origin||wss.clients.size>=200){socket.destroy();return;}wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));});
 wss.on('connection',ws=>{let attempted=false;let alive=true;const timer=setTimeout(()=>{if(!sessions.has(ws))ws.close(1008,'Authentication required');},5000);const heartbeat=setInterval(()=>{const s=sessions.get(ws);if(!alive||!s||s.expires<=Date.now()){ws.terminate();return;}alive=false;ws.ping();},30000);ws.on('pong',()=>{alive=true;});ws.on('error',()=>ws.terminate());ws.on('close',()=>{clearTimeout(timer);clearInterval(heartbeat);sessions.delete(ws);});ws.on('message',async raw=>{if(attempted){ws.close(1008);return;}attempted=true;try{const msg=JSON.parse(raw.toString());if(typeof msg.token!=='string')throw Error();const p=await jwt.verifyAsync<{sub:string;exp:number;ver?:number}>(msg.token,{algorithms:['HS256'],issuer:'commerceiq',audience:'commerceiq-web'});if(!isUUID(p.sub)||!Number.isFinite(p.exp))throw Error();const user=await auth.getActiveUser(p.sub,p.ver??0);if(!['SUPPLIER','BUSINESS_OWNER','STORE_MANAGER'].includes(user.role)||ws.readyState!==WebSocket.OPEN)throw Error();sessions.set(ws,{id:user.id,expires:p.exp*1000,version:p.ver??0,auth});clearTimeout(timer);ws.send(JSON.stringify({type:'ready'}));}catch{ws.close(1008,'Unauthorized');}});});
}
