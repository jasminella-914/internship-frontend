import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LuCopy, LuSearch, LuUserPlus } from 'react-icons/lu';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { ACTIVATION_LINK_HOURS, ROLES } from '../../data/mockData';
import { EMAIL_PATTERN, TODAY, formatDate, fullName, nextId } from '../../utils/helpers';
import { STAGES, adviseeIds, adviseeOf, currentBatch, programBatches } from '../../utils/coordinator';
import { EmptyState, Field, Loading, Modal, PageHeader, StatusBadge } from '../../components/ui';
import StudentDetail from '../../components/coordinator/StudentDetail';

const DOMAIN = 'msun-demo.edu.ph';

function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

function linkFor(token) {
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  return `${origin}/activate/${token}`;
}

// ---------- Add a student account (activation link through the university email) ----------
function AddStudentModal({ onClose }) {
  const { user } = useAuth();
  const { db, insert, audit } = useData();
  const toast = useToast();
  const batches = programBatches(db, user.program_id);
  const [form, setForm] = useState({ first_name: '', last_name: '', student_no: '', sex: 'Female', local: '', batch_id: String(currentBatch(db, user.program_id)?.batch_id ?? '') });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const errs = {};
    const email = `${form.local.trim().toLowerCase()}@${DOMAIN}`;
    if (!form.first_name.trim()) errs.first_name = 'Required.';
    if (!form.last_name.trim()) errs.last_name = 'Required.';
    if (!/^\d{4}-\d{5}$/.test(form.student_no.trim())) errs.student_no = 'Use the format 2023-01234.';
    else if (db.students.some((s) => s.student_no === form.student_no.trim())) errs.student_no = 'This student number is already registered.';
    if (!/^[a-z0-9.-]+$/i.test(form.local.trim()) || !EMAIL_PATTERN.test(email)) errs.local = 'Enter only the part before @ (letters, numbers, dots or dashes).';
    else if (db.users.some((u) => u.email.toLowerCase() === email)) errs.local = 'This email already has an account or a pending link.';
    if (!form.batch_id) errs.batch_id = 'Select a batch.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const userId = nextId(db.users, 'user_id');
    const token = `act-${userId}-${Date.now().toString(36)}`;
    insert('users', {
      user_id: userId, role_id: ROLES.STUDENT, program_id: null, email, password: null,
      first_name: form.first_name.trim(), last_name: form.last_name.trim(), is_active: true,
      activated_at: null, created_by: user.user_id, activation_token: token, activation_sent_at: new Date().toISOString(),
    });
    insert('students', {
      student_id: userId, student_no: form.student_no.trim(), program_id: user.program_id, sex: form.sex, contact_no: '',
      batch_id: Number(form.batch_id), orientation_attended_at: null, completion_note_at: null, emergency_contact_name: '', emergency_contact_no: '',
    });
    // Every student starts with the full checklist, all not uploaded.
    let reqId = nextId(db.studentRequirements, 'requirement_id');
    db.requirementTypes.filter((t) => !t.program_id || t.program_id === user.program_id).forEach((t) => {
      insert('studentRequirements', { requirement_id: reqId, student_id: userId, deployment_id: null, requirement_type_id: t.requirement_type_id, file_path: null, status: 'Pending', remarks: null, submitted_at: null, verified_by: null, verified_at: null });
      reqId += 1;
    });
    audit(user.user_id, 'Created student account and sent activation link', 'Users', userId);
    toast.show(`Activation link sent to ${email}. It expires in ${ACTIVATION_LINK_HOURS} hours.`);
    onClose();
  }

  return (
    <Modal title="Add Student" onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="submit" form="add-student" className="btn">Send Activation Link</button></>}>
      <form id="add-student" onSubmit={submit} noValidate className="stack">
        <div className="form-grid">
          <Field label="First name" required error={errors.first_name}><input value={form.first_name} onChange={set('first_name')} /></Field>
          <Field label="Last name" required error={errors.last_name}><input value={form.last_name} onChange={set('last_name')} /></Field>
          <Field label="Student number" required error={errors.student_no}><input value={form.student_no} onChange={set('student_no')} placeholder="2023-01234" /></Field>
          <Field label="Sex" required><select value={form.sex} onChange={set('sex')}><option>Female</option><option>Male</option></select></Field>
        </div>
        <Field label="University email" required error={errors.local} hint={`The link goes to this address only (@${DOMAIN}).`}>
          <div className="input-suffix"><input value={form.local} onChange={set('local')} placeholder="juan.cruz" /><span>@{DOMAIN}</span></div>
        </Field>
        <Field label="Batch" required error={errors.batch_id}>
          <select value={form.batch_id} onChange={set('batch_id')}>
            <option value="">— Select —</option>
            {batches.map((b) => <option key={b.batch_id} value={b.batch_id}>{b.term}, {b.school_year}</option>)}
          </select>
        </Field>
        <p className="small muted">The student sets a password through the link. It expires in {ACTIVATION_LINK_HOURS} hours; you can send a new one.</p>
      </form>
    </Modal>
  );
}

