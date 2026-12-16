import { useState } from 'react';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { usedSlots } from '../../utils/selectors';
import { EMAIL_PATTERN, formatDate, fullName, moaCompliance, nextId } from '../../utils/helpers';
import { Card, DataTable, Field, Loading, Modal, PageHeader, StatusBadge } from '../../components/ui';

// ---------- HTE form (FR-2.02) ----------
function HteFormModal({ initial, onClose, onSave }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const errs = {};
    ['company_name', 'address', 'contact_person', 'contact_email'].forEach((k) => { if (!String(form[k]).trim()) errs[k] = 'Required.'; });
    if (form.contact_email && !EMAIL_PATTERN.test(form.contact_email)) errs.contact_email = 'Enter a valid email.';
    if (!Number.isInteger(Number(form.slot_capacity)) || Number(form.slot_capacity) < 0) errs.slot_capacity = 'Enter 0 or a positive whole number.';
    setErrors(errs);
    if (!Object.keys(errs).length) onSave({ ...form, slot_capacity: Number(form.slot_capacity) });
  }

  return (
    <Modal title={initial.hte_id ? 'Edit HTE' : 'Register HTE'} onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="submit" form="hte-form" className="btn">Save</button></>}>
      <form id="hte-form" onSubmit={submit} noValidate>
        <Field label="Company name" required error={errors.company_name}><input value={form.company_name} onChange={set('company_name')} /></Field>
        <Field label="Address" required error={errors.address}><input value={form.address} onChange={set('address')} /></Field>
        <div className="form-grid">
          <Field label="Contact person" required error={errors.contact_person}><input value={form.contact_person} onChange={set('contact_person')} /></Field>
          <Field label="Contact email" required error={errors.contact_email}><input type="email" value={form.contact_email} onChange={set('contact_email')} /></Field>
          <Field label="Slot capacity" required error={errors.slot_capacity}><input type="number" min="0" value={form.slot_capacity} onChange={set('slot_capacity')} /></Field>
        </div>
        <Field label="Qualifications"><textarea rows={2} value={form.qualifications || ''} onChange={set('qualifications')} /></Field>
      </form>
    </Modal>
  );
}

// ---------- MOA form (FR-2.04) ----------
function MoaFormModal({ initial, htes, moas, onClose, onSave }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.hte_id) errs.hte_id = 'Select an HTE.';
    if (!form.moa_code.trim()) errs.moa_code = 'MOA code is required.';
    else if (moas.some((m) => m.moa_code.toLowerCase() === form.moa_code.trim().toLowerCase() && m.moa_id !== form.moa_id)) errs.moa_code = 'This MOA code already exists (must be unique).';
    if (['Routing', 'Executed'].includes(form.status) && !form.date_sent) errs.date_sent = 'Date sent is required for this status.';
    if (form.status === 'Executed') {
      if (!form.date_executed) errs.date_executed = 'Date executed is required.';
      if (!form.expiration_date) errs.expiration_date = 'Expiration date is required.';
      else if (form.date_executed && form.expiration_date <= form.date_executed) errs.expiration_date = 'Expiration must be after the execution date.';
    }
    if (form.date_sent && form.date_executed && form.date_executed < form.date_sent) errs.date_executed = 'Cannot be earlier than the date sent.';
    setErrors(errs);
    if (!Object.keys(errs).length) onSave({ ...form, hte_id: Number(form.hte_id), moa_code: form.moa_code.trim(), date_sent: form.date_sent || null, date_executed: form.date_executed || null, expiration_date: form.expiration_date || null });
  }

  return (
    <Modal title={initial.moa_id ? 'Update MOA' : 'Log New MOA'} onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="submit" form="moa-form" className="btn">Save</button></>}>
      <form id="moa-form" onSubmit={submit} noValidate>
        <Field label="HTE" required error={errors.hte_id}>
          <select value={form.hte_id} disabled={Boolean(initial.moa_id)} onChange={set('hte_id')}>
            <option value="">— Select HTE —</option>
            {htes.map((h) => <option key={h.hte_id} value={h.hte_id}>{h.company_name}</option>)}
          </select>
        </Field>
        <div className="form-grid">
          <Field label="MOA code" required error={errors.moa_code}><input value={form.moa_code} onChange={set('moa_code')} placeholder="MOA-2026-004" /></Field>
          <Field label="Status" required>
            <select value={form.status} onChange={set('status')}>
              {['Drafted', 'Routing', 'Executed', 'Expired'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Date sent to HTE" error={errors.date_sent}><input type="date" value={form.date_sent || ''} onChange={set('date_sent')} /></Field>
          <Field label="Date executed" error={errors.date_executed}><input type="date" value={form.date_executed || ''} onChange={set('date_executed')} /></Field>
          <Field label="Expiration date" error={errors.expiration_date}><input type="date" value={form.expiration_date || ''} onChange={set('expiration_date')} /></Field>
        </div>
        <label className="check"><input type="checkbox" checked={form.is_notarized} onChange={set('is_notarized')} /> Notarized (physical notarization recorded)</label>
      </form>
    </Modal>
  );
}

