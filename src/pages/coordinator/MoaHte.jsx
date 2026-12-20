import { useState } from 'react';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { activeMoaForHte, usedSlots } from '../../utils/selectors';
import { moaValidity } from '../../utils/phase';
import { htesNeedingRenewal } from '../../utils/coordinator';
import ReturnModal from '../../components/ReturnModal';
import { EMAIL_PATTERN, TODAY, formatDate, fullName, nextId } from '../../utils/helpers';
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
        <div className="form-grid">
          <Field label="Industry"><input value={form.industry || ''} onChange={set('industry')} placeholder="IT & Software" /></Field>
          <Field label="Location (town, province)"><input value={form.location || ''} onChange={set('location')} /></Field>
          <Field label="Work schedule"><input value={form.schedule || ''} onChange={set('schedule')} placeholder="Mon–Fri • 8:00 AM – 5:00 PM" /></Field>
        </div>
        <Field label="Qualifications"><textarea rows={2} value={form.qualifications || ''} onChange={set('qualifications')} /></Field>
        <Field label="Overview (shown to students)"><textarea rows={2} value={form.overview || ''} onChange={set('overview')} /></Field>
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
              {['Drafted', 'Routing', 'Executed', 'Expired', 'Terminated'].map((s) => <option key={s}>{s}</option>)}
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

const NEW_HTE = { company_name: '', address: '', contact_person: '', contact_email: '', slot_capacity: 1, qualifications: '', status: 'Active', industry: '', location: '', schedule: '', overview: '', hte_specific_reqs: [] };
const NEW_MOA = { hte_id: '', moa_code: '', status: 'Drafted', date_sent: '', date_executed: '', expiration_date: '', is_notarized: false };

