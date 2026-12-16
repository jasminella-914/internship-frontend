import { Link } from 'react-router-dom';
import { useAuth, useData, useSimulatedLoad } from '../../context/hooks';
import { scopedDeployments } from '../../utils/selectors';
import { fullName } from '../../utils/helpers';
import { Card, DataTable, Loading, PageHeader, ProgressBar, StatCard, StatusBadge } from '../../components/ui';

// FR-2.01 supervisor dashboard — shows ONLY interns assigned to this supervisor.
export default function SupervisorDashboard() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db } = useData();
  if (!ready) return <Loading />;

  const sup = db.hteSupervisors.find((s) => s.supervisor_id === user.user_id);
  const hte = db.htes.find((h) => h.hte_id === sup?.hte_id);
  const interns = scopedDeployments(db, user).filter((d) => d.deployment.status !== 'Completed');
  const ids = interns.map((d) => d.deployment.deployment_id);
  const pendingDtr = db.dtrEntries.filter((e) => ids.includes(e.deployment_id) && e.status === 'Pending').length;
  const pendingJournals = db.journals.filter((j) => ids.includes(j.deployment_id) && j.status === 'Submitted').length;

  return (
    <>
      <PageHeader title={`Welcome, ${user.first_name}!`} subtitle={`${sup?.position || 'HTE Supervisor'} • ${hte?.company_name}`} actions={<Link className="btn" to="/supervisor/review">Open pending reviews</Link>} />
      <div className="stat-grid">
        <StatCard label="Assigned interns" value={interns.length} />
        <StatCard label="DTR entries to review" value={pendingDtr} tone={pendingDtr ? 'danger' : undefined} />
        <StatCard label="Journals to review" value={pendingJournals} tone={pendingJournals ? 'danger' : undefined} />
      </div>
      <Card title="My interns">
        <DataTable
          rowKey={(d) => d.deployment.deployment_id}
          rows={interns}
          empty="No interns are assigned to you yet."
          columns={[
            { key: 'name', label: 'Intern', render: (d) => fullName(d.user) },
            { key: 'program', label: 'Program', render: (d) => d.program?.program_name },
            { key: 'status', label: 'Status', render: (d) => <StatusBadge status={d.deployment.status} /> },
            { key: 'hours', label: 'Approved Hours', render: (d) => (<><span className="small">{d.hours} / {d.deployment.target_hours}</span><ProgressBar value={d.hours} max={d.deployment.target_hours} /></>) },
          ]}
        />
      </Card>
    </>
  );
}
