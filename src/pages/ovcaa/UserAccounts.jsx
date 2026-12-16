import { useState } from 'react';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { EMAIL_PATTERN, fullName, nextId } from '../../utils/helpers';
import { ROLES } from '../../data/mockData';
import { Card, DataTable, Field, Loading, Modal, PageHeader, StatusBadge } from '../../components/ui';

// Roles the OVCAA can create (FR-1.02). HTE supervisors are created by the Coordinator (FR-1.03).
const CREATABLE = [ROLES.OVCAA, ROLES.OVCSAS, ROLES.CHAIRPERSON, ROLES.COORDINATOR, ROLES.STUDENT];
const NEEDS_PROGRAM = [ROLES.CHAIRPERSON, ROLES.COORDINATOR, ROLES.STUDENT];

function UserFormModal({ initial, db, onClose, onSave }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const roleId = Number(form.role_id);
  const editing = Boolean(initial.user_id);

  function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.first_name.trim()) errs.first_name = 'Required.';
    if (!form.last_name.trim()) errs.last_name = 'Required.';
    if (!EMAIL_PATTERN.test(form.email.trim())) errs.email = 'Enter a valid email.';
    else if (db.users.some((u) => u.email.toLowerCase() === form.email.trim().toLowerCase() && u.user_id !== initial.user_id)) errs.email = 'Email already used (must be unique).';
    if (NEEDS_PROGRAM.includes(roleId) && !form.program_id) errs.program_id = 'Select a program.';
    if (roleId === ROLES.STUDENT) {
      if (!/^\d{4}-\d{5}$/.test(form.student_no)) errs.student_no = 'Use the format 2023-01234.';
      else if (db.students.some((s) => s.student_no === form.student_no && s.student_id !== initial.user_id)) errs.student_no = 'Student number already exists.';
      if (!form.sex) errs.sex = 'Required for SIP Form 04.';
    }
    setErrors(errs);
    if (!Object.keys(errs).length) onSave({ ...form, role_id: roleId, program_id: form.program_id ? Number(form.program_id) : null, email: form.email.trim() });
  }

  return (
    <Modal title={editing ? 'Edit user account' : 'Create user account'} onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="submit" form="user-form" className="btn">Save</button></>}>
      <form id="user-form" onSubmit={submit} noValidate>
        <Field label="Role" required>
          <select value={form.role_id} disabled={editing} onChange={set('role_id')}>
            {CREATABLE.map((id) => <option key={id} value={id}>{db.roles.find((r) => r.role_id === id).role_name}</option>)}
          </select>
        </Field>
        <div className="form-grid">
          <Field label="First name" required error={errors.first_name}><input value={form.first_name} onChange={set('first_name')} /></Field>
          <Field label="Last name" required error={errors.last_name}><input value={form.last_name} onChange={set('last_name')} /></Field>
        </div>
        <Field label="Email" required error={errors.email}><input type="email" value={form.email} onChange={set('email')} /></Field>
        {NEEDS_PROGRAM.includes(roleId) && (
          <Field label="Program" required error={errors.program_id}>
            <select value={form.program_id || ''} onChange={set('program_id')}>
              <option value="">— Select program —</option>
              {db.programs.map((p) => <option key={p.program_id} value={p.program_id}>{p.program_name}</option>)}
            </select>
          </Field>
        )}
        {roleId === ROLES.STUDENT && (
          <div className="form-grid">
            <Field label="Student No." required error={errors.student_no}><input value={form.student_no} onChange={set('student_no')} placeholder="2023-01234" /></Field>
            <Field label="Sex" required error={errors.sex}>
              <select value={form.sex} onChange={set('sex')}><option value="">—</option><option>Male</option><option>Female</option></select>
            </Field>
          </div>
        )}
        {!editing && <p className="small muted">Mock only: new accounts use the demo password Demo@1234.</p>}
      </form>
    </Modal>
  );
}

