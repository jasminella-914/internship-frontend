import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LuMenu, LuLogOut, LuUser } from 'react-icons/lu';
import { useAuth, useData, useToast } from '../context/hooks';
import { NAV } from '../config/navigation';
import { fullName } from '../utils/helpers';
import ErrorBoundary from './ErrorBoundary';

// Top bar + sidebar shell (matches the SRS prototype: dark top bar, left menu).
export default function Layout() {
  const { user, logout } = useAuth();
  const { db, reset } = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const role = db.roles.find((r) => r.role_id === user.role_id);
  const items = NAV[user.role_id] || [];

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  function handleReset() {
    if (window.confirm('Reset all demo data to the original sample records?')) {
      reset();
      toast.show('Demo data has been reset.');
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button type="button" className="icon-btn topbar-menu" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
          <LuMenu size={22} />
        </button>
        <div className="brand">
          <img className="brand-logo" src="/msun-logo.png" alt="" />
          <div>
            <strong>MSUN Internship Portal</strong>
            <small>Mindanao State University at Naawan</small>
          </div>
        </div>
        <div className="topbar-user">
          <LuUser aria-hidden="true" />
          <div className="topbar-user-text">
            <span>{fullName(user)}</span>
            <small>{role?.role_name}</small>
          </div>
        </div>
      </header>

      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <nav>
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className="nav-link" onClick={() => setOpen(false)}>
              <Icon aria-hidden="true" size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <button type="button" className="link-btn" onClick={handleReset}>Reset demo data</button>
          <button type="button" className="nav-link logout" onClick={handleLogout}>
            <LuLogOut aria-hidden="true" size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}

      <main className="content">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
}
