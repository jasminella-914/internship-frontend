// Everything the Coordinator screens compute from the records (revised design, step 4):
// where each advisee is, what needs action, the release checklist and the Special Order packet.
// Pure functions (no React).
import { TOR_TYPE_ID } from '../data/mockData';
import { TODAY, formatDate, fullName } from './helpers';
import { completionNoteReady, currentWeek, moaValidity, partialGrade, requirementsOf, weeklyAverage } from './phase';
import { activeMoaForHte } from './selectors';
import { studentContext } from './student';

// ---- Batches ----
export function programBatches(db, programId) {
  return db.batches.filter((b) => b.program_id === programId).sort((a, b) => a.start_date.localeCompare(b.start_date));
}

// The batch the Coordinator is working on now: the earliest one whose Special Order
// is not yet issued, or else the latest batch.
export function currentBatch(db, programId) {
  const list = programBatches(db, programId);
  const open = list.find((b) => !db.soPackets.find((p) => p.batch_id === b.batch_id)?.so_at);
  return open || list[list.length - 1] || null;
}

// ---- Advisees ----
// Students of the Coordinator's program whose accounts are activated.
export function adviseeIds(db, user) {
  return db.students
    .filter((s) => s.program_id === user.program_id)
    .filter((s) => db.users.find((u) => u.user_id === s.student_id)?.activated_at)
    .map((s) => s.student_id);
}

export function dtrSummary(db, dep) {
  const entries = dep ? db.dtrEntries.filter((e) => e.deployment_id === dep.deployment_id) : [];
  const sum = (status) => Math.round(entries.filter((e) => e.status === status).reduce((a, e) => a + Number(e.hours_logged || 0), 0) * 100) / 100;
  const last = entries.map((e) => e.entry_date).sort().pop() || null;
  return {
    entries,
    approved: sum('Approved'),
    pending: sum('Pending'),
    returned: entries.filter((e) => e.status === 'Returned').length,
    open: entries.filter((e) => e.status === 'Open').length,
    last,
  };
}

// Training weeks counted for journals: up to last week for an ongoing internship,
// up to the end date for a finished one.
export function closedWeeks(dep) {
  if (!dep?.start_date) return 0;
  if (dep.end_date && dep.end_date <= TODAY) return currentWeek(dep.start_date, dep.end_date);
  return Math.max(0, currentWeek(dep.start_date) - 1);
}

export function journalsOf(db, dep) {
  if (!dep) return [];
  return db.journals.filter((j) => j.deployment_id === dep.deployment_id).sort((a, b) => a.week_number - b.week_number);
}

// Journals waiting for the Coordinator's grade (a journal returned in the older flow is not counted).
export function toGrade(journals) {
  return journals.filter((j) => j.grade == null && j.status !== 'Returned');
}

export function missedFor(db, dep) {
  const done = new Set(journalsOf(db, dep).map((j) => j.week_number));
  const weeks = [];
  for (let w = 1; w <= closedWeeks(dep); w += 1) if (!done.has(w)) weeks.push(w);
  return weeks;
}

export function moaOfDeployment(db, dep) {
  if (!dep?.hte_id) return null;
  const own = db.moas.find((m) => m.moa_id === dep.moa_id);
  const latest = activeMoaForHte(db, dep.hte_id);
  // A newer executed MOA replaces an older or unexecuted one.
  if (latest && (!own || (latest.status === 'Executed' && own.status !== 'Executed'))) return latest;
  return own || latest;
}

export function gradeOf(db, dep) {
  return dep ? db.grades.find((g) => g.deployment_id === dep.deployment_id) || null : null;
}

// The six things checked before the partial grade can be released (revised design).
export function releaseChecklist(db, ctx) {
  const dep = ctx.dep;
  if (!dep || !['Ongoing', 'Completed'].includes(dep.status)) return [];
  const dtr = dtrSummary(db, dep);
  const journals = journalsOf(db, dep);
  const evaluation = db.evaluations.find((e) => e.deployment_id === dep.deployment_id);
  const rating = db.hteRatings.find((r) => r.deployment_id === dep.deployment_id);
  const exit = db.exitRequirements.find((x) => x.deployment_id === dep.deployment_id);
  return [
    { key: 'hours', short: `${ctx.requiredHours} hrs approved`, label: `${ctx.requiredHours} hours approved, nothing pending or returned`, ok: dtr.approved >= ctx.requiredHours && !dtr.pending && !dtr.returned && !dtr.open },
    { key: 'reports', short: 'Reports graded', label: 'All weekly reports submitted and graded', ok: journals.length > 0 && toGrade(journals).length === 0 && missedFor(db, dep).length === 0 },
    { key: 'evaluation', short: 'Supervisor evaluation', label: "HTE Supervisor's evaluation submitted", ok: Boolean(evaluation) },
    { key: 'rating', short: 'HTE rating', label: 'HTE rating submitted by the student', ok: Boolean(rating) },
    { key: 'self', short: 'Self-assessment', label: 'Self-assessment submitted', ok: Boolean(exit?.reflection) },
    { key: 'certificate', short: 'Certificate', label: 'Certificate of Completion uploaded', ok: Boolean(exit?.certificate_path) },
  ];
}

