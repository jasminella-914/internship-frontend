import { useState } from 'react';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { HTE_RATING_QUESTIONS } from '../../data/mockData';
import { TODAY, fileNameFromPath, formatDate } from '../../utils/helpers';
import { weeklyAverage } from '../../utils/phase';
import { adviseeIds, adviseeOf, computedPartialGrade, gradeOf, readyToRelease, releaseChecklist } from '../../utils/coordinator';
import { EmptyState, Loading, Modal, PageHeader, StatusBadge } from '../../components/ui';

function EvaluationModal({ a, onClose }) {
  const { db } = useData();
  const evaluation = db.evaluations.find((e) => e.deployment_id === a.dep.deployment_id);
  const scores = evaluation ? db.evaluationScores.filter((s) => s.evaluation_id === evaluation.evaluation_id) : [];
  return (
    <Modal title={`HTE Evaluation • ${a.name}`} onClose={onClose}>
      {evaluation ? (
        <div className="stack small">
          <ul className="list-rows">
            {scores.map((s) => {
              const c = db.evaluationCriteria.find((x) => x.criterion_id === s.criterion_id);
              return <li key={s.score_id} className="list-row"><span>{c?.criterion_name || c?.name || 'Criterion'} <span className="muted">({c?.weight}%)</span></span><strong className="mono">{s.score}</strong></li>;
            })}
          </ul>
          <p>Weighted total: <strong className="mono">{Number(evaluation.total_score).toFixed(2)}</strong> • submitted {formatDate(evaluation.submitted_at)}</p>
          {evaluation.comments && <p className="note-box">{evaluation.comments}</p>}
        </div>
      ) : <p className="small muted">The HTE supervisor has not submitted the evaluation yet.</p>}
    </Modal>
  );
}

function ExitModal({ a, onClose }) {
  const { db } = useData();
  const exit = db.exitRequirements.find((x) => x.deployment_id === a.dep.deployment_id);
  const rating = db.hteRatings.find((r) => r.deployment_id === a.dep.deployment_id);
  return (
    <Modal title={`Exit Requirements • ${a.name}`} onClose={onClose}>
      <div className="stack small">
        <div>
          <h4>Self-assessment</h4>
          {exit ? <><p><strong>Skills gained:</strong> {exit.skills_gained}</p><p><strong>Reflection:</strong> {exit.reflection}</p></> : <p className="muted">Not submitted.</p>}
        </div>
        <div>
          <h4>Certificate of Completion</h4>
          <p>{exit?.certificate_path ? fileNameFromPath(exit.certificate_path) : <span className="muted">Not uploaded.</span>}</p>
        </div>
        <div>
          <h4>HTE rating by the student</h4>
          {rating ? (
            <>
              <ul className="check-list">{HTE_RATING_QUESTIONS.map((q, i) => <li key={q} className={rating.responses[`q${i + 1}`] ? 'ok' : ''}><span>{rating.responses[`q${i + 1}`] ? '✓' : '✗'}</span> {q}</li>)}</ul>
              <p>Would recommend the HTE: <strong>{rating.recommend}</strong>{rating.comments ? ` • “${rating.comments}”` : ''}</p>
            </>
          ) : <p className="muted">Not submitted.</p>}
        </div>
      </div>
    </Modal>
  );
}

