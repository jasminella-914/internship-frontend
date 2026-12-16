// =============================================================================
// MOCK / SAMPLE DATA — aligned with SRS Section 8.2 (Data Dictionary)
// Table and field names follow the SRS exactly (snake_case) so every screen
// can be traced back to a table. All people and companies are FICTIONAL
// (NFR-PRV-03: demonstrations must use sample/anonymized records).
// Demo password for every account: Demo@1234 (mock only — a real backend
// would store a salted hash in Users.password_hash, never a plain password).
// =============================================================================

export const ROLES = {
  STUDENT: 1,
  COORDINATOR: 2,
  CHAIRPERSON: 3,
  OVCAA: 4,
  OVCSAS: 5,
  SUPERVISOR: 6,
};

export const roles = [
  { role_id: 1, role_name: 'Student' },
  { role_id: 2, role_name: 'Coordinator' },
  { role_id: 3, role_name: 'Chairperson' },
  { role_id: 4, role_name: 'OVCAA' },
  { role_id: 5, role_name: 'OVCSAS' },
  { role_id: 6, role_name: 'HTE Supervisor' },
];

export const programs = [
  { program_id: 1, program_name: 'BS Business Administration' },
  { program_id: 2, program_name: 'BS Hospitality Management' },
  { program_id: 3, program_name: 'BS Information Technology' },
];

const PW = 'Demo@1234';

export const users = [
  { user_id: 1, role_id: 4, program_id: null, email: 'ovcaa@msun-demo.edu.ph', password: PW, first_name: 'Elena', last_name: 'Villanueva', is_active: true, activated_at: '2026-08-01T08:00:00', created_by: null },
  { user_id: 2, role_id: 5, program_id: null, email: 'ovcsas@msun-demo.edu.ph', password: PW, first_name: 'Ramon', last_name: 'Dizon', is_active: true, activated_at: '2026-08-01T08:00:00', created_by: 1 },
  { user_id: 3, role_id: 3, program_id: 3, email: 'chair.it@msun-demo.edu.ph', password: PW, first_name: 'Liza', last_name: 'Mercado', is_active: true, activated_at: '2026-08-01T08:00:00', created_by: 1 },
  { user_id: 4, role_id: 2, program_id: 3, email: 'coord.it@msun-demo.edu.ph', password: PW, first_name: 'Carlo', last_name: 'Mendoza', is_active: true, activated_at: '2026-08-01T08:00:00', created_by: 1 },
  { user_id: 5, role_id: 2, program_id: 2, email: 'coord.hm@msun-demo.edu.ph', password: PW, first_name: 'Grace', last_name: 'Abellana', is_active: true, activated_at: '2026-08-01T08:00:00', created_by: 1 },
  { user_id: 6, role_id: 3, program_id: 2, email: 'chair.hm@msun-demo.edu.ph', password: PW, first_name: 'Noel', last_name: 'Pacana', is_active: true, activated_at: '2026-08-01T08:00:00', created_by: 1 },
  // Students
  { user_id: 10, role_id: 1, program_id: null, email: 'rafael.degracia@msun-demo.edu.ph', password: PW, first_name: 'Rafael', last_name: 'De Gracia', is_active: true, activated_at: '2026-08-05T09:00:00', created_by: 1 },
  { user_id: 11, role_id: 1, program_id: null, email: 'khrystine.coronel@msun-demo.edu.ph', password: PW, first_name: 'Khrystine', last_name: 'Coronel', is_active: true, activated_at: '2026-08-05T09:00:00', created_by: 1 },
  { user_id: 12, role_id: 1, program_id: null, email: 'angela.lim@msun-demo.edu.ph', password: PW, first_name: 'Angela', last_name: 'Lim', is_active: true, activated_at: '2026-08-05T09:00:00', created_by: 1 },
  { user_id: 13, role_id: 1, program_id: null, email: 'juan.cruz@msun-demo.edu.ph', password: PW, first_name: 'Juan', last_name: 'Cruz', is_active: true, activated_at: '2026-08-05T09:00:00', created_by: 1 },
  { user_id: 14, role_id: 1, program_id: null, email: 'mark.ybanez@msun-demo.edu.ph', password: PW, first_name: 'Mark', last_name: 'Ybañez', is_active: false, activated_at: '2026-05-20T09:00:00', created_by: 1 },
  { user_id: 15, role_id: 1, program_id: null, email: 'princess.lagura@msun-demo.edu.ph', password: PW, first_name: 'Princess', last_name: 'Lagura', is_active: true, activated_at: '2026-08-05T09:00:00', created_by: 1 },
  { user_id: 16, role_id: 1, program_id: null, email: 'lea.bautista@msun-demo.edu.ph', password: PW, first_name: 'Lea', last_name: 'Bautista', is_active: true, activated_at: '2026-08-05T09:00:00', created_by: 1 },
  // HTE Supervisors (webmail-style addresses are allowed — DVR-02)
  { user_id: 20, role_id: 6, program_id: null, email: 'joshua.reyes@example.com', password: PW, first_name: 'Joshua', last_name: 'Reyes', is_active: true, activated_at: '2026-09-15T10:00:00', created_by: 4 },
  { user_id: 21, role_id: 6, program_id: null, email: 'patricia.uy@example.com', password: PW, first_name: 'Patricia', last_name: 'Uy', is_active: true, activated_at: '2026-10-25T10:00:00', created_by: 4 },
  { user_id: 22, role_id: 6, program_id: null, email: 'dennis.go@example.com', password: PW, first_name: 'Dennis', last_name: 'Go', is_active: true, activated_at: '2026-09-20T10:00:00', created_by: 5 },
  // Not yet activated: password is null until the emailed link is used (UC-02)
  { user_id: 23, role_id: 6, program_id: null, email: 'mae.salazar@example.com', password: null, first_name: 'Mae', last_name: 'Salazar', is_active: true, activated_at: null, created_by: 4, activation_token: 'demo-activate-123' },
];