export function computedPartialGrade(db, ctx) {
  const dep = ctx.dep;
  if (!dep) return null;
  const evaluation = db.evaluations.find((e) => e.deployment_id === dep.deployment_id);
  return partialGrade(weeklyAverage(journalsOf(db, dep)), evaluation ? Number(evaluation.total_score) : null, ctx.settings);
}

// One line per student for lists and the dashboard. key groups students into six stages.
export function stageOf(db, ctx) {
  const { dep, p1, p3, student } = ctx;
  const grade = gradeOf(db, dep);
  if (ctx.phase === 'completed' || grade?.status === 'Released') return { key: 'completed', label: 'Completed • grade released', tone: 'success' };
  if (dep?.status === 'Ongoing') {
    const exit = db.exitRequirements.find((x) => x.deployment_id === dep.deployment_id);
    const dtr = dtrSummary(db, dep);
    if (dtr.approved >= ctx.requiredHours) return { key: 'exit', label: exit ? 'Exit requirements submitted' : 'Hours complete • exit requirements', tone: 'success' };
    return { key: 'deployed', label: `Deployed • Week ${Math.max(1, currentWeek(dep.start_date))}`, tone: 'navy' };
  }
  if (ctx.soIssued) return { key: 'deployed', label: `SO issued • starts ${formatDate(dep.start_date)}`, tone: 'success' };
  if (dep?.acceptance_status === 'Accepted') {
    if (!moaValidity(moaOfDeployment(db, dep)).usable) return { key: 'so', label: 'On hold • MOA not executed', tone: 'danger' };
    if (!p3.complete) return { key: 'so', label: `Phase 3 • ${p3.verified}/${p3.total} verified`, tone: 'info' };
    return { key: 'so', label: 'Waiting for the batch Special Order', tone: 'info' };
  }
  if (dep?.endorsed_at && dep.acceptance_status === 'Pending') return { key: 'placement', label: 'Endorsed • waiting for HTE acceptance', tone: 'warning' };
  if (ctx.choices.some((c) => c.status === 'Pending')) return { key: 'placement', label: 'HTE choices • awaiting your approval', tone: 'warning' };
  if (student.completion_note_at) return { key: 'placement', label: 'Phase 2 • choosing HTEs', tone: 'warning' };
  if (completionNoteReady(db, student.student_id)) return { key: 'requirements', label: 'Phase 1 done • issue the completion note', tone: 'success' };
  return { key: 'requirements', label: `Phase 1 • ${p1.verified}/${p1.total} verified`, tone: 'danger' };
}

export const STAGES = [
  { key: 'requirements', label: 'Requirements' },
  { key: 'placement', label: 'Placement' },
  { key: 'so', label: 'MOA & Special Order' },
  { key: 'deployed', label: 'Deployed' },
  { key: 'exit', label: 'Exit' },
  { key: 'completed', label: 'Completed' },
];

// Requirement rows the Coordinator verifies (not the OVCSAS items or the Chairperson's TOR check).
export function coordinatorVerifies(type) {
  return type.verifier === 'Coordinator' && type.requirement_type_id !== TOR_TYPE_ID;
}

// Full picture of one advisee for the Coordinator.
export function adviseeOf(db, studentId) {
  const ctx = studentContext(db, studentId);
  const reqs = requirementsOf(db, studentId);
  const journals = journalsOf(db, ctx.dep);
  return {
    ...ctx,
    name: fullName(ctx.user),
    reqs,
    toVerify: reqs.filter((r) => r.status === 'Submitted' && coordinatorVerifies(r.type)),
    journals,
    ungraded: toGrade(journals),
    missed: missedFor(db, ctx.dep),
    dtr: dtrSummary(db, ctx.dep),
    stage: stageOf(db, ctx),
    noteReady: !ctx.student.completion_note_at && completionNoteReady(db, studentId),
  };
}

export function advisees(db, user) {
  return adviseeIds(db, user).map((id) => adviseeOf(db, id));
}

