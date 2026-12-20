import { useState } from 'react';
import { LuPlus } from 'react-icons/lu';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { TOR_TYPE_ID } from '../../data/mockData';
import { TODAY, formatDate, nextId } from '../../utils/helpers';
import { currentBatch, programBatches } from '../../utils/coordinator';
import { Field, Loading, Modal, PageHeader } from '../../components/ui';

// Add or edit one requirement. Changes apply to every student of the batch.
function RequirementModal({ type, batch, stats, studentIds, onClose }) {
  const { user } = useAuth();
  const { db, insert, update, audit } = useData();
  const toast = useToast();
  const [form, setForm] = useState({
    name: type?.name || '', phase: String(type?.phase || 1), verifier: type?.verifier || 'Coordinator',
    due_date: type?.due_date || '', instructions: type?.instructions || '', template_name: type?.template_name || '',
    is_sensitive: Boolean(type?.is_sensitive), is_required: type ? type.is_required : true, reset: false,
  });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const hasUploads = stats && stats.total - stats.pending > 0;

  function submit(e) {
    e.preventDefault();
    if (!form.name.trim()) { setError('Enter the requirement name.'); return; }
    if (form.due_date && form.due_date >= batch.so_date) { setError(`The due date must be before the Special Order request on ${formatDate(batch.so_date)}.`); return; }
    const fields = {
      name: form.name.trim(), phase: Number(form.phase), verifier: form.verifier, due_date: form.due_date || null,
      instructions: form.instructions.trim() || null, template_name: form.template_name || null,
      is_sensitive: form.is_sensitive, is_required: form.is_required,
    };
    if (type) {
      update('requirementTypes', type.requirement_type_id, { ...fields, updated_at: new Date().toISOString() });
      if (form.reset) {
        db.studentRequirements
          .filter((r) => r.requirement_type_id === type.requirement_type_id && studentIds.has(r.student_id))
          .forEach((r) => update('studentRequirements', r.requirement_id, { status: 'Pending', file_path: null, remarks: null, submitted_at: null, verified_by: null, verified_at: null }));
      }
      audit(user.user_id, `Updated requirement: ${fields.name}`, 'RequirementTypes', type.requirement_type_id);
      toast.show(`Saved "${fields.name}".${form.reset ? ' Students must upload it again.' : ''} Students are notified.`);
    } else {
      const id = nextId(db.requirementTypes, 'requirement_type_id');
      const num = Math.max(...db.requirementTypes.map((t) => t.num || 0)) + 1;
      insert('requirementTypes', {
        requirement_type_id: id, num, ...fields, source: 'Student', has_template: Boolean(fields.template_name),
        unlock: fields.phase === 3 ? 'acceptance' : null, custom: true, program_id: user.program_id, updated_at: new Date().toISOString(),
      });
      let reqId = nextId(db.studentRequirements, 'requirement_id');
      studentIds.forEach((sid) => {
        const dep = db.deployments.filter((d) => d.student_id === sid).pop();
        insert('studentRequirements', { requirement_id: reqId, student_id: sid, deployment_id: dep?.deployment_id ?? null, requirement_type_id: id, file_path: null, status: 'Pending', remarks: null, submitted_at: null, verified_by: null, verified_at: null });
        reqId += 1;
      });
      audit(user.user_id, `Added requirement: ${fields.name}`, 'RequirementTypes', id);
      toast.show(`Added "${fields.name}" as item ${num}. ${studentIds.size} students notified.`);
    }
    onClose();
  }

  return (
    <Modal
      title={type ? `Edit Requirement ${type.num}` : 'Add Requirement'}
      onClose={onClose}
      footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="submit" form="req-form" className="btn">{type ? 'Save Changes' : 'Add Requirement'}</button></>}
    >
      <form id="req-form" onSubmit={submit} noValidate className="stack">
        <Field label="Requirement name" required error={error}><input value={form.name} onChange={(e) => { set('name')(e); setError(''); }} placeholder="e.g., Drug Test Result" /></Field>
        <div className="form-grid">
          <Field label="Phase" required>
            <select value={form.phase} onChange={set('phase')}><option value="1">Phase 1 • Pre-OJT</option><option value="3">Phase 3 • Post-acceptance</option></select>
          </Field>
          <Field label="Verified by" required>
            <select value={form.verifier} onChange={set('verifier')}><option>Coordinator</option><option>OVCSAS</option></select>
          </Field>
        </div>
        <Field label="Own due date" hint="Leave blank to use the phase deadline."><input type="date" value={form.due_date} onChange={set('due_date')} /></Field>
        <Field label="Instructions for students"><textarea rows={2} value={form.instructions} onChange={set('instructions')} placeholder="e.g., Scan the original with the notary seal visible." /></Field>
        <Field label="Template or sample file (optional)" hint={form.template_name ? `Current: ${form.template_name}` : 'PDF or Word file students can download.'}>
          <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setForm({ ...form, template_name: e.target.files[0]?.name || form.template_name })} />
        </Field>
        <label className="check"><input type="checkbox" checked={form.is_required} onChange={set('is_required')} /> Required for every student (untick for “if any”)</label>
        <label className="check"><input type="checkbox" checked={form.is_sensitive} onChange={set('is_sensitive')} /> Sensitive (personal or health information; every view is logged)</label>
        {hasUploads && (
          <label className="check note-box">
            <input type="checkbox" checked={form.reset} onChange={set('reset')} />
            <span><strong>Students must upload it again.</strong> Tick this if the old uploads no longer fit (for example, you replaced the form). {stats.total - stats.pending} uploads will be cleared.</span>
          </label>
        )}
        {!type && <p className="small muted">Every student of the batch gets this item as Not uploaded, including students who already finished the phase.</p>}
      </form>
    </Modal>
  );
}