export const students = [
  { student_id: 10, student_no: '2023-01042', program_id: 3, sex: 'Male', contact_no: '09171234501' },
  { student_id: 11, student_no: '2023-01089', program_id: 3, sex: 'Female', contact_no: '09171234502' },
  { student_id: 12, student_no: '2023-00984', program_id: 3, sex: 'Female', contact_no: '09171234503' },
  { student_id: 13, student_no: '2023-01120', program_id: 3, sex: 'Male', contact_no: '09171234504' },
  { student_id: 14, student_no: '2022-00871', program_id: 3, sex: 'Male', contact_no: '09171234505' },
  { student_id: 15, student_no: '2023-01311', program_id: 2, sex: 'Female', contact_no: '09171234506' },
  { student_id: 16, student_no: '2023-01198', program_id: 3, sex: 'Female', contact_no: '09171234507' },
];

export const htes = [
  { hte_id: 1, company_name: 'LGU Naawan – Municipal Information Office', address: 'Municipal Hall, Poblacion, Naawan, Misamis Oriental', contact_person: 'Ana Cabahug', contact_email: 'lgu.naawan.hr@example.com', slot_capacity: 5, qualifications: 'BSIT or BSBA students; basic office software; good communication skills', status: 'Active' },
  { hte_id: 2, company_name: 'TechCorp Solutions Inc.', address: 'Corrales Ave., Cagayan de Oro City', contact_person: 'Patricia Uy', contact_email: 'hr@techcorp.example.com', slot_capacity: 3, qualifications: 'BSIT students with web development (HTML/CSS/JS) background', status: 'Active' },
  { hte_id: 3, company_name: 'Northern Mindanao Steelworks', address: 'PHIVIDEC Industrial Estate, Villanueva, Misamis Oriental', contact_person: 'Mae Salazar', contact_email: 'admin@nmsteel.example.com', slot_capacity: 2, qualifications: 'BSIT students; networking and hardware troubleshooting', status: 'Active' },
  { hte_id: 4, company_name: 'Seaside Bay Hotel & Resort', address: 'National Highway, Initao, Misamis Oriental', contact_person: 'Dennis Go', contact_email: 'frontoffice@seasidebay.example.com', slot_capacity: 4, qualifications: 'BSHM students; front office and F&B service', status: 'Active' },
  { hte_id: 5, company_name: 'Bayview Multi-Purpose Cooperative', address: 'Brgy. Tuburan, Naawan, Misamis Oriental', contact_person: 'Rodel Acain', contact_email: 'bayviewcoop@example.com', slot_capacity: 2, qualifications: 'BSBA students; bookkeeping basics', status: 'Inactive' },
];

