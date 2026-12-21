// Everything the student screens need about one student, in one object.
import { CURRENT_SCHOOL_YEAR, ROLES } from '../data/mockData';
import { approvedHours } from './helpers';
import { batchOf, currentWeek, missedWeeks, phaseCounts, settingsFor, studentPhase, torEligible } from './phase';
import { deploymentDetails, studentDeployment } from './selectors';

export function studentContext(db, studentId) {
  const student = db.students.find((s) => s.student_id === studentId);
  const user = db.users.find((u) => u.user_id === studentId);
  const program = db.programs.find((p) => p.program_id === student?.program_id);
  const batch = batchOf(db, studentId);
  const dep = studentDeployment(db, studentId);
  const details = dep ? deploymentDetails(db, dep) : null;
  const choices = db.hteChoices.filter((c) => c.student_id === studentId).sort((a, b) => a.rank - b.rank);
  const proposals = db.hteProposals.filter((p) => p.student_id === studentId);
  const packet = batch ? db.soPackets.find((p) => p.batch_id === batch.batch_id) : null;
  const coordinator = db.users.find((u) => u.role_id === ROLES.COORDINATOR && u.program_id === student?.program_id && u.is_active);
  const hours = dep ? approvedHours(db.dtrEntries, dep.deployment_id) : 0;
  const pendingHours = dep
    ? Math.round(db.dtrEntries.filter((e) => e.deployment_id === dep.deployment_id && e.status === 'Pending').reduce((a, e) => a + Number(e.hours_logged), 0) * 100) / 100
    : 0;
  return {
    student,
    user,
    program,
    batch,
    dep,
    details,
    choices,
    proposals,
    packet,
    coordinator,
    phase: studentPhase(db, studentId),
    p1: phaseCounts(db, studentId, 1),
    p3: phaseCounts(db, studentId, 3),
    tor: torEligible(db, studentId),
    hours,
    pendingHours,
    requiredHours: dep?.target_hours || batch?.required_hours || 486,
    soIssued: dep?.special_order_status === 'Issued',
    deployed: dep?.status === 'Ongoing',
    settings: settingsFor(db, student?.program_id),
    schoolYear: batch?.school_year || CURRENT_SCHOOL_YEAR,
  };
}

// Choices still waiting for the Coordinator, or already moving forward.
export function activeChoices(ctx) {
  return ctx.choices.filter((c) => !['Declined', 'Not accepted', 'Not used', 'Withdrawn'].includes(c.status));
}

// The four things that must be done before Exit Requirements open (revised design).
export function completionChecklist(db, ctx) {
  const dep = ctx.dep;
  const entries = db.dtrEntries.filter((e) => e.deployment_id === dep.deployment_id);
  const waiting = entries.filter((e) => ['Pending', 'Returned', 'Open'].includes(e.status)).length;
  const lastClosed = currentWeek(dep.start_date) - 1;
  const missing = missedWeeks(db, dep);
  const journals = db.journals.filter((j) => j.deployment_id === dep.deployment_id && j.week_number <= lastClosed);
  const ungraded = journals.filter((j) => j.grade == null).map((j) => j.week_number);
  return [
    { label: `${ctx.requiredHours} approved hours`, ok: ctx.hours >= ctx.requiredHours, detail: `${ctx.hours.toFixed(1)} of ${ctx.requiredHours} hours approved` },
    { label: 'All time records approved by your HTE supervisor', ok: entries.length > 0 && waiting === 0, detail: waiting ? `${waiting} not yet approved` : 'All approved' },
    { label: 'Weekly journal submitted for every training week', ok: lastClosed > 0 && missing.length === 0, detail: missing.length ? `Missing: Week ${missing.join(', ')}` : `Weeks 1–${Math.max(lastClosed, 0)} submitted` },
    { label: 'All weekly reports graded by your Coordinator', ok: lastClosed > 0 && missing.length === 0 && ungraded.length === 0, detail: ungraded.length ? `Waiting for a grade: Week ${ungraded.join(', ')}` : 'All graded' },
  ];
}