const BLANK = { role_id: ROLES.COORDINATOR, first_name: '', last_name: '', email: '', program_id: '', student_no: '', sex: '' };

// FR-1.02 account provisioning: create, update, enable/disable.
export default function UserAccounts() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, insert, update, audit } = useData();
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [roleFilter, setRoleFilter] = useState('All');
  if (!ready) return <Loading />;

  // Users.program_id holds the program of coordinators/chairs; students keep it in Students.
  const programOf = (u) => {
    const pid = u.role_id === ROLES.STUDENT ? db.students.find((s) => s.student_id === u.user_id)?.program_id : u.program_id;
    return db.programs.find((p) => p.program_id === pid)?.program_name || '—';
  };
  const rows = db.users.filter((u) => roleFilter === 'All' || u.role_id === Number(roleFilter));

  function openEdit(u) {
    const s = db.students.find((x) => x.student_id === u.user_id);
    setForm({ ...u, program_id: s ? s.program_id : u.program_id || '', student_no: s?.student_no || '', sex: s?.sex || '' });
  }

  function save(data) {
    const isStudent = data.role_id === ROLES.STUDENT;
    const userFields = { role_id: data.role_id, first_name: data.first_name, last_name: data.last_name, email: data.email, program_id: isStudent ? null : data.program_id };
    if (data.user_id) {
      update('users', data.user_id, userFields);
      if (isStudent) update('students', data.user_id, { student_no: data.student_no, program_id: data.program_id, sex: data.sex });
      audit(user.user_id, 'Updated user account', 'Users', data.user_id);
    } else {
      const id = nextId(db.users, 'user_id');
      insert('users', { user_id: id, ...userFields, password: 'Demo@1234', is_active: true, activated_at: new Date().toISOString(), created_by: user.user_id });
      if (isStudent) insert('students', { student_id: id, student_no: data.student_no, program_id: data.program_id, sex: data.sex, contact_no: null });
      audit(user.user_id, 'Created user account', 'Users', id);
    }
    toast.show('Account saved.');
    setForm(null);
  }

  function toggle(u) {
    update('users', u.user_id, { is_active: !u.is_active });
    audit(user.user_id, `${u.is_active ? 'Disabled' : 'Enabled'} user account`, 'Users', u.user_id);
    toast.show(`${fullName(u)} ${u.is_active ? 'disabled' : 'enabled'}.`);
  }

  return (
    <>
      <PageHeader title="System User Accounts" subtitle="Create and manage institutional accounts." actions={<button type="button" className="btn" onClick={() => setForm(BLANK)}>+ Create account</button>} />
      <Card
        actions={(
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} aria-label="Filter by role">
            <option value="All">All roles</option>
            {db.roles.map((r) => <option key={r.role_id} value={r.role_id}>{r.role_name}</option>)}
          </select>
        )}
        title="Accounts"
      >
        <DataTable
          rowKey="user_id"
          rows={rows}
          columns={[
            { key: 'name', label: 'Name', render: (u) => (<><strong>{fullName(u)}</strong><div className="muted small">{u.email}</div></>) },
            { key: 'role', label: 'Role', render: (u) => db.roles.find((r) => r.role_id === u.role_id)?.role_name },
            { key: 'program', label: 'Program', render: programOf },
            { key: 'status', label: 'Status', render: (u) => <StatusBadge status={u.is_active ? 'Active' : 'Disabled'} /> },
            {
              key: 'act', label: 'Actions', render: (u) => (CREATABLE.includes(u.role_id) && u.user_id !== user.user_id ? (
                <div className="btn-row">
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => openEdit(u)}>Edit</button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => toggle(u)}>{u.is_active ? 'Disable' : 'Enable'}</button>
                </div>
              ) : <span className="muted small">{u.role_id === ROLES.SUPERVISOR ? 'Managed by Coordinator' : '—'}</span>),
            },
          ]}
        />
      </Card>
      {form && <UserFormModal initial={form} db={db} onClose={() => setForm(null)} onSave={save} />}
    </>
  );
}
