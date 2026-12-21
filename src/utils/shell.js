// Menu counts and notifications for the top bar and sidebar.
// Both are computed from the mock data, so they always match the records
// (FR-2.16: the system notifies each role of items that need action).
import { ROLES } from '../data/mockData';
import { daysUntil, moaCompliance } from './helpers';
import { scopedDeployments } from './selectors';
import { queueCounts } from './coordinator';

function scope(db, user) {
  const deps = scopedDeployments(db, user);
  const depIds = new Set(deps.map((d) => d.deployment.deployment_id));
  // Students in scope: by program for the Coordinator and Chairperson, everyone for the
  // OVCAA and OVCSAS (Phase 1 students have no placement yet), self for a student.
  const studentIds = new Set(deps.map((d) => d.deployment.student_id));
  if (user.role_id === ROLES.STUDENT) studentIds.add(user.user_id);
  db.students
    .filter((st) => ([ROLES.COORDINATOR, ROLES.CHAIRPERSON].includes(user.role_id) && st.program_id === user.program_id)
      || [ROLES.OVCAA, ROLES.OVCSAS].includes(user.role_id))
    .forEach((st) => studentIds.add(st.student_id));
  const reqs = db.studentRequirements.filter((r) => studentIds.has(r.student_id));
  // "sensitiveTypes" = the requirements OVCSAS verifies (items 5–8).
  const sensitiveTypes = new Set(db.requirementTypes.filter((t) => t.verifier === 'OVCSAS').map((t) => t.requirement_type_id));
  const dtr = db.dtrEntries.filter((e) => depIds.has(e.deployment_id));
  const journals = db.journals.filter((j) => depIds.has(j.deployment_id));
  return { deps, reqs, sensitiveTypes, dtr, journals };
}

// MOAs that are not executed, expired, or expiring within 60 days.
function moasNeedingAction(db) {
  return db.moas.filter((m) => {
    if (m.status === 'Expired') return false; // already replaced by a newer MOA
    const c = moaCompliance(m);
    return c.flagged || c.tone === 'warning';
  });
}

// Numbers shown beside the menu items. Keys match `badge` in config/navigation.js.
export function navCounts(db, user) {
  const { reqs, sensitiveTypes, dtr, journals } = scope(db, user);
  switch (user.role_id) {
    case ROLES.STUDENT:
      return {
        requirements: reqs.filter((r) => r.status === 'Returned').length,
        dtr: dtr.filter((e) => e.status === 'Returned').length + journals.filter((j) => j.status === 'Returned').length,
      };
    case ROLES.SUPERVISOR:
      return {
        dtr: dtr.filter((e) => e.status === 'Pending').length,
        reports: journals.filter((j) => j.status === 'Submitted').length,
      };
    case ROLES.COORDINATOR: {
      const q = queueCounts(db, user);
      return {
        students: q.docsToVerify + q.noteReady + q.choicesToApprove,
        reports: q.reportsToGrade,
        so: q.soReturned + (q.soCanSend ? 1 : 0),
        htes: q.moaRenewal + q.proposals,
        grades: q.toRelease,
      };
    }
    case ROLES.CHAIRPERSON:
      return { htes: moasNeedingAction(db).length };
    case ROLES.OVCSAS:
      return { verify: reqs.filter((r) => r.status === 'Submitted' && sensitiveTypes.has(r.requirement_type_id)).length };
    case ROLES.OVCAA:
      return { htes: moasNeedingAction(db).length };
    default:
      return {};
  }
}

