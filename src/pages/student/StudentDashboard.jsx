import { Link } from 'react-router-dom';
import { LuArrowRight, LuClock, LuFileCheck, LuMail } from 'react-icons/lu';
import { useAuth, useData, useSimulatedLoad } from '../../context/hooks';
import { formatDate, fullName } from '../../utils/helpers';
import { currentWeek, isPastDue, journalDeadline, moaValidity, requirementsOf } from '../../utils/phase';
import { activeChoices, studentContext } from '../../utils/student';
import { Card, Loading, ProgressBar } from '../../components/ui';
import PhaseStepper from '../../components/student/PhaseStepper';
import RouteTracker from '../../components/RouteTracker';

function initials(user) {
  return `${user.first_name[0]}${user.last_name[0]}`.toUpperCase();
}

// Colored pill beside the student's name: the phase in one line.
function statusPill(ctx) {
  if (ctx.phase === 'completed') return { tone: 'success', text: 'Internship completed' };
  if (ctx.deployed) return { tone: 'navy', text: `Ongoing • ${ctx.details.hte.company_name}` };
  if (ctx.soIssued) return { tone: 'success', text: `Special Order issued • starts ${formatDate(ctx.dep.start_date)}` };
  if (ctx.phase === 1) return { tone: 'warning', text: `Phase 1: Pre-OJT Requirements (${ctx.p1.verified}/${ctx.p1.total})` };
  if (ctx.phase === 2) return { tone: 'navy', text: 'Phase 2: HTE Selection' };
  return { tone: 'info', text: ctx.p3.complete ? 'Phase 3: Waiting for the Special Order' : 'Phase 3: Post-Acceptance Requirements' };
}

// The one thing the student should do next, by phase (revised design).
function NextStep({ ctx, db }) {
  const reqs = requirementsOf(db, ctx.student.student_id);
  const returned = reqs.filter((r) => r.status === 'Returned');
  const pastDue = reqs.filter((r) => r.type.phase === ctx.phase && isPastDue(r.type.phase === 3 ? ctx.batch?.phase3_due : ctx.batch?.phase1_due, r.status));

  if (ctx.phase === 1) {
    const ready = ctx.p1.complete;
    return (
      <Hero
        eyebrow="Phase 1 • Pre-OJT requirements"
        title={ready ? 'All 8 requirements are verified' : `Upload your pre-OJT requirements (${ctx.p1.verified} of ${ctx.p1.total} verified)`}
        text={ready
          ? `Your Coordinator will issue your Completion of Requirements Note${ctx.tor ? '' : ' after your Chairperson records your Transcript of Records check'}. Then you can choose your HTEs.`
          : `Due ${formatDate(ctx.batch?.phase1_due)}. Items 5–8 are checked by the OVCSAS; the rest by your Coordinator.`}
        warnings={[
          returned.length ? `${returned.length} returned: upload a corrected copy.` : '',
          pastDue.length ? `${pastDue.length} past due. You can still upload them.` : '',
        ]}
        to="/student/requirements"
        action="Open Requirements"
      />
    );
  }
  if (ctx.phase === 2) {
    const chosen = activeChoices(ctx);
    const endorsed = chosen.find((c) => c.status === 'Endorsed');
    const hteName = (id) => db.htes.find((h) => h.hte_id === id)?.company_name;
    return (
      <Hero
        eyebrow="Phase 2 • HTE selection"
        title={endorsed ? `Endorsed to ${hteName(endorsed.hte_id)}` : chosen.length ? 'Your HTE choices are with your Coordinator' : 'Choose up to 3 HTEs'}
        text={endorsed
          ? 'Wait for the HTE to accept you. Your Coordinator records the decision; Phase 3 opens after you are accepted.'
          : chosen.length
            ? `You chose: ${chosen.map((c) => `${c.rank}. ${hteName(c.hte_id)}`).join(', ')}. Your Coordinator approves them and endorses you to one.`
            : `Your Completion of Requirements Note was issued on ${formatDate(ctx.student.completion_note_at)}. Pick up to 3 HTEs in order of preference, or propose a walk-in HTE.`}
        to="/student/htes"
        action={chosen.length ? 'View my choices' : 'Open HTE Directory'}
      />
    );
  }
  if (ctx.phase === 3) {
    return (
      <Hero
        eyebrow="Phase 3 • Post-acceptance"
        title={ctx.p3.complete ? 'Your Special Order is being processed' : `Upload your post-acceptance requirements (${ctx.p3.verified} of ${ctx.p3.total} verified)`}
        text={ctx.p3.complete
          ? 'Your Coordinator sends the batch packet through the offices below. Your DTR opens on your start date once the Special Order is issued.'
          : `Accepted by ${ctx.details?.hte?.company_name}. Due ${formatDate(ctx.batch?.phase3_due)}.`}
        warnings={[returned.length ? `${returned.length} returned: upload a corrected copy.` : '']}
        to="/student/requirements?phase=3"
        action="Open Requirements"
      />
    );
  }
  if (ctx.phase === 'completed') {
    return <Hero eyebrow="Completed" title="Your internship is complete" text="Your records are kept for the school. You can still view them here." to="/student/dtr" action="View records" />;
  }
  return null; // Phase 4 shows the DTR card instead.
}