function addYear(iso) {
  const d = new Date(`${iso}T00:00:00`);
  d.setFullYear(d.getFullYear() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// FR-2.02, FR-2.04, FR-2.05, FR-1.03 + revised design (walk-in proposals, renewal, termination)
export default function MoaHte() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, insert, update, audit } = useData();
  const toast = useToast();
  const [hteForm, setHteForm] = useState(null);
  const [moaForm, setMoaForm] = useState(null);
  const [supForm, setSupForm] = useState(false);
  const [lastLink, setLastLink] = useState(null);
  const [proposal, setProposal] = useState(null); // proposal being approved
  const [declining, setDeclining] = useState(null);
  const [terminating, setTerminating] = useState(null);
  if (!ready) return <Loading />;

  const programStudents = new Set(db.students.filter((s) => s.program_id === user.program_id).map((s) => s.student_id));
  const proposals = db.hteProposals.filter((p) => p.status === 'Pending' && programStudents.has(p.student_id));
  const studentName = (id) => fullName(db.users.find((u) => u.user_id === id));
  const renewals = htesNeedingRenewal(db).map((h) => ({ h, moa: activeMoaForHte(db, h.hte_id) }));

  function newMoaCode() {
    const year = TODAY.slice(0, 4);
    const n = db.moas.filter((m) => m.moa_code.startsWith(`MOA-${year}-`)).length + 1;
    return `MOA-${year}-${String(n).padStart(3, '0')}`;
  }

  function saveHte(data) {
    if (data.hte_id) {
      update('htes', data.hte_id, data);
      audit(user.user_id, 'Updated HTE profile', 'HTEs', data.hte_id);
      toast.show('HTE saved.');
    } else {
      const hteId = nextId(db.htes, 'hte_id');
      insert('htes', { ...data, hte_id: hteId });
      if (proposal) {
        insert('moas', { moa_id: nextId(db.moas, 'moa_id'), hte_id: hteId, moa_code: newMoaCode(), status: 'Drafted', date_sent: null, date_executed: null, expiration_date: null, is_notarized: false });
        update('hteProposals', proposal.proposal_id, { status: 'Approved', hte_id: hteId, decided_by: user.user_id, decided_at: new Date().toISOString() });
        audit(user.user_id, 'Approved walk-in HTE proposal', 'HteProposals', proposal.proposal_id);
        toast.show(`${data.company_name} added to the directory with MOA status Drafted. ${studentName(proposal.student_id)} is notified and can now choose it.`);
      } else {
        audit(user.user_id, 'Registered HTE', 'HTEs', hteId);
        toast.show('HTE added to the directory.');
      }
    }
    setHteForm(null);
    setProposal(null);
  }

  function approveProposal(p) {
    setProposal(p);
    setHteForm({ ...NEW_HTE, company_name: p.company_name, address: p.address, contact_person: p.contact_person, contact_email: p.contact_email, industry: p.industry || '', location: p.address });
  }

  function declineProposal(remarks) {
    update('hteProposals', declining.proposal_id, { status: 'Declined', remarks, decided_by: user.user_id, decided_at: new Date().toISOString() });
    audit(user.user_id, 'Declined walk-in HTE proposal', 'HteProposals', declining.proposal_id);
    toast.show(`Proposal declined. ${studentName(declining.student_id)} is notified with your reason.`);
    setDeclining(null);
  }

  function toggleHte(h) {
    const status = h.status === 'Active' ? 'Inactive' : 'Active';
    update('htes', h.hte_id, { status });
    audit(user.user_id, `HTE set to ${status}`, 'HTEs', h.hte_id);
    toast.show(`${h.company_name} is now ${status}.`);
  }

  function saveMoa(data) {
    const moaId = data.moa_id || nextId(db.moas, 'moa_id');
    const before = db.moas.find((m) => m.moa_id === data.moa_id);
    if (data.moa_id) update('moas', moaId, data);
    else insert('moas', { ...data, moa_id: moaId });
    // FR-2.04: link the active MOA to every unfinished deployment at the HTE.
    // A new draft/routing MOA (e.g., a renewal) does not replace an MOA that is already Executed.
    if (!['Expired', 'Terminated'].includes(data.status)) {
      db.deployments
        .filter((d) => d.hte_id === data.hte_id && !['Completed', 'Terminated'].includes(d.status))
        .filter((d) => {
          const current = db.moas.find((m) => m.moa_id === d.moa_id);
          return data.status === 'Executed' || !current || current.status !== 'Executed' || current.moa_id === moaId;
        })
        .forEach((d) => update('deployments', d.deployment_id, { moa_id: moaId }));
    }
    audit(user.user_id, `MOA ${data.moa_code} saved with status ${data.status}`, 'MOAs', moaId);
    const unblocked = data.status === 'Executed' && before?.status !== 'Executed'
      ? db.deployments.filter((d) => d.hte_id === data.hte_id && d.acceptance_status === 'Accepted' && d.status === 'Pending').length
      : 0;
    toast.show(unblocked ? `MOA executed. ${unblocked} accepted ${unblocked === 1 ? 'student is' : 'students are'} no longer on hold.` : 'MOA saved. Linked deployments were updated.');
    setMoaForm(null);
  }

  function editMoa(moaId) {
    const raw = db.moas.find((x) => x.moa_id === moaId);
    setMoaForm({ ...raw, date_sent: raw.date_sent || '', date_executed: raw.date_executed || '', expiration_date: raw.expiration_date || '' });
  }

  function renew({ h, moa }) {
    const from = moa.expiration_date && moa.expiration_date > TODAY ? moa.expiration_date : TODAY;
    const until = addYear(from);
    update('moas', moa.moa_id, { status: 'Executed', expiration_date: until });
    audit(user.user_id, `Renewed MOA ${moa.moa_code} until ${until}`, 'MOAs', moa.moa_id);
    toast.show(`MOA with ${h.company_name} renewed. Now valid until ${formatDate(until)}.`);
  }

  function terminate(reason) {
    update('moas', terminating.moa.moa_id, { status: 'Terminated', terminated_at: TODAY, termination_reason: reason });
    audit(user.user_id, `Terminated MOA ${terminating.moa.moa_code}`, 'MOAs', terminating.moa.moa_id);
    toast.show(`MOA with ${terminating.h.company_name} recorded as terminated.`);
    setTerminating(null);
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

  const moaRows = db.moas.map((m) => ({ ...m, hte: db.htes.find((h) => h.hte_id === m.hte_id), v: moaValidity(m), linked: db.deployments.filter((d) => d.moa_id === m.moa_id).length }));
  const supRows = db.hteSupervisors.map((s) => ({ ...s, user: db.users.find((u) => u.user_id === s.supervisor_id), hte: db.htes.find((h) => h.hte_id === s.hte_id) }));

  return (
    <div className="stack">
      <PageHeader
        title="HTEs & MOAs"
        subtitle="Keep the HTE directory up to date: details, qualifications, slots and MOA status. Students see it when choosing HTEs. No student may be deployed to an HTE without an executed, unexpired MOA."
        actions={<button type="button" className="btn" onClick={() => { setProposal(null); setHteForm(NEW_HTE); }}>+ Add HTE</button>}
      />

      {proposals.length > 0 && (
        <Card title={`Walk-in HTE proposals (${proposals.length})`}>
          <ul className="list-rows">
            {proposals.map((p) => (
              <li key={p.proposal_id} className="list-row">
                <div>
                  <strong>{p.company_name}</strong>
                  <p className="small muted">{p.industry} • {p.address} • proposed by {studentName(p.student_id)} on {formatDate(p.submitted_at)}</p>
                  <p className="small muted">Contact: {p.contact_person} • {p.contact_email}{p.contact_no ? ` • ${p.contact_no}` : ''}</p>
                  {p.reason && <p className="small">“{p.reason}”</p>}
                </div>
                <div className="row-actions">
                  <button type="button" className="btn btn-sm" onClick={() => approveProposal(p)}>Approve &amp; Add to Directory</button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setDeclining(p)}>Decline</button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {renewals.length > 0 && (
        <Card title="MOAs due for renewal">
          <ul className="list-rows">
            {renewals.map((r) => (
              <li key={r.h.hte_id} className="list-row">
                <div>
                  <strong>{r.h.company_name}</strong>
                  <p className="small muted">{r.moa.moa_code} • valid until {formatDate(r.moa.expiration_date)} <StatusBadge status={moaValidity(r.moa).label} tone={moaValidity(r.moa).tone} /></p>
                </div>
                <div className="row-actions">
                  <button type="button" className="btn btn-sm btn-danger-outline" onClick={() => setTerminating(r)}>Record Termination</button>
                  <button type="button" className="btn btn-sm btn-success" onClick={() => renew(r)}>Confirm Renewal (+1 year)</button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="HTE Directory">
        <DataTable
          rowKey="hte_id"
          rows={db.htes}
          columns={[
            { key: 'company_name', label: 'HTE', render: (h) => (<><strong>{h.company_name}</strong><div className="muted small">{h.industry ? `${h.industry} • ` : ''}{h.location || h.address}</div></>) },
            { key: 'contact', label: 'Contact', render: (h) => (<>{h.contact_person}<div className="muted small">{h.contact_email}</div></>) },
            { key: 'slots', label: 'Slots used', render: (h) => <span className="mono">{usedSlots(db, h.hte_id)} / {h.slot_capacity}</span> },
            { key: 'moa', label: 'MOA', render: (h) => { const m = activeMoaForHte(db, h.hte_id); const v = moaValidity(m); return <><StatusBadge status={v.label} tone={v.tone} />{m?.expiration_date && <div className="muted small">until {formatDate(m.expiration_date)}</div>}</>; } },
            { key: 'status', label: 'Listing', render: (h) => <StatusBadge status={h.status} /> },
            {
              key: 'act', label: 'Actions', render: (h) => (
                <div className="btn-row">
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setProposal(null); setHteForm(h); }}>Edit</button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => toggleHte(h)}>{h.status === 'Active' ? 'Hide' : 'Show'}</button>
                </div>
              ),
            },
          ]}
        />
      </Card>

      <Card title="MOA Tracking" actions={<button type="button" className="btn btn-sm" onClick={() => setMoaForm({ ...NEW_MOA, moa_code: newMoaCode() })}>+ Log New MOA</button>}>
        <DataTable
          rowKey="moa_id"
          rows={moaRows}
          columns={[
            { key: 'hte', label: 'HTE', render: (m) => m.hte?.company_name },
            { key: 'moa_code', label: 'Code' },
            { key: 'status', label: 'Status', render: (m) => <StatusBadge status={m.status} /> },
            { key: 'validity', label: 'Validity', render: (m) => (m.status === 'Executed' ? <StatusBadge status={m.v.label} tone={m.v.tone} /> : '—') },
            { key: 'date_executed', label: 'Executed', render: (m) => formatDate(m.date_executed) },
            { key: 'expiration_date', label: 'Valid until', render: (m) => formatDate(m.expiration_date) },
            { key: 'linked', label: 'Students' },
            { key: 'act', label: 'Action', render: (m) => <button type="button" className="btn btn-sm btn-ghost" onClick={() => editMoa(m.moa_id)}>Update</button> },
          ]}
        />
      </Card>

      <Card title="HTE Supervisor Accounts" actions={<button type="button" className="btn btn-sm" onClick={() => setSupForm(true)}>+ Add Supervisor</button>}>
        {lastLink && (
          <div className="alert alert-info">
            <div>Demo activation email. Send this link to the supervisor: <a href={lastLink}>{lastLink}</a></div>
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

      {hteForm && <HteFormModal initial={hteForm} onClose={() => { setHteForm(null); setProposal(null); }} onSave={saveHte} />}
      {moaForm && <MoaFormModal initial={moaForm} htes={db.htes} moas={db.moas} onClose={() => setMoaForm(null)} onSave={saveMoa} />}
      {supForm && <SupervisorFormModal htes={db.htes} users={db.users} onClose={() => setSupForm(false)} onSave={saveSupervisor} />}
      {declining && <ReturnModal title="Decline HTE Proposal" itemLabel={`${declining.company_name} • ${studentName(declining.student_id)}`} onCancel={() => setDeclining(null)} onConfirm={declineProposal} />}
      {terminating && <ReturnModal title="Record MOA Termination" itemLabel={`${terminating.h.company_name} • ${terminating.moa.moa_code}`} onCancel={() => setTerminating(null)} onConfirm={terminate} />}
    </div>
  );
}