// Notifications for the bell. Each has a stable id so "read" can be remembered.
// link is the page to open; tone is info | success | warning | danger.
export function notificationsFor(db, user) {
  const { reqs, sensitiveTypes, dtr, journals } = scope(db, user);
  const typeName = (id) => db.requirementTypes.find((t) => t.requirement_type_id === id)?.name ?? 'A requirement';
  const list = [];
  const add = (id, title, message, link, tone, at) => list.push({ id, title, message, link, tone, at });

  if (user.role_id === ROLES.STUDENT) {
    reqs.filter((r) => r.status === 'Returned').forEach((r) =>
      add(`req-${r.requirement_id}`, 'Requirement returned', `${typeName(r.requirement_type_id)}: ${r.remarks ?? 'see the remarks.'}`, '/student/requirements', 'danger', r.verified_at),
    );
    dtr.filter((e) => e.status === 'Returned').forEach((e) =>
      add(`dtr-${e.dtr_id}`, 'Time record returned', `${e.entry_date}: ${e.remarks ?? 'please correct it.'}`, '/student/dtr', 'danger', e.reviewed_at),
    );
    journals.filter((j) => j.status === 'Returned').forEach((j) =>
      add(`jr-${j.journal_id}`, 'Weekly journal returned', `Week ${j.week_number}: ${j.remarks ?? 'please revise it.'}`, '/student/dtr', 'danger', j.reviewed_at),
    );
  }

  if (user.role_id === ROLES.SUPERVISOR) {
    const pending = dtr.filter((e) => e.status === 'Pending').length;
    const toRead = journals.filter((j) => j.status === 'Submitted').length;
    if (pending) add('sup-dtr', 'Time records to approve', `${pending} time ${pending === 1 ? 'record is' : 'records are'} waiting for your approval.`, '/supervisor/dtr', 'warning');
    if (toRead) add('sup-jr', 'Weekly reports submitted', `${toRead} weekly ${toRead === 1 ? 'report was' : 'reports were'} submitted by your interns.`, '/supervisor/reports', 'info');
  }

  if (user.role_id === ROLES.COORDINATOR) {
    const q = queueCounts(db, user);
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    if (q.docsToVerify) add('co-req', 'Requirements to verify', `${plural(q.docsToVerify, 'uploaded document is', 'uploaded documents are')} waiting for your verification.`, '/coordinator/students', 'info');
    if (q.noteReady) add('co-note', 'Completion note ready', `${plural(q.noteReady, 'student has', 'students have')} Phase 1 verified and the TOR checked. Issue the Completion of Requirements Note.`, '/coordinator/students', 'success');
    if (q.choicesToApprove) add('co-choices', 'HTE choices to approve', `${plural(q.choicesToApprove, 'student sent', 'students sent')} ranked HTE choices.`, '/coordinator/students', 'warning');
    if (q.proposals) add('co-prop', 'Walk-in HTE proposal', `${plural(q.proposals, 'proposal is', 'proposals are')} waiting for your review.`, '/coordinator/htes', 'info');
    if (q.reportsToGrade) add('co-reports', 'Weekly reports to grade', `${plural(q.reportsToGrade, 'report is', 'reports are')} waiting for a grade${q.aiFlags ? ` (${q.aiFlags} AI flag${q.aiFlags > 1 ? 's' : ''})` : ''}.`, '/coordinator/reports', q.aiFlags ? 'danger' : 'warning');
    if (q.moaBlocked) add('co-moa-hold', 'Students on hold', `${plural(q.moaBlocked, 'accepted student is', 'accepted students are')} on hold until the MOA is executed.`, '/coordinator/htes', 'danger');
    if (q.moaRenewal) add('co-moa-renew', 'MOA due for renewal', `${plural(q.moaRenewal, 'MOA expires', 'MOAs expire')} within 30 days or already expired.`, '/coordinator/htes', 'danger');
    if (q.soReturned) add('co-so-ret', 'Special Order item returned', `${plural(q.soReturned, 'packet item was', 'packet items were')} returned. Upload a corrected copy.`, '/coordinator/so', 'danger');
    if (q.soCanSend) add('co-so-send', 'Special Order packet ready', 'Every packet item is ready. Send it to the Department Chairperson.', '/coordinator/so', 'warning');
    if (q.toRelease) add('co-release', 'Grades ready to release', `${plural(q.toRelease, 'partial grade is', 'partial grades are')} ready to release.`, '/coordinator/grades', 'success');
  }

  if (user.role_id === ROLES.OVCSAS) {
    const toVerify = reqs.filter((r) => r.status === 'Submitted' && sensitiveTypes.has(r.requirement_type_id)).length;
    if (toVerify) add('ov-req', 'Documents to verify', `${toVerify} medical, consent or insurance ${toVerify === 1 ? 'document is' : 'documents are'} waiting for you.`, '/ovcsas/verify', 'info');
  }

  if ([ROLES.CHAIRPERSON, ROLES.OVCAA].includes(user.role_id)) {
    const base = { [ROLES.CHAIRPERSON]: '/chair', [ROLES.OVCAA]: '/ovcaa' }[user.role_id];
    moasNeedingAction(db).forEach((m) => {
      const hte = db.htes.find((h) => h.hte_id === m.hte_id);
      const days = daysUntil(m.expiration_date);
      const expiring = m.status === 'Executed' && days !== null && days >= 0;
      add(
        `moa-${m.moa_id}-${m.status}`,
        expiring ? 'MOA expiring' : 'MOA not executed',
        expiring ? `${m.moa_code} with ${hte?.company_name} expires in ${days} days.` : `${m.moa_code} with ${hte?.company_name} is ${m.status.toLowerCase()}.`,
        `${base}/htes`,
        'warning',
      );
    });
  }

  return list;
}
