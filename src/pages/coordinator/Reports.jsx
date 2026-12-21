import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LuLock, LuSearch } from 'react-icons/lu';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { formatDate } from '../../utils/helpers';
import { to12h } from '../../utils/dtr';
import { aiLabel, journalDeadline, weeklyAverage } from '../../utils/phase';
import { adviseeIds, adviseeOf } from '../../utils/coordinator';
import { EmptyState, Field, Loading, Modal, PageHeader, StatusBadge } from '../../components/ui';
import IssueFormModal from '../../components/coordinator/IssueFormModal';

const REVIEW_OPTIONS = [
  'Talked with the student; the work is their own',
  'Talked with the student; asked them to rewrite in their own words',
  'Will discuss at the next monitoring visit',
];

function weekRange(start, week) {
  const from = new Date(`${start}T00:00:00`);
  from.setDate(from.getDate() + (week - 1) * 7);
  const to = new Date(from);
  to.setDate(from.getDate() + 6);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return `${formatDate(iso(from))} – ${formatDate(iso(to))}`;
}

// Sentence scores spread around the journal's overall score (sample highlights for the demo).
function sentenceScores(j) {
  const text = [j.activities, j.learning_outcomes, j.challenges].filter(Boolean).join(' ');
  const parts = text.match(/[^.!?]+[.!?]*/g) || [text];
  return parts.map((t, i) => {
    const wobble = ((((i + 1) * 37 + t.length) % 21) - 10) / 100;
    return { text: t.trim(), score: Math.max(0.01, Math.min(0.99, (j.ai_score ?? 0) + wobble)) };
  }).filter((x) => x.text);
}

function AiModal({ a, journal, onClose }) {
  const { user } = useAuth();
  const { update, audit } = useData();
  const toast = useToast();
  const [choice, setChoice] = useState(REVIEW_OPTIONS[0]);
  const s = a.settings;
  const label = aiLabel(journal, s);
  const pct = journal.ai_score != null ? Math.round(journal.ai_score * 100) : null;
  const mark = (score) => (score >= s.ai_flag_threshold ? 'hl-high' : score >= s.ai_mixed_from ? 'hl-mid' : '');

  function review() {
    update('journals', journal.journal_id, { ai_review_note: choice, ai_reviewed_at: new Date().toISOString() });
    audit(user.user_id, `Reviewed AI check of week ${journal.week_number}: ${choice}`, 'Journals', journal.journal_id);
    toast.show('Review recorded in the audit log.');
    onClose();
  }

  return (
    <Modal title={`AI Detection Result • Week ${journal.week_number}`} onClose={onClose}>
      <div className="stack small">
        <div className="kv-grid">
          <div className="kv"><span>AI-likelihood score</span><strong className={`mono text-${label.tone}`}>{pct != null ? `${pct}%` : '—'}</strong></div>
          <div className="kv"><span>Result</span><strong>{label.label}</strong></div>
        </div>
        {pct != null && (
          <div>
            <p><strong>Sentence highlights</strong> <span className="muted">• <span className="hl-high">{Math.round(s.ai_flag_threshold * 100)}% and up</span> <span className="hl-mid">{Math.round(s.ai_mixed_from * 100)}–{Math.round(s.ai_flag_threshold * 100) - 1}%</span></span></p>
            <p className="note-box">{sentenceScores(journal).map((x, i) => <span key={i} className={mark(x.score)} title={`${Math.round(x.score * 100)}%`}>{x.text} </span>)}</p>
          </div>
        )}
        <div className="alert alert-info" role="note"><div><strong>Use this as a signal, not proof.</strong> Detectors make mistakes, especially with short texts and writers whose first language is not English. Do not lower a grade from the score alone; talk with the student first. Only the journal text was checked, without the student&apos;s name or ID. Students and HTE supervisors do not see this result.</div></div>
        {journal.ai_review_note ? (
          <p className="note-box"><strong>Reviewed {formatDate(journal.ai_reviewed_at)}:</strong> {journal.ai_review_note}</p>
        ) : label.tone !== 'success' && pct != null && (
          <div className="stack">
            <Field label="Record your review (kept in the audit log)">
              <select value={choice} onChange={(e) => setChoice(e.target.value)}>{REVIEW_OPTIONS.map((o) => <option key={o}>{o}</option>)}</select>
            </Field>
            <button type="button" className="btn" onClick={review}>Mark as Reviewed</button>
          </div>
        )}
      </div>
    </Modal>
  );
}

