import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LuPlus } from 'react-icons/lu';
import { useAuth, useData, useSimulatedLoad } from '../../context/hooks';
import { formatDate, fullName } from '../../utils/helpers';
import { currentWeek } from '../../utils/phase';
import { adviseeIds, adviseeOf } from '../../utils/coordinator';
import { EmptyState, Loading, PageHeader, StatusBadge } from '../../components/ui';
import IssueFormModal from '../../components/coordinator/IssueFormModal';

// Attendance and weekly reports of deployed students, and the issue log (SIP Form 03).
export default function Monitoring() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db } = useData();
  const [logging, setLogging] = useState(false);
  if (!ready) return <Loading />;

  const all = adviseeIds(db, user).map((id) => adviseeOf(db, id));
  const deployed = all.filter((a) => a.dep?.status === 'Ongoing');
  const issues = db.issueLogs.filter((i) => i.program_id === user.program_id).sort((a, b) => (b.logged_at || '').localeCompare(a.logged_at || ''));
  const nameOfIssue = (i) => {
    const sid = i.student_id ?? db.deployments.find((d) => d.deployment_id === i.deployment_id)?.student_id;
    const u = db.users.find((x) => x.user_id === sid);
    return u ? fullName(u) : null;
  };

  return (
    <div className="stack">
      <PageHeader
        title="Monitoring & Issues"
        subtitle="Attendance and weekly reports of deployed students, and the issues you log during monitoring and site visits."
        actions={<button type="button" className="btn" onClick={() => setLogging(true)}><LuPlus aria-hidden="true" /> Log an Issue</button>}
      />
      <section className="card card-flush">
        <div className="card-head padded"><h2>Deployed students <span className="muted small">({deployed.length})</span></h2></div>
        {deployed.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Student</th><th>Week</th><th>Approved hours</th><th>Pending / returned</th><th>Weekly reports</th><th>Last time record</th></tr></thead>
              <tbody>
                {deployed.map((a) => {
                  const behind = a.missed.length > 0 || a.dtr.returned > 0;
                  return (
                    <tr key={a.student.student_id}>
                      <td data-label="Student"><Link to={`/coordinator/reports?student=${a.student.student_id}`}><strong>{a.name}</strong></Link><br /><span className="small muted">{a.details?.hte?.company_name}</span></td>
                      <td data-label="Week" className="mono">{currentWeek(a.dep.start_date)}</td>
                      <td data-label="Approved hours">
                        <span className="progress"><span className="progress-fill" style={{ width: `${Math.min(100, (a.dtr.approved / a.requiredHours) * 100)}%` }} /></span>
                        <span className="small mono">{a.dtr.approved.toFixed(1)} / {a.requiredHours}</span>
                      </td>
                      <td data-label="Pending / returned" className="small mono">{a.dtr.pending.toFixed(1)} h • {a.dtr.returned}</td>
                      <td data-label="Weekly reports" className="small">
                        {a.journals.length} submitted{a.ungraded.length ? ` • ${a.ungraded.length} to grade` : ''}
                        {a.missed.length > 0 && <> <StatusBadge status={`Week ${a.missed.join(', ')} missed`} tone="danger" /></>}
                      </td>
                      <td data-label="Last time record" className="small">{formatDate(a.dtr.last)} {behind && <StatusBadge status="Follow up" tone="warning" />}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <EmptyState message="No students are deployed right now." />}
      </section>

      <section className="card">
        <div className="card-head"><h2>Issue log <span className="muted small">({issues.length})</span></h2><span className="small muted">Included in the SIP Form 03 draft</span></div>
        {issues.length ? (
          <ul className="issue-list">
            {issues.map((i) => (
              <li key={i.issue_id}>
                <p className="small"><strong>{formatDate(i.logged_at)} • {i.source}{nameOfIssue(i) ? ` • ${nameOfIssue(i)}` : ''}</strong> <span className="muted">({i.school_year})</span></p>
                <p>{i.description}</p>
                {i.solution && <p className="small"><span className="muted">Action taken:</span> {i.solution}</p>}
                {i.recommendation && <p className="small"><span className="muted">Recommendation:</span> {i.recommendation}</p>}
              </li>
            ))}
          </ul>
        ) : <EmptyState message="No issues logged yet." />}
      </section>
      {logging && <IssueFormModal students={all.map((a) => ({ id: a.student.student_id, name: a.name, dep: a.dep }))} onClose={() => setLogging(false)} />}
    </div>
  );
}
