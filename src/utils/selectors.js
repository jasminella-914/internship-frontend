// Functions that "join" mock tables together, like SQL JOINs would.
import { approvedHours, moaCompliance } from './helpers';

export function getProgram(db, programId) {
  return db.programs.find((p) => p.program_id === programId);
}

// One row per deployment with all related records attached.
export function deploymentDetails(db, deployment) {
  const student = db.students.find((s) => s.student_id === deployment.student_id);
  const user = db.users.find((u) => u.user_id === deployment.student_id);
  const hte = db.htes.find((h) => h.hte_id === deployment.hte_id);
  // FR-2.04: the deployment shows the MOA linked to it.
  const moa = db.moas.find((m) => m.moa_id === deployment.moa_id) || null;
  const supervisorUser = db.users.find((u) => u.user_id === deployment.supervisor_id) || null;
  const program = getProgram(db, student?.program_id);
  // Requirements belong to the student (revised design: Phase 1 starts before any placement).
  const requirements = db.studentRequirements.filter((r) => r.student_id === deployment.student_id);
  return {
    deployment,
    student,
    user,
    hte,
    moa,
    supervisorUser,
    program,
    requirements,
    verifiedCount: requirements.filter((r) => r.status === 'Verified').length,
    hours: approvedHours(db.dtrEntries, deployment.deployment_id),
    compliance: moaCompliance(moa),
  };
}

// Returns deployments the logged-in user is allowed to see (RBAC scoping).
export function scopedDeployments(db, user) {
  const all = db.deployments.map((d) => deploymentDetails(db, d));
  switch (user.role_id) {
    case 1: // Student: own record only
      return all.filter((d) => d.deployment.student_id === user.user_id);
    case 2: // Coordinator: own program only
    case 3: // Chairperson: own program only
      return all.filter((d) => d.student?.program_id === user.program_id);
    case 6: // HTE Supervisor: assigned interns only
      return all.filter((d) => d.deployment.supervisor_id === user.user_id);
    default: // OVCAA / OVCSAS: institution-wide
      return all;
  }
}

export function studentDeployment(db, studentId) {
  // A student may have an older, completed deployment; prefer the latest one.
  const list = db.deployments.filter((d) => d.student_id === studentId);
  return list.length ? list[list.length - 1] : null;
}

export function activeMoaForHte(db, hteId) {
  // Prefer an Executed MOA; otherwise the latest Drafted/Routing one.
  const list = db.moas.filter((m) => m.hte_id === hteId && m.status !== 'Expired');
  const executed = list.filter((m) => m.status === 'Executed');
  if (executed.length) return executed[executed.length - 1];
  return list.length ? list[list.length - 1] : null;
}

export function usedSlots(db, hteId) {
  return db.deployments.filter(
    (d) => d.hte_id === hteId && ['Pending', 'Cleared', 'Ongoing'].includes(d.status),
  ).length;
}