function ReportCard({ a, j, onAi, onIssue }) {
  const { user } = useAuth();
  const { update, audit } = useData();
  const toast = useToast();
  const [grade, setGrade] = useState('');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const label = aiLabel(j, a.settings);
  const pct = j.ai_score != null ? Math.round(j.ai_score * 100) : null;

  function save(e) {
    e.preventDefault();
    const n = Number(grade);
    if (grade === '' || !Number.isInteger(n) || n < 0 || n > 100) { setError('Enter a whole number from 0 to 100.'); return; }
    update('journals', j.journal_id, { grade: n, grade_remarks: remarks.trim() || null, graded_by: user.user_id, graded_at: new Date().toISOString() });
    audit(user.user_id, `Graded week ${j.week_number} report (${n})`, 'Journals', j.journal_id);
    toast.show(`Week ${j.week_number} graded ${n}/100. ${a.name} can now see the grade.`);
  }

  return (
    <article className="card report-card">
      <div className="card-head">
        <div>
          <h3>Week {j.week_number}</h3>
          <p className="small muted">{weekRange(a.dep.start_date, j.week_number)} • submitted {formatDate(j.submitted_at)} (due {formatDate(journalDeadline(a.dep.start_date, j.week_number))})</p>
        </div>
        <div className="chips">
          <StatusBadge status={j.is_late ? 'Late' : 'On time'} tone={j.is_late ? 'danger' : 'success'} />
          {j.grade != null && <StatusBadge status={`Graded ${j.grade}/100`} tone="navy" />}
          {j.status === 'Returned' && <StatusBadge status="Returned by supervisor" />}
        </div>
      </div>
      <div className={`ai-strip tone-${label.tone}`}>
        <strong>AI check</strong>
        {pct != null && <span className="ai-meter"><span style={{ width: `${pct}%` }} /></span>}
        <span>{pct != null ? `${pct}% • ` : ''}{label.label}{j.ai_review_note ? ' • reviewed' : ''}</span>
        <button type="button" className="btn btn-sm btn-ghost" onClick={onAi}>View details</button>
      </div>
      <div className="journal-text small">
        <p><strong>Activities:</strong> {j.activities}</p>
        {j.learning_outcomes && <p><strong>Learning outcomes:</strong> {j.learning_outcomes}</p>}
        {j.challenges && <p><strong>Challenges:</strong> {j.challenges} <button type="button" className="link-btn" onClick={onIssue}>Log as issue</button></p>}
      </div>
      {j.grade == null ? (
        j.status === 'Returned' ? <p className="small muted">Waiting for the student to revise this journal.</p> : (
          <form className="grade-form" onSubmit={save} noValidate>
            <Field label="Grade" required error={error}><input type="number" min="0" max="100" step="1" value={grade} onChange={(e) => { setGrade(e.target.value); setError(''); }} placeholder="0–100" /></Field>
            <Field label="Remarks for the student (optional)"><input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="What was good, what to improve" /></Field>
            <div className="field field-end"><button type="submit" className="btn">Save Grade</button></div>
            <p className="small muted">The grade locks once saved. The student sees it with your remarks, and the weekly average counts toward the partial grade.</p>
          </form>
        )
      ) : (
        <p className="small locked-line"><LuLock aria-hidden="true" /> <strong>{j.grade}/100.</strong> {j.grade_remarks || <span className="muted">No remarks.</span>} <span className="muted">• graded {formatDate(j.graded_at)}</span></p>
      )}
    </article>
  );
}

