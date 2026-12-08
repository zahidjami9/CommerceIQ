import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { RoleName } from '../types/auth';
export default function RoleRoute({ roles }: { roles: RoleName[] }) {
  const { user } = useAuth();
  return user && roles.includes(user.role) ? <Outlet /> : <Navigate to="/dashboard" replace />;
}
