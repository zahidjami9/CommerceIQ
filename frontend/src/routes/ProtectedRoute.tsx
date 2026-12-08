import '../styles/final-enhancements.css';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import NotificationBell from '../components/common/NotificationBell';
export default function ProtectedRoute() {
  const { accessToken, user } = useAuth();
  return accessToken && user ? <><Outlet /><NotificationBell key={user.id} token={accessToken} /></> : <Navigate to="/login" replace />;
}
