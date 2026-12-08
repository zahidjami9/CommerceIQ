import axios from 'axios';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { authApi } from '../api/auth.api';
import { useAuth } from '../hooks/useAuth';
import { apiError } from '../utils/api-error';
import AuthFrame from '../components/common/AuthFrame';
import PasswordInput from '../components/common/PasswordInput';
export default function Login() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const { user, signIn } = useAuth(); const navigate = useNavigate(); const location = useLocation();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return; setBusy(true); setError('');
    try { signIn(await authApi.login({ email: email.trim(), password })); navigate('/dashboard', { replace: true }); }
    catch (err) { if(axios.isAxiosError(err)&&err.response?.data?.code==='EMAIL_VERIFICATION_REQUIRED'){navigate('/verify-email',{state:{email:email.trim(),needsResend:true}});}else setError(apiError(err)); } finally { setBusy(false); }
  }
  if (user) return <Navigate to="/dashboard" replace />;
  return <AuthFrame title="Welcome back" subtitle="Sign in to your CommerceIQ account.">
    {location.state?.verified && <p className="success-box" role="status">Email verified. Your account is ready. Sign in below.</p>}
    <form className="auth-form" onSubmit={submit}>
      <label>Email address<input type="email" autoComplete="username" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
      <label>Password<PasswordInput autoComplete="current-password" required maxLength={72} value={password} onChange={e => setPassword(e.target.value)} /></label>
      {error && <p className="error-box" role="alert">{error}</p>}
      <button className="primary-btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in →'}</button>
    </form><p className="muted auth-link"><Link to="/forgot-password">Forgot password?</Link></p><p className="muted auth-link">New here? <Link to="/register">Create an account</Link></p>
  </AuthFrame>;
}
