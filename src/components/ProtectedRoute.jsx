import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/hooks';
import Layout from './Layout';
import Forbidden from '../pages/shared/Forbidden';

// RBAC guard (FR-1.01, NFR-SEC-02 on the frontend side).
// Not logged in -> /login. Wrong role -> 403 page.
// The real security check must ALSO happen in the backend API.
export default function ProtectedRoute({ role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role_id !== role) return <Forbidden />;
  return <Layout />;
}
