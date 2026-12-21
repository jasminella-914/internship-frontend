import { useState } from 'react';
import { LuSave, LuShield } from 'react-icons/lu';
import { useAuth, useData, useToast } from '../../context/hooks';
import { formatDate } from '../../utils/helpers';
import { currentWeek, journalDeadline } from '../../utils/phase';
import { Field, StatusBadge } from '../../components/ui';

const EMPTY = { activities: '', learning_outcomes: '', challenges: '' };

function draftKey(depId, week) {
  return `imms-journal-draft-${depId}-${week}`;
}
function loadDraft(depId, week) {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(draftKey(depId, week)) || '{}') };
  } catch {
    return EMPTY;
  }
}

function weekRange(start, week) {
  const from = new Date(`${start}T00:00:00`);
  from.setDate(from.getDate() + (week - 1) * 7);
  const to = new Date(from);
  to.setDate(from.getDate() + 6);
  const f = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${f(from)} – ${f(to)}`;
}

// One journal form. A draft is kept in this browser until the journal is submitted (FR-3.05).
function JournalForm({ depId, week, late, initial, onSubmit }) {
  const [form, setForm] = useState(() => initial || loadDraft(depId, week));
  const [errors, setErrors] = useState({});
  const toast = useToast();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function saveDraft() {
    try {
      localStorage.setItem(draftKey(depId, week), JSON.stringify(form));
      toast.show('Draft saved on this device.');
    } catch {
      toast.show('Could not save the draft on this device.', 'warning');
    }
  }

  function submit(e) {
    e.preventDefault();
    const errs = {};
    if (form.activities.trim().length < 20) errs.activities = 'Describe your activities (at least 20 characters).';
    if (form.learning_outcomes.trim().length < 10) errs.learning_outcomes = 'Write what you learned (at least 10 characters).';
    if (!form.challenges.trim()) errs.challenges = 'Write your challenges, or "None".';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (!window.confirm(`Submit your Week ${week} journal${late ? ' (late)' : ''}? It locks after you submit.`)) return;
    try { localStorage.removeItem(draftKey(depId, week)); } catch { /* ignore */ }
    onSubmit(form);
  }

  return (
    <form onSubmit={submit} noValidate>
      <Field label="Activities this week" required error={errors.activities}><textarea rows={3} value={form.activities} onChange={set('activities')} /></Field>
      <Field label="Learning outcomes" required error={errors.learning_outcomes}><textarea rows={2} value={form.learning_outcomes} onChange={set('learning_outcomes')} /></Field>
      <Field label="Challenges" required error={errors.challenges}><textarea rows={2} value={form.challenges} onChange={set('challenges')} /></Field>
      <div className="btn-row">
        {!initial && <button type="button" className="btn btn-ghost" onClick={saveDraft}><LuSave aria-hidden="true" /> Save draft</button>}
        <button type="submit" className="btn">{late ? 'Submit late' : 'Submit journal'}</button>
      </div>
    </form>
  );
}

// Weekly Journal tab (revised design): due Sunday 11:59 PM; a missed week can be
// submitted once, marked late; the Coordinator grades each journal.
export default function WeeklyJournal({ ctx }) {
  const { user } = useAuth();
  const { db, insert, update, audit } = useData();
  const toast = useToast();
  const dep = ctx.dep;
  const thisWeek = Math.max(1, currentWeek(dep.start_date));
  const journals = db.journals.filter((j) => j.deployment_id === dep.deployment_id);
  const weeks = Array.from({ length: thisWeek }, (_, i) => thisWeek - i);

  function submit(week, form, late) {
    insert('journals', {
      deployment_id: dep.deployment_id, week_number: week, ...form, status: 'Submitted', remarks: null,
      reviewed_by: null, reviewed_at: null, submitted_at: new Date().toISOString(), is_late: late,
      grade: null, grade_remarks: null, graded_by: null, graded_at: null, ai_score: null, ai_status: 'Pending',
    });
    audit(user.user_id, `Submitted week ${week} journal${late ? ' (late)' : ''}`, 'Journals', null);
    toast.show(`Week ${week} journal submitted.`);
  }

  function resubmit(j, form) {
    update('journals', j.journal_id, { ...form, status: 'Submitted', submitted_at: new Date().toISOString() });
    toast.show(`Week ${j.week_number} journal resubmitted.`);
  }

  return (
    <div className="stack">
      <section className="card">
        <h2>Weekly Internship Journal</h2>
        <p className="small muted">
          One journal per training week, due <strong>11:59 PM on the last day of the training week</strong>. A submitted journal locks.
          A missed week can be submitted once and is marked late. Your Coordinator grades each weekly report.
        </p>
        <p className="note-box small"><LuShield aria-hidden="true" /> Submitted journal text is checked by an AI-writing detection service. Only the text is sent, without your name or ID. A flag only asks your Coordinator to review; it never changes your grade by itself.</p>
      </section>

      {weeks.map((w) => {
        const j = journals.find((x) => x.week_number === w);
        const deadline = journalDeadline(dep.start_date, w);
        const current = w === thisWeek;
        return (
          <section key={w} className={`card week-card ${j ? '' : current ? 'due' : 'missed'}`}>
            <div className="card-head">
              <div>
                <h2>Week {w}</h2>
                <p className="small muted">{weekRange(dep.start_date, w)} • due {formatDate(deadline)}, 11:59 PM</p>
              </div>
              {j ? <StatusBadge status={j.status === 'Returned' ? 'Returned' : j.is_late ? 'Late' : 'On time'} tone={j.status === 'Returned' ? 'danger' : j.is_late ? 'warning' : 'success'} />
                : <StatusBadge status={current ? 'Due this week' : 'Missed'} tone={current ? 'navy' : 'danger'} />}
            </div>

            {j && j.status === 'Returned' && (
              <>
                <div className="remarks"><strong>Returned:</strong> {j.remarks}</div>
                <JournalForm depId={dep.deployment_id} week={w} initial={{ activities: j.activities, learning_outcomes: j.learning_outcomes || '', challenges: j.challenges || '' }} onSubmit={(f) => resubmit(j, f)} />
              </>
            )}
            {j && j.status !== 'Returned' && (
              <>
                <dl className="journal-text">
                  <dt>Activities</dt><dd>{j.activities}</dd>
                  <dt>Learning outcomes</dt><dd>{j.learning_outcomes}</dd>
                  <dt>Challenges</dt><dd>{j.challenges}</dd>
                </dl>
                <p className="small muted">
                  Submitted {j.submitted_at ? new Date(j.submitted_at).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }) : '—'} •{' '}
                  {j.grade != null ? <strong className="text-success">Grade {j.grade}{j.grade_remarks ? ` • ${j.grade_remarks}` : ''}</strong> : 'Waiting for your Coordinator\'s grade'}
                </p>
              </>
            )}
            {!j && (
              <>
                {!current && <p className="small text-danger">You missed this week. You can submit it once; it will be marked late.</p>}
                <JournalForm depId={dep.deployment_id} week={w} late={!current} onSubmit={(f) => submit(w, f, !current)} />
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}
