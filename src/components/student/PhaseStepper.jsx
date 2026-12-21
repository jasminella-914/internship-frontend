import { Link } from 'react-router-dom';
import { PHASES } from '../../data/mockData';
import { activeChoices } from '../../utils/student';

// One line under each phase: where the student is in it.
function detail(ctx, n) {
  if (n === 1) return `${ctx.p1.verified}/${ctx.p1.total} verified`;
  if (n === 2) {
    const chosen = activeChoices(ctx);
    if (ctx.dep?.acceptance_status === 'Accepted') return `Accepted • ${ctx.details?.hte?.company_name ?? ''}`;
    if (chosen.some((c) => c.status === 'Endorsed')) return 'Endorsed, waiting for the HTE';
    return chosen.length ? `${chosen.length} choice${chosen.length > 1 ? 's' : ''} sent` : 'Choose up to 3 HTEs';
  }
  if (n === 3) return ctx.p3.complete ? 'Waiting for the Special Order' : `${ctx.p3.verified}/${ctx.p3.total} verified`;
  return ctx.deployed ? 'Ongoing' : ctx.soIssued ? 'Special Order issued' : 'After the Special Order';
}

// Deployment progress across the 4 phases (revised design). Each phase links to its page.
const LINKS = { 1: '/student/requirements', 2: '/student/htes', 3: '/student/requirements?phase=3', 4: '/student/dtr' };

export default function PhaseStepper({ ctx, viewing }) {
  const current = ctx.phase === 'completed' ? 5 : ctx.phase;
  return (
    <div className="stepper-card" aria-label="Deployment progress">
      <div className="stepper-head">
        <span>Deployment progress</span>
        <span>{ctx.phase === 'completed' ? 'Completed' : `Phase ${current} of 4`}</span>
      </div>
      <div className="stepper">
        {PHASES.map((p) => {
          const done = p.phase < current;
          const now = p.phase === current;
          const locked = p.phase > current;
          const cls = `step ${done ? 'done' : ''} ${now ? 'now' : ''} ${locked ? 'locked' : ''} ${viewing === p.phase ? 'here' : ''}`;
          const body = (
            <>
              <span className="step-bar" />
              <span className="step-title">
                <span className="step-num">{done ? '✓' : p.phase}</span>
                <span>{p.label}</span>
              </span>
              <span className="step-detail">{locked ? 'Locked' : detail(ctx, p.phase)}</span>
            </>
          );
          return locked ? (
            <div key={p.phase} className={cls} aria-disabled="true">{body}</div>
          ) : (
            <Link key={p.phase} to={LINKS[p.phase]} className={cls}>{body}</Link>
          );
        })}
      </div>
    </div>
  );
}
