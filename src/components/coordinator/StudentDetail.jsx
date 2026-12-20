import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useData, useToast } from '../../context/hooks';
import { TOR_TYPE_ID } from '../../data/mockData';
import { TODAY, formatDate, fullName, nextId } from '../../utils/helpers';
import { isPastDue, moaValidity, requirementDue, weeklyAverage } from '../../utils/phase';
import { activeMoaForHte, usedSlots } from '../../utils/selectors';
import { computedPartialGrade, coordinatorVerifies, gradeOf, moaOfDeployment, releaseChecklist } from '../../utils/coordinator';
import RouteTracker from '../RouteTracker';
import ReturnModal from '../ReturnModal';
import { Modal, StatusBadge } from '../ui';
import IssueFormModal from './IssueFormModal';
import RequirementViewer from './RequirementViewer';

const REQ_LABEL = { Pending: 'Not uploaded' };

function Section({ title, right, children }) {
  return (
    <section className="detail-section">
      <div className="detail-head"><h4>{title}</h4>{right}</div>
      {children}
    </section>
  );
}

// ---------- Placement: ranked HTE choices, endorsement and HTE acceptance ----------
function Placement({ a, locked }) {
  const { user } = useAuth();
  const { db, insert, update, audit } = useData();
  const toast = useToast();
  const [returning, setReturning] = useState(false);
  const dep = a.dep && a.dep.status !== 'Completed' ? a.dep : null;
  const choices = a.choices;
  const hteOf = (id) => db.htes.find((h) => h.hte_id === id);
  const free = (hteId) => {
    const h = hteOf(hteId);
    const own = dep && dep.hte_id === hteId && ['Pending', 'Cleared', 'Ongoing'].includes(dep.status) ? 1 : 0;
    return usedSlots(db, hteId) - own < (h?.slot_capacity ?? 0);
  };
  const now = new Date().toISOString();
  const pending = choices.filter((c) => c.status === 'Pending');
  const endorsed = choices.find((c) => c.status === 'Endorsed');
  const accepted = choices.find((c) => c.status === 'Accepted');
  const proposals = a.proposals.filter((p) => p.status === 'Pending');

  // Points the student's deployment at an HTE (creates it the first time).
  function endorseTo(hteId) {
    const moa = activeMoaForHte(db, hteId);
    const placement = { hte_id: hteId, moa_id: moa?.moa_id ?? null, supervisor_id: null, placement_status: 'Approved', endorsed_at: TODAY, acceptance_status: 'Pending', accepted_at: null };
    if (dep) {
      update('deployments', dep.deployment_id, placement);
      return;
    }
    const id = nextId(db.deployments, 'deployment_id');
    insert('deployments', {
      deployment_id: id, student_id: a.student.student_id, coordinator_id: user.user_id,
      school_year: a.schoolYear, batch_id: a.batch?.batch_id ?? null, start_date: a.batch?.start_date ?? null, end_date: null,
      target_hours: a.requiredHours, special_order_status: 'Not issued', status: 'Pending', ...placement,
    });
    // Link the student's requirement rows to the new deployment.
    db.studentRequirements
      .filter((r) => r.student_id === a.student.student_id && r.deployment_id == null)
      .forEach((r) => update('studentRequirements', r.requirement_id, { deployment_id: id }));
  }

  function approve() {
    const pick = pending.find((c) => free(c.hte_id));
    if (!pick) { toast.show('Every HTE the student chose is full. Return the choices so the student can pick others.', 'warning'); return; }
    pending.forEach((c) => update('hteChoices', c.choice_id, { status: c.choice_id === pick.choice_id ? 'Endorsed' : 'Approved', decided_by: user.user_id, decided_at: now }));
    endorseTo(pick.hte_id);
    audit(user.user_id, 'Approved HTE choices and endorsed the student', 'HteChoices', pick.choice_id);
    toast.show(`Approved. ${a.name} is endorsed to ${hteOf(pick.hte_id)?.company_name}${pick.rank > 1 ? ` (choice ${pick.rank}; earlier choices are full)` : ''}. Send the endorsement letter with the MOA and internship plan.`);
  }

  function sendBack(remarks) {
    pending.forEach((c) => update('hteChoices', c.choice_id, { status: 'Declined', remarks, decided_by: user.user_id, decided_at: now }));
    audit(user.user_id, 'Returned HTE choices', 'HteChoices', pending[0]?.choice_id ?? null);
    toast.show(`Choices returned to ${a.name}. The student can choose again.`);
    setReturning(false);
  }

  function hteAccepted() {
    update('hteChoices', endorsed.choice_id, { status: 'Accepted', decided_by: user.user_id, decided_at: now });
    choices.filter((c) => c.status === 'Approved').forEach((c) => update('hteChoices', c.choice_id, { status: 'Not used' }));
    update('deployments', dep.deployment_id, { acceptance_status: 'Accepted', accepted_at: TODAY });
    audit(user.user_id, 'Recorded HTE acceptance', 'Deployments', dep.deployment_id);
    toast.show(`${a.name} is accepted by ${hteOf(endorsed.hte_id)?.company_name}. Phase 3 requirements are now open to the student.`);
  }

  function hteNotAccepted() {
    update('hteChoices', endorsed.choice_id, { status: 'Not accepted', decided_by: user.user_id, decided_at: now });
    const next = choices.filter((c) => c.status === 'Approved' && free(c.hte_id)).sort((x, y) => x.rank - y.rank)[0];
    if (next) {
      update('hteChoices', next.choice_id, { status: 'Endorsed', decided_by: user.user_id, decided_at: now });
      endorseTo(next.hte_id);
      toast.show(`Recorded. ${a.name} is now endorsed to choice ${next.rank}: ${hteOf(next.hte_id)?.company_name}.`);
    } else {
      update('deployments', dep.deployment_id, { acceptance_status: 'Not accepted', endorsed_at: null });
      toast.show(`Recorded. No choices are left, so ${a.name} can choose HTEs again.`, 'warning');
    }
    audit(user.user_id, 'Recorded HTE non-acceptance', 'Deployments', dep.deployment_id);
  }

  function assignSupervisor(e) {
    const id = Number(e.target.value);
    if (!id) return;
    update('deployments', dep.deployment_id, { supervisor_id: id });
    audit(user.user_id, 'Assigned HTE supervisor', 'Deployments', dep.deployment_id);
    toast.show('HTE supervisor assigned.');
  }

  if (!choices.length) {
    return (
      <div className="note-box small">
        {a.student.completion_note_at ? 'Phase 1 cleared. The student has not sent HTE choices yet.' : 'The student can choose HTEs after the Completion of Requirements Note is issued.'}
        {proposals.map((p) => <p key={p.proposal_id}>Proposed a walk-in HTE: <strong>{p.company_name}</strong> • <Link to="/coordinator/htes">Review in HTEs &amp; MOAs</Link></p>)}
      </div>
    );
  }

  const supervisors = dep ? db.hteSupervisors.filter((s) => s.hte_id === dep.hte_id).map((s) => db.users.find((u) => u.user_id === s.supervisor_id)).filter(Boolean) : [];
  const supervisor = dep?.supervisor_id ? db.users.find((u) => u.user_id === dep.supervisor_id) : null;
  const moaOk = dep?.hte_id ? moaValidity(moaOfDeployment(db, dep)).usable : true;

  return (
    <div className="stack">
      <ol className="choice-list">
        {choices.map((c) => {
          const h = hteOf(c.hte_id);
          const v = moaValidity(activeMoaForHte(db, c.hte_id));
          return (
            <li key={c.choice_id} className={`choice-item ${['Endorsed', 'Accepted'].includes(c.status) ? 'picked' : ''}`}>
              <span className="req-num">{c.rank}</span>
              <div className="req-body">
                <strong>{h?.company_name}</strong>
                <p className="small muted">{usedSlots(db, c.hte_id)}/{h?.slot_capacity} slots used{!free(c.hte_id) && c.status === 'Pending' ? ' • full' : ''}{c.reason ? ` • “${c.reason}”` : ''}</p>
                {c.remarks && <p className="small text-danger">Returned: {c.remarks}</p>}
              </div>
              <div className="chips">
                <StatusBadge status={c.status === 'Endorsed' ? 'Endorsed • interview' : c.status} tone={{ Pending: 'warning', Endorsed: 'warning', Accepted: 'success', Approved: 'info', 'Not accepted': 'danger', Declined: 'danger' }[c.status]} />
                <StatusBadge status={`MOA ${v.label.toLowerCase()}`} tone={v.tone} />
              </div>
            </li>
          );
        })}
      </ol>
      {!locked && pending.length > 0 && (
        <div className="row-actions">
          <button type="button" className="btn btn-success" onClick={approve}>Approve &amp; Endorse to Choice 1</button>
          <button type="button" className="btn btn-danger-outline" onClick={() => setReturning(true)}>Return Choices</button>
        </div>
      )}
      {!locked && endorsed && dep && (
        <div className="row-actions">
          <button type="button" className="btn btn-sm" onClick={hteAccepted}>Record: Accepted by HTE</button>
          <button type="button" className="btn btn-sm btn-danger-outline" onClick={hteNotAccepted}>Record: Not Accepted</button>
          <span className="small muted">If not accepted, the student is endorsed to the next approved choice.</span>
        </div>
      )}
      {accepted && dep && (
        <p className="small">
          HTE Supervisor:{' '}
          {supervisor ? <strong>{fullName(supervisor)}</strong> : locked || !supervisors.length ? <span className="muted">not assigned yet{!supervisors.length ? ' (add a supervisor account in HTEs & MOAs)' : ''}</span> : (
            <select className="inline-select" defaultValue="" onChange={assignSupervisor}>
              <option value="">Assign a supervisor…</option>
              {supervisors.map((u) => <option key={u.user_id} value={u.user_id}>{fullName(u)}</option>)}
            </select>
          )}
        </p>
      )}
      {accepted && !moaOk && <div className="alert alert-danger" role="note"><div><strong>On hold:</strong> the MOA with this HTE is not executed. The student cannot get a Special Order or be deployed until it is.</div></div>}
      {returning && <ReturnModal title="Return HTE Choices" itemLabel={a.name} onCancel={() => setReturning(false)} onConfirm={sendBack} />}
    </div>
  );
}

