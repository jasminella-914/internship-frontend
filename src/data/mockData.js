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
  { user_id: 1, role_id: 4, program_id: null, email: 'ovcaa@msun-demo.edu.ph', password: PW, first_name: 'Gergie', last_name: 'Ambato', is_active: true, activated_at: '2026-08-01T08:00:00', created_by: null },
  { user_id: 2, role_id: 5, program_id: null, email: 'ovcsas@msun-demo.edu.ph', password: PW, first_name: 'Sylvia', last_name: 'Labial', is_active: true, activated_at: '2026-08-01T08:00:00', created_by: 1 },
  { user_id: 3, role_id: 3, program_id: 3, email: 'chair.it@msun-demo.edu.ph', password: PW, first_name: 'Jehannie', last_name: 'Macasawang', is_active: true, activated_at: '2026-08-01T08:00:00', created_by: 1 },
  { user_id: 4, role_id: 2, program_id: 3, email: 'coord.it@msun-demo.edu.ph', password: PW, first_name: 'Cris', last_name: 'Gulfan', is_active: true, activated_at: '2026-08-01T08:00:00', created_by: 1 },
  { user_id: 5, role_id: 2, program_id: 2, email: 'coord.hm@msun-demo.edu.ph', password: PW, first_name: 'Wendell', last_name: 'Galeos', is_active: true, activated_at: '2026-08-01T08:00:00', created_by: 1 },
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

// batch_id: the student's internship batch (see `batches`).
// orientation_attended_at: the Coordinator records attendance; this opens Phase 1.
// completion_note_at: Completion of Requirements Note issued when Phase 1 is verified; opens Phase 2.
export const students = [
  { student_id: 10, student_no: '2023-01042', program_id: 3, sex: 'Male', contact_no: '09171234501', batch_id: 3, orientation_attended_at: '2026-12-04', completion_note_at: '2026-12-16', emergency_contact_name: 'Rosario De Gracia', emergency_contact_no: '09181110001' },
  { student_id: 11, student_no: '2023-01089', program_id: 3, sex: 'Female', contact_no: '09171234502', batch_id: 2, orientation_attended_at: '2026-08-20', completion_note_at: '2026-09-07', emergency_contact_name: 'Ramon Coronel', emergency_contact_no: '09181110002' },
  { student_id: 12, student_no: '2023-00984', program_id: 3, sex: 'Female', contact_no: '09171234503', batch_id: 2, orientation_attended_at: '2026-08-20', completion_note_at: '2026-09-03', emergency_contact_name: 'Teresa Lim', emergency_contact_no: '09181110003' },
  { student_id: 13, student_no: '2023-01120', program_id: 3, sex: 'Male', contact_no: '09171234504', batch_id: 3, orientation_attended_at: '2026-12-04', completion_note_at: null, emergency_contact_name: 'Pedro Cruz', emergency_contact_no: '09181110004' },
  { student_id: 14, student_no: '2022-00871', program_id: 3, sex: 'Male', contact_no: '09171234505', batch_id: 1, orientation_attended_at: '2026-05-04', completion_note_at: '2026-05-14', emergency_contact_name: 'Linda Ybañez', emergency_contact_no: '09181110005' },
  { student_id: 15, student_no: '2023-01311', program_id: 2, sex: 'Female', contact_no: '09171234506', batch_id: 4, orientation_attended_at: '2026-08-27', completion_note_at: '2026-09-10', emergency_contact_name: 'Gloria Lagura', emergency_contact_no: '09181110006' },
  { student_id: 16, student_no: '2023-01198', program_id: 3, sex: 'Female', contact_no: '09171234507', batch_id: 3, orientation_attended_at: '2026-12-04', completion_note_at: '2026-12-17', emergency_contact_name: 'Arnel Bautista', emergency_contact_no: '09181110007' },
];