function Hero({ eyebrow, title, text, warnings = [], to, action }) {
  return (
    <section className="hero-card">
      <p className="eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      <p className="muted small">{text}</p>
      {warnings.filter(Boolean).map((w) => <p key={w} className="hero-warning">{w}</p>)}
      <Link className="btn" to={to}>{action} <LuArrowRight aria-hidden="true" /></Link>
    </section>
  );
}

// Phase 4: hours, this week's journal, and shortcuts.
function DtrCard({ ctx, db }) {
  const pct = Math.min(100, Math.round((ctx.hours / ctx.requiredHours) * 100));
  const week = currentWeek(ctx.dep.start_date);
  const journal = db.journals.find((j) => j.deployment_id === ctx.dep.deployment_id && j.week_number === week);
  const returned = db.dtrEntries.filter((e) => e.deployment_id === ctx.dep.deployment_id && e.status === 'Returned').length;
  return (
    <section className="card">
      <div className="card-head">
        <h2>Daily Time Record</h2>
        <span className="badge badge-navy">Week {week}</span>
      </div>
      <div className="hours-line">
        <span className="mono hours-big">{ctx.hours.toFixed(1)}</span>
        <span className="muted small">/ {ctx.requiredHours} approved hours</span>
        <span className="badge badge-navy">{pct}%</span>
      </div>
      <ProgressBar value={ctx.hours} max={ctx.requiredHours} />
      <p className="small muted">
        {ctx.pendingHours ? `${ctx.pendingHours.toFixed(1)} hours waiting for your supervisor. ` : ''}
        {journal ? `Week ${week} journal submitted.` : `Week ${week} journal due ${formatDate(journalDeadline(ctx.dep.start_date, week))}, 11:59 PM.`}
      </p>
      {returned > 0 && <p className="hero-warning">{returned} time record{returned > 1 ? 's' : ''} returned. Correct within 3 days.</p>}
      <div className="btn-row">
        <Link className="btn" to="/student/dtr"><LuClock aria-hidden="true" /> Time In / Out</Link>
        <Link className="btn btn-ghost" to="/student/dtr?tab=journal">Weekly Journal</Link>
      </div>
    </section>
  );
}

// Student home (revised design): status, next step, deployment progress, summary.
export default function StudentDashboard() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db } = useData();
  if (!ready) return <Loading />;

  const ctx = studentContext(db, user.user_id);
  const pill = statusPill(ctx);
  const hte = ctx.details?.hte;
  const moa = moaValidity(ctx.details?.moa);
  const summary = [
    ['Program', ctx.program?.program_name],
    ['Batch', ctx.batch ? `A.Y. ${ctx.batch.school_year.replace('-', '–')}, ${ctx.batch.term}` : '—'],
    ['Host Training Establishment', hte ? hte.company_name : 'Not yet assigned'],
    ['HTE supervisor', ctx.details?.supervisorUser ? fullName(ctx.details.supervisorUser) : 'Assigned after acceptance'],
    ['Internship period', ctx.dep?.start_date ? `${formatDate(ctx.dep.start_date)} – ${formatDate(ctx.dep.end_date || ctx.batch?.end_date)}` : `Planned start ${formatDate(ctx.batch?.start_date)}`],
    ['Special Order', ctx.soIssued ? `Issued${ctx.packet?.so_number ? ` • ${ctx.packet.so_number}` : ''}` : 'Not yet issued'],
    ['Required hours', `${ctx.requiredHours} hours`],
    ['Coordinator', ctx.coordinator ? `${fullName(ctx.coordinator)} • ${ctx.coordinator.email}` : '—'],
  ];

  return (
    <div className="stack">
      <section className="welcome-card">
        <div className="welcome-who">
          <span className="avatar avatar-xl" aria-hidden="true">{initials(user)}</span>
          <div>
            <h1>Welcome, {fullName(user)}!</h1>
            <p className="muted small">{ctx.program?.program_name} • ID: {ctx.student.student_no}</p>
          </div>
        </div>
        <span className={`status-pill status-${pill.tone}`}><span className="dot" />{pill.text}</span>
      </section>

      {ctx.deployed && <DtrCard ctx={ctx} db={db} />}
      <NextStep ctx={ctx} db={db} />
      <PhaseStepper ctx={ctx} />

      {ctx.phase === 3 && ctx.p3.complete && ctx.packet && (
        <Card title="Special Order route" actions={<span className="muted small">Batch packet • sent by your Coordinator</span>}>
          <RouteTracker packet={ctx.packet} />
        </Card>
      )}

      {ctx.dep && hte && !moa.usable && ctx.phase !== 'completed' && (
        <div className="alert alert-warning" role="status">
          <LuFileCheck aria-hidden="true" />
          <div>The MOA with {hte.company_name} is {moa.label.toLowerCase()}. Your Coordinator is following this up before deployment.</div>
        </div>
      )}

      <Card title="Internship & placement summary" actions={<span className="badge badge-navy">{ctx.requiredHours} hrs</span>}>
        <dl className="kv-grid">
          {summary.map(([k, v]) => (
            <div key={k} className="kv">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {ctx.coordinator && (
          <p className="small muted"><LuMail aria-hidden="true" /> Questions about requirements go to your Coordinator.</p>
        )}
      </Card>
    </div>
  );
}
