import { useState } from 'react';
import { useAuth, useData, useToast } from '../context/hooks';
import { deploymentDetails } from '../utils/selectors';
import { downloadCsv, formatDate, fullName } from '../utils/helpers';
import { Card, DataTable, EmptyState, Field, StatusBadge } from './ui';

const NEXT_STATUS = { Draft: 'Certified', Certified: 'Signed', Signed: 'Submitted' };

// FR-5.01 – FR-5.04, UI-05. Coordinator: generate, export, update status.
// Chairperson / OVCAA: view and print only.
export default function ReportsPanel({ editable = false }) {
  const { user } = useAuth();
  const { db, insert, update, audit } = useData();
  const toast = useToast();
  const years = [...new Set(db.deployments.map((d) => d.school_year))].sort().reverse();
  const programLocked = user.role_id === 2 || user.role_id === 3;
  const [schoolYear, setSchoolYear] = useState(years[0] || '');
  // OVCAA sees all programs; open on the first program that has deployed interns
  // so the page does not start on an empty report.
  const firstProgramWithInterns = () => {
    const ids = new Set(
      db.deployments
        .filter((d) => d.school_year === years[0] && ['Cleared', 'Ongoing', 'Completed'].includes(d.status))
        .map((d) => db.students.find((st) => st.student_id === d.student_id)?.program_id),
    );
    return (db.programs.find((p) => ids.has(p.program_id)) || db.programs[0]).program_id;
  };
  const [selectedProgramId, setProgramId] = useState(programLocked ? user.program_id : firstProgramWithInterns);
  // Coordinators and Chairpersons are always held to their own program, even if
  // the disabled dropdown's value is changed through the browser's dev tools.
  const programId = programLocked ? user.program_id : selectedProgramId;
  const [type, setType] = useState('Form 04');
  const [narrative, setNarrative] = useState('');
  const program = db.programs.find((p) => p.program_id === Number(programId));

  const deployed = db.deployments
    .filter((d) => d.school_year === schoolYear && ['Cleared', 'Ongoing', 'Completed'].includes(d.status))
    .map((d) => deploymentDetails(db, d))
    .filter((d) => d.student?.program_id === Number(programId));
  const issues = db.issueLogs.filter((i) => i.school_year === schoolYear && i.program_id === Number(programId));
  const reports = db.sipReports.filter((r) => (programLocked ? r.program_id === user.program_id : true));

  function exportCsv() {
    if (type === 'Form 04') {
      downloadCsv(`SIP-Form-04_${schoolYear}_${program.program_name}.csv`, [
        ['Student No.', 'Full Name', 'Sex', 'Program', 'HTE Name', 'HTE Address', 'MOA Status', 'Start Date', 'End Date'],
        ...deployed.map((d) => [d.student.student_no, fullName(d.user), d.student.sex, d.program.program_name, d.hte.company_name, d.hte.address, d.moa?.status || 'None', d.deployment.start_date, d.deployment.end_date]),
      ]);
    } else {
      downloadCsv(`SIP-Form-03_${schoolYear}_${program.program_name}.csv`, [
        ['Program', 'School Year', 'Number of Interns'],
        [program.program_name, schoolYear, deployed.length],
        [],
        ['Source', 'Issue / Concern', 'Action Taken', 'Recommendation'],
        ...issues.map((i) => [i.source, i.description, i.solution, i.recommendation]),
        [],
        ['Narrative Remarks', narrative],
      ]);
    }
    audit(user.user_id, `Exported SIP ${type} (${schoolYear})`, 'SipReports', null);
  }

  function printPdf() {
    audit(user.user_id, `Printed SIP ${type} (${schoolYear})`, 'SipReports', null);
    window.print(); // Choose "Save as PDF" in the print dialog.
  }

  function saveDraft() {
    insert('sipReports', {
      report_type: type, school_year: schoolYear, program_id: Number(programId), status: 'Draft',
      generated_by: user.user_id, generated_at: new Date().toISOString(),
      file_path: `reports/${type.replace(' ', '').toLowerCase()}-${schoolYear}-p${programId}.pdf`, narrative,
    });
    audit(user.user_id, `Generated SIP ${type} draft`, 'SipReports', null);
    toast.show(`SIP ${type} draft saved.`);
  }

  function advance(report) {
    const next = NEXT_STATUS[report.status];
    update('sipReports', report.report_id, { status: next });
    audit(user.user_id, `SIP report status changed to ${next}`, 'SipReports', report.report_id);
    toast.show(`Report marked as ${next}.`);
  }

  return (
    <>
      <Card title="SIP Report Generator">
        <div className="form-grid">
          <Field label="School Year">
            <select value={schoolYear} onChange={(e) => setSchoolYear(e.target.value)}>
              {years.map((y) => <option key={y}>{y}</option>)}
            </select>
          </Field>
          <Field label="Program">
            <select value={programId} disabled={programLocked} onChange={(e) => setProgramId(Number(e.target.value))}>
              {db.programs.map((p) => <option key={p.program_id} value={p.program_id}>{p.program_name}</option>)}
            </select>
          </Field>
          <Field label="Report">
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="Form 04">SIP Form 04 – Partner HTEs & Interns</option>
              <option value="Form 03">SIP Form 03 – Annual Implementation Report</option>
            </select>
          </Field>
        </div>

        <div className="print-area">
          <h3 className="print-title">SIP {type} — {program?.program_name} — S.Y. {schoolYear}</h3>
          {type === 'Form 04' ? (
            <DataTable
              rowKey={(d) => d.deployment.deployment_id}
              rows={deployed}
              empty="No deployed interns for this school year and program."
              columns={[
                { key: 'no', label: 'Student No.', render: (d) => d.student.student_no },
                { key: 'name', label: 'Full Name', render: (d) => fullName(d.user) },
                { key: 'sex', label: 'Sex', render: (d) => d.student.sex },
                { key: 'hte', label: 'HTE', render: (d) => d.hte.company_name },
                { key: 'addr', label: 'HTE Address', render: (d) => d.hte.address },
                { key: 'moa', label: 'MOA Status', render: (d) => d.moa?.status || 'None' },
                { key: 'dates', label: 'Deployment Dates', render: (d) => `${formatDate(d.deployment.start_date)} – ${formatDate(d.deployment.end_date)}` },
              ]}
            />
          ) : (
            <>
              <p><strong>Number of interns:</strong> {deployed.length}</p>
              {issues.length ? (
                <DataTable
                  rowKey="issue_id"
                  rows={issues}
                  columns={[
                    { key: 'source', label: 'Source' },
                    { key: 'description', label: 'Issue / Concern' },
                    { key: 'solution', label: 'Action Taken' },
                    { key: 'recommendation', label: 'Recommendation' },
                  ]}
                />
              ) : <EmptyState message="No issues logged for this school year and program." />}
              {editable ? (
                <Field label="Narrative remarks (editable before export)">
                  <textarea rows={3} value={narrative} onChange={(e) => setNarrative(e.target.value)} />
                </Field>
              ) : null}
              {narrative && <p className="print-only">{narrative}</p>}
            </>
          )}
        </div>

        <div className="btn-row">
          <button type="button" className="btn btn-ghost" onClick={printPdf}>Print / Save as PDF</button>
          <button type="button" className="btn btn-ghost" onClick={exportCsv}>Download editable (CSV)</button>
          {editable && <button type="button" className="btn" onClick={saveDraft}>Save as Draft</button>}
        </div>
      </Card>

      <Card title="Generated Reports and Milestones">
        <DataTable
          rowKey="report_id"
          rows={reports}
          empty="No reports generated yet."
          columns={[
            { key: 'report_type', label: 'Form' },
            { key: 'school_year', label: 'School Year' },
            { key: 'program', label: 'Program', render: (r) => db.programs.find((p) => p.program_id === r.program_id)?.program_name },
            { key: 'generated_at', label: 'Generated', render: (r) => formatDate(r.generated_at) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            ...(editable ? [{
              key: 'next', label: 'Update', render: (r) => (NEXT_STATUS[r.status]
                ? <button type="button" className="btn btn-sm" onClick={() => advance(r)}>Mark {NEXT_STATUS[r.status]}</button>
                : '—'),
            }] : []),
          ]}
        />
      </Card>
    </>
  );
}