function Accounts() {
  const { user } = useAuth();
  const { db, update, audit } = useData();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const rows = db.students
    .filter((s) => s.program_id === user.program_id)
    .map((s) => ({ s, u: db.users.find((x) => x.user_id === s.student_id), batch: db.batches.find((b) => b.batch_id === s.batch_id) }))
    .filter((r) => r.u);
  const pending = rows.filter((r) => !r.u.activated_at && r.u.activation_token);
  const active = rows.filter((r) => r.u.activated_at);
  const expired = (u) => u.activation_sent_at && new Date(`${TODAY}T23:59:59`).getTime() - new Date(u.activation_sent_at).getTime() > ACTIVATION_LINK_HOURS * 3600000;

  function resend(u) {
    const token = `act-${u.user_id}-${Date.now().toString(36)}`;
    update('users', u.user_id, { activation_token: token, activation_sent_at: new Date().toISOString() });
    audit(user.user_id, 'Sent a new activation link', 'Users', u.user_id);
    toast.show(`New activation link sent to ${u.email}. The old link no longer works.`);
  }
  function cancel(u) {
    update('users', u.user_id, { activation_token: null, is_active: false });
    audit(user.user_id, 'Cancelled activation link', 'Users', u.user_id);
    toast.show(`Activation link for ${fullName(u)} cancelled.`);
  }
  function copy(u) {
    navigator.clipboard?.writeText(linkFor(u.activation_token));
    toast.show('Demo: activation link copied. Open it in a private window to activate the account.');
  }

  return (
    <div className="stack">
      <div className="toolbar">
        <p className="small muted">{active.length} active accounts • {pending.length} waiting for activation</p>
        <button type="button" className="btn" onClick={() => setAdding(true)}><LuUserPlus aria-hidden="true" /> Add Student</button>
      </div>
      {pending.length > 0 && (
        <section className="card">
          <div className="card-head"><h2>Waiting for activation</h2></div>
          <ul className="list-rows">
            {pending.map(({ s, u, batch }) => (
              <li key={u.user_id} className="list-row">
                <div>
                  <strong>{fullName(u)}</strong>
                  <p className="small muted">{s.student_no} • {u.email} • {batch?.term}</p>
                  <p className="small muted">Link sent {formatDate(u.activation_sent_at)} {expired(u) ? <StatusBadge status="Expired" /> : <StatusBadge status="Sent" tone="info" />}</p>
                </div>
                <div className="row-actions">
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => copy(u)}><LuCopy aria-hidden="true" /> Copy link</button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => resend(u)}>Resend</button>
                  <button type="button" className="btn btn-sm btn-danger-outline" onClick={() => cancel(u)}>Cancel</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="card">
        <div className="card-head"><h2>Student accounts</h2></div>
        <ul className="list-rows">
          {active.map(({ s, u, batch }) => (
            <li key={u.user_id} className="list-row">
              <div>
                <strong>{fullName(u)}</strong>
                <p className="small muted">{s.student_no} • {u.email} • {batch ? `${batch.term}, ${batch.school_year}` : '—'}</p>
              </div>
              <StatusBadge status={u.is_active ? `Activated ${formatDate(u.activated_at)}` : 'Locked (grade released)'} tone={u.is_active ? 'success' : 'neutral'} />
            </li>
          ))}
        </ul>
      </section>
      {adding && <AddStudentModal onClose={() => setAdding(false)} />}
    </div>
  );
}

export default function Students() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db } = useData();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState(null);
  const view = params.get('view') === 'accounts' ? 'accounts' : 'advisees';
  const stage = params.get('stage') || 'All';
  if (!ready) return <Loading />;

  const all = adviseeIds(db, user).map((id) => adviseeOf(db, id));
  const pendingInvites = db.students.filter((s) => s.program_id === user.program_id && db.users.some((u) => u.user_id === s.student_id && !u.activated_at && u.activation_token)).length;
  const needle = q.trim().toLowerCase();
  const list = all.filter((a) => (stage === 'All' || a.stage.key === stage)
    && (!needle || a.name.toLowerCase().includes(needle) || a.student.student_no.includes(needle) || (a.details?.hte?.company_name || '').toLowerCase().includes(needle)));
  const open = openId ? adviseeOf(db, openId) : null;
  const setParam = (k, v) => { const next = new URLSearchParams(params); if (v) next.set(k, v); else next.delete(k); setParams(next, { replace: true }); };

  return (
    <div className="stack">
      <PageHeader title="Students" subtitle="Your advisees, their requirements, HTE choices and placement, and their accounts." />
      <div className="tabs tabs-line" role="tablist">
        <button type="button" role="tab" aria-selected={view === 'advisees'} className={view === 'advisees' ? 'active' : ''} onClick={() => setParam('view', '')}>Advisees <span className="nav-count">{all.length}</span></button>
        <button type="button" role="tab" aria-selected={view === 'accounts'} className={view === 'accounts' ? 'active' : ''} onClick={() => setParam('view', 'accounts')}>Accounts {pendingInvites > 0 && <span className="nav-count alert-count">{pendingInvites} pending</span>}</button>
      </div>

      {view === 'accounts' ? <Accounts /> : (
        <>
          <div className="toolbar">
            <label className="search-box">
              <LuSearch aria-hidden="true" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, ID or HTE…" aria-label="Search students" />
            </label>
            <select value={stage} onChange={(e) => setParam('stage', e.target.value === 'All' ? '' : e.target.value)} aria-label="Filter by stage">
              <option value="All">All stages</option>
              {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </div>
          {list.length ? (
            <ul className="student-rows">
              {list.map((a) => {
                const verified = a.reqs.filter((r) => r.status === 'Verified' && r.type.num).length;
                const total = a.reqs.filter((r) => r.type.num).length;
                const deployed = a.dep && ['Ongoing', 'Completed'].includes(a.dep.status);
                const pct = deployed ? Math.min(100, (a.dtr.approved / a.requiredHours) * 100) : (verified / total) * 100;
                return (
                  <li key={a.student.student_id}>
                    <button type="button" className="student-row" onClick={() => setOpenId(a.student.student_id)}>
                      <span className="avatar">{initials(a.name)}</span>
                      <span className="student-who">
                        <strong>{a.name}</strong>
                        <span className="small muted">{a.student.student_no} • {a.batch?.term}</span>
                      </span>
                      <span className="student-place">
                        <span className="small">{a.details?.hte?.company_name || <span className="muted">No HTE yet</span>}</span>
                        <StatusBadge status={a.stage.label} tone={a.stage.tone} />
                      </span>
                      <span className="student-progress">
                        <span className="progress"><span className="progress-fill" style={{ width: `${pct}%` }} /></span>
                        <span className="small muted mono">{deployed ? `${a.dtr.approved.toFixed(1)} / ${a.requiredHours} hrs` : `${verified} / ${total} docs verified`}</span>
                      </span>
                      <span className="student-flags">
                        {a.toVerify.length > 0 && <StatusBadge status={`${a.toVerify.length} to verify`} tone="warning" />}
                        {a.noteReady && <StatusBadge status="Issue note" tone="success" />}
                        {a.choices.some((c) => c.status === 'Pending') && <StatusBadge status="Choices to approve" tone="warning" />}
                        {a.ungraded.length > 0 && <StatusBadge status={`${a.ungraded.length} to grade`} tone="warning" />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <EmptyState message="No students match these filters." />}
        </>
      )}
      {open && <StudentDetail advisee={open} onClose={() => setOpenId(null)} />}
    </div>
  );
}