export function readyToRelease(db, a) {
  if (gradeOf(db, a.dep)?.status === 'Released') return false;
  const list = releaseChecklist(db, a);
  return list.length > 0 && list.every((c) => c.ok);
}

// ---- Special Order packet ----
const ITEM_REQUIREMENT = { 4: 9, 7: 7, 8: 8 }; // packet item num -> requirement type id

// Items of a packet with their current state. Items taken from student records are
// Ready only when every student of the batch has the document verified.
export function packetState(db, packet) {
  if (!packet) return null;
  const batch = db.batches.find((b) => b.batch_id === packet.batch_id);
  const studentIds = db.students
    .filter((s) => s.batch_id === packet.batch_id)
    .filter((s) => db.users.find((u) => u.user_id === s.student_id)?.activated_at)
    .map((s) => s.student_id);
  const deps = studentIds.map((id) => db.deployments.filter((d) => d.student_id === id).pop()).filter(Boolean);
  const stored = db.soPacketItems.filter((i) => i.packet_id === packet.packet_id).sort((a, b) => a.num - b.num);
  const items = stored.map((item) => {
    let linked = null;
    if (item.kind === 'students') {
      const typeId = ITEM_REQUIREMENT[item.num];
      const done = studentIds.filter((id) => db.studentRequirements.some((r) => r.student_id === id && r.requirement_type_id === typeId && r.status === 'Verified')).length;
      linked = { done, total: studentIds.length, text: `${done} of ${studentIds.length} students verified` };
    }
    if (item.kind === 'moa') {
      const hteIds = [...new Set(deps.filter((d) => d.acceptance_status === 'Accepted').map((d) => d.hte_id))];
      const done = hteIds.filter((h) => moaValidity(activeMoaForHte(db, h)).usable).length;
      const allPlaced = deps.length === studentIds.length && deps.every((d) => d.acceptance_status === 'Accepted');
      linked = { done, total: hteIds.length, allPlaced, text: allPlaced ? `${done} of ${hteIds.length} HTE MOAs executed` : `${done} of ${hteIds.length} MOAs executed • not every student is placed yet` };
    }
    let status = item.status;
    if (linked && ['Pending', 'Ready'].includes(item.status)) {
      const complete = linked.total > 0 && linked.done === linked.total && (item.kind !== 'moa' || linked.allPlaced);
      status = complete ? 'Ready' : 'Pending';
    }
    return { ...item, status, linked };
  });
  const missing = items.filter((i) => ['Pending', 'Returned'].includes(i.status));
  const editable = !packet.sent_at || Boolean(packet.returned_by);
  return {
    batch,
    items,
    missing,
    studentCount: studentIds.length,
    editable,
    canSend: editable && missing.length === 0,
    returned: items.filter((i) => i.status === 'Returned').length,
  };
}

// ---- Counts for the dashboard, the menu and the bell ----
export function htesNeedingRenewal(db) {
  return db.htes.filter((h) => {
    const moa = activeMoaForHte(db, h.hte_id);
    return moa && ['Expiring', 'Expired'].includes(moaValidity(moa).label) && moa.status !== 'Terminated';
  });
}

export function queueCounts(db, user) {
  const list = advisees(db, user);
  const ids = new Set(list.map((a) => a.student.student_id));
  const ungraded = list.flatMap((a) => a.ungraded.map((j) => ({ j, a })));
  const batch = currentBatch(db, user.program_id);
  const packet = batch ? db.soPackets.find((p) => p.batch_id === batch.batch_id) : null;
  const ps = packetState(db, packet);
  return {
    list,
    docsToVerify: list.reduce((n, a) => n + a.toVerify.length, 0),
    reportsToGrade: ungraded.length,
    aiFlags: ungraded.filter(({ j, a }) => j.ai_score != null && j.ai_score >= a.settings.ai_flag_threshold).length,
    proposals: db.hteProposals.filter((p) => p.status === 'Pending' && ids.has(p.student_id)).length,
    choicesToApprove: list.filter((a) => a.choices.some((c) => c.status === 'Pending')).length,
    awaitingAcceptance: list.filter((a) => a.dep?.endorsed_at && a.dep.acceptance_status === 'Pending').length,
    noteReady: list.filter((a) => a.noteReady).length,
    moaBlocked: list.filter((a) => a.stage.label.startsWith('On hold')).length,
    moaRenewal: htesNeedingRenewal(db).length,
    soReturned: ps?.returned || 0,
    soCanSend: Boolean(ps?.canSend && !packet.so_at),
    toRelease: list.filter((a) => readyToRelease(db, a)).length,
  };
}
