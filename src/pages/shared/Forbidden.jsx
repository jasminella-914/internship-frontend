import { Link } from 'react-router-dom';
import { useAuth } from '../../context/hooks';
import { ROLE_HOME } from '../../config/navigation';

// Shown when a role opens a route it is not allowed to use
// (e.g., OVCSAS trying to open DTR or grade pages — Acceptance Criteria 2.0 #5).
export default function Forbidden() {
  const { user } = useAuth();
  return (
    <div className="center-page">
      <div className="card narrow">
        <h1>403 – Access denied</h1>
        <p className="muted">Your role is not allowed to open this page.</p>
        <Link className="btn" to={user ? ROLE_HOME[user.role_id] : '/login'}>Go to my dashboard</Link>
      </div>
    </div>
  );
}