// industry, location, schedule, overview and hte_specific_reqs are shown in the
// student HTE Directory (revised design).
export const htes = [
  { hte_id: 1, company_name: 'LGU Naawan – Municipal Information Office', address: 'Municipal Hall, Poblacion, Naawan, Misamis Oriental', contact_person: 'Ana Cabahug', contact_email: 'lgu.naawan.hr@example.com', slot_capacity: 5, qualifications: 'BSIT or BSBA students; basic office software; good communication skills', status: 'Active',
    industry: 'Government / LGU', location: 'Naawan, Misamis Oriental', schedule: 'Mon–Fri • 8:00 AM – 5:00 PM',
    overview: 'Municipal government office handling public information, records and the LGU website. Interns help with records digitization and page updates.',
    hte_specific_reqs: ['Barangay Clearance', 'Official school uniform'] },
  { hte_id: 2, company_name: 'TechCorp Solutions Inc.', address: 'Corrales Ave., Cagayan de Oro City', contact_person: 'Patricia Uy', contact_email: 'hr@techcorp.example.com', slot_capacity: 3, qualifications: 'BSIT students with web development (HTML/CSS/JS) background', status: 'Active',
    industry: 'IT & Software', location: 'Cagayan de Oro City', schedule: 'Mon–Fri • 8:30 AM – 5:30 PM',
    overview: 'Software company building web and mobile systems for local businesses. Interns join a development team and work on real tickets.',
    hte_specific_reqs: ['Online portfolio or GitHub link', 'Technical skills assessment sheet'] },
  { hte_id: 3, company_name: 'Northern Mindanao Steelworks', address: 'PHIVIDEC Industrial Estate, Villanueva, Misamis Oriental', contact_person: 'Mae Salazar', contact_email: 'admin@nmsteel.example.com', slot_capacity: 2, qualifications: 'BSIT students; networking and hardware troubleshooting', status: 'Active',
    industry: 'Manufacturing', location: 'Villanueva, Misamis Oriental', schedule: 'Mon–Sat • 7:00 AM – 4:00 PM',
    overview: 'Steel manufacturer with an in-house IT unit. Interns support the network, help desk and plant monitoring systems.',
    hte_specific_reqs: ['Chest X-ray and CBC result', 'Safety shoes'] },
  { hte_id: 4, company_name: 'Seaside Bay Hotel & Resort', address: 'National Highway, Initao, Misamis Oriental', contact_person: 'Dennis Go', contact_email: 'frontoffice@seasidebay.example.com', slot_capacity: 4, qualifications: 'BSHM students; front office and F&B service', status: 'Active',
    industry: 'Hospitality & Tourism', location: 'Initao, Misamis Oriental', schedule: 'Rotating shifts • 8 hours a day',
    overview: 'Beach resort with front office, food and beverage, and housekeeping departments open to BSHM interns.',
    hte_specific_reqs: ['Food handler health certificate'] },
  { hte_id: 5, company_name: 'Bayview Multi-Purpose Cooperative', address: 'Brgy. Tuburan, Naawan, Misamis Oriental', contact_person: 'Rodel Acain', contact_email: 'bayviewcoop@example.com', slot_capacity: 2, qualifications: 'BSBA students; bookkeeping basics', status: 'Inactive',
    industry: 'Business & Admin', location: 'Naawan, Misamis Oriental', schedule: 'Mon–Fri • 8:00 AM – 5:00 PM',
    overview: 'Community cooperative offering savings and loans. Currently not accepting interns.',
    hte_specific_reqs: [] },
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
// Revised design: endorsed_at (Coordinator endorsed the student to the HTE),
// acceptance_status ('Pending' | 'Accepted' | 'Not accepted') and accepted_at.
// Phase 3 requirements unlock when acceptance_status is 'Accepted'.
export const deployments = [
  { deployment_id: 1, student_id: 10, hte_id: 3, moa_id: 3, coordinator_id: 4, supervisor_id: 23, school_year: '2026-2027', batch_id: 3, start_date: '2027-01-18', end_date: null, target_hours: 486, special_order_status: 'Not issued', status: 'Pending', placement_status: 'Approved', endorsed_at: '2026-12-17', acceptance_status: 'Accepted', accepted_at: '2026-12-19' },
  { deployment_id: 2, student_id: 11, hte_id: 2, moa_id: 2, coordinator_id: 4, supervisor_id: 21, school_year: '2026-2027', batch_id: 2, start_date: '2026-11-03', end_date: null, target_hours: 486, special_order_status: 'Issued', status: 'Ongoing', placement_status: 'Approved', endorsed_at: '2026-09-10', acceptance_status: 'Accepted', accepted_at: '2026-09-15' },
  { deployment_id: 3, student_id: 12, hte_id: 1, moa_id: 1, coordinator_id: 4, supervisor_id: 20, school_year: '2026-2027', batch_id: 2, start_date: '2026-10-05', end_date: null, target_hours: 486, special_order_status: 'Issued', status: 'Ongoing', placement_status: 'Approved', endorsed_at: '2026-09-08', acceptance_status: 'Accepted', accepted_at: '2026-09-11' },
  { deployment_id: 4, student_id: 14, hte_id: 1, moa_id: 1, coordinator_id: 4, supervisor_id: 20, school_year: '2025-2026', batch_id: 1, start_date: '2026-06-08', end_date: '2026-07-17', target_hours: 240, special_order_status: 'Issued', status: 'Completed', placement_status: 'Approved', endorsed_at: '2026-05-18', acceptance_status: 'Accepted', accepted_at: '2026-05-20' },
  { deployment_id: 5, student_id: 15, hte_id: 4, moa_id: 4, coordinator_id: 5, supervisor_id: 22, school_year: '2026-2027', batch_id: 4, start_date: '2026-10-12', end_date: null, target_hours: 600, special_order_status: 'Issued', status: 'Ongoing', placement_status: 'Approved', endorsed_at: '2026-09-14', acceptance_status: 'Accepted', accepted_at: '2026-09-18' },
  { deployment_id: 6, student_id: 16, hte_id: 1, moa_id: 1, coordinator_id: 4, supervisor_id: null, school_year: '2026-2027', batch_id: 3, start_date: null, end_date: null, target_hours: 486, special_order_status: 'Not issued', status: 'Pending', placement_status: 'Requested', endorsed_at: null, acceptance_status: 'Pending', accepted_at: null },
];

// PLACEHOLDER required hours per program (Deployments.target_hours).
// Replace with the official hours of each CBIT program.
export const PROGRAM_TARGET_HOURS = { 1: 300, 2: 600, 3: 486 };
export const CURRENT_SCHOOL_YEAR = '2026-2027';

// ---- Batches (revised design) ----------------------------------------------
// One batch = the students of one program who start the internship together.
// Every deadline below is set by the Coordinator (Requirements Setup).
export const batches = [
  { batch_id: 1, program_id: 3, school_year: '2025-2026', term: 'Midyear', orientation_date: '2026-05-04', phase1_due: '2026-05-15', phase3_due: '2026-05-29', so_date: '2026-06-03', start_date: '2026-06-08', end_date: '2026-07-17', required_hours: 240 },
  { batch_id: 2, program_id: 3, school_year: '2026-2027', term: '1st Semester', orientation_date: '2026-08-20', phase1_due: '2026-09-04', phase3_due: '2026-09-25', so_date: '2026-09-30', start_date: '2026-10-05', end_date: '2027-01-22', required_hours: 486 },
  { batch_id: 3, program_id: 3, school_year: '2026-2027', term: '2nd Semester', orientation_date: '2026-12-04', phase1_due: '2026-12-18', phase3_due: '2027-01-08', so_date: '2027-01-12', start_date: '2027-01-18', end_date: '2027-04-23', required_hours: 486 },
  { batch_id: 4, program_id: 2, school_year: '2026-2027', term: '1st Semester', orientation_date: '2026-08-27', phase1_due: '2026-09-11', phase3_due: '2026-10-02', so_date: '2026-10-07', start_date: '2026-10-12', end_date: '2027-02-26', required_hours: 600 },
];

// The four phases of a student's internship (revised design).
export const PHASES = [
  { phase: 1, label: 'Pre-OJT Requirements', short: 'Requirements' },
  { phase: 2, label: 'HTE Selection', short: 'HTE Selection' },
  { phase: 3, label: 'Post-Acceptance', short: 'Post-Acceptance' },
  { phase: 4, label: 'Internship', short: 'Internship' },
];

// ---- Requirement types ------------------------------------------------------
// The 12 requirements chosen by the team (Student portal list of the revised design).
// phase 1 = pre-OJT (before choosing an HTE), phase 3 = after the HTE accepts the student.
// verifier: who checks the upload. OVCSAS checks items 5–8.
// unlock: 'acceptance' (after the HTE accepts) or 'enrollment' (after enrolling in OJT).
// Item 13 is the Chairperson's offline Transcript of Records (TOR) check; students do not upload it.
// Whether Insurance is sensitive is still an open issue in the SRS (OI-08).
export const TOR_TYPE_ID = 13;
export const requirementTypes = [
  { requirement_type_id: 1, num: 1, phase: 1, name: 'SIP Application and Agreement Form', verifier: 'Coordinator', source: 'Template', has_template: true, is_sensitive: false, is_required: true, unlock: null },
  { requirement_type_id: 2, num: 2, phase: 1, name: '2x2 ID Picture', verifier: 'Coordinator', source: 'Student', has_template: false, is_sensitive: false, is_required: true, unlock: null },
  { requirement_type_id: 3, num: 3, phase: 1, name: 'Résumé and Application Letter', verifier: 'Coordinator', source: 'Template', has_template: true, is_sensitive: false, is_required: true, unlock: null },
  { requirement_type_id: 4, num: 4, phase: 1, name: 'Certificate of Good Moral Character', verifier: 'Coordinator', source: 'Request a copy (Guidance Office)', has_template: false, is_sensitive: false, is_required: true, unlock: null },
  { requirement_type_id: 5, num: 5, phase: 1, name: 'Medical Certificate (School Infirmary)', verifier: 'OVCSAS', source: 'Request a copy (Infirmary)', has_template: false, is_sensitive: true, is_required: true, unlock: null },
  { requirement_type_id: 6, num: 6, phase: 1, name: 'Notarized Parent Consent', verifier: 'OVCSAS', source: 'Template', has_template: true, is_sensitive: true, is_required: true, unlock: null },
  { requirement_type_id: 7, num: 7, phase: 1, name: 'Notarized Eligibility Form', verifier: 'OVCSAS', source: 'Template', has_template: true, is_sensitive: true, is_required: true, unlock: null },
  { requirement_type_id: 8, num: 8, phase: 1, name: 'Insurance Certificate', verifier: 'OVCSAS', source: 'Request from OSD', has_template: false, is_sensitive: false, is_required: true, unlock: null },
  { requirement_type_id: 9, num: 9, phase: 3, name: 'Signed Acceptance Letter', verifier: 'Coordinator', source: 'From the HTE', has_template: false, is_sensitive: false, is_required: true, unlock: 'acceptance' },
  { requirement_type_id: 10, num: 10, phase: 3, name: 'Signed and Notarized Internship Contract', verifier: 'Coordinator', source: 'From the HTE', has_template: false, is_sensitive: false, is_required: true, unlock: 'acceptance' },
  { requirement_type_id: 11, num: 11, phase: 3, name: 'HTE-Specific Requirements (if any)', verifier: 'Coordinator', source: 'From the HTE', has_template: false, is_sensitive: false, is_required: false, unlock: 'acceptance' },
  { requirement_type_id: 12, num: 12, phase: 3, name: 'Copy of COR (Certificate of Registration)', verifier: 'Coordinator', source: 'Registrar', has_template: false, is_sensitive: false, is_required: true, unlock: 'enrollment' },
  { requirement_type_id: 13, num: null, phase: 1, name: 'TOR Academic Eligibility Check', verifier: 'Chairperson', source: 'Recorded by the Chairperson', has_template: false, is_sensitive: false, is_required: true, unlock: null },
];

// One row per student per requirement type. Requirements belong to the STUDENT
// (Phase 1 starts before there is any placement); deployment_id is filled in
// once the student has a placement, so the older pages keep working.
// verifier ids: Coordinator BSIT 4 / BSHM 5, OVCSAS 2, Chairperson BSIT 3 / BSHM 6.
function checklist(studentId, deploymentId, startId, staff, overrides = {}, defaultStatus = 'Verified', date = '2026-09-02') {
  return requirementTypes.map((t, i) => {
    const o = overrides[t.requirement_type_id] || {};
    const status = o.status || defaultStatus;
    const isTor = t.requirement_type_id === TOR_TYPE_ID;
    const uploaded = !isTor && status !== 'Pending';
    const verifier = { Coordinator: staff.coordinator, OVCSAS: 2, Chairperson: staff.chair }[t.verifier];
    return {
      requirement_id: startId + i,
      student_id: studentId,
      deployment_id: deploymentId,
      requirement_type_id: t.requirement_type_id,
      file_path: uploaded ? `uploads/student${studentId}/req${String(t.num).padStart(2, '0')}.pdf` : null,
      status,
      remarks: o.remarks || null,
      submitted_at: uploaded ? `${o.date || date}T09:00:00` : null,
      verified_by: status === 'Verified' ? verifier : null,
      verified_at: status === 'Verified' ? `${o.date || date}T15:00:00` : null,
    };
  });
}
const IT = { coordinator: 4, chair: 3 };
const HM = { coordinator: 5, chair: 6 };
const PHASE3_PENDING = { 9: { status: 'Pending' }, 10: { status: 'Pending' }, 11: { status: 'Pending' }, 12: { status: 'Pending' } };

export const studentRequirements = [
  // Rafael (Phase 3): Phase 1 verified, accepted by the HTE, post-acceptance documents in progress
  ...checklist(10, 1, 1, IT, {
    9: { status: 'Submitted', date: '2026-12-20' },
    10: { status: 'Returned', date: '2026-12-20', remarks: 'The contract is signed but not yet notarized. Please have it notarized and upload it again.' },
    11: { status: 'Verified', date: '2026-12-20' },
    12: { status: 'Pending' },
  }, 'Verified', '2026-12-10'),
  ...checklist(11, 2, 101, IT), // Khrystine (ongoing)
  ...checklist(12, 3, 201, IT), // Angela (ongoing)
  ...checklist(14, 4, 301, IT, {}, 'Verified', '2026-05-12'), // Mark (completed)
  ...checklist(15, 5, 401, HM, {}, 'Verified', '2026-09-08'), // Princess (ongoing, BSHM)
  // Juan (Phase 1): some items verified, one returned, some not uploaded; Phase 1 is past due
  ...checklist(13, null, 501, IT, {
    1: { status: 'Submitted', date: '2026-12-17' },
    4: { status: 'Pending' },
    5: { status: 'Returned', date: '2026-12-10', remarks: 'The scan is blurry and the infirmary stamp cannot be read. Please upload a clearer scan.' },
    6: { status: 'Pending' },
    8: { status: 'Pending' },
    13: { status: 'Pending' },
    ...PHASE3_PENDING,
  }, 'Verified', '2026-12-09'),
  // Lea (Phase 2): Phase 1 verified, waiting for her HTE choices to be approved
  ...checklist(16, 6, 601, IT, PHASE3_PENDING, 'Verified', '2026-12-12'),
];

// ---- DTR entries ----------------------------------------------------------
// Revised design: a camera photo at Time In and at Time Out (server time, no GPS).
// version > 1 = the intern corrected a returned record; history keeps every return.
// A returned record must be corrected within DTR_CORRECTION_DAYS days.
export const DTR_CORRECTION_DAYS = 3;
function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function weekdayEntries(deploymentId, startId, startDate, count, supervisorId, status = 'Approved') {
  const rows = [];
  const d = new Date(`${startDate}T00:00:00`);
  let id = startId;
  while (rows.length < count) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) {
      const iso = isoDate(d);
      const approved = status === 'Approved';
      rows.push({
        dtr_id: id++, deployment_id: deploymentId, entry_date: iso, time_in: '08:00', time_out: '17:00',
        hours_logged: 8, photo_path: `uploads/dtr/${deploymentId}-${iso}-in.jpg`, time_out_photo_path: `uploads/dtr/${deploymentId}-${iso}-out.jpg`,
        status, remarks: null, reviewed_by: approved ? supervisorId : null, reviewed_at: approved ? `${iso}T18:00:00` : null,
        version: 1, correction_note: null, history: [],
      });
    }
    d.setDate(d.getDate() + 1);
  }
  return rows;
}
const entry = (row) => ({ time_out_photo_path: row.photo_path.replace('.jpg', '-out.jpg'), version: 1, correction_note: null, history: [], ...row });

