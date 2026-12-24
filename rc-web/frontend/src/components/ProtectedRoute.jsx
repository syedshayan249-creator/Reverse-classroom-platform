import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Loading from './Loading.jsx';

// Keeps visitors out of pages they should not see.
//   <ProtectedRoute>                 -> any logged-in user
//   <ProtectedRoute role="TEACHER">  -> teachers only
export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/materials" replace />;
  return children || <Outlet />;
}
