import { Link, useSearchParams } from 'react-router-dom';
import { LuLock, LuTriangleAlert } from 'react-icons/lu';
import { useAuth, useData, useSimulatedLoad } from '../../context/hooks';
import { formatDate } from '../../utils/helpers';
import { missedWeeks } from '../../utils/phase';
import { completionChecklist, studentContext } from '../../utils/student';
import { Card, Loading, PageHeader } from '../../components/ui';
import Attendance from './Attendance';
import WeeklyJournal from './WeeklyJournal';
import ExitRequirements from './ExitRequirements';

// Things to fix first: returned time records and missed journal weeks.
function Attention({ db, ctx }) {
  const returned = db.dtrEntries.filter((e) => e.deployment_id === ctx.dep.deployment_id && e.status === 'Returned');
  const missed = missedWeeks(db, ctx.dep);
  if (!returned.length && !missed.length) return null;
  return (
    <div className="alert alert-danger" role="status">
      <LuTriangleAlert aria-hidden="true" />
      <div>
        <strong>Needs your attention</strong>
        {returned.length > 0 && <div>{returned.length} time record{returned.length > 1 ? 's were' : ' was'} returned by your supervisor. Correct within 3 days of the return.</div>}
        {missed.length > 0 && <div>Missed journal: Week {missed.join(', ')}. Each can be submitted once, marked late.</div>}
      </div>
    </div>
  );
}

// "DTR & Journal" (revised design): Attendance, Weekly Journal and Exit Requirements tabs.
// Locked until the Special Order is issued and the internship is Ongoing.
export default function DtrJournal() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db } = useData();
  const [params, setParams] = useSearchParams();
  if (!ready) return <Loading />;

  const ctx = studentContext(db, user.user_id);
  const header = (
    <PageHeader
      title="Attendance (DTR) & Weekly Journal"
      subtitle="Log your daily shift with photo proof, submit your weekly journal, and complete your Exit Requirements. All times are recorded by the server."
    />
  );

  if (!ctx.deployed) {
    return (
      <>
        {header}
        <Card>
          <div className="locked-box">
            <span className="locked-icon"><LuLock aria-hidden="true" /></span>
            <h2>DTR & Journal locked until deployment</h2>
            <p className="small muted">
              {ctx.soIssued
                ? `Your Special Order is issued. Your DTR opens on your start date, ${formatDate(ctx.dep.start_date)}.`
                : 'Your Daily Time Record and Weekly Journal open once your Special Order (SO) is issued and your status becomes Ongoing.'}
            </p>
            <Link className="btn" to="/student">View deployment status</Link>
          </div>
        </Card>
      </>
    );
  }

  const items = completionChecklist(db, ctx);
  const exitOpen = items.every((c) => c.ok);
  const tab = ['attendance', 'journal', 'exit'].includes(params.get('tab')) ? params.get('tab') : 'attendance';
  const tabs = [
    { key: 'attendance', label: 'Attendance (DTR)' },
    { key: 'journal', label: 'Weekly Journal' },
    { key: 'exit', label: 'Exit Requirements', locked: !exitOpen },
  ];

  return (
    <div className="stack">
      {header}
      <Attention db={db} ctx={ctx} />
      <div className="tabs tabs-full" role="tablist" aria-label="DTR and journal">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={tab === t.key ? 'active' : ''}
            onClick={() => setParams(t.key === 'attendance' ? {} : { tab: t.key })}
          >
            {t.locked && <LuLock aria-hidden="true" size={13} />} {t.label}
          </button>
        ))}
      </div>
      {tab === 'attendance' && <Attendance ctx={ctx} />}
      {tab === 'journal' && <WeeklyJournal ctx={ctx} />}
      {tab === 'exit' && <ExitRequirements ctx={ctx} items={items} />}
    </div>
  );
}
