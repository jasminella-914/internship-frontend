import { useState } from 'react';
import { useAuth, useData, useToast } from '../../context/hooks';
import { NAV_LABEL } from '../../config/navigation';
import { fullName } from '../../utils/helpers';
import { Card, Field, PageHeader } from '../../components/ui';

// Profile and password for staff accounts (Coordinator, and later the other offices).
export default function AccountSettings() {
  const { user } = useAuth();
  const { db, update, audit } = useData();
  const toast = useToast();
  const me = db.users.find((u) => u.user_id === user.user_id) || user;
  const program = db.programs.find((p) => p.program_id === me.program_id);
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});

  function savePassword(e) {
    e.preventDefault();
    const errs = {};
    // MOCK check. The real API verifies the hashed password (FR-1.01).
    if (pw.current !== me.password) errs.current = 'Current password is incorrect.';
    if (pw.next.length < 8) errs.next = 'Use at least 8 characters.';
    else if (pw.next !== pw.confirm) errs.confirm = 'Passwords do not match.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    update('users', me.user_id, { password: pw.next });
    audit(me.user_id, 'Changed password', 'Users', me.user_id);
    setPw({ current: '', next: '', confirm: '' });
    toast.show('Password changed.');
  }

  return (
    <div className="stack">
      <PageHeader title="Account Settings" subtitle="Your profile and password." />
      <Card>
        <div className="welcome-who">
          <span className="avatar avatar-xl" aria-hidden="true">{`${me.first_name[0]}${me.last_name[0]}`}</span>
          <div>
            <h2>{fullName(me)}</h2>
            <p className="small muted">{NAV_LABEL[me.role_id]}{program ? ` • ${program.program_name}` : ''} • {me.email}</p>
          </div>
        </div>
        <p className="small muted">To change your name or email, contact the OVCAA (they manage staff accounts).</p>
      </Card>
      <Card title="Change password">
        <form onSubmit={savePassword} noValidate>
          <div className="form-grid">
            <Field label="Current password" required error={errors.current}><input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
            <Field label="New password" required error={errors.next}><input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
            <Field label="Confirm new password" required error={errors.confirm}><input type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
          </div>
          <button type="submit" className="btn">Change password</button>
        </form>
      </Card>
    </div>
  );
}
