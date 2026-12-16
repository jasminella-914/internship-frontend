import { useState } from 'react';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { scopedDeployments } from '../../utils/selectors';
import { formatDate, fullName } from '../../utils/helpers';
import { CURRENT_SCHOOL_YEAR } from '../../data/mockData';
import { Card, DataTable, Field, Loading, Modal, PageHeader, ProgressBar, StatusBadge } from '../../components/ui';

const EMPTY_ISSUE = { school_year: CURRENT_SCHOOL_YEAR, source: 'Coordinator', deployment_id: '', description: '', solution: '', recommendation: '' };

// FR-3.05 hours summary (coordinator view) and FR-3.06 IssueLogs.
export default function Monitoring() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, insert, audit } = useData();
  const toast = useToast();
  const [viewing, setViewing] = useState(null);
  const [issue, setIssue] = useState(EMPTY_ISSUE);
  const [errors, setErrors] = useState({});
  const [yearFilter, setYearFilter] = useState(CURRENT_SCHOOL_YEAR);
  if (!ready) return <Loading />;

  const deps = scopedDeployments(db, user);
  const ongoing = deps.filter((d) => d.deployment.status === 'Ongoing');
  const years = [...new Set([CURRENT_SCHOOL_YEAR, ...db.issueLogs.map((i) => i.school_year)])].sort().reverse();
  const issues = db.issueLogs.filter((i) => i.program_id === user.program_id && i.school_year === yearFilter);

  function saveIssue(e) {
    e.preventDefault();
    const errs = {};
    if (issue.description.trim().length < 10) errs.description = 'Describe the issue (at least 10 characters).';
    if (!/^\d{4}-\d{4}$/.test(issue.school_year)) errs.school_year = 'Use the format 2026-2027.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    insert('issueLogs', {
      ...issue, program_id: user.program_id, deployment_id: issue.deployment_id ? Number(issue.deployment_id) : null,
      logged_by: user.user_id, logged_at: new Date().toISOString(),
    });
    audit(user.user_id, 'Logged monitoring issue', 'IssueLogs', null);
    toast.show('Issue logged. It will appear in SIP Form 03.');
    setIssue(EMPTY_ISSUE);
  }

  const dtrOf = (id) => db.dtrEntries.filter((e) => e.deployment_id === id).sort((a, b) => b.entry_date.localeCompare(a.entry_date));
  const journalsOf = (id) => db.journals.filter((j) => j.deployment_id === id).sort((a, b) => b.week_number - a.week_number);

  return (
    <>
      <PageHeader title="Monitoring & DTR" subtitle="Track approved hours and journals of ongoing interns, and log issues." />
      <Card title="Ongoing Interns">
        <DataTable
          rowKey={(d) => d.deployment.deployment_id}
          rows={ongoing}
          empty="No ongoing interns."
          columns={[
            { key: 'student', label: 'Intern', render: (d) => fullName(d.user) },
            { key: 'hte', label: 'HTE', render: (d) => d.hte.company_name },
            { key: 'sup', label: 'Supervisor', render: (d) => (d.supervisorUser ? fullName(d.supervisorUser) : '—') },
            { key: 'hours', label: 'Approved Hours', render: (d) => (<><span className="small">{d.hours} / {d.deployment.target_hours}</span><ProgressBar value={d.hours} max={d.deployment.target_hours} /></>) },
            { key: 'pending', label: 'Pending DTR', render: (d) => dtrOf(d.deployment.deployment_id).filter((e) => e.status === 'Pending').length },
            { key: 'journals', label: 'Journals', render: (d) => journalsOf(d.deployment.deployment_id).length },
            { key: 'view', label: 'Records', render: (d) => <button type="button" className="btn btn-sm" onClick={() => setViewing(d)}>View</button> },
          ]}
        />
      </Card>

      <div className="grid-2">
        <Card title="Log an Issue (IssueLogs)">
          <form onSubmit={saveIssue} noValidate>
            <div className="form-grid">
              <Field label="School year" required error={errors.school_year}><input value={issue.school_year} onChange={(e) => setIssue({ ...issue, school_year: e.target.value })} /></Field>
              <Field label="Source" required>
                <select value={issue.source} onChange={(e) => setIssue({ ...issue, source: e.target.value })}>
                  <option>Journal</option><option>Site visit</option><option>Coordinator</option>
                </select>
              </Field>
            </div>
            <Field label="Related intern (optional)">
              <select value={issue.deployment_id} onChange={(e) => setIssue({ ...issue, deployment_id: e.target.value })}>
                <option value="">— General / program-wide —</option>
                {deps.map((d) => <option key={d.deployment.deployment_id} value={d.deployment.deployment_id}>{fullName(d.user)} — {d.hte.company_name}</option>)}
              </select>
            </Field>
            <Field label="Issue / concern" required error={errors.description}><textarea rows={2} value={issue.description} onChange={(e) => setIssue({ ...issue, description: e.target.value })} /></Field>
            <Field label="Action taken / solution"><textarea rows={2} value={issue.solution} onChange={(e) => setIssue({ ...issue, solution: e.target.value })} /></Field>
            <Field label="Recommendation"><textarea rows={2} value={issue.recommendation} onChange={(e) => setIssue({ ...issue, recommendation: e.target.value })} /></Field>
            <button type="submit" className="btn">Save issue</button>
          </form>
        </Card>
        <Card
          title="Logged Issues"
          actions={(
            <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} aria-label="School year filter">
              {years.map((y) => <option key={y}>{y}</option>)}
            </select>
          )}
        >
          <DataTable
            rowKey="issue_id"
            rows={issues}
            empty="No issues logged for this school year."
            columns={[
              { key: 'source', label: 'Source' },
              { key: 'description', label: 'Issue' },
              { key: 'logged_at', label: 'Logged', render: (i) => formatDate(i.logged_at) },
            ]}
          />
        </Card>
      </div>

      {viewing && (
        <Modal wide title={`Records — ${fullName(viewing.user)}`} onClose={() => setViewing(null)}>
          <h4>DTR entries</h4>
          <DataTable
            rowKey="dtr_id"
            rows={dtrOf(viewing.deployment.deployment_id)}
            empty="No DTR entries."
            columns={[
              { key: 'entry_date', label: 'Date', render: (e) => formatDate(e.entry_date) },
              { key: 'time', label: 'Time', render: (e) => `${e.time_in} – ${e.time_out}` },
              { key: 'hours_logged', label: 'Hours' },
              { key: 'status', label: 'Status', render: (e) => <StatusBadge status={e.status} /> },
            ]}
          />
          <h4>Weekly journals</h4>
          <DataTable
            rowKey="journal_id"
            rows={journalsOf(viewing.deployment.deployment_id)}
            empty="No journals."
            columns={[
              { key: 'week_number', label: 'Week' },
              { key: 'activities', label: 'Activities' },
              { key: 'challenges', label: 'Challenges', render: (j) => j.challenges || '—' },
              { key: 'status', label: 'Status', render: (j) => <StatusBadge status={j.status} /> },
            ]}
          />
        </Modal>
      )}
    </>
  );
}