export const hteSupervisors = [
  { supervisor_id: 20, hte_id: 1, position: 'Information Officer II' },
  { supervisor_id: 21, hte_id: 2, position: 'Engineering Manager' },
  { supervisor_id: 22, hte_id: 4, position: 'Front Office Manager' },
  { supervisor_id: 23, hte_id: 3, position: 'IT Supervisor' },
];

export const moas = [
  { moa_id: 1, hte_id: 1, moa_code: 'MOA-2026-001', status: 'Executed', date_sent: '2026-06-02', date_executed: '2026-06-05', expiration_date: '2027-06-30', is_notarized: true },
  { moa_id: 2, hte_id: 2, moa_code: 'MOA-2026-002', status: 'Routing', date_sent: '2026-10-20', date_executed: null, expiration_date: null, is_notarized: false },
  { moa_id: 3, hte_id: 3, moa_code: 'MOA-2026-003', status: 'Drafted', date_sent: null, date_executed: null, expiration_date: null, is_notarized: false },
  { moa_id: 4, hte_id: 4, moa_code: 'MOA-2025-014', status: 'Executed', date_sent: '2025-01-10', date_executed: '2025-02-03', expiration_date: '2027-01-31', is_notarized: true },
  { moa_id: 5, hte_id: 1, moa_code: 'MOA-2024-007', status: 'Expired', date_sent: '2024-04-01', date_executed: '2024-04-15', expiration_date: '2026-05-31', is_notarized: true },
];

// placement_status is a FRONTEND-ONLY helper field ('Requested' | 'Approved').
// The SRS Deployments table has no field for "student selected an HTE but the
// coordinator has not approved yet" — see the notes in the guide.
export const deployments = [
  { deployment_id: 1, student_id: 10, hte_id: 3, moa_id: 3, coordinator_id: 4, supervisor_id: 23, school_year: '2026-2027', start_date: null, end_date: null, target_hours: 486, special_order_status: 'Not issued', status: 'Pending', placement_status: 'Approved' },
  { deployment_id: 2, student_id: 11, hte_id: 2, moa_id: 2, coordinator_id: 4, supervisor_id: 21, school_year: '2026-2027', start_date: '2026-11-03', end_date: null, target_hours: 486, special_order_status: 'Issued', status: 'Ongoing', placement_status: 'Approved' },
  { deployment_id: 3, student_id: 12, hte_id: 1, moa_id: 1, coordinator_id: 4, supervisor_id: 20, school_year: '2026-2027', start_date: '2026-10-05', end_date: null, target_hours: 486, special_order_status: 'Issued', status: 'Ongoing', placement_status: 'Approved' },
  { deployment_id: 4, student_id: 14, hte_id: 1, moa_id: 1, coordinator_id: 4, supervisor_id: 20, school_year: '2025-2026', start_date: '2026-06-08', end_date: '2026-07-17', target_hours: 240, special_order_status: 'Issued', status: 'Completed', placement_status: 'Approved' },
  { deployment_id: 5, student_id: 15, hte_id: 4, moa_id: 4, coordinator_id: 5, supervisor_id: 22, school_year: '2026-2027', start_date: '2026-10-12', end_date: null, target_hours: 600, special_order_status: 'Issued', status: 'Ongoing', placement_status: 'Approved' },
  { deployment_id: 6, student_id: 16, hte_id: 1, moa_id: 1, coordinator_id: 4, supervisor_id: null, school_year: '2026-2027', start_date: null, end_date: null, target_hours: 486, special_order_status: 'Not issued', status: 'Pending', placement_status: 'Requested' },
];

// PLACEHOLDER required hours per program (Deployments.target_hours).
// Replace with the official hours of each CBIT program.
export const PROGRAM_TARGET_HOURS = { 1: 300, 2: 600, 3: 486 };
export const CURRENT_SCHOOL_YEAR = '2026-2027';

