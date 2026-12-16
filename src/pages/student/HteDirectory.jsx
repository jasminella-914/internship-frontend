import { useState } from 'react';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { activeMoaForHte, studentDeployment, usedSlots } from '../../utils/selectors';
import { EMAIL_PATTERN, nextId } from '../../utils/helpers';
import { CURRENT_SCHOOL_YEAR, PROGRAM_TARGET_HOURS } from '../../data/mockData';
import { Card, EmptyState, Field, Loading, Modal, PageHeader, StatusBadge } from '../../components/ui';

const EMPTY = { company_name: '', address: '', contact_person: '', contact_email: '', qualifications: '' };

// FR-2.03: student selects an active partner HTE or proposes a new one.
export default function HteDirectory() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, insert, audit } = useData();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [proposing, setProposing] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  if (!ready) return <Loading />;

  const student = db.students.find((s) => s.student_id === user.user_id);
  const current = studentDeployment(db, user.user_id);
  const canSelect = !current || ['Completed', 'Terminated'].includes(current.status);
  const coordinator = db.users.find((u) => u.role_id === 2 && u.program_id === student.program_id && u.is_active);

  const list = db.htes
    .filter((h) => h.status === 'Active')
    .filter((h) => `${h.company_name} ${h.address} ${h.qualifications}`.toLowerCase().includes(search.toLowerCase()));

  function requestPlacement(hteId, moaId) {
    insert('deployments', {
      student_id: user.user_id, hte_id: hteId, moa_id: moaId, coordinator_id: coordinator?.user_id ?? null,
      supervisor_id: null, school_year: CURRENT_SCHOOL_YEAR, start_date: null, end_date: null,
      target_hours: PROGRAM_TARGET_HOURS[student.program_id], special_order_status: 'Not issued',
      status: 'Pending', placement_status: 'Requested',
    });
  }

  function select(hte) {
    if (!window.confirm(`Request placement at ${hte.company_name}?`)) return;
    requestPlacement(hte.hte_id, activeMoaForHte(db, hte.hte_id)?.moa_id ?? null);
    toast.show('Placement request sent to your coordinator.');
  }

  function propose(e) {
    e.preventDefault();
    const errs = {};
    ['company_name', 'address', 'contact_person', 'contact_email'].forEach((k) => { if (!form[k].trim()) errs[k] = 'Required.'; });
    if (form.contact_email && !EMAIL_PATTERN.test(form.contact_email)) errs.contact_email = 'Enter a valid email.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const hteId = nextId(db.htes, 'hte_id');
    // A proposed HTE stays Inactive until the coordinator reviews and activates it.
    insert('htes', { hte_id: hteId, ...form, slot_capacity: 0, status: 'Inactive' });
    requestPlacement(hteId, null);
    audit(user.user_id, 'Proposed new HTE', 'HTEs', hteId);
    toast.show('New HTE proposed. Your coordinator will review it.');
    setProposing(false);
    setForm(EMPTY);
  }

  return (
    <>
      <PageHeader
        title="HTE Directory"
        subtitle="Partner Host Training Establishments with available slots."
        actions={canSelect && <button type="button" className="btn btn-ghost" onClick={() => setProposing(true)}>Propose a new HTE</button>}
      />
      {!canSelect && <p className="muted">You already have a placement ({current.placement_status}). You can still browse the directory.</p>}
      <input className="search-input" type="search" placeholder="Search by name, place, or skill…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search HTEs" />
      {list.length === 0 ? <Card><EmptyState message="No HTEs match your search." /></Card> : (
        <div className="card-grid">
          {list.map((h) => {
            const left = h.slot_capacity - usedSlots(db, h.hte_id);
            const moa = activeMoaForHte(db, h.hte_id);
            return (
              <Card key={h.hte_id} title={h.company_name}>
                <p className="small">{h.address}</p>
                <p className="small muted">{h.qualifications || 'No specific qualifications listed.'}</p>
                <div className="badge-row">
                  <StatusBadge status={`${Math.max(left, 0)} slot(s) left`} tone={left > 0 ? 'success' : 'danger'} />
                  <StatusBadge status={moa ? `MOA ${moa.status}` : 'No MOA'} tone={moa?.status === 'Executed' ? 'success' : 'warning'} />
                </div>
                {canSelect && <button type="button" className="btn btn-sm" disabled={left <= 0} onClick={() => select(h)}>{left > 0 ? 'Select this HTE' : 'Full'}</button>}
              </Card>
            );
          })}
        </div>
      )}

      {proposing && (
        <Modal
          title="Propose a new HTE"
          onClose={() => setProposing(false)}
          footer={(
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setProposing(false)}>Cancel</button>
              <button type="submit" form="propose-form" className="btn">Submit proposal</button>
            </>
          )}
        >
          <form id="propose-form" onSubmit={propose} noValidate>
            <Field label="Company name" required error={errors.company_name}><input value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} /></Field>
            <Field label="Address" required error={errors.address}><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
            <Field label="Contact person" required error={errors.contact_person}><input value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} /></Field>
            <Field label="Contact email" required error={errors.contact_email} hint="Gmail, Yahoo, and other webmail addresses are accepted."><input type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} /></Field>
            <Field label="Qualifications / notes"><textarea rows={2} value={form.qualifications} onChange={(e) => setForm({ ...form, qualifications: e.target.value })} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
