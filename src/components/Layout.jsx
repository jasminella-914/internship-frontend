import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LuMenu, LuLogOut, LuUser, LuBell, LuChevronDown, LuRotateCcw } from 'react-icons/lu';
import { useAuth, useData, useToast } from '../context/hooks';
import { NAV } from '../config/navigation';
import { fullName } from '../utils/helpers';
import ErrorBoundary from './ErrorBoundary';

const COLLAPSE_KEY = 'imms-sidebar-collapsed';

// Top bar + sidebar shell (matches the SRS prototype: dark top bar, left menu).
export default function Layout() {
  const { user, logout } = useAuth();
  const { db, reset } = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false); // phone/tablet: slide-out drawer
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  }); // desktop: icon-only sidebar
  const [menu, setMenu] = useState(null); // 'notifications' | 'user' | null
  const role = db.roles.find((r) => r.role_id === user.role_id);
  const items = NAV[user.role_id] || [];

  // Desktop (1024px+): collapse to icons. Smaller screens: open/close the drawer.
  function toggleMenu() {
    if (window.matchMedia('(min-width: 1024px)').matches) {
      const next = !collapsed;
      setCollapsed(next);
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
      } catch {
        // Storage unavailable: the choice just won't be remembered.
      }
    } else {
      setOpen((o) => !o);
    }
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  function handleReset() {
    setMenu(null);
    if (window.confirm('Reset all demo data to the original sample records?')) {
      reset();
      toast.show('Demo data has been reset.');
    }
  }

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <header className="topbar">
        <button
          type="button"
          className="icon-btn topbar-menu"
          onClick={toggleMenu}
          aria-label="Toggle menu"
          aria-controls="app-sidebar"
          aria-expanded={open || !collapsed}
          title="Menu"
        >
          <LuMenu size={22} />
        </button>
        <div className="brand">
          <img className="brand-logo" src="/msun-logo.png" alt="" />
          <div>
            <strong>MSUN Internship Portal</strong>
            <small>Mindanao State University at Naawan</small>
          </div>
        </div>
        <div className="topbar-right">
          <button
            type="button" className="icon-btn topbar-icon" aria-label="Notifications"
            aria-expanded={menu === 'notifications'} onClick={() => setMenu(menu === 'notifications' ? null : 'notifications')}
          >
            <LuBell size={20} />
          </button>
          <span className="topbar-divider" aria-hidden="true" />
          <button
            type="button" className="topbar-user" aria-haspopup="menu"
            aria-expanded={menu === 'user'} onClick={() => setMenu(menu === 'user' ? null : 'user')}
          >
            <LuUser aria-hidden="true" size={20} />
            <span className="topbar-user-text">{fullName(user)}</span>
            <LuChevronDown aria-hidden="true" size={18} />
          </button>

          {menu && <div className="menu-backdrop" onClick={() => setMenu(null)} />}
          {menu === 'notifications' && (
            <div className="topbar-menu-panel" role="dialog" aria-label="Notifications">
              <strong>Notifications</strong>
              <p className="muted small">You&apos;re all caught up. Items that need your action are listed on your dashboard.</p>
            </div>
          )}
          {menu === 'user' && (
            <div className="topbar-menu-panel" role="menu">
              <div className="menu-user">
                <strong>{fullName(user)}</strong>
                <span className="muted small">{role?.role_name} • {user.email}</span>
              </div>
              <button type="button" role="menuitem" className="menu-item" onClick={handleReset}>
                <LuRotateCcw aria-hidden="true" /> Reset demo data
              </button>
              <button type="button" role="menuitem" className="menu-item" onClick={handleLogout}>
                <LuLogOut aria-hidden="true" /> Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <aside id="app-sidebar" className={`sidebar ${open ? 'open' : ''}`}>
        <nav>
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className="nav-link" title={label} onClick={() => setOpen(false)}>
              <Icon aria-hidden="true" size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <button type="button" className="link-btn" onClick={handleReset}>Reset demo data</button>
          <button type="button" className="nav-link logout" title="Logout" onClick={handleLogout}>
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