// The SRS mentions 24 checklist items (11 pre-enrollment, 4 enrollment,
// 9 Special Order) but does not list them by name. These 8 are the ones the
// SRS names directly — complete the list from your actual CBIT checklist.
export const TOR_TYPE_ID = 4; // offline TOR eligibility check (FR-2.08)
export const requirementTypes = [
  { requirement_type_id: 1, name: 'Medical Certificate', is_sensitive: true, is_required: true },
  { requirement_type_id: 2, name: 'Notarized Parental/Guardian Consent', is_sensitive: true, is_required: true },
  { requirement_type_id: 3, name: 'Student Accident Insurance', is_sensitive: true, is_required: true },
  { requirement_type_id: 4, name: 'TOR Academic Eligibility Check', is_sensitive: false, is_required: true },
  { requirement_type_id: 5, name: 'Certificate of Good Moral Character', is_sensitive: false, is_required: true },
  { requirement_type_id: 6, name: 'Certificate of Registration (COR)', is_sensitive: false, is_required: true },
  { requirement_type_id: 7, name: 'Resume / Biodata', is_sensitive: false, is_required: true },
  { requirement_type_id: 8, name: 'Pre-Internship Orientation Certificate', is_sensitive: false, is_required: true },
];

function checklist(deploymentId, startId, overrides = {}) {
  return requirementTypes.map((t, i) => {
    const o = overrides[t.requirement_type_id] || {};
    const status = o.status || 'Verified';
    const isTor = t.requirement_type_id === TOR_TYPE_ID;
    return {
      requirement_id: startId + i,
      deployment_id: deploymentId,
      requirement_type_id: t.requirement_type_id,
      file_path: isTor || status === 'Pending' ? null : `uploads/dep${deploymentId}/req${t.requirement_type_id}.pdf`,
      status,
      remarks: o.remarks || null,
      verified_by: status === 'Verified' ? o.verified_by || 4 : null,
      verified_at: status === 'Verified' ? '2026-09-10T10:00:00' : null,
    };
  });
}

export const studentRequirements = [
  ...checklist(1, 1, {
    1: { status: 'Submitted' },
    2: { status: 'Returned', remarks: 'Consent form is not notarized. Please have it notarized and upload again.' },
    3: { status: 'Pending' },
    4: { status: 'Pending' },
    5: { status: 'Verified', verified_by: 3 },
    6: { status: 'Submitted' },
    7: { status: 'Submitted' },
    8: { status: 'Pending' },
  }),
  ...checklist(2, 101, { 1: { verified_by: 2 }, 2: { verified_by: 2 }, 3: { verified_by: 2 }, 4: { verified_by: 3 } }),
  ...checklist(3, 201, { 1: { verified_by: 2 }, 2: { verified_by: 2 }, 3: { verified_by: 2 }, 4: { verified_by: 3 } }),
  ...checklist(4, 301, { 4: { verified_by: 3 } }),
  ...checklist(5, 401, { 1: { verified_by: 2 }, 2: { verified_by: 2 }, 3: { verified_by: 2 }, 4: { verified_by: 6 } }),
];

// ---- DTR entries ----------------------------------------------------------
function weekdayEntries(deploymentId, startId, startDate, count, supervisorId) {
  const rows = [];
  const d = new Date(`${startDate}T00:00:00`);
  let id = startId;
  while (rows.length < count) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) {
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      rows.push({
        dtr_id: id++, deployment_id: deploymentId, entry_date: iso, time_in: '08:00', time_out: '17:00',
        hours_logged: 8, photo_path: `uploads/dtr/${deploymentId}-${iso}.jpg`, status: 'Approved',
        remarks: null, reviewed_by: supervisorId, reviewed_at: `${iso}T18:00:00`,
      });
    }
    d.setDate(d.getDate() + 1);
  }
  return rows;
}

