import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import '../../styles/notification-bell.css';
interface Notice { id:string; title:string; message:string; readAt:string|null; }
export default function NotificationBell({token}:{token:string}) {
  const [unread,setUnread]=useState(0),[latest,setLatest]=useState<Notice|null>(null),[unavailable,setUnavailable]=useState(false);
  const seen=useRef<Set<string>|null>(null);
  useEffect(()=>{
    const controller=new AbortController(); let loading=false;
    const load=async()=>{
      if(loading||controller.signal.aborted)return;
      loading=true;
      try{
        const {data}=await api.get<Notice[]>('/notifications',{headers:{Authorization:`Bearer ${token}`},signal:controller.signal});
        if(controller.signal.aborted)return;
        const pending=data.filter(n=>!n.readAt);setUnread(pending.length);setUnavailable(false);
        const added=seen.current?pending.find(n=>!seen.current!.has(n.id)):pending[0];if(added)setLatest(added);
        seen.current=new Set(data.map(n=>n.id));
        if(!pending.length)setLatest(null);
      }catch{if(!controller.signal.aborted)setUnavailable(true);}
      finally{loading=false;}
    };
    void load(); const timer=window.setInterval(()=>void load(),5000);const focus=()=>void load();
    window.addEventListener('focus',focus);
    return()=>{controller.abort();window.clearInterval(timer);window.removeEventListener('focus',focus);};
  },[token]);
  useEffect(()=>{if(!latest)return;const timer=window.setTimeout(()=>setLatest(null),9000);return()=>window.clearTimeout(timer)},[latest]);
  return <div className="cq-notification-dock">
    {latest&&<div className="cq-notification-toast" role="status"><div><strong>{latest.title}</strong><p>{latest.message}</p><Link to="/tools" onClick={()=>setLatest(null)}>Open notifications →</Link></div><button type="button" aria-label="Dismiss notification preview" onClick={()=>setLatest(null)}>×</button></div>}
    <Link to="/tools" className="cq-notification-bell" title={unavailable?'Notifications unavailable — open inbox to retry':'Open notifications'} aria-label={unavailable?'Notifications unavailable':`Notifications, ${unread} unread`} onClick={()=>setLatest(null)}>
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span>Notifications</span>{unavailable?<b>!</b>:unread>0?<b>{unread>99?'99+':unread}</b>:null}
    </Link>
  </div>;
}