export default function RequirementsSetup() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, update, remove, audit } = useData();
  const toast = useToast();
  const batches = programBatches(db, user.program_id);
  const [batchId, setBatchId] = useState(() => currentBatch(db, user.program_id)?.batch_id ?? null);
  const batch = batches.find((b) => b.batch_id === batchId);
  const [dates, setDates] = useState({ p1: batch?.phase1_due || '', p3: batch?.phase3_due || '' });
  const [editing, setEditing] = useState(null); // a type, or 'new'
  if (!ready) return <Loading />;
  if (!batch) return <PageHeader title="Requirements Setup" subtitle="No batch is set up for your program yet." />;

  const studentIds = new Set(db.students.filter((s) => s.batch_id === batch.batch_id).map((s) => s.student_id));
  const types = db.requirementTypes
    .filter((t) => t.requirement_type_id !== TOR_TYPE_ID && (!t.program_id || t.program_id === user.program_id))
    .sort((a, b) => a.num - b.num);
  const statsOf = (typeId) => {
    const rows = db.studentRequirements.filter((r) => r.requirement_type_id === typeId && studentIds.has(r.student_id));
    const c = (s) => rows.filter((r) => r.status === s).length;
    return { total: rows.length, verified: c('Verified'), submitted: c('Submitted'), returned: c('Returned'), pending: c('Pending') };
  };
  const phaseDue = (phase) => (phase === 1 ? batch.phase1_due : batch.phase3_due);

  function pickBatch(id) {
    const b = batches.find((x) => x.batch_id === Number(id));
    setBatchId(b.batch_id);
    setDates({ p1: b.phase1_due, p3: b.phase3_due });
  }

  function saveDeadlines(e) {
    e.preventDefault();
    if (!dates.p1 || !dates.p3) { toast.show('Enter both deadlines.', 'warning'); return; }
    if (dates.p3 <= dates.p1) { toast.show('The Phase 3 deadline must come after the Phase 1 deadline.', 'warning'); return; }
    if (dates.p3 >= batch.so_date) { toast.show(`The Phase 3 deadline must be before the Special Order request on ${formatDate(batch.so_date)}.`, 'warning'); return; }
    if (dates.p1 === batch.phase1_due && dates.p3 === batch.phase3_due) { toast.show('No changes to the deadlines.'); return; }
    update('batches', batch.batch_id, { phase1_due: dates.p1, phase3_due: dates.p3 });
    audit(user.user_id, 'Changed requirement deadlines', 'Batches', batch.batch_id);
    toast.show(`Deadlines saved: Phase 1 ${formatDate(dates.p1)}, Phase 3 ${formatDate(dates.p3)}. ${studentIds.size} students notified.`);
  }

  function removeType(t) {
    const rows = db.studentRequirements.filter((r) => r.requirement_type_id === t.requirement_type_id).map((r) => r.requirement_id);
    remove('studentRequirements', rows);
    remove('requirementTypes', [t.requirement_type_id]);
    audit(user.user_id, `Removed requirement: ${t.name}`, 'RequirementTypes', t.requirement_type_id);
    toast.show(`Removed "${t.name}" from the checklist.`);
  }

  const group = (phase, title, note) => {
    const list = types.filter((t) => t.phase === phase);
    return (
      <section className="card card-flush">
        <div className="card-head padded">
          <div><h2>{title} <span className="muted small">• {list.length} items</span></h2><p className="small muted">{note}</p></div>
          <span className="small">Phase deadline: <strong>{formatDate(phaseDue(phase))}</strong></span>
        </div>
        <ul className="req-rows">
          {list.map((t) => {
            const st = statsOf(t.requirement_type_id);
            const due = t.due_date || phaseDue(phase);
            return (
              <li key={t.requirement_type_id} className="req-row">
                <span className="req-num">{t.num}</span>
                <div className="req-body">
                  <div className="req-title">{t.name}{t.custom && <span className="tag">Added</span>}{!t.is_required && <span className="tag">If any</span>}</div>
                  <p className="req-meta">Verified by {t.verifier}{t.is_sensitive ? ' • Sensitive' : ''}{t.template_name ? ` • Template: ${t.template_name}` : t.has_template ? ' • Has a template' : ''}</p>
                  {t.instructions && <p className="small">{t.instructions}</p>}
                  <p className="req-meta">{st.verified}/{st.total} verified{st.submitted ? ` • ${st.submitted} to check` : ''}{st.returned ? ` • ${st.returned} returned` : ''}{st.pending ? ` • ${st.pending} not uploaded` : ''}</p>
                </div>
                <div className="req-side">
                  <span className={`small ${due < TODAY ? 'text-danger' : ''}`}>Due {formatDate(due)}{t.due_date ? '' : ' (phase)'}</span>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setEditing(t)}>Edit</button>
                  {t.custom && <button type="button" className="btn btn-sm btn-danger-outline" onClick={() => removeType(t)}>Remove</button>}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    );
  };

  return (
    <div className="stack">
      <PageHeader
        title="Requirements Setup"
        subtitle="Set the requirements students upload and the deadlines for the batch. Changes show on every student's checklist right away."
        actions={<button type="button" className="btn" onClick={() => setEditing('new')}><LuPlus aria-hidden="true" /> Add Requirement</button>}
      />
      <form className="card stack" onSubmit={saveDeadlines}>
        <div className="card-head">
          <div><h2>Submission deadlines</h2><p className="small muted">Each requirement is due on its phase deadline unless it has its own due date. Uploads stay open after a deadline but are marked late.</p></div>
          <select value={batch.batch_id} onChange={(e) => pickBatch(e.target.value)} aria-label="Batch">
            {batches.map((b) => <option key={b.batch_id} value={b.batch_id}>{b.term}, {b.school_year}</option>)}
          </select>
        </div>
        <div className="form-grid form-grid-3">
          <Field label="Phase 1 • Pre-OJT requirements"><input type="date" value={dates.p1} onChange={(e) => setDates({ ...dates, p1: e.target.value })} /></Field>
          <Field label="Phase 3 • Post-acceptance requirements"><input type="date" value={dates.p3} onChange={(e) => setDates({ ...dates, p3: e.target.value })} /></Field>
          <div className="field field-end"><button type="submit" className="btn">Save Deadlines</button></div>
        </div>
        <p className="small muted">Phase 3 must end before the Special Order request on {formatDate(batch.so_date)}. Deployment starts {formatDate(batch.start_date)}.</p>
      </form>
      {group(1, 'Phase 1 • Pre-OJT requirements', 'Completed before the student can choose HTEs.')}
      {group(3, 'Phase 3 • Post-acceptance requirements', 'Uploaded after an HTE accepts the student.')}
      <p className="small muted">The Transcript of Records (TOR) eligibility check is recorded by the Department Chairperson and is not uploaded by students.</p>
      {editing && <RequirementModal type={editing === 'new' ? null : editing} batch={batch} stats={editing === 'new' ? null : statsOf(editing.requirement_type_id)} studentIds={studentIds} onClose={() => setEditing(null)} />}
    </div>
  );
}