function DtrList({ a }) {
  const [filter, setFilter] = useState('All');
  const entries = [...a.dtr.entries].sort((x, y) => y.entry_date.localeCompare(x.entry_date));
  const shown = filter === 'All' ? entries : entries.filter((e) => e.status === filter);
  return (
    <div className="stack">
      <div className="kv-grid small">
        <div className="kv"><span>Approved</span><strong className="mono">{a.dtr.approved.toFixed(1)} / {a.requiredHours} hrs</strong></div>
        <div className="kv"><span>Pending at supervisor</span><strong className="mono">{a.dtr.pending.toFixed(1)} hrs</strong></div>
        <div className="kv"><span>Returned</span><strong className="mono">{a.dtr.returned}</strong></div>
      </div>
      <div className="tabs" role="tablist">
        {['All', 'Pending', 'Approved', 'Returned'].map((f) => <button key={f} type="button" role="tab" aria-selected={filter === f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>{f}</button>)}
      </div>
      <p className="small muted">Read-only. The HTE supervisor approves or returns time records.</p>
      {shown.length ? (
        <ul className="log-list">
          {shown.map((e) => (
            <li key={e.dtr_id} className="log-row">
              <div className="log-main">
                <strong>{formatDate(e.entry_date)}</strong>
                <span className="small muted">{to12h(e.time_in)} – {e.time_out ? to12h(e.time_out) : '—'} • photo at time in and out{e.version > 1 ? ` • corrected (v${e.version})` : ''}</span>
                {e.remarks && e.status === 'Returned' && <span className="small text-danger">Returned: {e.remarks}</span>}
                {e.correction_note && <span className="small muted">Correction: {e.correction_note}</span>}
              </div>
              <div className="log-side"><span className="mono small">{Number(e.hours_logged || 0).toFixed(1)} h</span><StatusBadge status={e.status} /></div>
            </li>
          ))}
        </ul>
      ) : <EmptyState message="No time records match this filter." />}
    </div>
  );
}

function StudentReports({ a, onClose }) {
  const [tab, setTab] = useState('weekly');
  const [ai, setAi] = useState(null);
  const [issue, setIssue] = useState(null);
  const list = [...a.journals].sort((x, y) => ((x.grade == null) === (y.grade == null) ? y.week_number - x.week_number : x.grade == null ? -1 : 1));
  const avg = weeklyAverage(a.journals);
  const flagged = a.journals.filter((j) => j.ai_score != null && j.ai_score >= a.settings.ai_mixed_from).length;
  const supervisor = a.details?.supervisorUser;

  return (
    <>
      <Modal title={a.name} onClose={onClose} wide>
        <div className="stack">
          <p className="small muted">{a.student.student_no}{a.details?.hte ? ` • ${a.details.hte.company_name}` : ''}{supervisor ? ` • Supervisor: ${supervisor.first_name} ${supervisor.last_name}` : ''}</p>
          <div className="tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'weekly'} className={tab === 'weekly' ? 'active' : ''} onClick={() => setTab('weekly')}>Weekly Reports</button>
            <button type="button" role="tab" aria-selected={tab === 'dtr'} className={tab === 'dtr' ? 'active' : ''} onClick={() => setTab('dtr')}>Daily Time Record</button>
          </div>
          {tab === 'weekly' ? (
            <div className="stack">
              <div className="kv-grid small">
                <div className="kv"><span>Submitted</span><strong className="mono">{a.journals.length}</strong></div>
                <div className="kv"><span>To grade</span><strong className={`mono ${a.ungraded.length ? 'text-warning' : ''}`}>{a.ungraded.length}</strong></div>
                <div className="kv"><span>Average grade</span><strong className="mono">{avg ?? '—'}</strong></div>
                <div className="kv"><span>Late • AI flagged</span><strong className="mono">{a.journals.filter((j) => j.is_late).length} • {flagged}</strong></div>
              </div>
              {a.missed.length > 0 && <div className="alert alert-danger" role="note"><div>No journal yet for week {a.missed.join(', ')}. The student may submit each missed week once (marked late).</div></div>}
              {list.length ? list.map((j) => <ReportCard key={j.journal_id} a={a} j={j} onAi={() => setAi(j)} onIssue={() => setIssue(j)} />) : <EmptyState message="No weekly reports submitted yet." />}
            </div>
          ) : <DtrList a={a} />}
        </div>
      </Modal>
      {ai && <AiModal a={a} journal={a.journals.find((j) => j.journal_id === ai.journal_id)} onClose={() => setAi(null)} />}
      {issue && <IssueFormModal students={[{ id: a.student.student_id, name: a.name, dep: a.dep }]} initial={{ student_id: a.student.student_id, source: 'Journal', description: `Week ${issue.week_number}: ${issue.challenges}` }} onClose={() => setIssue(null)} />}
    </>
  );
}

export default function Reports() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db } = useData();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  if (!ready) return <Loading />;

  const all = adviseeIds(db, user).map((id) => adviseeOf(db, id)).filter((a) => a.journals.length || a.dtr.entries.length);
  const needle = q.trim().toLowerCase();
  const rows = all
    .filter((a) => !needle || a.name.toLowerCase().includes(needle) || a.student.student_no.includes(needle) || (a.details?.hte?.company_name || '').toLowerCase().includes(needle))
    .map((a) => ({ a, aiFlag: a.ungraded.filter((j) => j.ai_score != null && j.ai_score >= a.settings.ai_flag_threshold).length }))
    .sort((x, y) => y.aiFlag - x.aiFlag || y.a.ungraded.length - x.a.ungraded.length || x.a.name.localeCompare(y.a.name));
  const openId = Number(params.get('student')) || null;
  const open = openId ? all.find((a) => a.student.student_id === openId) : null;
  const totalToGrade = all.reduce((n, a) => n + a.ungraded.length, 0);
  const pendingHrs = all.reduce((n, a) => n + a.dtr.pending, 0);
  const setOpen = (id) => { const next = new URLSearchParams(params); if (id) next.set('student', id); else next.delete('student'); setParams(next, { replace: true }); };

  return (
    <div className="stack">
      <PageHeader title="DTR & Weekly Reports" subtitle="Select a student to grade their weekly reports and view their daily time record." />
      <div className="toolbar">
        <p className="small muted">{all.length} students • <span className={totalToGrade ? 'text-warning' : ''}>{totalToGrade} {totalToGrade === 1 ? 'report' : 'reports'} to grade</span> • {pendingHrs.toFixed(1)} hrs pending at supervisors</p>
        <label className="search-box"><LuSearch aria-hidden="true" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, ID or HTE…" aria-label="Search" /></label>
      </div>
      {rows.length ? (
        <section className="card card-flush">
          <ul className="report-rows">
            {rows.map(({ a, aiFlag }) => {
              const pct = Math.min(100, (a.dtr.approved / a.requiredHours) * 100);
              const avg = weeklyAverage(a.journals);
              return (
                <li key={a.student.student_id}>
                  <button type="button" className="report-row" onClick={() => setOpen(a.student.student_id)}>
                    <span className="student-who"><strong>{a.name}</strong><span className="small muted">{a.student.student_no}{a.details?.hte ? ` • ${a.details.hte.company_name}` : ''}</span></span>
                    <span className="student-progress">
                      <span className="progress"><span className="progress-fill" style={{ width: `${pct}%` }} /></span>
                      <span className="small muted mono">{a.dtr.approved.toFixed(1)} / {a.requiredHours} hrs{a.dtr.pending ? ` • ${a.dtr.pending.toFixed(1)} pending` : ''}{a.dtr.returned ? ` • ${a.dtr.returned} returned` : ''}</span>
                    </span>
                    <span className="student-flags">
                      <span className="small">{a.journals.length} reports{avg != null ? ` • avg ${avg}` : ''}</span>
                      {a.ungraded.length ? <StatusBadge status={`${a.ungraded.length} to grade`} tone="warning" /> : a.journals.length ? <StatusBadge status="All graded" tone="success" /> : null}
                      {aiFlag > 0 && <StatusBadge status={`${aiFlag} AI flag`} tone="danger" />}
                      {a.missed.length > 0 && <StatusBadge status={`${a.missed.length} missed`} tone="danger" />}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : <EmptyState message={q ? 'No students match your search.' : 'No time records or weekly reports yet. They start once students are deployed.'} />}
      {open && <StudentReports a={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
