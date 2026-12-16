import { Link } from 'react-router-dom';
import { useAuth, useData, useSimulatedLoad } from '../../context/hooks';
import { deploymentDetails, studentDeployment } from '../../utils/selectors';
import { formatDate, fullName } from '../../utils/helpers';
import { Alert, Card, Loading, PageHeader, ProgressBar, StatCard, StatusBadge } from '../../components/ui';

// FR-2.01 (student dashboard) — follows the prototype "Pre-Internship Progress".
export default function StudentDashboard() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db } = useData();
  if (!ready) return <Loading />;

  const student = db.students.find((s) => s.student_id === user.user_id);
  const program = db.programs.find((p) => p.program_id === student.program_id);
  const dep = studentDeployment(db, user.user_id);
  const d = dep ? deploymentDetails(db, dep) : null;

  const steps = d ? [
    { label: 'HTE selection & approval', done: d.deployment.placement_status === 'Approved', note: d.deployment.placement_status === 'Approved' ? d.hte.company_name : 'Waiting for coordinator approval' },
    { label: 'Pre-internship requirements', done: d.requirements.length > 0 && d.verifiedCount === d.requirements.length, note: `${d.verifiedCount} / ${d.requirements.length} verified` },
    { label: 'Special Order issued', done: d.deployment.special_order_status === 'Issued', note: d.deployment.special_order_status },
    { label: 'Internship ongoing (DTR & journal unlocked)', done: ['Ongoing', 'Completed'].includes(d.deployment.status), note: d.deployment.status },
  ] : [];

  return (
    <>
      <PageHeader title={`Welcome, ${user.first_name}!`} subtitle={`${student.student_no} • ${program.program_name}`} />

      {!d && (
        <Card title="Start here">
          <p>You have not selected a Host Training Establishment (HTE) yet.</p>
          <Link className="btn" to="/student/hte-directory">Open HTE Directory</Link>
        </Card>
      )}

      {d && (
        <>
          {d.compliance.flagged && d.deployment.placement_status === 'Approved' && (
            <Alert tone="warning">Compliance notice: {d.compliance.label} for {d.hte.company_name}. Your coordinator is following this up.</Alert>
          )}
          <div className="stat-grid">
            <StatCard label="Deployment status" value={<StatusBadge status={d.deployment.status} />} />
            <StatCard label="Requirements verified" value={`${d.verifiedCount} / ${d.requirements.length}`} />
            <StatCard label="Approved hours" value={`${d.hours} / ${d.deployment.target_hours}`} />
            <StatCard label="Special Order" value={<StatusBadge status={d.deployment.special_order_status} />} />
          </div>

          <div className="grid-2">
            <Card title="Pre-Internship Progress">
              <ol className="steps">
                {steps.map((s, i) => (
                  <li key={s.label} className={s.done ? 'done' : ''}>
                    <span className="step-num">{i + 1}</span>
                    <div><strong>{s.label}</strong><div className="muted small">{s.note}</div></div>
                  </li>
                ))}
              </ol>
              <Link className="btn btn-sm" to="/student/requirements">Open Requirements</Link>
            </Card>
            <Card title="My Deployment">
              <dl className="details">
                <dt>HTE</dt><dd>{d.hte.company_name}</dd>
                <dt>Address</dt><dd>{d.hte.address}</dd>
                <dt>Supervisor</dt><dd>{d.supervisorUser ? fullName(d.supervisorUser) : 'Not yet assigned'}</dd>
                <dt>School year</dt><dd>{d.deployment.school_year}</dd>
                <dt>Start date</dt><dd>{formatDate(d.deployment.start_date)}</dd>
              </dl>
              <p className="small muted">Rendered hours (approved only)</p>
              <ProgressBar value={d.hours} max={d.deployment.target_hours} />
            </Card>
          </div>
        </>
      )}
    </>
  );
}
