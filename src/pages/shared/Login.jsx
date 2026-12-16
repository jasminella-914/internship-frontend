import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { LuEye, LuEyeOff, LuClipboardCheck, LuClock, LuChartBar } from 'react-icons/lu';
import { useAuth } from '../../context/hooks';
import { ROLE_HOME } from '../../config/navigation';
import { EMAIL_PATTERN } from '../../utils/helpers';

const DEMO_ACCOUNTS = [
  ['Coordinator', 'coord.it@msun-demo.edu.ph'],
  ['Chairperson', 'chair.it@msun-demo.edu.ph'],
  ['OVCAA', 'ovcaa@msun-demo.edu.ph'],
  ['OVCSAS', 'ovcsas@msun-demo.edu.ph'],
  ['Student – ongoing', 'angela.lim@msun-demo.edu.ph'],
  ['Student – pending', 'rafael.degracia@msun-demo.edu.ph'],
  ['Student – no HTE', 'juan.cruz@msun-demo.edu.ph'],
  ['Student – locked', 'mark.ybanez@msun-demo.edu.ph'],
  ['HTE Supervisor', 'joshua.reyes@example.com'],
];

// FR-1.01 login + UI-06 post-release lock notice.
export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  if (user) return <Navigate to={ROLE_HOME[user.role_id]} replace />;

  function change(field, value) {
    setForm({ ...form, [field]: value });
    setErrors({ ...errors, [field]: '' });
  }

  function submit(e) {
    e.preventDefault();
    const errs = {};
    // DVR-02: any valid email format (HTE supervisors may use Gmail/Yahoo).
    if (!EMAIL_PATTERN.test(form.email.trim())) errs.email = 'Please enter a valid email address.';
    if (!form.password) errs.password = 'Please enter your password.';
    setErrors(errs);
    setMessage(null);
    if (Object.keys(errs).length) return;

    const result = login(form.email, form.password);
    if (result.ok) {
      navigate(ROLE_HOME[result.user.role_id], { replace: true });
    } else if (result.locked) {
      setMessage({ tone: 'info', text: 'Your internship is complete and your final grade has been released. This account is now closed. Please check your official grade on the university student portal.' });
    } else if (result.error.startsWith('Invalid')) {
      // Do not reveal which of the two is wrong (security best practice).
      setErrors({ password: 'Incorrect email or password. Please try again.' });
    } else {
      setMessage({ tone: 'error', text: result.error });
    }
  }

  return (
    <div className="auth-page">
      {/* Left: campus photo + branding */}
      <aside className="auth-hero">
        <div className="auth-hero-inner">
          <div className="auth-brand">
            <img className="auth-logo" src="public/msun-logo.png" alt="MSU at Naawan logo" />
            <div>
              <strong>Mindanao State University at Naawan</strong>
              <small>College of Business and Information Technology</small>
            </div>
          </div>
          <div className="auth-hero-text">
            <h2>Internship Monitoring and Management System</h2>
            <p>Requirements, daily time records, evaluations, and SIP reports — all in one place.</p>
            <ul className="auth-points">
              <li><LuClipboardCheck aria-hidden="true" /> Pre-deployment clearance</li>
              <li><LuClock aria-hidden="true" /> DTR and weekly journals</li>
              <li><LuChartBar aria-hidden="true" /> Evaluations and SIP Forms 03 &amp; 04</li>
            </ul>
          </div>
        </div>
      </aside>

      {/* Right: login form */}
      <main className="auth-main">
        <div className="auth-form-wrap">
          <h1 className="auth-title">Welcome</h1>
          <p className="auth-subtitle">Log in to your account to get started.</p>

          <form onSubmit={submit} noValidate>
            {message && <div className={`login-alert login-alert-${message.tone}`} role="alert">{message.text}</div>}

            <label className="auth-field">
              <span className="auth-label">Email <span className="req">*</span></span>
              <input
                type="email" autoComplete="username" placeholder="you@example.com" value={form.email}
                className={errors.email ? 'invalid' : ''} aria-invalid={Boolean(errors.email)}
                onChange={(e) => change('email', e.target.value)}
              />
              {errors.email && <span className="login-error">{errors.email}</span>}
            </label>

            <label className="auth-field">
              <span className="auth-label">Password <span className="req">*</span></span>
              <div className="auth-password">
                <input
                  type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password"
                  value={form.password} className={errors.password ? 'invalid' : ''} aria-invalid={Boolean(errors.password)}
                  onChange={(e) => change('password', e.target.value)}
                />
                <button type="button" className="auth-eye" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <LuEyeOff /> : <LuEye />}
                </button>
              </div>
              {errors.password && <span className="login-error">{errors.password}</span>}
            </label>

            <div className="auth-row">
              <button type="button" className="auth-link" onClick={() => setShowHelp((v) => !v)}>Forgot password?</button>
            </div>
            {showHelp && <p className="auth-help">Please contact the OVCAA office to reset your password.</p>}

            <button type="submit" className="auth-btn">Log in</button>
          </form>

          {/* Demo helper for the defense — remove before real use. */}
          <details className="auth-demo">
            <summary>Demo accounts · password Demo@1234</summary>
            <div className="auth-demo-grid">
              {DEMO_ACCOUNTS.map(([label, email]) => (
                <button key={email} type="button" onClick={() => { setForm({ email, password: 'Demo@1234' }); setErrors({}); }}>{label}</button>
              ))}
            </div>
          </details>

          <p className="auth-foot">Your data is protected under the Data Privacy Act of 2012 (RA 10173).</p>
        </div>
      </main>
    </div>
  );
}