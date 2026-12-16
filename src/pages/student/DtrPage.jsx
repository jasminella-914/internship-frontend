import { useState } from 'react';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { studentDeployment } from '../../utils/selectors';
import { TODAY, approvedHours, computeHours, formatDate } from '../../utils/helpers';
import { Card, DataTable, Field, Loading, Modal, PageHeader, ProgressBar, StatusBadge, EmptyState } from '../../components/ui';

const MAX_PHOTO_MB = 5;

// DVR-03 validation shared by "new entry" and "edit returned entry".
function validate(form, existingDates) {
  const errs = {};
  if (!form.entry_date) errs.entry_date = 'Date is required.';
  else if (form.entry_date > TODAY) errs.entry_date = 'Date cannot be in the future.';
  else if (existingDates.includes(form.entry_date)) errs.entry_date = 'You already have an entry for this date.';
  if (!form.time_in) errs.time_in = 'Time in is required.';
  if (!form.time_out) errs.time_out = 'Time out is required.';
  else if (form.time_in && form.time_out <= form.time_in) errs.time_out = 'Time out must be later than time in.';
  else if (computeHours(form.time_in, form.time_out) <= 0) errs.time_out = 'Rendered hours must be greater than 0.';
  if (!form.photo_path) errs.photo = 'An attendance photo is required.';
  return errs;
}

function DtrForm({ initial, existingDates, onSubmit, submitLabel, formId }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});

  function pickPhoto(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setErrors((e) => ({ ...e, photo: 'Please choose an image file.' })); return; }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) { setErrors((e) => ({ ...e, photo: `Photo must be ${MAX_PHOTO_MB} MB or less.` })); return; }
    setErrors((e) => ({ ...e, photo: '' }));
    setForm((f) => ({ ...f, photo_path: `uploads/dtr/${file.name}`, photo_preview: URL.createObjectURL(file) }));
  }

  function submit(e) {
    e.preventDefault();
    const errs = validate(form, existingDates);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onSubmit({ ...form, hours_logged: computeHours(form.time_in, form.time_out) });
  }

  const hours = computeHours(form.time_in, form.time_out);
  return (
    <form id={formId} onSubmit={submit} noValidate>
      <div className="form-grid">
        <Field label="Date" required error={errors.entry_date}>
          <input type="date" max={TODAY} value={form.entry_date} onChange={(e) => setForm({ ...form, entry_date: e.target.value })} />
        </Field>
        <Field label="Time in" required error={errors.time_in}>
          <input type="time" value={form.time_in} onChange={(e) => setForm({ ...form, time_in: e.target.value })} />
        </Field>
        <Field label="Time out" required error={errors.time_out}>
          <input type="time" value={form.time_out} onChange={(e) => setForm({ ...form, time_out: e.target.value })} />
        </Field>
      </div>
      <p className="small muted">Computed hours: <strong>{hours}</strong> (1-hour lunch break deducted for 5+ hours)</p>
      <Field label="Attendance photo" required error={errors.photo} hint="On a phone this opens the camera.">
        <input type="file" accept="image/*" capture="environment" onChange={(e) => pickPhoto(e.target.files[0])} />
      </Field>
      {form.photo_preview && <img className="photo-preview" src={form.photo_preview} alt="Attendance preview" />}
      {!form.photo_preview && form.photo_path && <p className="small muted">Current photo: {form.photo_path.split('/').pop()}</p>}
      {submitLabel && <button type="submit" className="btn">{submitLabel}</button>}
    </form>
  );
}

// FR-3.01 DTR submission, FR-3.04 resubmission, FR-3.05 approved-hours total, UI-03.
export default function DtrPage() {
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
        <PageHeader title="Daily Time Record" />
        <Card><EmptyState message="The DTR unlocks when your deployment status is Ongoing (after clearance and the Special Order)." /></Card>
      </>
    );
  }

  const entries = db.dtrEntries.filter((e) => e.deployment_id === dep.deployment_id).sort((a, b) => b.entry_date.localeCompare(a.entry_date));
  const total = approvedHours(db.dtrEntries, dep.deployment_id);
  const blank = { entry_date: TODAY, time_in: '08:00', time_out: '17:00', photo_path: '', photo_preview: '' };

  function addEntry(data) {
    insert('dtrEntries', { ...data, deployment_id: dep.deployment_id, status: 'Pending', remarks: null, reviewed_by: null, reviewed_at: null });
    toast.show('DTR entry submitted to your supervisor.');
    setFormKey((k) => k + 1); // resets the form
  }

  function resubmit(data) {
    // Remarks stay on the record so the review history is preserved (NFR-INT-03).
    update('dtrEntries', editing.dtr_id, { ...data, status: 'Pending' });
    toast.show('Corrected entry resubmitted.');
    setEditing(null);
  }

  return (
    <>
      <PageHeader title="Daily Time Record" subtitle="Log your attendance every day with a photo." />
      <Card title="Approved hours">
        <p><strong>{total}</strong> of {dep.target_hours} hours (only entries approved by your supervisor are counted)</p>
        <ProgressBar value={total} max={dep.target_hours} />
      </Card>
      <Card title="New DTR entry">
        <DtrForm key={formKey} formId="dtr-new" initial={blank} existingDates={entries.map((e) => e.entry_date)} onSubmit={addEntry} submitLabel="Submit entry" />
      </Card>
      <Card title="My entries">
        <DataTable
          rowKey="dtr_id"
          rows={entries}
          empty="No DTR entries yet."
          columns={[
            { key: 'entry_date', label: 'Date', render: (e) => formatDate(e.entry_date) },
            { key: 'time_in', label: 'In' },
            { key: 'time_out', label: 'Out' },
            { key: 'hours_logged', label: 'Hours' },
            { key: 'status', label: 'Status', render: (e) => <StatusBadge status={e.status} /> },
            { key: 'remarks', label: 'Remarks', render: (e) => e.remarks || '—' },
            { key: 'act', label: 'Action', render: (e) => (e.status === 'Returned' ? <button type="button" className="btn btn-sm" onClick={() => setEditing(e)}>Edit & resubmit</button> : '—') },
          ]}
        />
      </Card>
      {editing && (
        <Modal
          title="Correct returned DTR entry"
          onClose={() => setEditing(null)}
          footer={(
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" form="dtr-edit" className="btn">Resubmit</button>
            </>
          )}
        >
          <div className="remarks">Supervisor remarks: {editing.remarks}</div>
          <DtrForm
            formId="dtr-edit"
            initial={editing}
            existingDates={entries.filter((e) => e.dtr_id !== editing.dtr_id).map((e) => e.entry_date)}
            onSubmit={resubmit}
          />
        </Modal>
      )}
    </>
  );
}