export const dtrEntries = [
  ...weekdayEntries(3, 1, '2026-10-05', 50, 20), // Angela: Oct 5 – Dec 11, 400 approved hours
  ...weekdayEntries(3, 51, '2026-12-14', 5, 20, 'Pending'), // Angela: Dec 14 – 18, waiting for approval
  ...weekdayEntries(4, 101, '2026-06-08', 30, 20), // Mark: 240 approved hours (completed)
  ...weekdayEntries(5, 201, '2026-10-12', 15, 22), // Princess: 120 approved hours
  entry({ dtr_id: 216, deployment_id: 5, entry_date: '2026-12-14', time_in: '07:00', time_out: '16:00', hours_logged: 8, photo_path: 'uploads/dtr/5-2026-12-14.jpg', status: 'Pending', remarks: null, reviewed_by: null, reviewed_at: null }),
  entry({ dtr_id: 301, deployment_id: 2, entry_date: '2026-11-03', time_in: '08:00', time_out: '17:00', hours_logged: 8, photo_path: 'uploads/dtr/2-2026-11-03.jpg', status: 'Approved', remarks: null, reviewed_by: 21, reviewed_at: '2026-11-03T18:00:00' }),
  entry({ dtr_id: 302, deployment_id: 2, entry_date: '2026-11-04', time_in: '08:00', time_out: '19:00', hours_logged: 10, photo_path: 'uploads/dtr/2-2026-11-04.jpg', status: 'Returned', remarks: 'Time out is wrong. You left at 5:00 PM on this day. Please correct.', reviewed_by: 21, reviewed_at: '2026-11-05T09:00:00',
    history: [{ at: '2026-11-05T09:00:00', by: 21, result: 'Returned', note: 'Time out is wrong. You left at 5:00 PM on this day. Please correct.' }] }),
  entry({ dtr_id: 303, deployment_id: 2, entry_date: '2026-12-11', time_in: '08:00', time_out: '17:00', hours_logged: 8, photo_path: 'uploads/dtr/2-2026-12-11.jpg', status: 'Pending', remarks: null, reviewed_by: null, reviewed_at: null,
    version: 2, correction_note: 'Corrected: I forgot to time out; actual time out was 5:00 PM (photo of the HTE logbook attached).',
    history: [{ at: '2026-12-12T09:00:00', by: 21, result: 'Returned', note: 'No time out recorded. Please correct it with proof.' }] }),
  entry({ dtr_id: 304, deployment_id: 2, entry_date: '2026-12-14', time_in: '08:30', time_out: '17:30', hours_logged: 8, photo_path: 'uploads/dtr/2-2026-12-14.jpg', status: 'Pending', remarks: null, reviewed_by: null, reviewed_at: null }),
];
// NOTE: hours_logged above deducts a 1-hour lunch break (8:00–17:00 = 8 h).
// Confirm this rule with your coordinator; the SRS only says "computed".

