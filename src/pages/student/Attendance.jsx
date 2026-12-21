import { useEffect, useState } from 'react';
import { LuCamera, LuLock, LuLogIn, LuLogOut, LuServer } from 'react-icons/lu';
import { useAuth, useData, useToast } from '../../context/hooks';
import { computeHours, formatDate } from '../../utils/helpers';
import { correctionDeadline, hhmm, localDate, to12h } from '../../utils/dtr';
import { Field, Modal, ProgressBar, StatusBadge } from '../../components/ui';

const MAX_PHOTO_MB = 5;

// Time In / Time Out with a photo. The time comes from the server, not the device
// (FR-3.01; in this frontend demo the browser clock stands in for the server).
function PhotoModal({ mode, onClose, onConfirm }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');

  function pick(f) {
    if (!f) return;
    if (!f.type.startsWith('image/')) return setError('Please take or choose a photo.');
    if (f.size > MAX_PHOTO_MB * 1024 * 1024) return setError(`Photo must be ${MAX_PHOTO_MB} MB or less.`);
    setError('');
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  return (
    <Modal
      title={mode === 'in' ? 'Time In — photo proof' : 'Time Out — photo proof'}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="button" className={`btn ${mode === 'in' ? 'btn-success' : ''}`} disabled={!file} onClick={() => onConfirm(file)}>
            Confirm Time {mode === 'in' ? 'In' : 'Out'}
          </button>
        </>
      )}
    >
      <p className="small muted">Take a photo at your workplace. The time is recorded by the server when you confirm.</p>
      <label className="drop-zone">
        <LuCamera size={22} aria-hidden="true" />
        <strong>{file ? file.name : 'Take a photo'}</strong>
        <span className="small muted">On a phone this opens the camera.</span>
        <input type="file" accept="image/*" capture="user" onChange={(e) => pick(e.target.files[0])} />
      </label>
      {error && <p className="field-error">{error}</p>}
      {preview && <img className="photo-preview" src={preview} alt="Your attendance photo" />}
    </Modal>
  );
}

// Correct a returned record within DTR_CORRECTION_DAYS days. The earlier version is kept in history.
function CorrectionModal({ entry, onClose, onSave }) {
  const [form, setForm] = useState({ time_in: entry.time_in, time_out: entry.time_out || '', note: '' });
  const [errors, setErrors] = useState({});
  const deadline = correctionDeadline(entry);
  const closed = deadline && new Date() > deadline;

  function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.time_in) errs.time_in = 'Required.';
    if (!form.time_out) errs.time_out = 'Required.';
    else if (form.time_out <= form.time_in || computeHours(form.time_in, form.time_out) <= 0) errs.time_out = 'Time out must be later than time in.';
    if (form.note.trim().length < 10) errs.note = 'Explain what you corrected (at least 10 characters).';
    setErrors(errs);
    if (!Object.keys(errs).length) onSave(form);
  }

  return (
    <Modal
      title={`Correct time record • ${formatDate(entry.entry_date)}`}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="dtr-correct" className="btn" disabled={closed}>Resubmit</button>
        </>
      )}
    >
      <div className="remarks"><strong>Supervisor remarks:</strong> {entry.remarks}</div>
      <p className="small muted">
        Originally {to12h(entry.time_in)} – {to12h(entry.time_out)}.{' '}
        {closed ? 'The correction window has closed. Contact your Coordinator.' : `Correct it by ${deadline?.toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}.`}
      </p>
      <form id="dtr-correct" onSubmit={submit} noValidate>
        <div className="form-grid">
          <Field label="Correct time in" required error={errors.time_in}><input type="time" value={form.time_in} onChange={(e) => setForm({ ...form, time_in: e.target.value })} /></Field>
          <Field label="Correct time out" required error={errors.time_out}><input type="time" value={form.time_out} onChange={(e) => setForm({ ...form, time_out: e.target.value })} /></Field>
        </div>
        <Field label="Explanation" required error={errors.note} hint="Say what was wrong and what proof you have (e.g., the HTE logbook).">
          <textarea rows={3} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        </Field>
      </form>
    </Modal>
  );
}

