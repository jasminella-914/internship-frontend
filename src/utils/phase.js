// Helpers for the revised design: phases, deadlines, MOA validity, journal weeks
// and the partial grade. Pure functions (no React), so they are easy to test.
import { TOR_TYPE_ID } from '../data/mockData';
import { TODAY, daysUntil } from './helpers';
import { studentDeployment } from './selectors';

export function batchOf(db, studentId) {
  const student = db.students.find((s) => s.student_id === studentId);
  return db.batches.find((b) => b.batch_id === student?.batch_id) || null;
}

// The student's requirement rows with their type attached, in checklist order.
export function requirementsOf(db, studentId) {
  return db.studentRequirements
    .filter((r) => r.student_id === studentId)
    .map((r) => ({ ...r, type: db.requirementTypes.find((t) => t.requirement_type_id === r.requirement_type_id) }))
    .sort((a, b) => (a.type.num ?? 99) - (b.type.num ?? 99));
}

// Counts for one phase (1 or 3), leaving out the Chairperson's TOR check.
export function phaseCounts(db, studentId, phase) {
  const rows = requirementsOf(db, studentId).filter((r) => r.type.phase === phase && r.requirement_type_id !== TOR_TYPE_ID);
  const count = (status) => rows.filter((r) => r.status === status).length;
  const required = rows.filter((r) => r.type.is_required);
  return {
    total: rows.length,
    verified: count('Verified'),
    submitted: count('Submitted'),
    returned: count('Returned'),
    pending: count('Pending'),
    complete: required.length > 0 && required.every((r) => r.status === 'Verified'),
  };
}

export function torEligible(db, studentId) {
  return db.studentRequirements.some((r) => r.student_id === studentId && r.requirement_type_id === TOR_TYPE_ID && r.status === 'Verified');
}

// Due date of a requirement, from the student's batch (Requirements Setup).
export function requirementDue(db, studentId, type) {
  // A requirement can have its own due date (Requirements Setup); otherwise the phase deadline.
  if (type.due_date) return type.due_date;
  const batch = batchOf(db, studentId);
  if (!batch) return null;
  return type.phase === 3 ? batch.phase3_due : batch.phase1_due;
}

// Past due = not yet uploaded or returned, and the due date has passed.
// Past-due items are highlighted but can still be uploaded.
export function isPastDue(due, status) {
  return Boolean(due) && ['Pending', 'Returned'].includes(status) && daysUntil(due) < 0;
}

// Phase 3 items unlock after the HTE accepts the student (COR after enrollment; treated the same here).
export function phase3Unlocked(db, studentId) {
  return studentDeployment(db, studentId)?.acceptance_status === 'Accepted';
}

// Where the student is: 1 Pre-OJT requirements, 2 HTE selection, 3 post-acceptance
// (including waiting for the Special Order), 4 internship, or 'completed'.
export function studentPhase(db, studentId) {
  const student = db.students.find((s) => s.student_id === studentId);
  const dep = studentDeployment(db, studentId);
  const released = dep && db.grades.some((g) => g.deployment_id === dep.deployment_id && g.status === 'Released');
  if (dep && (dep.status === 'Completed' || released)) return 'completed';
  if (dep && dep.status === 'Ongoing') return 4;
  if (dep && dep.acceptance_status === 'Accepted') return 3;
  if (student?.completion_note_at) return 2;
  return 1;
}

// Can the Coordinator issue the Completion of Requirements Note? (Phase 1 verified + TOR eligible)
export function completionNoteReady(db, studentId) {
  return phaseCounts(db, studentId, 1).complete && torEligible(db, studentId);
}

// ---- MOA validity (revised design) ----
// Drafted / Routing before execution; after execution it comes from the expiry date.
export const MOA_EXPIRING_DAYS = 30;
export function moaValidity(moa) {
  if (!moa) return { label: 'No MOA', tone: 'danger', usable: false };
  if (moa.status === 'Terminated') return { label: 'Terminated', tone: 'danger', usable: false };
  if (moa.status !== 'Executed' && moa.status !== 'Expired') return { label: moa.status, tone: 'warning', usable: false };
  const days = daysUntil(moa.expiration_date);
  if (moa.status === 'Expired' || (days !== null && days < 0)) return { label: 'Expired', tone: 'danger', usable: false, days };
  if (days !== null && days <= MOA_EXPIRING_DAYS) return { label: 'Expiring', tone: 'warning', usable: true, days };
  return { label: 'Active', tone: 'success', usable: true, days };
}

// ---- Training weeks and journal deadlines ----
function addDays(iso, n) {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Week 1 starts on the start date; each journal is due on that week's 7th day (Sunday) at 11:59 PM.
export function journalDeadline(startDate, week) {
  return `${addDays(startDate, week * 7 - 1)}T23:59:00`;
}

// Training week that contains `date` (1-based), or 0 before the start.
export function currentWeek(startDate, date = TODAY) {
  if (!startDate || date < startDate) return 0;
  const days = Math.round((new Date(`${date}T00:00:00`) - new Date(`${startDate}T00:00:00`)) / 86400000);
  return Math.floor(days / 7) + 1;
}

// Weeks whose deadline has passed with no journal submitted.
export function missedWeeks(db, deployment, date = TODAY) {
  if (!deployment?.start_date) return [];
  const done = new Set(db.journals.filter((j) => j.deployment_id === deployment.deployment_id).map((j) => j.week_number));
  const lastClosed = currentWeek(deployment.start_date, date) - 1;
  const weeks = [];
  for (let w = 1; w <= lastClosed; w += 1) if (!done.has(w)) weeks.push(w);
  return weeks;
}

// ---- Grades (revised design) ----
export function settingsFor(db, programId) {
  return db.programSettings.find((p) => p.program_id === programId) || { ai_flag_threshold: 0.8, ai_mixed_from: 0.4, weekly_weight: 40, hte_weight: 60 };
}

// AI-writing check label for the Coordinator (never shown to the student or the supervisor).
export function aiLabel(journal, settings) {
  if (journal.ai_score == null) return { label: 'Not checked', tone: 'neutral' };
  if (journal.ai_score >= settings.ai_flag_threshold) return { label: 'Flagged for review', tone: 'danger' };
  if (journal.ai_score >= settings.ai_mixed_from) return { label: 'Mixed signals', tone: 'warning' };
  return { label: 'Likely own writing', tone: 'success' };
}

export function weeklyAverage(journals) {
  const graded = journals.filter((j) => j.grade != null);
  if (!graded.length) return null;
  return Math.round((graded.reduce((a, j) => a + Number(j.grade), 0) / graded.length) * 100) / 100;
}

// Partial grade = weekly average × weekly_weight% + HTE evaluation × hte_weight%.
// The rest of the final grade is done outside the system.
export function partialGrade(weeklyAvg, hteEvaluation, settings) {
  if (weeklyAvg == null || hteEvaluation == null) return null;
  const total = (weeklyAvg * settings.weekly_weight + hteEvaluation * settings.hte_weight) / 100;
  return Math.round(total * 100) / 100;
}