// ---------- Supervisor provisioning (FR-1.03) ----------
function SupervisorFormModal({ htes, users, onClose, onSave }) {
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', position: '', hte_id: '' });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.first_name.trim()) errs.first_name = 'Required.';
    if (!form.last_name.trim()) errs.last_name = 'Required.';
    if (!form.hte_id) errs.hte_id = 'Select an HTE.';
    // DVR-02: valid email format, but NO corporate-domain restriction.
    if (!EMAIL_PATTERN.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    else if (users.some((u) => u.email.toLowerCase() === form.email.trim().toLowerCase())) errs.email = 'This email is already used by another account.';
    setErrors(errs);
    if (!Object.keys(errs).length) onSave({ ...form, email: form.email.trim(), hte_id: Number(form.hte_id) });
  }

  return (
    <Modal title="Provision HTE Supervisor Account" onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="submit" form="sup-form" className="btn">Create & send link</button></>}>
      <form id="sup-form" onSubmit={submit} noValidate>
        <p className="small muted">Verify the supervisor&apos;s email against the executed MOA or internship contract first. Personal webmail (Gmail, Yahoo) is accepted.</p>
        <div className="form-grid">
          <Field label="First name" required error={errors.first_name}><input value={form.first_name} onChange={set('first_name')} /></Field>
          <Field label="Last name" required error={errors.last_name}><input value={form.last_name} onChange={set('last_name')} /></Field>
        </div>
        <Field label="Email" required error={errors.email}><input type="email" value={form.email} onChange={set('email')} /></Field>
        <div className="form-grid">
          <Field label="HTE" required error={errors.hte_id}>
            <select value={form.hte_id} onChange={set('hte_id')}>
              <option value="">— Select HTE —</option>
              {htes.filter((h) => h.status === 'Active').map((h) => <option key={h.hte_id} value={h.hte_id}>{h.company_name}</option>)}
            </select>
          </Field>
          <Field label="Position"><input value={form.position} onChange={set('position')} /></Field>
        </div>
      </form>
    </Modal>
  );
}

const NEW_HTE = { company_name: '', address: '', contact_person: '', contact_email: '', slot_capacity: 1, qualifications: '', status: 'Active' };
const NEW_MOA = { hte_id: '', moa_code: '', status: 'Drafted', date_sent: '', date_executed: '', expiration_date: '', is_notarized: false };

