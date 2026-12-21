import { Link } from 'react-router-dom';
import { LuAward, LuBuilding2, LuCalendarClock, LuChevronRight, LuFileWarning, LuFolderCheck, LuListOrdered, LuNotebookPen, LuRoute, LuSend, LuStickyNote, LuUndo2, LuUsers } from 'react-icons/lu';
import { useAuth, useData, useSimulatedLoad } from '../../context/hooks';
import { TODAY, formatDate } from '../../utils/helpers';
import { STAGES, currentBatch, queueCounts } from '../../utils/coordinator';
import { Loading } from '../../components/ui';

const STAGE_COLOR = { requirements: 'stage-requirements', placement: 'stage-placement', so: 'stage-so', deployed: 'stage-deployed', exit: 'stage-exit', completed: 'stage-completed' };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function CoordinatorDashboard() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db } = useData();
  if (!ready) return <Loading />;

  const q = queueCounts(db, user);
  const list = q.list;
  const program = db.programs.find((p) => p.program_id === user.program_id);
  const batch = currentBatch(db, user.program_id);
  const inBatch = list.filter((a) => a.batch?.batch_id === batch?.batch_id);
  const deployed = list.filter((a) => a.dep?.status === 'Ongoing');
  const counts = Object.fromEntries(STAGES.map((s) => [s.key, list.filter((a) => a.stage.key === s.key).length]));
  const plural = (n, one, many) => (n === 1 ? one : many);

  const queue = [
    { n: q.moaRenewal, text: plural(q.moaRenewal, 'MOA due for renewal', 'MOAs due for renewal'), icon: LuCalendarClock, tone: 'danger', to: '/coordinator/htes' },
    { n: q.moaBlocked, text: plural(q.moaBlocked, 'student on hold until the MOA is executed', 'students on hold until their MOAs are executed'), icon: LuFileWarning, tone: 'danger', to: '/coordinator/htes' },
    { n: q.docsToVerify, text: plural(q.docsToVerify, 'document to verify', 'documents to verify'), icon: LuFolderCheck, tone: 'warning', to: '/coordinator/students' },
    { n: q.reportsToGrade, text: `weekly ${plural(q.reportsToGrade, 'report', 'reports')} to grade${q.aiFlags ? ` (${q.aiFlags} AI flag${q.aiFlags > 1 ? 's' : ''})` : ''}`, icon: LuNotebookPen, tone: q.aiFlags ? 'danger' : 'warning', to: '/coordinator/reports' },
    { n: q.noteReady, text: plural(q.noteReady, 'student ready for the Completion of Requirements Note', 'students ready for the Completion of Requirements Note'), icon: LuStickyNote, tone: 'success', to: '/coordinator/students?stage=requirements' },
    { n: q.choicesToApprove, text: plural(q.choicesToApprove, "student's HTE choices to approve", "students' HTE choices to approve"), icon: LuListOrdered, tone: 'warning', to: '/coordinator/students?stage=placement' },
    { n: q.proposals, text: plural(q.proposals, 'walk-in HTE proposal to review', 'walk-in HTE proposals to review'), icon: LuSend, tone: 'info', to: '/coordinator/htes' },
    { n: q.awaitingAcceptance, text: plural(q.awaitingAcceptance, 'placement waiting for HTE acceptance', 'placements waiting for HTE acceptance'), icon: LuBuilding2, tone: 'info', to: '/coordinator/students?stage=placement' },
    { n: q.soReturned, text: plural(q.soReturned, 'Special Order item returned', 'Special Order items returned'), icon: LuUndo2, tone: 'danger', to: '/coordinator/so' },
    { n: q.soCanSend ? 1 : 0, text: 'Special Order packet complete and ready to send', icon: LuSend, tone: 'warning', to: '/coordinator/so' },
    { n: q.toRelease, text: plural(q.toRelease, 'grade ready to release', 'grades ready to release'), icon: LuAward, tone: 'success', to: '/coordinator/grades' },
  ].filter((x) => x.n > 0);

  const timeline = batch ? [
    ['Orientation', batch.orientation_date],
    ['Phase 1 deadline', batch.phase1_due],
    ['Phase 3 deadline', batch.phase3_due],
    ['Special Order', batch.so_date],
    ['Deployment', batch.start_date],
    ['Target completion', batch.end_date],
  ] : [];
  const hoursPct = deployed.length
    ? Math.round((deployed.reduce((n, a) => n + Math.min(a.dtr.approved, a.requiredHours), 0) / deployed.reduce((n, a) => n + a.requiredHours, 0)) * 100)
    : 0;

  const kpis = [
    { label: 'Phase 1 cleared', value: inBatch.filter((a) => a.p1.complete).length, sub: batch ? `of ${inBatch.length} in the batch • due ${formatDate(batch.phase1_due)}` : '', icon: LuFolderCheck },
    { label: 'Special Order issued', value: inBatch.filter((a) => a.soIssued).length, sub: batch ? `Batch SO ${formatDate(batch.so_date)}` : '', icon: LuRoute },
    { label: 'Deployed now', value: deployed.length, sub: deployed.length ? `${hoursPct}% of their hours approved` : 'No one deployed yet', icon: LuUsers },
    { label: 'Grades released', value: list.filter((a) => a.stage.key === 'completed').length, sub: `${q.toRelease} ready now`, icon: LuAward },
  ];

  return (
    <div className="stack">
      <section className="card welcome-card">
        <div className="welcome-who">
          <span className="avatar avatar-lg">{user.first_name[0]}{user.last_name[0]}</span>
          <div>
            <h1>{greeting()}, {user.first_name}!</h1>
            <p className="muted small">{program?.program_name} Internship Coordinator • {list.length} advisees</p>
          </div>
        </div>
        <span className="small muted">{new Date(`${TODAY}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
      </section>

      {batch && (
        <section className="card">
          <div className="card-head"><h2>Batch timeline</h2><span className="small muted">{batch.term}, {batch.school_year}</span></div>
          <ol className="timeline-grid">
            {timeline.map(([label, date]) => {
              const past = date && date < TODAY;
              return (
                <li key={label} className={past ? 'past' : date === TODAY ? 'today' : ''}>
                  <span className="small">{past ? '✓ ' : ''}{label}</span>
                  <strong>{formatDate(date)}</strong>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <div className="kpi-grid">
        {kpis.map((k) => (
          <div key={k.label} className="stat-card">
            <span className="stat-label">{k.label} <k.icon aria-hidden="true" /></span>
            <strong className="stat-value mono">{k.value}</strong>
            <span className="small muted">{k.sub}</span>
          </div>
        ))}
      </div>

      <div className="dash-split">
        <section className="card">
          <div className="card-head"><h2>Needs your action</h2><span className="small mono muted">{queue.reduce((n, x) => n + x.n, 0)} items</span></div>
          {queue.length ? (
            <ul className="action-list">
              {queue.map((x) => (
                <li key={x.text}>
                  <Link to={x.to} className="action-item">
                    <span className={`notif-icon ${x.tone}`}><x.icon aria-hidden="true" /></span>
                    <span className="action-text"><strong className="mono">{x.n}</strong> {x.text}</span>
                    <LuChevronRight aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="small muted">Nothing needs your action right now.</p>}
        </section>

        <section className="card">
          <div className="card-head"><h2>Where your advisees are</h2></div>
          <div className="stage-bar" aria-hidden="true">
            {STAGES.map((s) => counts[s.key] ? <span key={s.key} className={STAGE_COLOR[s.key]} style={{ width: `${(counts[s.key] / list.length) * 100}%` }} /> : null)}
          </div>
          <ul className="stage-list">
            {STAGES.map((s) => (
              <li key={s.key}>
                <Link to={`/coordinator/students?stage=${s.key}`}>
                  <span><span className={`stage-dot ${STAGE_COLOR[s.key]}`} /> {s.label}</span>
                  <strong className="mono">{counts[s.key]}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