// Attendance tab of "DTR & Journal" (revised design).
export default function Attendance({ ctx }) {
  const { user } = useAuth();
  const { db, insert, update, audit } = useData();
  const toast = useToast();
  const [now, setNow] = useState(() => new Date());
  const [photo, setPhoto] = useState(null); // 'in' | 'out' | null
  const [correcting, setCorrecting] = useState(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const dep = ctx.dep;
  const today = localDate(now);
  const entries = db.dtrEntries.filter((e) => e.deployment_id === dep.deployment_id).sort((a, b) => b.entry_date.localeCompare(a.entry_date));
  const todays = entries.find((e) => e.entry_date === today);
  const open = todays?.status === 'Open' ? todays : null;
  const pct = Math.min(100, Math.round((ctx.hours / ctx.requiredHours) * 100));

  function timeIn(file) {
    const at = new Date();
    insert('dtrEntries', {
      deployment_id: dep.deployment_id, entry_date: localDate(at), time_in: hhmm(at), time_out: null, hours_logged: 0,
      photo_path: `uploads/dtr/${dep.deployment_id}-${localDate(at)}-in-${file.name}`, time_out_photo_path: null,
      status: 'Open', remarks: null, reviewed_by: null, reviewed_at: null, version: 1, correction_note: null, history: [],
    });
    audit(user.user_id, 'Time in', 'DTR_Entries', null);
    setPhoto(null);
    toast.show(`Timed in at ${to12h(hhmm(at))}.`);
  }

  function timeOut(file) {
    const at = new Date();
    const out = hhmm(at);
    const hours = computeHours(open.time_in, out);
    update('dtrEntries', open.dtr_id, {
      time_out: out, hours_logged: hours, status: 'Pending',
      time_out_photo_path: `uploads/dtr/${dep.deployment_id}-${open.entry_date}-out-${file.name}`,
    });
    audit(user.user_id, 'Time out', 'DTR_Entries', open.dtr_id);
    setPhoto(null);
    toast.show(`Timed out at ${to12h(out)} • ${hours.toFixed(1)} hours sent to your supervisor.`);
  }

  function saveCorrection(form) {
    const e = correcting;
    const lastNote = e.history?.[e.history.length - 1]?.note;
    const history = lastNote === e.remarks ? e.history : [...(e.history || []), { at: e.reviewed_at, by: e.reviewed_by, result: 'Returned', note: e.remarks, time_in: e.time_in, time_out: e.time_out }];
    update('dtrEntries', e.dtr_id, {
      time_in: form.time_in, time_out: form.time_out, hours_logged: computeHours(form.time_in, form.time_out),
      status: 'Pending', version: (e.version || 1) + 1, correction_note: form.note.trim(), remarks: null, history,
    });
    audit(user.user_id, 'Corrected returned time record', 'DTR_Entries', e.dtr_id);
    setCorrecting(null);
    toast.show('Corrected record sent to your supervisor. The earlier version is kept.');
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="banner-row">
          <div>
            <span className="small muted">Approved hours (counted toward completion)</span>
            <div className="hours-line">
              <span className="mono hours-big">{ctx.hours.toFixed(1)}</span>
              <span className="muted small">/ {ctx.requiredHours.toFixed(1)} hrs</span>
            </div>
            {ctx.pendingHours > 0 && <p className="small muted">{ctx.pendingHours.toFixed(1)} hours waiting for your supervisor&apos;s approval.</p>}
          </div>
          <span className="badge badge-navy">{pct}% complete</span>
        </div>
        <ProgressBar value={ctx.hours} max={ctx.requiredHours} />
      </section>

      <section className="card clock-card">
        <div>
          <span className={`status-pill ${open ? 'status-success' : 'status-neutral'}`}>
            <span className="dot" />{open ? `On shift since ${to12h(open.time_in)}` : todays ? 'Done for today' : 'Off shift'}
          </span>
          <p className="mono clock-time">{now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</p>
          <p className="small muted">{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
          <p className="small muted"><LuServer aria-hidden="true" /> Server time (Philippine Standard Time). Your device clock is not used.</p>
        </div>
        <div className="clock-actions">
          {!todays && <button type="button" className="btn btn-success btn-block" onClick={() => setPhoto('in')}><LuLogIn aria-hidden="true" /> Time In</button>}
          {open && <button type="button" className="btn btn-block" onClick={() => setPhoto('out')}><LuLogOut aria-hidden="true" /> Time Out</button>}
          {todays && !open && <p className="small muted">You already have a record for today.</p>}
        </div>
      </section>

      <section className="card card-flush">
        <div className="card-head padded">
          <h2>Daily Time Record (DTR) logs <span className="mono muted small">{entries.length} entries</span></h2>
          <span className="small muted"><LuLock aria-hidden="true" /> Approved entries are locked</span>
        </div>
        {entries.length === 0 ? <p className="muted small padded">No time records yet. Time in on your first day.</p> : (
          <ul className="log-list">
            {entries.map((e) => {
              const deadline = e.status === 'Returned' ? correctionDeadline(e) : null;
              const daysLeft = deadline ? Math.ceil((deadline - now) / 86400000) : null;
              return (
                <li key={e.dtr_id} className="log-row">
                  <div className="log-main">
                    <strong>{formatDate(e.entry_date)}</strong>
                    <span className="mono small">{to12h(e.time_in)} – {e.time_out ? to12h(e.time_out) : '…'} • {Number(e.hours_logged).toFixed(1)} h</span>
                    {e.correction_note && <span className="small note-line">Your correction: {e.correction_note}</span>}
                    {e.status === 'Returned' && <span className="remarks">{e.remarks}</span>}
                    {(e.history || []).map((h) => (
                      <span key={h.at} className="small muted">{h.result} {formatDate(h.at)}: {h.note}</span>
                    ))}
                  </div>
                  <div className="log-side">
                    <StatusBadge status={e.status === 'Pending' && e.version > 1 ? 'Corrected' : e.status === 'Open' ? 'On shift' : e.status} tone={e.status === 'Open' ? 'success' : undefined} />
                    {e.status === 'Returned' && (
                      <button type="button" className="btn btn-sm" disabled={daysLeft <= 0} onClick={() => setCorrecting(e)}>
                        {daysLeft > 0 ? `Correct (${daysLeft} day${daysLeft > 1 ? 's' : ''} left)` : 'Window closed'}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {photo && <PhotoModal mode={photo} onClose={() => setPhoto(null)} onConfirm={photo === 'in' ? timeIn : timeOut} />}
      {correcting && <CorrectionModal entry={correcting} onClose={() => setCorrecting(null)} onSave={saveCorrection} />}
    </div>
  );
}