export const dtrEntries = [
  ...weekdayEntries(3, 1, '2026-10-05', 20, 20), // Angela: 160 approved hours
  { dtr_id: 21, deployment_id: 3, entry_date: '2026-12-14', time_in: '08:00', time_out: '17:00', hours_logged: 8, photo_path: 'uploads/dtr/3-2026-12-14.jpg', status: 'Pending', remarks: null, reviewed_by: null, reviewed_at: null },
  ...weekdayEntries(4, 101, '2026-06-08', 30, 20), // Mark: 240 approved hours (completed)
  ...weekdayEntries(5, 201, '2026-10-12', 15, 22), // Princess: 120 approved hours
  { dtr_id: 216, deployment_id: 5, entry_date: '2026-12-14', time_in: '07:00', time_out: '16:00', hours_logged: 8, photo_path: 'uploads/dtr/5-2026-12-14.jpg', status: 'Pending', remarks: null, reviewed_by: null, reviewed_at: null },
  { dtr_id: 301, deployment_id: 2, entry_date: '2026-11-03', time_in: '08:00', time_out: '17:00', hours_logged: 8, photo_path: 'uploads/dtr/2-2026-11-03.jpg', status: 'Approved', remarks: null, reviewed_by: 21, reviewed_at: '2026-11-03T18:00:00' },
  { dtr_id: 302, deployment_id: 2, entry_date: '2026-11-04', time_in: '08:00', time_out: '19:00', hours_logged: 10, photo_path: 'uploads/dtr/2-2026-11-04.jpg', status: 'Returned', remarks: 'Time out is wrong. You left at 5:00 PM on this day. Please correct.', reviewed_by: 21, reviewed_at: '2026-11-05T09:00:00' },
  { dtr_id: 303, deployment_id: 2, entry_date: '2026-12-11', time_in: '08:00', time_out: '17:00', hours_logged: 8, photo_path: 'uploads/dtr/2-2026-12-11.jpg', status: 'Pending', remarks: null, reviewed_by: null, reviewed_at: null },
  { dtr_id: 304, deployment_id: 2, entry_date: '2026-12-14', time_in: '08:30', time_out: '17:30', hours_logged: 8, photo_path: 'uploads/dtr/2-2026-12-14.jpg', status: 'Pending', remarks: null, reviewed_by: null, reviewed_at: null },
];
// NOTE: hours_logged above deducts a 1-hour lunch break (8:00–17:00 = 8 h).
// Confirm this rule with your coordinator; the SRS only says "computed".

export const journals = [
  { journal_id: 1, deployment_id: 3, week_number: 1, activities: 'Orientation at the Municipal Information Office; encoded barangay bulletin entries.', learning_outcomes: 'Learned the office records workflow.', challenges: 'Slow internet in the office.', status: 'Approved', remarks: null, reviewed_by: 20, reviewed_at: '2026-10-10T17:00:00' },
  { journal_id: 2, deployment_id: 3, week_number: 2, activities: 'Updated the LGU Facebook page posts and photo archive.', learning_outcomes: 'Content scheduling and image optimization.', challenges: 'None', status: 'Approved', remarks: null, reviewed_by: 20, reviewed_at: '2026-10-17T17:00:00' },
  { journal_id: 3, deployment_id: 3, week_number: 3, activities: 'Assisted in setting up a simple inventory spreadsheet.', learning_outcomes: 'Spreadsheet formulas and data validation.', challenges: 'Limited computers for interns.', status: 'Submitted', remarks: null, reviewed_by: null, reviewed_at: null },
  { journal_id: 4, deployment_id: 2, week_number: 1, activities: 'Onboarding.', learning_outcomes: '', challenges: '', status: 'Returned', remarks: 'Please describe your onboarding tasks in more detail (at least 3 activities).', reviewed_by: 21, reviewed_at: '2026-11-08T10:00:00' },
  { journal_id: 5, deployment_id: 5, week_number: 1, activities: 'Front desk shadowing and guest check-in procedures.', learning_outcomes: 'Property management system basics.', challenges: 'Night shift schedule.', status: 'Approved', remarks: null, reviewed_by: 22, reviewed_at: '2026-10-17T17:00:00' },
];

export const issueLogs = [
  { issue_id: 1, school_year: '2026-2027', program_id: 3, source: 'Journal', deployment_id: 3, description: 'Interns reported limited computers available at the HTE.', solution: 'Coordinator coordinated with the HTE to schedule computer use in shifts.', recommendation: 'Include equipment availability in the HTE qualification check.', logged_by: 4, logged_at: '2026-10-28T14:00:00' },
  { issue_id: 2, school_year: '2026-2027', program_id: 3, source: 'Coordinator', deployment_id: 2, description: 'Intern deployed while the MOA with TechCorp Solutions Inc. is still routing.', solution: 'Followed up the MOA signing with the HTE legal office.', recommendation: 'Start MOA routing at least two months before deployment.', logged_by: 4, logged_at: '2026-11-10T09:30:00' },
  { issue_id: 3, school_year: '2025-2026', program_id: 3, source: 'Site visit', deployment_id: 4, description: 'Intern was assigned tasks unrelated to the program during week 2.', solution: 'Discussed the training plan with the supervisor.', recommendation: 'Attach a training plan to every deployment.', logged_by: 4, logged_at: '2026-06-22T15:00:00' },
];

