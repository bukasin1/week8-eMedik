import { Navigate, Outlet, useLocation } from 'react-router';
import type { Role } from '@emedik/shared';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { useSession } from './api';

export function RequireAuth({ role }: { role?: Role }) {
  const { data: user, isPending, isError, refetch } = useSession();
  const location = useLocation();
  if (isPending) return <LoadingState />;
  if (isError)
    return <ErrorState message="Could not reach the server." onRetry={() => refetch()} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) return <Navigate to="/app" replace />;
  return <Outlet />;
}

export function RedirectIfAuthenticated() {
  const { data: user, isPending } = useSession();
  if (isPending) return <LoadingState />;
  if (user) return <Navigate to="/app" replace />;
  return <Outlet />;
}
