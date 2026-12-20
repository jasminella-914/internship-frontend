import { useState } from 'react';
import { LuArrowDown, LuArrowUp, LuBuilding2, LuClock, LuMapPin, LuPlus, LuX } from 'react-icons/lu';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { EMAIL_PATTERN, formatDate } from '../../utils/helpers';
import { activeMoaForHte, usedSlots } from '../../utils/selectors';
import { moaValidity } from '../../utils/phase';
import { activeChoices, studentContext } from '../../utils/student';
import { Card, EmptyState, Field, Loading, Modal, PageHeader, StatusBadge } from '../../components/ui';
import PhaseStepper from '../../components/student/PhaseStepper';

const MAX_CHOICES = 3;
const EMPTY_PROPOSAL = { company_name: '', industry: '', address: '', contact_person: '', contact_email: '', contact_no: '', reason: '' };

function hteFacts(db, hte) {
  const moa = activeMoaForHte(db, hte.hte_id);
  return { left: Math.max(0, hte.slot_capacity - usedSlots(db, hte.hte_id)), moa, validity: moaValidity(moa) };
}

// Details of one HTE (bottom sheet on phones, dialog on larger screens).
function HteSheet({ db, hte, canAdd, onAdd, onClose }) {
  const { left, moa, validity } = hteFacts(db, hte);
  return (
    <Modal
      wide
      title={hte.company_name}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
          {canAdd && <button type="button" className="btn" disabled={!left || !validity.usable} onClick={onAdd}><LuPlus aria-hidden="true" /> Add to my choices</button>}
        </>
      )}
    >
      <div className="badge-row">
        <span className="badge badge-navy">{hte.industry}</span>
        <StatusBadge status={`MOA ${validity.label}`} tone={validity.tone} />
        <StatusBadge status={`${left} of ${hte.slot_capacity} slots left`} tone={left ? 'success' : 'danger'} />
      </div>
      <p>{hte.overview}</p>
      <dl className="kv-grid">
        <div className="kv"><dt><LuMapPin aria-hidden="true" /> Address</dt><dd>{hte.address}</dd></div>
        <div className="kv"><dt><LuClock aria-hidden="true" /> Schedule</dt><dd>{hte.schedule}</dd></div>
        <div className="kv"><dt>Qualifications</dt><dd>{hte.qualifications}</dd></div>
        <div className="kv"><dt>MOA</dt><dd>{moa ? `${moa.moa_code} • ${moa.expiration_date ? `valid until ${formatDate(moa.expiration_date)}` : moa.status}` : 'No MOA on record'}</dd></div>
      </dl>
      <h4>HTE-specific requirements</h4>
      {hte.hte_specific_reqs?.length ? (
        <ul className="plain-list small">{hte.hte_specific_reqs.map((r) => <li key={r}>• {r}</li>)}</ul>
      ) : <p className="small muted">None.</p>}
      <p className="small muted">If you are accepted, upload these as requirement 11 in Phase 3.</p>
    </Modal>
  );
}

// Propose a walk-in HTE that is not in the directory yet.
function ProposeModal({ onClose, onSubmit }) {
  const [form, setForm] = useState(EMPTY_PROPOSAL);
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const errs = {};
    ['company_name', 'address', 'contact_person', 'contact_email', 'reason'].forEach((k) => { if (!form[k].trim()) errs[k] = 'Required.'; });
    if (form.contact_email && !EMAIL_PATTERN.test(form.contact_email)) errs.contact_email = 'Enter a valid email.';
    setErrors(errs);
    if (!Object.keys(errs).length) onSubmit(form);
  }

  return (
    <Modal
      title="Propose a walk-in HTE"
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="propose-hte" className="btn">Send proposal</button>
        </>
      )}
    >
      <form id="propose-hte" onSubmit={submit} noValidate>
        <p className="small muted">Your Coordinator reviews the company and starts an MOA if it qualifies.</p>
        <Field label="Company name" required error={errors.company_name}><input value={form.company_name} onChange={set('company_name')} /></Field>
        <Field label="Industry"><input value={form.industry} onChange={set('industry')} placeholder="e.g., IT & Software" /></Field>
        <Field label="Address" required error={errors.address}><input value={form.address} onChange={set('address')} /></Field>
        <div className="form-grid">
          <Field label="Contact person" required error={errors.contact_person}><input value={form.contact_person} onChange={set('contact_person')} /></Field>
          <Field label="Contact email" required error={errors.contact_email}><input type="email" value={form.contact_email} onChange={set('contact_email')} /></Field>
          <Field label="Contact number"><input inputMode="numeric" value={form.contact_no} onChange={set('contact_no')} /></Field>
        </div>
        <Field label="Why this HTE?" required error={errors.reason}><textarea rows={3} value={form.reason} onChange={set('reason')} /></Field>
      </form>
    </Modal>
  );
}

