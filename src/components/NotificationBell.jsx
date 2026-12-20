import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LuBell, LuCircleAlert, LuCircleCheck, LuInfo, LuTriangleAlert } from 'react-icons/lu';
import { useAuth, useData } from '../context/hooks';
import { notificationsFor } from '../utils/shell';
import { formatDate } from '../utils/helpers';

const ICONS = { info: LuInfo, success: LuCircleCheck, warning: LuTriangleAlert, danger: LuCircleAlert };

// "Read" is remembered per user in the browser.
function readKey(user) {
  return `imms-read-notifications-${user.user_id}`;
}
function loadRead(user) {
  try {
    return new Set(JSON.parse(localStorage.getItem(readKey(user)) || '[]'));
  } catch {
    return new Set();
  }
}

// Bell in the top bar: unread count, list of notifications, "Mark all as read" (FR-2.16).
// open / onToggle come from Layout, so only one top-bar menu is open at a time.
export default function NotificationBell({ open, onToggle, onClose }) {
  const { user } = useAuth();
  const { db } = useData();
  const navigate = useNavigate();
  const [read, setRead] = useState(() => loadRead(user));
  const items = useMemo(() => notificationsFor(db, user), [db, user]);
  const unread = items.filter((n) => !read.has(n.id)).length;

  function save(next) {
    setRead(next);
    try {
      localStorage.setItem(readKey(user), JSON.stringify([...next]));
    } catch {
      // Storage unavailable: read marks last until the page is refreshed.
    }
  }

  function openItem(n) {
    save(new Set(read).add(n.id));
    onClose();
    navigate(n.link);
  }

  return (
    <>
      <button
        type="button"
        className="icon-btn topbar-icon"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
        onClick={onToggle}
      >
        <LuBell size={20} />
        {unread > 0 && <span className="notif-count">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="topbar-menu-panel notif-panel" role="dialog" aria-label="Notifications">
          <div className="notif-head">
            <div>
              <strong>Notifications</strong>
              <span>{unread ? `${unread} unread` : 'You are all caught up'}</span>
            </div>
            {unread > 0 && (
              <button type="button" className="link-btn small" onClick={() => save(new Set(items.map((n) => n.id)))}>
                Mark all as read
              </button>
            )}
          </div>
          <div className="notif-list">
            {items.length === 0 && <p className="muted small center" style={{ padding: '1.5rem' }}>No notifications yet.</p>}
            {items.map((n) => {
              const Icon = ICONS[n.tone] ?? LuInfo;
              const isUnread = !read.has(n.id);
              return (
                <button key={n.id} type="button" className={`notif-item ${isUnread ? 'unread' : ''}`} onClick={() => openItem(n)}>
                  <span className={`notif-icon ${n.tone}`}><Icon size={16} aria-hidden="true" /></span>
                  <span className="notif-body">
                    <span className="notif-title">
                      <strong>{n.title}</strong>
                      {n.at && <time>{formatDate(n.at)}</time>}
                    </span>
                    <span>{n.message}</span>
                  </span>
                  {isUnread && <span className="notif-dot" aria-label="Unread" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
