import { Link } from 'react-router-dom';
import { useAuth, useData, useSimulatedLoad } from '../../context/hooks';
import { scopedDeployments } from '../../utils/selectors';
import { fullName } from '../../utils/helpers';
import { TOR_TYPE_ID } from '../../data/mockData';
import { Card, EmptyState, Loading, PageHeader, StatCard, StatusBadge } from '../../components/ui';
import RequirementReview from '../../components/RequirementReview';
import MoaOverview from '../../components/MoaOverview';
import EvaluationsView from '../../components/EvaluationsView';
import ReportsPanel from '../../components/ReportsPanel';

// Department Chairperson screens — all scoped to the chair's program_id.

export function ChairDashboard() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db } = useData();
  if (!ready) return <Loading />;

  const deps = scopedDeployments(db, user).filter((d) => d.deployment.placement_status === 'Approved');
  const torPending = deps.filter((d) => d.requirements.some((r) => r.requirement_type_id === TOR_TYPE_ID && r.status !== 'Verified') && d.deployment.status !== 'Completed');
  const toVerify = deps.filter((d) => d.requirements.some((r) => r.status === 'Submitted'));
  const flagged = deps.filter((d) => d.compliance.flagged && d.deployment.status !== 'Completed');
  const evaluated = deps.filter((d) => db.evaluations.some((e) => e.deployment_id === d.deployment.deployment_id));

  return (
    <>
      <PageHeader title={`Welcome, ${user.first_name}!`} subtitle={`Department Chairperson • ${db.programs.find((p) => p.program_id === user.program_id)?.program_name}`} />
      <div className="stat-grid">
        <StatCard label="TOR checks to record" value={torPending.length} tone={torPending.length ? 'danger' : undefined} />
        <StatCard label="Students with documents to verify" value={toVerify.length} />
        <StatCard label="Deployments flagged (MOA)" value={flagged.length} tone={flagged.length ? 'danger' : undefined} />
        <StatCard label="Interns evaluated by HTE" value={evaluated.length} />
      </div>
      <Card title="TOR eligibility checks pending" actions={<Link className="btn btn-sm" to="/chair/requirements">Open Requirements & TOR</Link>}>
        {torPending.length === 0 ? <EmptyState message="All TOR checks are recorded." /> : (
          <ul className="queue">
            {torPending.map((d) => (
              <li key={d.deployment.deployment_id}>
                <div><strong>{fullName(d.user)}</strong> <span className="muted small">{d.student.student_no}</span></div>
                <StatusBadge status={d.requirements.find((r) => r.requirement_type_id === TOR_TYPE_ID).status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

export function ChairRequirements() {
  return (
    <>
      <PageHeader title="Requirements & TOR" subtitle="Verify or return documents of students in your program and record offline TOR checks." />
      <RequirementReview scope="chair" />
    </>
  );
}

export function ChairMoas() {
  return (
    <>
      <PageHeader title="Program MOAs" subtitle="MOA status of HTEs where your program's students are placed." />
      <MoaOverview />
    </>
  );
}

export function ChairEvaluations() {
  return (
    <>
      <PageHeader title="HTE Evaluation" subtitle="Individual HTE evaluation scores and student ratings for your program." />
      <EvaluationsView mode="individual" />
    </>
  );
}

export function ChairReports() {
  return (
    <>
      <PageHeader title="Draft SIP Report" subtitle="View the SIP Form 03 and 04 drafts of your program." />
      <ReportsPanel />
    </>
  );
}
