import { Link } from 'react-router-dom';
import { useAuth, useData, useSimulatedLoad } from '../../context/hooks';
import { scopedDeployments } from '../../utils/selectors';
import { fullName, moaCompliance, formatDate } from '../../utils/helpers';
import { Card, EmptyState, Loading, PageHeader, StatCard, StatusBadge } from '../../components/ui';

// FR-2.01 coordinator dashboard (prototype: stat cards + action queue + MOA status).
export default function CoordinatorDashboard() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db } = useData();
  if (!ready) return <Loading />;

  const deps = scopedDeployments(db, user);
  const ids = deps.map((d) => d.deployment.deployment_id);
  const requests = deps.filter((d) => d.deployment.placement_status === 'Requested');
  const awaitingAudit = deps.filter((d) => d.requirements.some((r) => r.status === 'Submitted'));
  const flagged = deps.filter((d) => d.compliance.flagged && d.deployment.placement_status === 'Approved' && d.deployment.status !== 'Completed');
  const active = deps.filter((d) => d.deployment.status === 'Ongoing');
  const pendingDtr = db.dtrEntries.filter((e) => ids.includes(e.deployment_id) && e.status === 'Pending').length;
  const toRelease = db.grades.filter((g) => ids.includes(g.deployment_id) && g.status === 'Computed').length;

  const hteIds = new Set(deps.map((d) => d.deployment.hte_id));
  const moaWatch = db.moas
    .filter((m) => hteIds.has(m.hte_id) && m.status !== 'Expired')
    .map((m) => ({ ...m, hte: db.htes.find((h) => h.hte_id === m.hte_id), c: moaCompliance(m) }))
    .filter((m) => m.c.tone !== 'success');

  const queue = [
    ...requests.map((d) => ({ key: `r${d.deployment.deployment_id}`, d, text: `Requested placement at ${d.hte.company_name}`, to: '/coordinator/pre-internship' })),
    ...awaitingAudit.map((d) => ({ key: `a${d.deployment.deployment_id}`, d, text: 'Submitted pre-internship documents awaiting clearance audit', to: '/coordinator/pre-internship' })),
    ...flagged.map((d) => ({ key: `f${d.deployment.deployment_id}`, d, text: `Deployment flagged: ${d.compliance.label} (${d.hte.company_name})`, to: '/coordinator/moa-hte' })),
  ];

  return (
    <>
      <PageHeader title={`Welcome, ${user.first_name}!`} subtitle={db.programs.find((p) => p.program_id === user.program_id)?.program_name} />
      <div className="stat-grid">
        <StatCard label="Pending clearance audits" value={awaitingAudit.length} />
        <StatCard label="Flagged deployments (MOA)" value={flagged.length} tone={flagged.length ? 'danger' : undefined} />
        <StatCard label="Active interns deployed" value={active.length} />
        <StatCard label="DTR entries pending at HTEs" value={pendingDtr} />
        <StatCard label="Grades ready to release" value={toRelease} tone={toRelease ? 'success' : undefined} />
      </div>
      <div className="grid-2-1">
        <Card title="Priority Coordinator Action Queue">
          {queue.length === 0 ? <EmptyState message="Nothing needs your action right now." /> : (
            <ul className="queue">
              {queue.map((q) => (
                <li key={q.key}>
                  <div>
                    <strong>{fullName(q.d.user)}</strong> <span className="muted small">({q.d.student.student_no} • {q.d.program?.program_name})</span>
                    <div className="small muted">{q.text}</div>
                  </div>
                  <Link className="btn btn-sm" to={q.to}>Review</Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="MOAs Needing Attention">
          {moaWatch.length === 0 ? <EmptyState message="All MOAs are executed and valid." /> : (
            <ul className="queue">
              {moaWatch.map((m) => (
                <li key={m.moa_id}>
                  <div>
                    <strong>{m.hte?.company_name}</strong>
                    <div className="small muted">{m.moa_code} • sent {formatDate(m.date_sent)}</div>
                  </div>
                  <StatusBadge status={m.c.label} tone={m.c.tone} />
                </li>
              ))}
            </ul>
          )}
          <Link className="btn btn-sm btn-ghost" to="/coordinator/moa-hte">Open MOA & HTE Manager</Link>
        </Card>
      </div>
    </>
  );
}
