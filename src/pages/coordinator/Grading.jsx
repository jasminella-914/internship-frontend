import { useState } from 'react';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { scopedDeployments } from '../../utils/selectors';
import { TODAY, computeGrade, fullName } from '../../utils/helpers';
import { Alert, Card, DataTable, Loading, Modal, PageHeader, StatusBadge } from '../../components/ui';
import ReportsPanel from '../../components/ReportsPanel';

// FR-4.05 recommended grade, FR-4.06 review & release, FR-1.05 account lock, UI-05.
export default function Grading() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, insert, update, audit } = useData();
  const toast = useToast();
  const [assessment, setAssessment] = useState({}); // deployment_id -> value typed by coordinator
  const [releasing, setReleasing] = useState(null);
  if (!ready) return <Loading />;

  const rows = scopedDeployments(db, user)
    .filter((d) => ['Ongoing', 'Completed'].includes(d.deployment.status))
    .map((d) => {
      const id = d.deployment.deployment_id;
      const evaluation = db.evaluations.find((e) => e.deployment_id === id);
      const grade = db.grades.find((g) => g.deployment_id === id);
      const components = db.gradeComponents.filter((c) => c.program_id === d.student.program_id);
      const assess = assessment[id] ?? grade?.coordinator_assessment ?? '';
      const preview = evaluation && assess !== '' ? computeGrade({ components, evaluationScore: evaluation.total_score, hours: d.hours, targetHours: d.deployment.target_hours, coordinatorAssessment: assess }) : null;
      return { ...d, evaluation, grade, components, assess, preview };
    });

  function saveGrade(r) {
    const value = Number(r.assess);
    if (!r.evaluation) { toast.show('The HTE evaluation has not been submitted yet.', 'danger'); return; }
    if (r.assess === '' || Number.isNaN(value) || value < 0 || value > 100) { toast.show('Coordinator assessment must be from 0 to 100.', 'danger'); return; }
    const changes = { computed_grade: r.preview, coordinator_assessment: value, status: 'Computed', computed_at: new Date().toISOString() };
    if (r.grade) update('grades', r.grade.grade_id, changes);
    else insert('grades', { deployment_id: r.deployment.deployment_id, released_by: null, released_at: null, ...changes });
    toast.show(`Recommended grade computed: ${r.preview.toFixed(2)}`);
  }

  function release() {
    const r = releasing;
    update('grades', r.grade.grade_id, { status: 'Released', released_by: user.user_id, released_at: new Date().toISOString() });
    update('deployments', r.deployment.deployment_id, { status: 'Completed', end_date: r.deployment.end_date || TODAY });
    update('users', r.user.user_id, { is_active: false }); // FR-1.05 automatic account lock
    audit(user.user_id, 'Released grade and locked student account', 'Grades', r.grade.grade_id);
    toast.show(`Grade released. ${fullName(r.user)}'s account is now locked.`);
    setReleasing(null);
  }

  return (
    <>
      <PageHeader title="Grading & SIP Reports" subtitle="Compute recommended grades from approved hours, HTE evaluation, and your assessment." />
      <Alert tone="info">Weights used per program come from GradeComponents. The current weights are placeholders — replace them with your program's official grading guide.</Alert>
      <Card title="Recommended Grades">
        <DataTable
          rowKey={(r) => r.deployment.deployment_id}
          rows={rows}
          empty="No ongoing or completed interns."
          columns={[
            { key: 'student', label: 'Intern', render: (r) => fullName(r.user) },
            { key: 'hours', label: 'Approved Hours', render: (r) => `${r.hours} / ${r.deployment.target_hours}` },
            { key: 'eval', label: 'HTE Evaluation', render: (r) => (r.evaluation ? Number(r.evaluation.total_score).toFixed(2) : <span className="muted">Not submitted</span>) },
            {
              key: 'assess', label: 'Coordinator Assessment', render: (r) => (
                <input
                  className="input-sm" type="number" min="0" max="100" value={r.assess}
                  disabled={r.grade?.status === 'Released'}
                  onChange={(e) => setAssessment({ ...assessment, [r.deployment.deployment_id]: e.target.value })}
                  aria-label="Coordinator assessment"
                />
              ),
            },
            { key: 'grade', label: 'Recommended Grade', render: (r) => (r.grade?.status === 'Released' ? Number(r.grade.computed_grade).toFixed(2) : r.preview?.toFixed(2) ?? '—') },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.grade?.status || 'Not computed'} tone={r.grade ? undefined : 'neutral'} /> },
            {
              key: 'act', label: 'Action', render: (r) => (r.grade?.status === 'Released' ? '—' : (
                <div className="btn-row">
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => saveGrade(r)}>Compute</button>
                  <button type="button" className="btn btn-sm" disabled={r.grade?.status !== 'Computed'} onClick={() => setReleasing(r)}>Release</button>
                </div>
              )),
            },
          ]}
        />
      </Card>

      {releasing && (
        <Modal
          title="Confirm grade release"
          onClose={() => setReleasing(null)}
          footer={(
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setReleasing(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={release}>Release grade</button>
            </>
          )}
        >
          <p><strong>{fullName(releasing.user)}</strong></p>
          <ul className="plain-list">
            {releasing.components.map((c) => <li key={c.component_id}>{c.component_name}: weight {c.weight}%</li>)}
          </ul>
          <p>Approved hours: {releasing.hours} / {releasing.deployment.target_hours}</p>
          <p>HTE evaluation: {Number(releasing.evaluation.total_score).toFixed(2)} • Coordinator assessment: {releasing.grade.coordinator_assessment}</p>
          <p className="total-line">Recommended grade: <strong>{Number(releasing.grade.computed_grade).toFixed(2)}</strong></p>
          {releasing.hours < releasing.deployment.target_hours && <Alert tone="warning">The intern has not reached the target hours yet.</Alert>}
          <Alert tone="danger">Releasing will mark the deployment as Completed and immediately lock the student&apos;s account.</Alert>
        </Modal>
      )}

      <ReportsPanel editable />
    </>
  );
}