// FR-2.02, FR-2.04, FR-2.05, FR-1.03
export default function MoaHte() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, insert, update, audit } = useData();
  const toast = useToast();
  const [hteForm, setHteForm] = useState(null);
  const [moaForm, setMoaForm] = useState(null);
  const [supForm, setSupForm] = useState(false);
  const [lastLink, setLastLink] = useState(null);
  if (!ready) return <Loading />;

  function saveHte(data) {
    if (data.hte_id) update('htes', data.hte_id, data);
    else insert('htes', data);
    audit(user.user_id, data.hte_id ? 'Updated HTE profile' : 'Registered HTE', 'HTEs', data.hte_id ?? null);
    toast.show('HTE saved.');
    setHteForm(null);
  }

  function toggleHte(h) {
    const status = h.status === 'Active' ? 'Inactive' : 'Active';
    update('htes', h.hte_id, { status });
    audit(user.user_id, `HTE set to ${status}`, 'HTEs', h.hte_id);
    toast.show(`${h.company_name} is now ${status}.`);
  }

  function saveMoa(data) {
    const moaId = data.moa_id || nextId(db.moas, 'moa_id');
    if (data.moa_id) update('moas', moaId, data);
    else insert('moas', { ...data, moa_id: moaId });
    // FR-2.04: link the active MOA to every unfinished deployment at the HTE.
    // A new draft/routing MOA (e.g., a renewal) does not replace an MOA that
    // is already Executed on a deployment.
    if (data.status !== 'Expired') {
      db.deployments
        .filter((d) => d.hte_id === data.hte_id && !['Completed', 'Terminated'].includes(d.status))
        .filter((d) => {
          const current = db.moas.find((m) => m.moa_id === d.moa_id);
          return data.status === 'Executed' || !current || current.status !== 'Executed' || current.moa_id === moaId;
        })
        .forEach((d) => update('deployments', d.deployment_id, { moa_id: moaId }));
    }
    audit(user.user_id, `MOA ${data.moa_code} saved with status ${data.status}`, 'MOAs', moaId);
    toast.show('MOA saved. Linked deployments were updated.');
    setMoaForm(null);
  }

  function editMoa(moaId) {
    // Use the raw MOA row only (not the display row with extra fields).
    const raw = db.moas.find((x) => x.moa_id === moaId);
    setMoaForm({ ...raw, date_sent: raw.date_sent || '', date_executed: raw.date_executed || '', expiration_date: raw.expiration_date || '' });
  }

  function saveSupervisor(data) {
    const userId = nextId(db.users, 'user_id');
    const token = `act-${userId}-${Date.now().toString(36)}`;
    insert('users', { user_id: userId, role_id: 6, program_id: null, email: data.email, password: null, first_name: data.first_name, last_name: data.last_name, is_active: true, activated_at: null, created_by: user.user_id, activation_token: token });
    insert('hteSupervisors', { supervisor_id: userId, hte_id: data.hte_id, position: data.position || null });
    audit(user.user_id, 'Provisioned HTE supervisor account', 'Users', userId);
    setLastLink(`${window.location.origin}/activate/${token}`);
    toast.show('Supervisor account created. Activation link generated.');
    setSupForm(false);
  }

  const moaRows = db.moas.map((m) => ({ ...m, hte: db.htes.find((h) => h.hte_id === m.hte_id), c: moaCompliance(m), linked: db.deployments.filter((d) => d.moa_id === m.moa_id).length }));
  const supRows = db.hteSupervisors.map((s) => ({ ...s, user: db.users.find((u) => u.user_id === s.supervisor_id), hte: db.htes.find((h) => h.hte_id === s.hte_id) }));

  return (
    <>
      <PageHeader title="MOA & HTE Manager" subtitle="Partner HTEs, slot capacity, MOA lifecycle, and supervisor accounts." />

      <Card title="HTE Directory" actions={<button type="button" className="btn btn-sm" onClick={() => setHteForm(NEW_HTE)}>+ Register HTE</button>}>
        <DataTable
          rowKey="hte_id"
          rows={db.htes}
          columns={[
            { key: 'company_name', label: 'HTE', render: (h) => (<><strong>{h.company_name}</strong><div className="muted small">{h.address}</div></>) },
            { key: 'contact', label: 'Contact', render: (h) => (<>{h.contact_person}<div className="muted small">{h.contact_email}</div></>) },
            { key: 'slots', label: 'Slots used', render: (h) => `${usedSlots(db, h.hte_id)} / ${h.slot_capacity}` },
            { key: 'status', label: 'Status', render: (h) => <StatusBadge status={h.status} /> },
            {
              key: 'act', label: 'Actions', render: (h) => (
                <div className="btn-row">
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setHteForm(h)}>Edit</button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => toggleHte(h)}>{h.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                </div>
              ),
            },
          ]}
        />
      </Card>

      <Card title="MOA Tracking" actions={<button type="button" className="btn btn-sm" onClick={() => setMoaForm(NEW_MOA)}>+ Log New MOA</button>}>
        <DataTable
          rowKey="moa_id"
          rows={moaRows}
          columns={[
            { key: 'hte', label: 'HTE', render: (m) => m.hte?.company_name },
            { key: 'moa_code', label: 'Code' },
            { key: 'status', label: 'Status', render: (m) => <StatusBadge status={m.status} /> },
            { key: 'date_sent', label: 'Sent', render: (m) => formatDate(m.date_sent) },
            { key: 'expiration_date', label: 'Expires', render: (m) => formatDate(m.expiration_date) },
            { key: 'notarized', label: 'Notarized', render: (m) => (m.is_notarized ? 'Yes' : 'No') },
            { key: 'linked', label: 'Linked' },
            { key: 'flag', label: 'Compliance', render: (m) => <StatusBadge status={m.c.label} tone={m.c.tone} /> },
            { key: 'act', label: 'Action', render: (m) => <button type="button" className="btn btn-sm btn-ghost" onClick={() => editMoa(m.moa_id)}>Update</button> },
          ]}
        />
      </Card>

      <Card title="HTE Supervisor Accounts" actions={<button type="button" className="btn btn-sm" onClick={() => setSupForm(true)}>+ Provision Supervisor</button>}>
        {lastLink && (
          <div className="alert alert-info">
            <div>Simulated activation email. Send this link to the supervisor: <a href={lastLink}>{lastLink}</a></div>
          </div>
        )}
        <DataTable
          rowKey="supervisor_id"
          rows={supRows}
          columns={[
            { key: 'name', label: 'Supervisor', render: (s) => (<>{fullName(s.user)}<div className="muted small">{s.user?.email}</div></>) },
            { key: 'hte', label: 'HTE', render: (s) => s.hte?.company_name },
            { key: 'position', label: 'Position', render: (s) => s.position || '—' },
            { key: 'activated', label: 'Account', render: (s) => (s.user?.activated_at ? <StatusBadge status="Active" /> : <StatusBadge status="Not activated" />) },
          ]}
        />
      </Card>

      {hteForm && <HteFormModal initial={hteForm} onClose={() => setHteForm(null)} onSave={saveHte} />}
      {moaForm && <MoaFormModal initial={moaForm} htes={db.htes} moas={db.moas} onClose={() => setMoaForm(null)} onSave={saveMoa} />}
      {supForm && <SupervisorFormModal htes={db.htes} users={db.users} onClose={() => setSupForm(false)} onSave={saveSupervisor} />}
    </>
  );
}