// PLACEHOLDER rubric and weights — the SRS says each program must supply its
// official rubric and weights (Sec. 4.5, ISS-05). Replace these values.
const criteriaNames = ['Work Attitude and Professionalism', 'Technical / Job Competence', 'Communication Skills', 'Punctuality and Attendance', 'Initiative and Creativity'];
export const evaluationCriteria = programs.flatMap((p, pi) =>
  criteriaNames.map((name, i) => ({
    criterion_id: pi * 10 + i + 1, program_id: p.program_id, criterion_name: name, max_score: 5, weight: 20,
  })),
);

export const evaluations = [
  { evaluation_id: 1, deployment_id: 4, supervisor_id: 20, total_score: 92, submitted_at: '2026-07-20T10:00:00' },
];
export const evaluationScores = [
  { score_id: 1, evaluation_id: 1, criterion_id: 21, score: 5, comment: 'Reliable and eager to learn.' },
  { score_id: 2, evaluation_id: 1, criterion_id: 22, score: 4, comment: null },
  { score_id: 3, evaluation_id: 1, criterion_id: 23, score: 5, comment: null },
  { score_id: 4, evaluation_id: 1, criterion_id: 24, score: 4, comment: null },
  { score_id: 5, evaluation_id: 1, criterion_id: 25, score: 5, comment: null },
];

// Checkbox-style HTE rating questions (FR-4.03). PLACEHOLDER — use the
// actual student HTE rating sheet of your college.
export const HTE_RATING_QUESTIONS = [
  'The HTE provided a clear orientation and training plan.',
  'Tasks given were related to my degree program.',
  'My supervisor was available for guidance.',
  'The workplace was safe and had adequate facilities.',
  'I would recommend this HTE to future interns.',
];
export const hteRatings = [
  { rating_id: 1, deployment_id: 4, responses: { q1: true, q2: true, q3: true, q4: true, q5: true }, comments: 'Very supportive office.', submitted_at: '2026-07-18T10:00:00' },
];

// PLACEHOLDER weights (must total 100 per program — DVR-05).
export const gradeComponents = programs.flatMap((p, pi) => [
  { component_id: pi * 10 + 1, program_id: p.program_id, component_name: 'HTE Evaluation', weight: 50 },
  { component_id: pi * 10 + 2, program_id: p.program_id, component_name: 'Rendered Hours', weight: 20 },
  { component_id: pi * 10 + 3, program_id: p.program_id, component_name: 'Coordinator Assessment', weight: 30 },
]);

// coordinator_assessment is a FRONTEND-ONLY field: FR-4.05 mentions
// "coordinator assessment inputs" but the Grades table has no column for it.
export const grades = [
  { grade_id: 1, deployment_id: 4, computed_grade: 93, coordinator_assessment: 90, status: 'Released', computed_at: '2026-07-25T10:00:00', released_by: 4, released_at: '2026-07-28T10:00:00' },
];

export const sipReports = [
  { report_id: 1, report_type: 'Form 04', school_year: '2025-2026', program_id: 3, status: 'Submitted', generated_by: 4, generated_at: '2026-08-05T10:00:00', file_path: 'reports/form04-2025-2026-bsit.pdf', narrative: '' },
];

export const auditLogs = [
  { log_id: 1, user_id: 4, action: 'Released grade', entity: 'Grades', entity_id: 1, logged_at: '2026-07-28T10:00:00' },
  { log_id: 2, user_id: 4, action: 'Updated MOA status to Routing', entity: 'MOAs', entity_id: 2, logged_at: '2026-10-20T11:00:00' },
  { log_id: 3, user_id: 2, action: 'Verified requirement', entity: 'StudentRequirements', entity_id: 201, logged_at: '2026-09-10T10:00:00' },
];

export function createSeedDatabase() {
  // structuredClone gives a fresh copy so "Reset demo data" always works.
  return structuredClone({
    roles, programs, users, students, htes, hteSupervisors, moas, deployments,
    requirementTypes, studentRequirements, dtrEntries, journals, issueLogs,
    evaluationCriteria, evaluations, evaluationScores, hteRatings,
    gradeComponents, grades, sipReports, auditLogs,
  });
}
