import { useState } from 'react';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { scopedDeployments } from '../../utils/selectors';
import { evaluationTotal, formatDate, fullName, nextId } from '../../utils/helpers';
import { Card, EmptyState, Field, Loading, PageHeader } from '../../components/ui';

// FR-4.02 digital rubric with live weighted total (UI-04). Only the
// assigned supervisor can evaluate; the student never sees the result (FR-4.04).
export default function EvaluationPage() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, insert, audit } = useData();
  const toast = useToast();
  const [depId, setDepId] = useState('');
  const [scores, setScores] = useState({});
  const [comments, setComments] = useState({});
  const [errors, setErrors] = useState({});
  if (!ready) return <Loading />;

  const interns = scopedDeployments(db, user).filter((d) => ['Ongoing', 'Completed'].includes(d.deployment.status));
  const selected = interns.find((d) => d.deployment.deployment_id === Number(depId));
  const existing = selected && db.evaluations.find((e) => e.deployment_id === selected.deployment.deployment_id);
  const criteria = selected ? db.evaluationCriteria.filter((c) => c.program_id === selected.student.program_id) : [];
  const total = evaluationTotal(criteria, scores);

  function choose(id) {
    setDepId(id);
    setScores({});
    setComments({});
    setErrors({});
  }

  function submit(e) {
    e.preventDefault();
    const errs = {};
    criteria.forEach((c) => {
      const v = scores[c.criterion_id];
      if (v === undefined || v === '') errs[c.criterion_id] = 'Score is required.';
      else if (Number(v) < Number(c.min_score ?? 0) || Number(v) > Number(c.max_score)) errs[c.criterion_id] = `Score must be from ${c.min_score ?? 0} to ${c.max_score}.`; // DVR-05; revised rubric: 60–100
    });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (!window.confirm(`Submit the evaluation of ${fullName(selected.user)}? Total score: ${total}`)) return;

    const evaluationId = nextId(db.evaluations, 'evaluation_id');
    insert('evaluations', { evaluation_id: evaluationId, deployment_id: selected.deployment.deployment_id, supervisor_id: user.user_id, total_score: total, submitted_at: new Date().toISOString() });
    criteria.forEach((c) => insert('evaluationScores', { evaluation_id: evaluationId, criterion_id: c.criterion_id, score: Number(scores[c.criterion_id]), comment: comments[c.criterion_id]?.trim() || null }));
    audit(user.user_id, 'Submitted HTE evaluation', 'Evaluations', evaluationId);
    toast.show('Evaluation submitted.');
  }

  return (
    <>
      <PageHeader title="Evaluation Rubric" subtitle="Rate each criterion for your assigned intern." />
      <Card>
        <Field label="Intern">
          <select value={depId} onChange={(e) => choose(e.target.value)}>
            <option value="">— Select an intern —</option>
            {interns.map((d) => <option key={d.deployment.deployment_id} value={d.deployment.deployment_id}>{fullName(d.user)} ({d.program?.program_name})</option>)}
          </select>
        </Field>
        {!interns.length && <EmptyState message="No ongoing interns are assigned to you." />}
      </Card>

      {selected && existing && (
        <Card><EmptyState message={`Evaluation already submitted on ${formatDate(existing.submitted_at)} (total ${Number(existing.total_score).toFixed(2)}).`} /></Card>
      )}

      {selected && !existing && (
        <Card title={`Rubric — ${selected.program?.program_name}`}>
          <form onSubmit={submit} noValidate>
            {criteria.map((c) => (
              <div key={c.criterion_id} className="rubric-row">
                <Field label={`${c.criterion_name} (weight ${c.weight}%)`} required error={errors[c.criterion_id]}>
                  <input type="number" min={c.min_score ?? 0} max={c.max_score} step="1" value={scores[c.criterion_id] ?? ''} onChange={(e) => setScores({ ...scores, [c.criterion_id]: e.target.value })} placeholder={`${c.min_score ?? 0} – ${c.max_score}`} />
                </Field>
                <Field label="Comment (optional)">
                  <input value={comments[c.criterion_id] ?? ''} onChange={(e) => setComments({ ...comments, [c.criterion_id]: e.target.value })} />
                </Field>
              </div>
            ))}
            <p className="total-line">Weighted total: <strong>{total.toFixed(2)}</strong> / 100</p>
            <button type="submit" className="btn">Submit evaluation</button>
          </form>
        </Card>
      )}
    </>
  );
}
