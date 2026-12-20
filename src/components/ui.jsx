import { useEffect } from 'react';
import { LuInbox, LuX, LuTriangleAlert } from 'react-icons/lu';

// Reusable UI building blocks used by every page.

const STATUS_TONE = {
  Verified: 'success', Approved: 'success', Executed: 'success', Active: 'success', Issued: 'success',
  Cleared: 'success', Ongoing: 'navy', Completed: 'neutral', Released: 'success', Submitted: 'navy',
  Pending: 'warning', Routing: 'warning', Drafted: 'neutral', Computed: 'info', Requested: 'warning',
  Returned: 'danger', Expired: 'danger', Inactive: 'neutral', Terminated: 'danger', 'Not issued': 'neutral',
  Draft: 'neutral', Certified: 'info', Signed: 'info', Disabled: 'danger', 'Not activated': 'warning',
  Graded: 'navy', Corrected: 'info', Late: 'warning', 'Past due': 'danger', Flagged: 'danger', Expiring: 'warning',
};

export function StatusBadge({ status, tone }) {
  return <span className={`badge badge-${tone || STATUS_TONE[status] || 'neutral'}`}>{status}</span>;
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function Card({ title, actions, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="card-head">
          {title && <h2>{title}</h2>}
          {actions && <div className="card-actions">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({ label, value, tone }) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>
      <strong className={`stat-value ${tone ? `text-${tone}` : ''}`}>{value}</strong>
    </div>
  );
}

export function EmptyState({ message = 'No records found.' }) {
  return (
    <div className="empty-state">
      <LuInbox aria-hidden="true" size={28} />
      <p>{message}</p>
    </div>
  );
}

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="loading" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function Alert({ tone = 'warning', children }) {
  return (
    <div className={`alert alert-${tone}`} role="alert">
      <LuTriangleAlert aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function ProgressBar({ value, max }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="progress" aria-label={`${pct}%`}>
      <div className="progress-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Modal({ title, onClose, children, footer, wide = false }) {
  // Close with the Escape key.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><LuX /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, error, required, children, hint }) {
  return (
    <label className="field">
      <span className="field-label">{label}{required && <span className="req"> *</span>}</span>
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

// Responsive table: on phones each row becomes a card (see index.css).
// columns: [{ key, label, render?(row) }]
export function DataTable({ columns, rows, rowKey, empty }) {
  if (!rows.length) return <EmptyState message={empty} />;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={typeof rowKey === 'function' ? rowKey(row) : row[rowKey]}>
              {columns.map((c) => (
                <td key={c.key} data-label={c.label}>{c.render ? c.render(row) : row[c.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