// ---- Weekly journals ------------------------------------------------------
// Revised design: three fields (activities, learning outcomes, challenges).
// Due Sunday 11:59 PM of each training week; a missed week can be submitted once, marked late.
// The Coordinator grades each journal 0–100 with remarks (grade, grade_remarks).
// ai_score 0–1 from the AI-writing check; flagged when >= ai_flag_threshold (programSettings).
// The older supervisor review fields (status Approved/Returned, reviewed_by) are kept for the current pages.
const JOURNAL_TEXT = [
  ['Encoded barangay bulletin entries and filed incoming letters.', 'Learned the office records workflow and file naming rules.', 'Slow internet in the office.'],
  ['Updated the website posts and the photo archive.', 'Content scheduling and image optimization.', 'Some photos had no captions; I asked the staff for details.'],
  ['Set up an inventory spreadsheet with data validation.', 'Spreadsheet formulas and data validation.', 'Limited computers for interns.'],
  ['Fixed layout issues on the public notice page.', 'How to test pages on phones before publishing.', 'Waiting for approval of changes slowed the work.'],
  ['Digitized old permit records and checked them against the logbook.', 'Careful checking of records and how to report errors.', 'Some records were water-damaged and hard to read.'],
  ['Prepared a short guide for staff on uploading announcements.', 'Writing instructions for non-technical users.', 'Explaining steps clearly took several drafts.'],
];
function journalWeeks(deploymentId, startId, startDate, weeks, supervisorId, coordinatorId, opts = {}) {
  const rows = [];
  const start = new Date(`${startDate}T00:00:00`);
  for (let w = 1; w <= weeks; w += 1) {
    const sunday = new Date(start);
    sunday.setDate(start.getDate() + (w - 1) * 7 + 6);
    const late = (opts.late || []).includes(w);
    const submitted = new Date(sunday);
    submitted.setDate(sunday.getDate() + (late ? 2 : 0));
    const isLast = w === weeks && opts.lastUngraded;
    const [activities, learning_outcomes, challenges] = JOURNAL_TEXT[(w + deploymentId) % JOURNAL_TEXT.length];
    const ai = (opts.ai || {})[w] ?? [0.08, 0.15, 0.04, 0.22, 0.11, 0.31][w % 6];
    rows.push({
      journal_id: startId + w - 1, deployment_id: deploymentId, week_number: w,
      activities, learning_outcomes, challenges,
      status: isLast ? 'Submitted' : 'Approved', remarks: null,
      reviewed_by: isLast ? null : supervisorId, reviewed_at: isLast ? null : `${isoDate(submitted)}T20:00:00`,
      submitted_at: `${isoDate(submitted)}T${late ? '10' : '18'}:30:00`, is_late: late,
      grade: isLast ? null : 84 + ((w * 7 + deploymentId) % 12), grade_remarks: isLast ? null : 'Clear and specific.',
      graded_by: isLast ? null : coordinatorId, graded_at: isLast ? null : `${isoDate(submitted)}T21:00:00`,
      ai_score: ai, ai_status: 'Checked',
    });
  }
  return rows;
}
export const journals = [
  ...journalWeeks(3, 1, '2026-10-05', 11, 20, 4, { late: [7], ai: { 9: 0.86 }, lastUngraded: true }), // Angela
  ...journalWeeks(2, 101, '2026-11-03', 6, 21, 4, { lastUngraded: true }), // Khrystine
  ...journalWeeks(5, 201, '2026-10-12', 10, 22, 5, { lastUngraded: true }), // Princess
  ...journalWeeks(4, 301, '2026-06-08', 6, 20, 4), // Mark (completed)
];
// Khrystine's first journal was returned by her supervisor (older review flow).
Object.assign(journals.find((j) => j.journal_id === 101), {
  activities: 'Onboarding.', learning_outcomes: '', challenges: '', status: 'Returned',
  remarks: 'Please describe your onboarding tasks in more detail (at least 3 activities).',
  grade: null, grade_remarks: null, graded_by: null, graded_at: null,
});

