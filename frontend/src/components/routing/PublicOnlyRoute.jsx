import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { roleHome } from '../../lib/roles';
import { FullScreenLoader } from '../ui/ui';

export default function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (user) return <Navigate to={roleHome(user.role)} replace />;
  return <Outlet />;
}