// HTE Directory (revised design): browse anytime; in Phase 2 choose up to 3 or propose one.
export default function HteDirectory() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, insert, audit } = useData();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [industry, setIndustry] = useState('All');
  const [open, setOpen] = useState(null);
  const [picks, setPicks] = useState([]); // hte_ids in order of preference (not yet sent)
  const [proposing, setProposing] = useState(false);
  if (!ready) return <Loading />;

  const ctx = studentContext(db, user.user_id);
  const sent = activeChoices(ctx);
  const canChoose = ctx.phase === 2 && sent.length === 0;
  const htes = db.htes.filter((h) => h.status === 'Active');
  const industries = ['All', ...new Set(htes.map((h) => h.industry))];
  const list = htes
    .filter((h) => industry === 'All' || h.industry === industry)
    .filter((h) => `${h.company_name} ${h.location} ${h.industry} ${h.qualifications}`.toLowerCase().includes(search.toLowerCase()));
  const hteName = (id) => db.htes.find((h) => h.hte_id === id)?.company_name;

  function add(hteId) {
    if (picks.includes(hteId)) return;
    if (picks.length >= MAX_CHOICES) { toast.show(`You can choose up to ${MAX_CHOICES} HTEs.`, 'warning'); return; }
    setPicks([...picks, hteId]);
    setOpen(null);
  }
  function move(i, dir) {
    const next = [...picks];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    setPicks(next);
  }
  function submitChoices() {
    if (!window.confirm(`Send ${picks.length} choice${picks.length > 1 ? 's' : ''} to your Coordinator? You cannot change them after sending.`)) return;
    const at = new Date().toISOString();
    picks.forEach((hteId, i) => insert('hteChoices', {
      student_id: user.user_id, hte_id: hteId, rank: i + 1, reason: '', status: 'Pending', submitted_at: at, decided_by: null, decided_at: null, remarks: null,
    }));
    audit(user.user_id, 'Submitted HTE choices', 'HteChoices', null);
    setPicks([]);
    toast.show('Your HTE choices were sent to your Coordinator.');
  }
  function propose(form) {
    insert('hteProposals', { student_id: user.user_id, ...form, status: 'Pending', submitted_at: new Date().toISOString(), decided_by: null, decided_at: null, remarks: null });
    audit(user.user_id, `Proposed HTE: ${form.company_name}`, 'HteProposals', null);
    setProposing(false);
    toast.show('Proposal sent. Your Coordinator will review it.');
  }

  return (
    <div className="stack">
      <PhaseStepper ctx={ctx} viewing={2} />
      <PageHeader
        title="MSU at Naawan Partner HTE Directory"
        subtitle="Browse partner HTEs anytime. Once your pre-OJT requirements are verified, choose up to 3 in order of preference, or propose a walk-in HTE."
        actions={ctx.phase === 2 && <button type="button" className="btn btn-ghost" onClick={() => setProposing(true)}><LuPlus aria-hidden="true" /> Propose an HTE</button>}
      />

      {ctx.phase === 1 && (
        <div className="alert alert-info" role="note"><LuBuilding2 aria-hidden="true" /><div>You can choose HTEs after your Coordinator issues your Completion of Requirements Note (all 8 pre-OJT requirements verified).</div></div>
      )}

      {canChoose && (
        <Card title={`My choices (${picks.length}/${MAX_CHOICES})`} actions={<button type="button" className="btn btn-sm" disabled={!picks.length} onClick={submitChoices}>Send to Coordinator</button>}>
          {picks.length === 0 ? <p className="muted small">Open an HTE and choose &quot;Add to my choices&quot;. Your first choice is the one you want most.</p> : (
            <ol className="choice-list">
              {picks.map((id, i) => (
                <li key={id} className="choice-item">
                  <span className="req-num">{i + 1}</span>
                  <strong>{hteName(id)}</strong>
                  <span className="choice-actions">
                    <button type="button" className="icon-btn" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><LuArrowUp /></button>
                    <button type="button" className="icon-btn" aria-label="Move down" disabled={i === picks.length - 1} onClick={() => move(i, 1)}><LuArrowDown /></button>
                    <button type="button" className="icon-btn" aria-label="Remove" onClick={() => setPicks(picks.filter((x) => x !== id))}><LuX /></button>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      )}

      {ctx.choices.length > 0 && (
        <Card title="My HTE choices">
          <ol className="choice-list">
            {ctx.choices.map((c) => (
              <li key={c.choice_id} className="choice-item">
                <span className="req-num">{c.rank}</span>
                <div>
                  <strong>{hteName(c.hte_id)}</strong>
                  <p className="small muted">Sent {formatDate(c.submitted_at)}{c.remarks ? ` • ${c.remarks}` : ''}</p>
                </div>
                <StatusBadge status={c.status} tone={{ Pending: 'warning', Approved: 'info', Endorsed: 'navy', Accepted: 'success', 'Not used': 'neutral' }[c.status] || 'danger'} />
              </li>
            ))}
          </ol>
        </Card>
      )}

      {ctx.proposals.length > 0 && (
        <Card title="My proposed HTEs">
          <ul className="choice-list">
            {ctx.proposals.map((p) => (
              <li key={p.proposal_id} className="choice-item">
                <div><strong>{p.company_name}</strong><p className="small muted">{p.address} • sent {formatDate(p.submitted_at)}</p></div>
                <StatusBadge status={p.status} tone={{ Pending: 'warning', Approved: 'success' }[p.status] || 'danger'} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="toolbar">
        <input className="search-input" type="search" placeholder="Search by name, place, or skill…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search HTEs" />
        <div className="chips" role="group" aria-label="Filter by industry">
          {industries.map((i) => (
            <button key={i} type="button" className={`chip ${industry === i ? 'active' : ''}`} aria-pressed={industry === i} onClick={() => setIndustry(i)}>{i}</button>
          ))}
        </div>
      </div>

      {list.length === 0 ? <Card><EmptyState message="No HTEs match your search." /></Card> : (
        <div className="hte-grid">
          {list.map((h) => {
            const { left, validity } = hteFacts(db, h);
            const picked = picks.indexOf(h.hte_id);
            return (
              <article key={h.hte_id} className="hte-card">
                <div className="hte-head">
                  <span className="hte-icon"><LuBuilding2 aria-hidden="true" /></span>
                  <div>
                    <h3>{h.company_name}</h3>
                    <p className="small muted"><LuMapPin aria-hidden="true" /> {h.location}</p>
                  </div>
                </div>
                <div className="badge-row">
                  <span className="badge badge-navy">{h.industry}</span>
                  <StatusBadge status={`MOA ${validity.label}`} tone={validity.tone} />
                  <StatusBadge status={`${left}/${h.slot_capacity} slots`} tone={left ? 'success' : 'danger'} />
                </div>
                <p className="small hte-overview">{h.overview}</p>
                <div className="btn-row">
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setOpen(h)}>View details</button>
                  {canChoose && (picked >= 0
                    ? <span className="badge badge-success">Choice {picked + 1}</span>
                    : <button type="button" className="btn btn-sm" disabled={!left || !validity.usable || picks.length >= MAX_CHOICES} onClick={() => add(h.hte_id)}><LuPlus aria-hidden="true" /> Add</button>)}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {open && <HteSheet db={db} hte={open} canAdd={canChoose && !picks.includes(open.hte_id)} onAdd={() => add(open.hte_id)} onClose={() => setOpen(null)} />}
      {proposing && <ProposeModal onClose={() => setProposing(false)} onSubmit={propose} />}
    </div>
  );
}
