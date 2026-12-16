import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useData } from '../../context/hooks';
import { Field } from '../../components/ui';
import { fullName } from '../../utils/helpers';

// FR-1.04 / UC-02: HTE Supervisor activates the account from the emailed
// link, reads the RA 10173 privacy notice, and sets a password.
export default function Activate() {
  const { token } = useParams();
  const { db, update, audit } = useData();
  const account = db.users.find((u) => u.activation_token === token && !u.activated_at);
  const [form, setForm] = useState({ password: '', confirm: '', agree: false });
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);

  function submit(e) {
    e.preventDefault();
    const errs = {};
    if (form.password.length < 8) errs.password = 'Use at least 8 characters.';
    else if (!/[A-Z]/.test(form.password) || !/\d/.test(form.password)) errs.password = 'Include at least one capital letter and one number.';
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match.';
    if (!form.agree) errs.agree = 'You must acknowledge the privacy notice.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    update('users', account.user_id, { password: form.password, activated_at: new Date().toISOString(), activation_token: null });
    audit(account.user_id, 'Activated HTE supervisor account', 'Users', account.user_id);
    setDone(true);
  }

  if (done) {
    return (
      <div className="center-page"><div className="card narrow">
        <h1>Account activated</h1>
        <p>You can now log in with your email and new password.</p>
        <Link className="btn" to="/login">Go to login</Link>
      </div></div>
    );
  }

  if (!account) {
    // UC-02 exception flow: expired or invalid link.
    return (
      <div className="center-page"><div className="card narrow">
        <h1>Invalid or expired link</h1>
        <p className="muted">Please ask your College Internship Coordinator to send a new activation link.</p>
        <Link className="btn" to="/login">Back to login</Link>
      </div></div>
    );
  }

  return (
    <div className="center-page">
      <form className="card narrow" onSubmit={submit} noValidate>
        <h1>Activate your account</h1>
        <p className="muted">{fullName(account)} • {account.email}</p>
        <div className="privacy-box">
          <strong>Data Privacy Notice (Republic Act No. 10173)</strong>
          <p className="small">
            MSU at Naawan collects your name, email, and your reviews of assigned interns only to monitor the
            Student Internship Program. You can see only the interns assigned to you. You cannot see their
            medical certificates, parental consents, or insurance documents. Records are kept according to
            university records management policy.
          </p>
        </div>
        <Field label="New password" required error={errors.password}>
          <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <Field label="Confirm password" required error={errors.confirm}>
          <input type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
        </Field>
        <label className="check">
          <input type="checkbox" checked={form.agree} onChange={(e) => setForm({ ...form, agree: e.target.checked })} />
          I have read and understood the Data Privacy Notice.
        </label>
        {errors.agree && <span className="field-error">{errors.agree}</span>}
        <button type="submit" className="btn btn-block">Activate account</button>
      </form>
    </div>
  );
}
