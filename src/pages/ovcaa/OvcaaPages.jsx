import { useAuth, useData, useSimulatedLoad } from '../../context/hooks';
import { scopedDeployments } from '../../utils/selectors';
import { formatDate, fullName } from '../../utils/helpers';
import { Card, DataTable, Loading, PageHeader, StatCard } from '../../components/ui';
import RequirementReview from '../../components/RequirementReview';
import MoaOverview from '../../components/MoaOverview';
import EvaluationsView from '../../components/EvaluationsView';
import ReportsPanel from '../../components/ReportsPanel';

// OVCAA: institution-wide oversight across all programs.

export function OvcaaDashboard() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db } = useData();
  if (!ready) return <Loading />;

  const deps = scopedDeployments(db, user);
  const byStatus = (s) => deps.filter((d) => d.deployment.status === s).length;
  const flagged = deps.filter((d) => d.compliance.flagged && d.deployment.placement_status === 'Approved' && d.deployment.status !== 'Completed').length;
  const pendingDocs = db.studentRequirements.filter((r) => r.status === 'Submitted').length;
  const pendingDtr = db.dtrEntries.filter((e) => e.status === 'Pending').length;
  const approvedHours = db.dtrEntries.filter((e) => e.status === 'Approved').reduce((s, e) => s + Number(e.hours_logged), 0);
  const recent = [...db.auditLogs].sort((a, b) => b.logged_at.localeCompare(a.logged_at)).slice(0, 8);

  return (
    <>
      <PageHeader title={`Welcome, ${user.first_name}!`} subtitle="OVCAA institutional oversight — all programs" />
      <div className="stat-grid">
        <StatCard label="Pending deployments" value={byStatus('Pending')} />
        <StatCard label="Ongoing interns" value={byStatus('Ongoing')} />
        <StatCard label="Completed" value={byStatus('Completed')} />
        <StatCard label="Deployments flagged (MOA)" value={flagged} tone={flagged ? 'danger' : undefined} />
        <StatCard label="Documents awaiting verification" value={pendingDocs} />
        <StatCard label="DTR summary: approved hrs / pending entries" value={`${approvedHours} / ${pendingDtr}`} />
      </div>
      <Card title="Recent audit log (AuditLogs)">
        <DataTable
          rowKey="log_id"
          rows={recent}
          empty="No audit entries."
          columns={[
            { key: 'logged_at', label: 'When', render: (l) => formatDate(l.logged_at) },
            { key: 'user', label: 'User', render: (l) => fullName(db.users.find((u) => u.user_id === l.user_id)) },
            { key: 'action', label: 'Action' },
            { key: 'entity', label: 'Record', render: (l) => `${l.entity || ''}${l.entity_id ? ` #${l.entity_id}` : ''}` },
          ]}
        />
      </Card>
    </>
  );
}

export function OvcaaRequirements() {
  return (
    <>
      <PageHeader title="Requirements Oversight" subtitle="Institution-wide pre-deployment requirement status." />
      <RequirementReview scope="ovcaa" />
    </>
  );
}

export function OvcaaMoaDeployments() {
  return (
    <>
      <PageHeader title="MOA & Deployments" subtitle="Partner MOA validity and deployment status across all programs." />
      <MoaOverview />
    </>
  );
}

export function OvcaaEvaluations() {
  return (
    <>
      <PageHeader title="Aggregated Evaluations" subtitle="HTE evaluation results and student ratings of HTEs." />
      <EvaluationsView mode="aggregated" />
    </>
  );
}

export function OvcaaReports() {
  return (
    <>
      <PageHeader title="SIP Forms 03 & 04" subtitle="Draft reports of all programs." />
      <ReportsPanel />
    </>
  );
}
