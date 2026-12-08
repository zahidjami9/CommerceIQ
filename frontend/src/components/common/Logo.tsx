export default function Logo({compact=false}:{compact?:boolean}) {
  return <div className="brand-lockup"><img src="/commerceiq.svg" alt="" width="42" height="42"/>{!compact && <span>Commerce<span className="brand-iq">IQ</span><small>INTELLIGENT COMMERCE</small></span>}</div>;
}
