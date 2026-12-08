import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../api/auth.api';
import { apiError } from '../utils/api-error';
export default function AdminCheck() {
  const { accessToken, signOut } = useAuth(); const [status, setStatus] = useState(''); const [failed, setFailed] = useState(false);
  async function verify() {
    if (!accessToken) return;
    try { setStatus((await authApi.adminCheck(accessToken)).message); setFailed(false); }
    catch (err) { if (axios.isAxiosError(err) && err.response?.status === 401) { signOut(); return; } setStatus(apiError(err)); setFailed(true); }
  }
  return <main className="workspace"><section className="workspace-body"><Link to="/dashboard">← Dashboard</Link><h1>Administrator check</h1><p className="muted">This screen and its API require the Super Admin role.</p><button className="primary-btn" onClick={verify}>Test access</button>{status && <p role="status" className={failed ? 'error-box' : 'success-box'}>{status}</p>}</section></main>;
}
