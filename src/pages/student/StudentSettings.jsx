import { useState } from 'react';
import { LuShieldCheck } from 'react-icons/lu';
import { useAuth, useData, useToast } from '../../context/hooks';
import { fullName } from '../../utils/helpers';
import { Card, Field, PageHeader } from '../../components/ui';

const MOBILE = /^09\d{9}$/;

// Student account settings (revised design): contact, emergency contact, password, privacy.
export default function StudentSettings() {
  const { user } = useAuth();
  const { db, update, audit } = useData();
  const toast = useToast();
  const student = db.students.find((s) => s.student_id === user.user_id);
  const program = db.programs.find((p) => p.program_id === student.program_id);
  const [form, setForm] = useState({
    contact_no: student.contact_no || '',
    emergency_contact_name: student.emergency_contact_name || '',
    emergency_contact_no: student.emergency_contact_no || '',
  });
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function saveProfile(e) {
    e.preventDefault();
    const errs = {};
    if (!MOBILE.test(form.contact_no)) errs.contact_no = 'Use the 11-digit mobile format, e.g. 09171234567.';
    if (!form.emergency_contact_name.trim()) errs.emergency_contact_name = 'Required.';
    if (!MOBILE.test(form.emergency_contact_no)) errs.emergency_contact_no = 'Use the 11-digit mobile format.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    update('students', student.student_id, form);
    audit(user.user_id, 'Updated contact details', 'Students', student.student_id);
    toast.show('Contact details saved.');
  }

  function savePassword(e) {
    e.preventDefault();
    const errs = {};
    // MOCK check. The real API verifies the hashed password (FR-1.01).
    if (pw.current !== user.password) errs.current = 'Current password is incorrect.';
    if (pw.next.length < 8) errs.next = 'Use at least 8 characters.';
    else if (pw.next !== pw.confirm) errs.confirm = 'Passwords do not match.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    update('users', user.user_id, { password: pw.next });
    audit(user.user_id, 'Changed password', 'Users', user.user_id);
    setPw({ current: '', next: '', confirm: '' });
    toast.show('Password changed.');
  }

  return (
    <div className="stack">
      <PageHeader title="Account Settings" subtitle="Manage your contact details, emergency contact, and password." />

      <Card>
        <div className="welcome-who">
          <span className="avatar avatar-xl" aria-hidden="true">{`${user.first_name[0]}${user.last_name[0]}`}</span>
          <div>
            <h2>{fullName(user)}</h2>
            <p className="small muted">Student ID: {student.student_no} • {program.program_name} • {user.email}</p>
          </div>
        </div>
      </Card>

      <Card title="Contact details">
        <form onSubmit={saveProfile} noValidate>
          <div className="form-grid">
            <Field label="Mobile number" required error={errors.contact_no}><input inputMode="numeric" value={form.contact_no} onChange={set('contact_no')} /></Field>
            <Field label="Emergency contact name" required error={errors.emergency_contact_name}><input value={form.emergency_contact_name} onChange={set('emergency_contact_name')} /></Field>
            <Field label="Emergency contact number" required error={errors.emergency_contact_no}><input inputMode="numeric" value={form.emergency_contact_no} onChange={set('emergency_contact_no')} /></Field>
          </div>
          <button type="submit" className="btn">Save changes</button>
        </form>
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

      <Card title="Data privacy">
        <p className="small"><LuShieldCheck aria-hidden="true" /> Your personal data and documents are processed under the Data Privacy Act of 2012 (RA 10173). Your medical certificate, parent consent and eligibility form are seen only by you, your Coordinator and the OVCSAS, never by HTE supervisors or other students. Journal text is checked by an AI-writing detection service without your name or ID.</p>
      </Card>
    </div>
  );
}
