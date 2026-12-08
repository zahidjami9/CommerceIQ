import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { authApi } from '../api/auth.api';
import { apiError } from '../utils/api-error';
import { useAuth } from '../hooks/useAuth';
import AuthFrame from '../components/common/AuthFrame';
import PasswordInput from '../components/common/PasswordInput';
export default function Register() {
  const [fullName, setFullName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState('');
  const [accountType,setAccountType]=useState('owner'); const joining=accountType==='team'; const [businessName,setBusinessName]=useState(''); const [inviteCode,setInviteCode]=useState('');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const { user } = useAuth(); const navigate = useNavigate();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return; setError('');
    if (fullName.trim().length < 2) return setError('Please enter your full name.');
    if (password !== confirm) return setError('Passwords do not match.');
    if (new TextEncoder().encode(password).length > 72) return setError('Password must be at most 72 UTF-8 bytes.');
    setBusy(true);
    try { const result=await authApi.register({ fullName: fullName.trim(), email: email.trim(), password, ...(joining?{inviteCode:inviteCode.trim()}:{businessName:businessName.trim(),accountType:accountType==='supplier'?'supplier':'owner'}) }); navigate('/verify-email', { replace: true, state: { email:result.email, emailSent:result.emailSent } }); }
    catch (err) { setError(apiError(err)); } finally { setBusy(false); }
  }
  if (user) return <Navigate to="/dashboard" replace />;
  return <AuthFrame title="Create your account" subtitle="Create a business workspace, supplier storefront or join your team.">
    <form className="auth-form" onSubmit={submit}>
      <label>Account type<select value={accountType} onChange={e=>setAccountType(e.target.value)} ><option value="owner">Business owner — create workspace</option><option value="supplier">Supplier — wholesale storefront</option><option value="team">Team member — invitation required</option></select></label>
      {joining?<label>Invitation code<input required pattern="[a-f0-9]{64}" value={inviteCode} onChange={e=>setInviteCode(e.target.value)} placeholder="Paste the code from your owner" /></label>:<label>Business name<input required minLength={2} maxLength={150} value={businessName} onChange={e=>setBusinessName(e.target.value)} placeholder="Your company name" /></label>}

      <label>Full name<input autoComplete="name" required minLength={2} maxLength={150} value={fullName} onChange={e => setFullName(e.target.value)} /></label>
      <label>Email address<input type="email" autoComplete="username" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>Password<PasswordInput autoComplete="new-password" required minLength={8} maxLength={72} value={password} onChange={e => setPassword(e.target.value)} /><small>At least 8 characters.</small></label>
      <label>Confirm password<PasswordInput autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)} /></label>
      {error && <p className="error-box" role="alert">{error}</p>}
      <button className="primary-btn" disabled={busy}>{busy ? 'Creating account…' : 'Create account & verify email →'}</button>
    </form><p className="muted auth-link">Already registered? <Link to="/login">Sign in</Link></p>
  </AuthFrame>;
}
