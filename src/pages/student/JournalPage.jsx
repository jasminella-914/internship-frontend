import { useState } from 'react';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { studentDeployment } from '../../utils/selectors';
import { Card, EmptyState, Field, Loading, Modal, PageHeader, StatusBadge } from '../../components/ui';

function JournalForm({ initial, usedWeeks, onSubmit, formId, submitLabel }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});

  function submit(e) {
    e.preventDefault();
    const errs = {};
    const week = Number(form.week_number);
    if (!Number.isInteger(week) || week < 1) errs.week_number = 'Enter a valid week number (1 or higher).';
    else if (usedWeeks.includes(week)) errs.week_number = `You already submitted a journal for week ${week}.`;
    if (form.activities.trim().length < 20) errs.activities = 'Describe your activities (at least 20 characters).';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onSubmit({ ...form, week_number: week });
  }

  return (
    <form id={formId} onSubmit={submit} noValidate>
      <Field label="Week number" required error={errors.week_number}>
        <input type="number" min="1" value={form.week_number} onChange={(e) => setForm({ ...form, week_number: e.target.value })} />
      </Field>
      <Field label="Activities" required error={errors.activities}>
        <textarea rows={3} value={form.activities} onChange={(e) => setForm({ ...form, activities: e.target.value })} />
      </Field>
      <Field label="Learning outcomes">
        <textarea rows={2} value={form.learning_outcomes} onChange={(e) => setForm({ ...form, learning_outcomes: e.target.value })} />
      </Field>
      <Field label="Challenges">
        <textarea rows={2} value={form.challenges} onChange={(e) => setForm({ ...form, challenges: e.target.value })} />
      </Field>
      {submitLabel && <button type="submit" className="btn">{submitLabel}</button>}
    </form>
  );
}

// FR-3.02 weekly journal, FR-3.04 resubmission of returned journals.
export default function JournalPage() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, insert, update } = useData();
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const [formKey, setFormKey] = useState(0);
  if (!ready) return <Loading />;

  const dep = studentDeployment(db, user.user_id);
  if (!dep || dep.status !== 'Ongoing') {
    return (
      <>
        <PageHeader title="Weekly Journal" />
        <Card><EmptyState message="Journals unlock when your deployment status is Ongoing." /></Card>
      </>
    );
  }

  const list = db.journals.filter((j) => j.deployment_id === dep.deployment_id).sort((a, b) => b.week_number - a.week_number);
  const usedWeeks = list.map((j) => j.week_number);
  const nextWeek = usedWeeks.length ? Math.max(...usedWeeks) + 1 : 1;

  function add(data) {
    insert('journals', { ...data, deployment_id: dep.deployment_id, status: 'Submitted', remarks: null, reviewed_by: null, reviewed_at: null });
    toast.show('Journal submitted to your supervisor.');
    setFormKey((k) => k + 1);
  }

  function resubmit(data) {
    update('journals', editing.journal_id, { ...data, status: 'Submitted' });
    toast.show('Corrected journal resubmitted.');
    setEditing(null);
  }

  return (
    <>
      <PageHeader title="Weekly Journal" subtitle="Submit one journal at the end of each internship week." />
      <Card title="New journal">
        <JournalForm key={formKey} formId="journal-new" initial={{ week_number: nextWeek, activities: '', learning_outcomes: '', challenges: '' }} usedWeeks={usedWeeks} onSubmit={add} submitLabel="Submit journal" />
      </Card>
      <Card title="My journals">
        {list.length === 0 ? <EmptyState message="No journals submitted yet." /> : (
          <ul className="req-list">
            {list.map((j) => (
              <li key={j.journal_id} className={`req-item req-${j.status.toLowerCase()}`}>
                <div className="req-main"><strong>Week {j.week_number}</strong><StatusBadge status={j.status} /></div>
                <p className="small">{j.activities}</p>
                {j.remarks && <div className="remarks">Supervisor remarks: {j.remarks}</div>}
                {j.status === 'Returned' && <div className="req-actions"><button type="button" className="btn btn-sm" onClick={() => setEditing(j)}>Edit & resubmit</button></div>}
              </li>
            ))}
          </ul>
        )}
      </Card>
      {editing && (
        <Modal
          title={`Correct journal — week ${editing.week_number}`}
          onClose={() => setEditing(null)}
          footer={(
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" form="journal-edit" className="btn">Resubmit</button>
            </>
          )}
        >
          <div className="remarks">Supervisor remarks: {editing.remarks}</div>
          <JournalForm formId="journal-edit" initial={{ ...editing, learning_outcomes: editing.learning_outcomes || '', challenges: editing.challenges || '' }} usedWeeks={usedWeeks.filter((w) => w !== editing.week_number)} onSubmit={resubmit} />
        </Modal>
      )}
    </>
  );
}