// ---------- The student window ----------
export default function StudentDetail({ advisee: a, onClose }) {
  const { user } = useAuth();
  const { db, update, audit } = useData();
  const toast = useToast();
  const [viewing, setViewing] = useState(null);
  const [logging, setLogging] = useState(false);
  const grade = gradeOf(db, a.dep);
  const locked = grade?.status === 'Released';
  const tor = a.reqs.find((r) => r.requirement_type_id === TOR_TYPE_ID);
  const reqs = a.reqs.filter((r) => r.requirement_type_id !== TOR_TYPE_ID);
  const verified = reqs.filter((r) => r.status === 'Verified').length;
  const phase3Open = a.dep?.acceptance_status === 'Accepted';
  const issues = db.issueLogs.filter((i) => i.student_id === a.student.student_id || (a.dep && i.deployment_id === a.dep.deployment_id));
  const checklist = releaseChecklist(db, a);
  const partial = computedPartialGrade(db, a);
  const moaOk = a.dep?.hte_id ? moaValidity(moaOfDeployment(db, a.dep)).usable : false;

  function recordOrientation() {
    update('students', a.student.student_id, { orientation_attended_at: TODAY });
    audit(user.user_id, 'Recorded orientation attendance', 'Students', a.student.student_id);
    toast.show(`Orientation attendance recorded for ${a.name}.`);
  }

  function issueNote() {
    update('students', a.student.student_id, { completion_note_at: TODAY });
    audit(user.user_id, 'Issued Completion of Requirements Note', 'Students', a.student.student_id);
    toast.show(`Completion of Requirements Note issued. ${a.name} can now choose HTEs.`);
  }

  let soBlock = 'Starts after the student is accepted by an HTE.';
  if (phase3Open && !a.soIssued) {
    if (!moaOk) soBlock = 'On hold: the MOA with the HTE is not executed.';
    else if (!a.p3.complete) soBlock = `Waiting for Phase 3 documents (${a.p3.verified}/${a.p3.total} verified).`;
    else soBlock = 'Ready. The student is included when the batch packet is sent.';
  }

  return (
    <Modal title={a.name} onClose={onClose} wide>
      <div className="stack">
        <p className="small muted">{a.student.student_no} • {a.program?.program_name} • {a.student.sex} • {a.batch ? `${a.batch.term}, ${a.batch.school_year}` : 'No batch'}{a.dep?.start_date ? ` • Deployment ${formatDate(a.dep.start_date)}` : ''}</p>
        <div className="chips">
          <StatusBadge status={a.stage.label} tone={a.stage.tone} />
          {locked && <StatusBadge status="Read-only: grade released" tone="neutral" />}
        </div>

        <Section title="Orientation & Completion Note">
          <div className="kv-grid small">
            <div className="kv"><span>Orientation</span><strong>{a.student.orientation_attended_at ? `Attended ${formatDate(a.student.orientation_attended_at)}` : 'Not recorded'}</strong>
              {!a.student.orientation_attended_at && !locked && <button type="button" className="btn btn-sm btn-ghost" onClick={recordOrientation}>Record attendance</button>}
            </div>
            <div className="kv"><span>TOR eligibility (Chairperson)</span><strong>{tor?.status === 'Verified' ? 'Eligible' : 'Not checked yet'}</strong></div>
            <div className="kv"><span>Completion of Requirements Note</span>
              <strong>{a.student.completion_note_at ? `Issued ${formatDate(a.student.completion_note_at)}` : a.noteReady ? 'Ready to issue' : `Phase 1 ${a.p1.verified}/${a.p1.total} verified${tor?.status === 'Verified' ? '' : ' • TOR pending'}`}</strong>
              {a.noteReady && !locked && <button type="button" className="btn btn-sm btn-success" onClick={issueNote}>Issue Note</button>}
            </div>
          </div>
        </Section>

        <Section title="Placement"><Placement a={a} locked={locked} /></Section>

        <Section title="Requirements" right={<span className="small mono muted">{verified}/{reqs.length} verified</span>}>
          <ul className="req-rows compact">
            {reqs.map((r) => {
              const p3Locked = r.type.phase === 3 && !phase3Open;
              const due = requirementDue(db, a.student.student_id, r.type);
              const late = due && r.submitted_at && r.submitted_at.slice(0, 10) > due;
              return (
                <li key={r.requirement_id} className={`req-row req-${r.status.toLowerCase()}`}>
                  <span className="req-num">{r.type.num}</span>
                  <div className="req-body">
                    <div className="req-title">{r.type.name}{r.type.is_sensitive && <span className="tag">Sensitive</span>}</div>
                    <p className="req-meta">Verified by {r.type.verifier}{r.submitted_at ? ` • uploaded ${formatDate(r.submitted_at)}` : ''}</p>
                    {r.status === 'Returned' && r.remarks && <div className="remarks"><strong>Returned:</strong> {r.remarks}</div>}
                  </div>
                  <div className="req-side">
                    {p3Locked ? <StatusBadge status="Phase 3" tone="neutral" /> : (
                      <>
                        {late && <StatusBadge status="Late" />}
                        {isPastDue(due, r.status) && <StatusBadge status="Past due" />}
                        <StatusBadge status={REQ_LABEL[r.status] || r.status} tone={r.status === 'Submitted' ? 'warning' : undefined} />
                      </>
                    )}
                    {r.file_path && (
                      <button type="button" className={`btn btn-sm ${r.status === 'Submitted' && coordinatorVerifies(r.type) ? '' : 'btn-ghost'}`} onClick={() => setViewing(r)}>
                        {r.status === 'Submitted' && coordinatorVerifies(r.type) ? 'Review' : 'View'}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>

        <Section title="Special Order">
          {a.packet && phase3Open ? <RouteTracker packet={a.packet} /> : null}
          <p className="small muted">{a.soIssued ? `Special Order issued${a.packet?.so_number ? ` (${a.packet.so_number})` : ''}.` : soBlock}</p>
        </Section>

        <Section title="Attendance & weekly reports">
          {a.dep && ['Ongoing', 'Completed'].includes(a.dep.status) ? (
            <div className="stack">
              <div className="kv-grid small">
                <div className="kv"><span>Approved hours</span><strong className="mono">{a.dtr.approved.toFixed(1)} / {a.requiredHours}</strong></div>
                <div className="kv"><span>Pending at supervisor</span><strong className="mono">{a.dtr.pending.toFixed(1)} hrs</strong></div>
                <div className="kv"><span>Returned entries</span><strong className="mono">{a.dtr.returned}</strong></div>
                <div className="kv"><span>Weekly reports</span><strong className="mono">{a.journals.length - a.ungraded.length} graded • {a.ungraded.length} to grade{a.missed.length ? ` • ${a.missed.length} missed` : ''}</strong></div>
              </div>
              <p className="small muted">Weekly average: <strong className="mono">{weeklyAverage(a.journals)?.toFixed(2) ?? '—'}</strong> • Last time record {formatDate(a.dtr.last)}</p>
              {a.ungraded.length > 0 && !locked && <Link className="btn btn-sm" to={`/coordinator/reports?student=${a.student.student_id}`}>Grade weekly reports</Link>}
            </div>
          ) : <p className="small muted">Starts when the Special Order is issued and the student times in.</p>}
        </Section>

        <Section title="Exit & grade">
          {checklist.length ? (
            <div className="stack">
              <ul className="check-list small">
                {checklist.map((c) => <li key={c.key} className={c.ok ? 'ok' : ''}><span>{c.ok ? '✓' : '•'}</span> {c.label}</li>)}
              </ul>
              <p className="small">Partial grade (system-computed): <strong className="mono">{partial != null ? partial.toFixed(2) : '—'}</strong>
                {locked ? <> <StatusBadge status={`Released ${formatDate(grade.released_at)}`} tone="success" /></> : <> • <Link to="/coordinator/grades">Open Grades &amp; Release</Link></>}
              </p>
            </div>
          ) : <p className="small muted">Opens when the student&apos;s hours, time records and weekly journals are all approved.</p>}
        </Section>

        <Section title="Issues" right={!locked && <button type="button" className="link-btn" onClick={() => setLogging(true)}>+ Log an issue</button>}>
          {issues.length ? (
            <ul className="issue-list small">
              {issues.map((i) => <li key={i.issue_id}><strong>{formatDate(i.logged_at)} • {i.source}:</strong> {i.description}{i.solution ? <span className="muted"> Action: {i.solution}</span> : null}</li>)}
            </ul>
          ) : <p className="small muted">No issues logged for this student.</p>}
        </Section>
      </div>
      {viewing && <RequirementViewer advisee={a} req={viewing} onClose={() => setViewing(null)} />}
      {logging && <IssueFormModal students={[{ id: a.student.student_id, name: a.name, dep: a.dep }]} initial={{ student_id: a.student.student_id }} onClose={() => setLogging(false)} />}
    </Modal>
  );
}