export const issueLogs = [
  { issue_id: 1, school_year: '2026-2027', program_id: 3, source: 'Journal', deployment_id: 3, description: 'Interns reported limited computers available at the HTE.', solution: 'Coordinator coordinated with the HTE to schedule computer use in shifts.', recommendation: 'Include equipment availability in the HTE qualification check.', logged_by: 4, logged_at: '2026-10-28T14:00:00' },
  { issue_id: 2, school_year: '2026-2027', program_id: 3, source: 'Coordinator', deployment_id: 2, description: 'Intern deployed while the MOA with TechCorp Solutions Inc. is still routing.', solution: 'Followed up the MOA signing with the HTE legal office.', recommendation: 'Start MOA routing at least two months before deployment.', logged_by: 4, logged_at: '2026-11-10T09:30:00' },
  { issue_id: 3, school_year: '2025-2026', program_id: 3, source: 'Site visit', deployment_id: 4, description: 'Intern was assigned tasks unrelated to the program during week 2.', solution: 'Discussed the training plan with the supervisor.', recommendation: 'Attach a training plan to every deployment.', logged_by: 4, logged_at: '2026-06-22T15:00:00' },
];

// Evaluation rubric of the revised design: 5 criteria, each scored 60–100, weighted.
// PLACEHOLDER — replace with the official BSIT evaluation sheet (Appendix D).
const CRITERIA = [
  ['Quality of work', 25], ['Technical competence', 25], ['Work attitude and initiative', 20],
  ['Attendance and punctuality', 15], ['Communication and teamwork', 15],
];
export const evaluationCriteria = programs.flatMap((p, pi) =>
  CRITERIA.map(([name, weight], i) => ({
    criterion_id: pi * 10 + i + 1, program_id: p.program_id, criterion_name: name, min_score: 60, max_score: 100, weight,
  })),
);

