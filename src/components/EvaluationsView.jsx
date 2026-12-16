import { useState } from 'react';
import { useAuth, useData } from '../context/hooks';
import { scopedDeployments } from '../utils/selectors';
import { formatDate, fullName } from '../utils/helpers';
import { HTE_RATING_QUESTIONS } from '../data/mockData';
import { Card, DataTable, Modal } from './ui';

// FR-4.04: Chairperson sees individual scores of own program;
// OVCAA sees aggregated results per HTE. Students never see this screen.
export default function EvaluationsView({ mode }) {
  const { user } = useAuth();
  const { db } = useData();
  const [open, setOpen] = useState(null);
  const deps = scopedDeployments(db, user);

  const evalRows = deps
    .map((d) => ({ ...d, evaluation: db.evaluations.find((e) => e.deployment_id === d.deployment.deployment_id) }))
    .filter((d) => d.evaluation);
  const ratingRows = deps
    .map((d) => ({ ...d, rating: db.hteRatings.find((r) => r.deployment_id === d.deployment.deployment_id) }))
    .filter((d) => d.rating);
  const yesCount = (rating) => Object.values(rating.responses).filter(Boolean).length;

  if (mode === 'aggregated') {
    const byHte = db.htes.map((h) => {
      const evs = evalRows.filter((d) => d.hte.hte_id === h.hte_id);
      const rts = ratingRows.filter((d) => d.hte.hte_id === h.hte_id);
      const avg = evs.length ? evs.reduce((s, d) => s + Number(d.evaluation.total_score), 0) / evs.length : null;
      const ratingPct = rts.length ? (rts.reduce((s, d) => s + yesCount(d.rating), 0) / (rts.length * HTE_RATING_QUESTIONS.length)) * 100 : null;
      return { hte: h, evaluations: evs.length, avg, ratings: rts.length, ratingPct };
    }).filter((r) => r.evaluations || r.ratings);

    return (
      <Card title="Aggregated HTE Evaluation Results (all programs)">
        <DataTable
          rowKey={(r) => r.hte.hte_id}
          rows={byHte}
          empty="No evaluations or ratings submitted yet."
          columns={[
            { key: 'hte', label: 'HTE', render: (r) => r.hte.company_name },
            { key: 'evaluations', label: 'Interns Evaluated' },
            { key: 'avg', label: 'Avg. Intern Score', render: (r) => (r.avg === null ? '—' : r.avg.toFixed(2)) },
            { key: 'ratings', label: 'Student Ratings' },
            { key: 'ratingPct', label: 'Positive Rating', render: (r) => (r.ratingPct === null ? '—' : `${r.ratingPct.toFixed(0)}%`) },
          ]}
        />
      </Card>
    );
  }

  return (
    <>
      <Card title="HTE Evaluations of Interns">
        <DataTable
          rowKey={(d) => d.deployment.deployment_id}
          rows={evalRows}
          empty="No evaluations submitted yet."
          columns={[
            { key: 'student', label: 'Student', render: (d) => fullName(d.user) },
            { key: 'hte', label: 'HTE', render: (d) => d.hte.company_name },
            { key: 'score', label: 'Total Score', render: (d) => Number(d.evaluation.total_score).toFixed(2) },
            { key: 'date', label: 'Submitted', render: (d) => formatDate(d.evaluation.submitted_at) },
            { key: 'view', label: 'Details', render: (d) => <button type="button" className="btn btn-sm" onClick={() => setOpen(d)}>View</button> },
          ]}
        />
      </Card>
      <Card title="Student Ratings of HTEs">
        <DataTable
          rowKey={(d) => d.deployment.deployment_id}
          rows={ratingRows}
          empty="No student ratings yet."
          columns={[
            { key: 'student', label: 'Student', render: (d) => fullName(d.user) },
            { key: 'hte', label: 'HTE', render: (d) => d.hte.company_name },
            { key: 'yes', label: 'Positive Answers', render: (d) => `${yesCount(d.rating)} / ${HTE_RATING_QUESTIONS.length}` },
            { key: 'comments', label: 'Comments', render: (d) => d.rating.comments || '—' },
          ]}
        />
      </Card>
      {open && (
        <Modal title={`Evaluation — ${fullName(open.user)}`} onClose={() => setOpen(null)}>
          <ul className="plain-list">
            {db.evaluationScores.filter((s) => s.evaluation_id === open.evaluation.evaluation_id).map((s) => {
              const c = db.evaluationCriteria.find((x) => x.criterion_id === s.criterion_id);
              return (
                <li key={s.score_id}>
                  {c?.criterion_name}: <strong>{s.score} / {c?.max_score}</strong> (weight {c?.weight}%)
                  {s.comment && <div className="muted small">Comment: {s.comment}</div>}
                </li>
              );
            })}
          </ul>
          <p><strong>Total: {Number(open.evaluation.total_score).toFixed(2)}</strong></p>
        </Modal>
      )}
    </>
  );
}