export default function Grades() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, insert, update, audit } = useData();
  const toast = useToast();
  const [modal, setModal] = useState(null); // { kind, id }
  if (!ready) return <Loading />;

  const rows = adviseeIds(db, user).map((id) => adviseeOf(db, id)).filter((a) => a.dep && ['Ongoing', 'Completed'].includes(a.dep.status));
  const find = (id) => rows.find((a) => a.student.student_id === id);
  const open = modal ? find(modal.id) : null;
  const s = rows[0]?.settings;

  function release(a) {
    const value = computedPartialGrade(db, a);
    const existing = gradeOf(db, a.dep);
    const changes = { computed_grade: value, status: 'Released', computed_at: new Date().toISOString(), released_by: user.user_id, released_at: new Date().toISOString() };
    if (existing) update('grades', existing.grade_id, changes);
    else insert('grades', { deployment_id: a.dep.deployment_id, coordinator_assessment: null, ...changes });
    update('deployments', a.dep.deployment_id, { status: 'Completed', end_date: a.dep.end_date || TODAY });
    update('users', a.user.user_id, { is_active: false }); // FR-1.05: the account locks after release
    audit(user.user_id, 'Released partial grade and locked the student account', 'Grades', existing?.grade_id ?? null);
    toast.show(`Partial grade released for ${a.name}. Their records are now read-only.`);
    setModal(null);
  }

  return (
    <div className="stack">
      <PageHeader title="Grades & Release" subtitle="The system computes and releases a partial grade from the weekly reports and the HTE evaluation. The rest of the final grade is completed outside the system." />
      {s && <p className="small muted">Partial grade = weekly report average × {s.weekly_weight}% + HTE evaluation × {s.hte_weight}% (weights set by the OVCAA).</p>}
      {rows.length ? (
        <ul className="grade-rows">
          {rows.map((a) => {
            const checklist = releaseChecklist(db, a);
            const grade = gradeOf(db, a.dep);
            const released = grade?.status === 'Released';
            const partial = released && grade.computed_grade != null ? grade.computed_grade : computedPartialGrade(db, a);
            const avg = weeklyAverage(a.journals);
            const evaluation = db.evaluations.find((e) => e.deployment_id === a.dep.deployment_id);
            const canRelease = readyToRelease(db, a);
            return (
              <li key={a.student.student_id} className="card grade-row">
                <div className="grade-head">
                  <div>
                    <strong>{a.name}</strong>
                    <p className="small muted">{a.student.student_no} • {a.details?.hte?.company_name}</p>
                  </div>
                  <div className="grade-numbers small">
                    <span>Weekly avg <strong className="mono">{avg ?? '—'}</strong></span>
                    <span>HTE eval <strong className="mono">{evaluation ? Number(evaluation.total_score).toFixed(2) : '—'}</strong></span>
                    <span>Partial grade <strong className="mono big">{partial != null ? Number(partial).toFixed(2) : '—'}</strong></span>
                  </div>
                </div>
                <ul className="chips">
                  {checklist.map((c) => <li key={c.key}><StatusBadge status={`${c.ok ? '✓' : '•'} ${c.short}`} tone={c.ok ? 'success' : 'neutral'} /></li>)}
                </ul>
                <div className="row-actions">
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setModal({ kind: 'eval', id: a.student.student_id })}>HTE Evaluation</button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setModal({ kind: 'exit', id: a.student.student_id })}>Exit Items</button>
                  {released ? <StatusBadge status={`Released ${formatDate(grade.released_at)}`} tone="success" />
                    : canRelease ? <button type="button" className="btn btn-sm btn-success" onClick={() => setModal({ kind: 'release', id: a.student.student_id })}>Release Partial Grade</button>
                      : <span className="small muted">Release opens when all six items are done.</span>}
                </div>
              </li>
            );
          })}
        </ul>
      ) : <EmptyState message="No deployed students yet." />}

      {open && modal.kind === 'eval' && <EvaluationModal a={open} onClose={() => setModal(null)} />}
      {open && modal.kind === 'exit' && <ExitModal a={open} onClose={() => setModal(null)} />}
      {open && modal.kind === 'release' && (
        <Modal
          title="Release Partial Grade"
          onClose={() => setModal(null)}
          footer={<><button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button><button type="button" className="btn btn-success" onClick={() => release(open)}>Release to {open.user.first_name}</button></>}
        >
          <div className="stack small">
            <p>Partial grade for <strong>{open.name}</strong>: <strong className="mono">{computedPartialGrade(db, open)?.toFixed(2)}</strong></p>
            <p>After release the student sees the grade, the deployment is marked Completed, and the student&apos;s account is locked (read-only). This cannot be undone here.</p>
          </div>
        </Modal>
      )}
    </div>
  );
}
