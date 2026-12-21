import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LuChevronDown, LuLogOut, LuMenu, LuRotateCcw, LuUser } from 'react-icons/lu';
import { useAuth, useData, useToast } from '../context/hooks';
import { NAV, NAV_LABEL, ROLE_HOME } from '../config/navigation';
import { CURRENT_SCHOOL_YEAR } from '../data/mockData';
import { getProgram } from '../utils/selectors';
import { navCounts } from '../utils/shell';
import { fullName } from '../utils/helpers';
import ErrorBoundary from './ErrorBoundary';
import NotificationBell from './NotificationBell';

const COLLAPSE_KEY = 'imms-sidebar-collapsed';

function initials(user) {
  return `${user.first_name?.[0] ?? ''}${user.last_name?.[0] ?? ''}`.toUpperCase();
}

// App frame of the revised design: navy top bar, white sidebar, page,
// and a bottom bar on phones. Signed-in pages render inside <Outlet />.
export default function Layout() {
  const { user, logout } = useAuth();
  const { db, reset } = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false); // phone: slide-in drawer
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  }); // tablet and desktop: sidebar hidden
  const [menu, setMenu] = useState(null); // 'notifications' | 'user' | null

  const role = db.roles.find((r) => r.role_id === user.role_id);
  const program = getProgram(db, user.program_id);
  const items = NAV[user.role_id] || [];
  const mobileItems = items.filter((i) => i.mobile).slice(0, 4);
  const counts = useMemo(() => navCounts(db, user), [db, user]);

  // 768px and wider: hide or show the sidebar. Phones: open or close the drawer.
  function toggleMenu() {
    if (window.matchMedia('(min-width: 768px)').matches) {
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
    setMenu(null);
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

  function openSettings() {
    setMenu(null);
    navigate(`${ROLE_HOME[user.role_id]}/settings`);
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
        >
          <LuMenu size={20} />
        </button>
        <Link to={ROLE_HOME[user.role_id]} className="brand">
          <img className="brand-logo" src="/msun-logo.png" alt="" />
          <div>
            <strong>MSUN Internship Monitoring and Management System</strong>
            <small>{role?.role_name} Workspace • Mindanao State University at Naawan</small>
          </div>
        </Link>

        <div className="topbar-right">
          <NotificationBell
            open={menu === 'notifications'}
            onToggle={() => setMenu(menu === 'notifications' ? null : 'notifications')}
            onClose={() => setMenu(null)}
          />
          <button
            type="button"
            className="topbar-user"
            aria-haspopup="menu"
            aria-expanded={menu === 'user'}
            aria-label="Profile menu"
            onClick={() => setMenu(menu === 'user' ? null : 'user')}
          >
            <span className="avatar" aria-hidden="true">{initials(user)}</span>
            <span className="topbar-user-text">
              <strong>{fullName(user)}</strong>
              <small>{role?.role_name}</small>
            </span>
            <LuChevronDown className="topbar-chevron" aria-hidden="true" size={14} />
          </button>

          {menu && <div className="menu-backdrop" onClick={() => setMenu(null)} />}
          {menu === 'user' && (
            <div className="topbar-menu-panel profile-panel" role="menu">
              <div className="profile-head">
                <span className="avatar avatar-lg" aria-hidden="true">{initials(user)}</span>
                <div>
                  <strong>{fullName(user)}</strong>
                  <span>{role?.role_name}{program ? ` • ${program.program_name}` : ''}</span>
                  <span>{user.email}</span>
                </div>
              </div>
              <div className="profile-actions">
                <button type="button" role="menuitem" className="menu-item" onClick={openSettings}>
                  <LuUser aria-hidden="true" /> My Profile & Settings
                </button>
                <button type="button" role="menuitem" className="menu-item" onClick={handleReset}>
                  <LuRotateCcw aria-hidden="true" /> Reset demo data
                </button>
                <button type="button" role="menuitem" className="menu-item danger" onClick={handleLogout}>
                  <LuLogOut aria-hidden="true" /> Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <aside id="app-sidebar" className={`sidebar ${open ? 'open' : ''}`} aria-label="Main menu">
        <div>
          <p className="sidebar-label">{NAV_LABEL[user.role_id]}</p>
          <nav>
            {items.map(({ to, label, icon: Icon, end, badge }) => (
              <NavLink key={to} to={to} end={end} className="nav-link" onClick={() => setOpen(false)}>
                <span className="nav-main">
                  <Icon aria-hidden="true" size={16} />
                  <span>{label}</span>
                </span>
                {badge && counts[badge] > 0 && <span className="nav-count">{counts[badge]}</span>}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="sidebar-foot">
          <div className="sidebar-info">
            <strong>{program ? program.program_name : 'Mindanao State University at Naawan'}</strong>
            <span>Student Internship Program • A.Y. {CURRENT_SCHOOL_YEAR.replace('-', '–')}</span>
            <br />
            <button type="button" className="link-btn" onClick={handleReset}>Reset demo data</button>
          </div>
        </div>
      </aside>
      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}

      <div className="main-area">
        {/* key: replays the fade-in each time the page changes */}
        <main className="content" key={pathname}>
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Bottom navigation">
        {mobileItems.map(({ to, mobile, icon: Icon, end, badge }) => (
          <NavLink key={to} to={to} end={end}>
            <Icon aria-hidden="true" size={20} />
            <span>{mobile}</span>
            {badge && counts[badge] > 0 && <span className="nav-count">{counts[badge]}</span>}
          </NavLink>
        ))}
        <button type="button" onClick={() => setOpen(true)}>
          <LuMenu aria-hidden="true" size={20} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
