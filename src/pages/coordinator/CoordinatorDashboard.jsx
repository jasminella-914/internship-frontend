import { Link } from 'react-router-dom';
import { LuCircleUserRound, LuArrowRight } from 'react-icons/lu';
import { useAuth, useData, useSimulatedLoad } from '../../context/hooks';
import { scopedDeployments } from '../../utils/selectors';
import { daysUntil, formatDate, fullName, moaCompliance } from '../../utils/helpers';
import { EmptyState, Loading } from '../../components/ui';

// MOA progress shown as steps. The SRS MOA lifecycle has 3 working states
// (Drafted -> Routing -> Executed), so the routing is shown as Step x/3.
const MOA_STEP = { Drafted: 1, Routing: 2, Executed: 3 };

function moaNote(m) {
  if (m.status === 'Drafted') return 'Drafted — not yet sent to the HTE';
  if (m.status === 'Routing') return `Routing for signature since ${formatDate(m.date_sent)}`;
  const days = daysUntil(m.expiration_date);
  if (days !== null && days < 0) return `Expired on ${formatDate(m.expiration_date)} — renewal needed`;
  return `Expires on ${formatDate(m.expiration_date)} — renew soon`;
}

// FR-2.01 coordinator dashboard (SRS 9.6 Coordinator Dashboard design).
export default function CoordinatorDashboard() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db } = useData();
  if (!ready) return <Loading />;

  const deps = scopedDeployments(db, user);
  const byId = Object.fromEntries(deps.map((d) => [d.deployment.deployment_id, d]));
  const ongoing = deps.filter((d) => d.deployment.status === 'Ongoing');

  // 1) Pending clearance audits: students with submitted documents to verify (FR-2.07)
  const awaitingAudit = deps.filter((d) => d.requirements.some((r) => r.status === 'Submitted'));
  // 2) MOAs pending renewal / not yet executed for HTEs this program uses (FR-2.04, FR-2.05)
  const hteIds = new Set(deps.filter((d) => d.deployment.status !== 'Completed').map((d) => d.deployment.hte_id));
  const moaWatch = db.moas
    .filter((m) => hteIds.has(m.hte_id))
    .map((m) => ({ ...m, hte: db.htes.find((h) => h.hte_id === m.hte_id), c: moaCompliance(m) }))
    .filter((m) => m.c.tone !== 'success')
    // Hide an old expired MOA when the HTE already has a newer active one.
    .filter((m) => m.status !== 'Expired' || !db.moas.some((x) => x.hte_id === m.hte_id && x.status === 'Executed' && x.moa_id !== m.moa_id));
  // 3) Flagged DTR issues: entries returned by the supervisor and not yet corrected (FR-3.03, FR-3.04)
  const flaggedDtr = db.dtrEntries.filter((e) => byId[e.deployment_id]?.deployment.status === 'Ongoing' && e.status === 'Returned');
  // 4) Pending exit assessments: ongoing interns with an HTE evaluation or completed hours, grade not yet released (FR-4.05, FR-4.06)
  const pendingExit = ongoing.filter((d) => {
    const hasEval = db.evaluations.some((e) => e.deployment_id === d.deployment.deployment_id);
    const grade = db.grades.find((g) => g.deployment_id === d.deployment.deployment_id);
    return (hasEval || d.hours >= d.deployment.target_hours) && grade?.status !== 'Released';
  });

  const stats = [
    { label: 'Pending Clearance Audits', value: awaitingAudit.length, tone: 'primary' },
    { label: 'MOAs Pending Renewal', value: moaWatch.length, tone: 'primary' },
    { label: 'Active Interns Deployed', value: ongoing.length, tone: 'primary' },
    { label: 'Flagged DTR Issues', value: flaggedDtr.length, tone: 'danger' },
    { label: 'Pending Exit Assessments', value: pendingExit.length, tone: 'success' },
  ];

  const queue = [
    ...deps.filter((d) => d.deployment.placement_status === 'Requested').map((d) => ({
      key: `p${d.deployment.deployment_id}`, d, to: '/coordinator/pre-internship',
      text: `Requested placement at ${d.hte.company_name}.`,
    })),
    ...awaitingAudit.map((d) => ({
      key: `a${d.deployment.deployment_id}`, d, to: '/coordinator/pre-internship',
      text: (() => {
        const waiting = d.requirements.filter((r) => r.status === 'Submitted').length;
        const returned = d.requirements.filter((r) => r.status === 'Returned').length;
        return `${waiting} submitted document${waiting === 1 ? '' : 's'} awaiting clearance audit`
          + (returned ? ` (${returned} returned to the student for correction).` : '.');
      })(),
    })),
    ...flaggedDtr.map((e) => ({
      key: `t${e.dtr_id}`, d: byId[e.deployment_id], to: '/coordinator/monitoring',
      text: `DTR for ${formatDate(e.entry_date)} was returned by the supervisor: “${e.remarks}”`,
    })),
    ...pendingExit.map((d) => ({
      key: `e${d.deployment.deployment_id}`, d, to: '/coordinator/grading',
      text: 'Ready for exit assessment — compute and release the final grade.',
    })),
  ];

  return (
    <>
      <h1 className="dash-title">Welcome, {fullName(user)}!</h1>
      <hr className="dash-rule" />

      <div className="dash-stats">
        {stats.map((s) => (
          <div key={s.label} className="dash-stat">
            <span className="dash-stat-label">{s.label}</span>
            <strong className={`dash-stat-value dash-${s.tone}`}>{s.value}</strong>
          </div>
        ))}
      </div>

      <div className="dash-grid">
        <section className="dash-panel">
          <div className="dash-panel-head">
            <h2>Priority Coordinator Action Queue</h2>
            <span className="dash-hint">Real-time workflows</span>
          </div>
          {queue.length === 0 ? <EmptyState message="Nothing needs your action right now." /> : (
            <ul className="dash-queue">
              {queue.map((q) => (
                <li key={q.key} className="dash-queue-item">
                  <LuCircleUserRound className="dash-avatar" aria-hidden="true" />
                  <div className="dash-queue-body">
                    <div>
                      <strong>{fullName(q.d.user)}</strong>
                      <span className="dash-meta">({q.d.student.student_no} • {q.d.program?.program_name})</span>
                    </div>
                    <p>{q.text}</p>
                  </div>
                  <Link className="dash-review" to={q.to}>Review</Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="dash-panel dash-moa">
          <h2>Active MOA Routing Status</h2>
          {moaWatch.length === 0 ? <EmptyState message="All MOAs are executed and valid." /> : (
            <ul className="dash-moa-list">
              {moaWatch.map((m) => (
                <li key={m.moa_id} className="dash-moa-item">
                  <div className="dash-moa-top">
                    <strong>{m.hte?.company_name}</strong>
                    <span>{MOA_STEP[m.status] ? `Step ${MOA_STEP[m.status]}/3` : m.status}</span>
                  </div>
                  <p>{moaNote(m)}</p>
                </li>
              ))}
            </ul>
          )}
          <Link className="dash-moa-link" to="/coordinator/moa-hte">
            Open MOA &amp; HTE Manager <LuArrowRight aria-hidden="true" />
          </Link>
        </section>
      </div>
    </>
  );
}