// total_score = Σ score × weight / 100 (Mark: 95, 90, 92, 88, 94).
export const evaluations = [
  { evaluation_id: 1, deployment_id: 4, supervisor_id: 20, total_score: 91.95, comments: 'Reliable and eager to learn. Ready for entry-level work.', submitted_at: '2026-07-20T10:00:00' },
];
export const evaluationScores = [
  { score_id: 1, evaluation_id: 1, criterion_id: 21, score: 95, comment: 'Reliable and eager to learn.' },
  { score_id: 2, evaluation_id: 1, criterion_id: 22, score: 90, comment: null },
  { score_id: 3, evaluation_id: 1, criterion_id: 23, score: 92, comment: null },
  { score_id: 4, evaluation_id: 1, criterion_id: 24, score: 88, comment: null },
  { score_id: 5, evaluation_id: 1, criterion_id: 25, score: 94, comment: null },
];

// Student's rating of the HTE (revised design): 6 statements + "would you recommend".
// The supervisor sees it only after the grade is released.
export const HTE_RATING_QUESTIONS = [
  'My supervisor gave clear instructions and regular feedback.',
  'My tasks were related to my program.',
  'The workplace was safe and had the tools I needed.',
  'I was treated with respect.',
  'My working hours matched the agreed schedule.',
  'I learned skills I can use after graduation.',
];
export const hteRatings = [
  { rating_id: 1, deployment_id: 4, responses: { q1: true, q2: true, q3: true, q4: true, q5: true, q6: true }, recommend: 'Yes', comments: 'Very supportive office.', submitted_at: '2026-07-18T10:00:00' },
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

// ---- Revised design: new tables ---------------------------------------------

// HTE choices (Phase 2): a student ranks up to 3 HTEs. The Coordinator approves
// the choices, endorses the student to one HTE and records whether it accepted.
// status: 'Pending' | 'Approved' | 'Declined' | 'Endorsed' | 'Accepted' | 'Not accepted' | 'Not used'
export const hteChoices = [
  { choice_id: 1, student_id: 10, hte_id: 3, rank: 1, reason: 'I want to work on networks and plant systems.', status: 'Accepted', submitted_at: '2026-12-16T10:00:00', decided_by: 4, decided_at: '2026-12-19T09:00:00', remarks: null },
  { choice_id: 2, student_id: 10, hte_id: 1, rank: 2, reason: 'Close to home.', status: 'Not used', submitted_at: '2026-12-16T10:00:00', decided_by: 4, decided_at: '2026-12-17T09:00:00', remarks: null },
  { choice_id: 3, student_id: 16, hte_id: 1, rank: 1, reason: 'I want to help digitize public records.', status: 'Pending', submitted_at: '2026-12-18T14:00:00', decided_by: null, decided_at: null, remarks: null },
  { choice_id: 4, student_id: 16, hte_id: 2, rank: 2, reason: 'I want web development experience.', status: 'Pending', submitted_at: '2026-12-18T14:00:00', decided_by: null, decided_at: null, remarks: null },
];

// HTEs proposed by students that are not yet in the directory (walk-in HTEs).
// status: 'Pending' | 'Approved' | 'Declined'. Approving adds the HTE to the directory.
export const hteProposals = [
  { proposal_id: 1, student_id: 16, company_name: 'Naawan Information Systems, Inc.', industry: 'IT & Software', address: 'Poblacion, Naawan, Misamis Oriental', contact_person: 'Engr. Ramon Uy', contact_email: 'r.uy@naawaninfosys.example.com', contact_no: '09171112222', reason: 'A local software company that builds web systems; they said they accept interns.', status: 'Pending', submitted_at: '2026-12-18T14:10:00', decided_by: null, decided_at: null, remarks: null },
];

// Special Order (SO) packet, one per batch. Route:
// Coordinator -> Chairperson (checks, endorses) -> College Dean (recorded by the Chairperson)
// -> OVCAA -> OVCSAS -> Chancellor's Office (the OVCSAS records the SO).
// A date in a *_at field means that office is done. returned_by = the office that returned it.
export const SO_ROUTE_STEPS = [
  { key: 'sent_at', office: 'Coordinator', done: 'Sent the complete packet' },
  { key: 'chair_at', office: 'Department Chairperson', done: 'Checked and endorsed' },
  { key: 'dean_at', office: 'College Dean', done: 'Endorsed (recorded by the Chairperson)' },
  { key: 'ovcaa_at', office: 'OVCAA', done: 'Endorsed' },
  { key: 'ovcsas_at', office: 'OVCSAS', done: "Forwarded to the Chancellor's Office" },
  { key: 'so_at', office: "Chancellor's Office", done: 'SO issued (recorded by the OVCSAS)' },
];
export const soPackets = [
  { packet_id: 1, batch_id: 1, program_id: 3, sent_at: '2026-05-26', chair_at: '2026-05-27', dean_at: '2026-05-28', ovcaa_at: '2026-06-01', ovcsas_at: '2026-06-02', so_at: '2026-06-03', so_number: 'SO No. 2026-0218', returned_by: null, returned_at: null, return_remarks: null },
  { packet_id: 2, batch_id: 2, program_id: 3, sent_at: '2026-09-22', chair_at: '2026-09-23', dean_at: '2026-09-24', ovcaa_at: '2026-09-28', ovcsas_at: '2026-09-29', so_at: '2026-09-30', so_number: 'SO No. 2026-0412', returned_by: null, returned_at: null, return_remarks: null },
  { packet_id: 3, batch_id: 3, program_id: 3, sent_at: null, chair_at: null, dean_at: null, ovcaa_at: null, ovcsas_at: null, so_at: null, so_number: null, returned_by: null, returned_at: null, return_remarks: null },
  { packet_id: 4, batch_id: 4, program_id: 2, sent_at: '2026-09-30', chair_at: '2026-10-01', dean_at: '2026-10-02', ovcaa_at: '2026-10-05', ovcsas_at: '2026-10-06', so_at: '2026-10-07', so_number: 'SO No. 2026-0431', returned_by: null, returned_at: null, return_remarks: null },
];

// Items of each packet. kind 'upload' = the Coordinator scans and uploads it;
// 'students' / 'moa' = taken from records already in the system.
// status: 'Pending' | 'Ready' | 'Checked' | 'Returned'
export const SO_PACKET_ITEMS = [
  { num: 0, kind: 'upload', title: 'Cover Letter', copies: '', description: 'Prepared and signed by the Coordinator, then scanned' },
  { num: 1, kind: 'upload', title: 'Request Letter', copies: '', description: 'Requests the Special Order for the batch' },
  { num: 2, kind: 'upload', title: 'Declaration of Action', copies: '3 copies', description: 'Signed declaration for the batch' },
  { num: 3, kind: 'upload', title: 'Detailed Activity Design', copies: '3 copies', description: 'Internship plan: dates, HTEs, objectives, activities' },
  { num: 4, kind: 'students', title: 'Internship Acceptance Form / Acceptance Letter', copies: '1 copy each', description: "Each student's signed acceptance letter (requirement 9)" },
  { num: 5, kind: 'moa', title: 'MOA', copies: '', description: 'Executed MOA of every HTE with a student in this batch' },
  { num: 6, kind: 'upload', title: 'Approved Syllabus', copies: '', description: 'ITE197 On-the-Job Training syllabus' },
  { num: 7, kind: 'students', title: 'Eligibility Form (Notarized)', copies: '1 copy each', description: "Each student's notarized eligibility form (requirement 7)" },
  { num: 8, kind: 'students', title: 'Insurance', copies: 'request to OSD', description: "Each student's insurance certificate (requirement 8)" },
  { num: 9, kind: 'upload', title: 'Minutes of Parents Meeting and Attendance', copies: '', description: "Minutes and attendance sheet of the pre-deployment parents' meeting" },
];
function packetItems(packetId, startId, statusOf) {
  return SO_PACKET_ITEMS.map((it, i) => {
    const status = statusOf(it);
    return {
      item_id: startId + i, packet_id: packetId, num: it.num, kind: it.kind, title: it.title, status,
      file_path: it.kind === 'upload' && status !== 'Pending' ? `uploads/so/packet${packetId}-item${it.num}.pdf` : null,
      uploaded_at: it.kind === 'upload' && status !== 'Pending' ? '2026-12-14T09:20:00' : null,
      remarks: null,
    };
  });
}
export const soPacketItems = [
  ...packetItems(1, 1, () => 'Checked'),
  ...packetItems(2, 101, () => 'Checked'),
  ...packetItems(4, 301, () => 'Checked'),
  // Batch 3 (2nd semester): the Coordinator has uploaded 3 items; student items wait for Phase 3.
  ...packetItems(3, 201, (it) => ([3, 6, 9].includes(it.num) ? 'Ready' : 'Pending')),
];

// Supervisor feedback to an intern (not scored; separate from the evaluation).
export const feedback = [
  { feedback_id: 1, deployment_id: 3, supervisor_id: 20, message: 'Good first two weeks. Ask questions earlier when you are blocked; the team is happy to help.', created_at: '2026-10-16T16:30:00' },
  { feedback_id: 2, deployment_id: 3, supervisor_id: 20, message: 'Your records checklist is now used by the whole office. Keep double-checking dates before you file.', created_at: '2026-11-27T15:00:00' },
  { feedback_id: 3, deployment_id: 2, supervisor_id: 21, message: 'Please describe your tasks in more detail in your journals; the school reads them.', created_at: '2026-11-09T11:00:00' },
];

// Exit requirements (revised design): opens when hours, DTR and journals are all approved.
export const exitRequirements = [
  { exit_id: 1, deployment_id: 4, skills_gained: 'Records digitization, spreadsheet validation, writing guides for staff.', reflection: 'I learned to check my work twice and to ask early when I am stuck.', certificate_path: 'uploads/exit/dep4-certificate.pdf', submitted_at: '2026-07-18T09:00:00' },
];

// Settings per program, set by the OVCAA (revised design).
// Partial grade = weekly average × weekly_weight% + HTE evaluation × hte_weight%;
// the rest of the final grade is done outside the system.
// ai_flag_threshold: journals at or above this AI score are flagged for the Coordinator.
export const programSettings = programs.map((p) => ({
  program_id: p.program_id, ai_flag_threshold: 0.8, ai_mixed_from: 0.4, weekly_weight: 40, hte_weight: 60,
}));

export const ACTIVATION_LINK_HOURS = 48;

export function createSeedDatabase() {
  // structuredClone gives a fresh copy so "Reset demo data" always works.
  return structuredClone({
    roles, programs, users, students, htes, hteSupervisors, moas, deployments,
    requirementTypes, studentRequirements, dtrEntries, journals, issueLogs,
    evaluationCriteria, evaluations, evaluationScores, hteRatings,
    gradeComponents, grades, sipReports, auditLogs,
    // revised design
    batches, hteChoices, hteProposals, soPackets, soPacketItems, feedback, exitRequirements, programSettings,
  });
}
