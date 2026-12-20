import { useState } from 'react';
import { useAuth, useData, useToast } from '../context/hooks';
import { scopedDeployments } from '../utils/selectors';
import { fullName, fileNameFromPath, formatDate } from '../utils/helpers';
import { TOR_TYPE_ID } from '../data/mockData';
import { Card, DataTable, Field, Modal, StatusBadge } from './ui';
import ReturnModal from './ReturnModal';

// Shared multi-office verification screen (FR-2.07, FR-2.08, UI-02).
// scope: 'coordinator' | 'chair' | 'ovcaa' | 'ovcsas'
function overallStatus(reqs) {
  if (!reqs.length) return 'Pending';
  if (reqs.some((r) => r.status === 'Returned')) return 'Returned';
  if (reqs.every((r) => r.status === 'Verified')) return 'Verified';
  if (reqs.some((r) => r.status === 'Submitted')) return 'Submitted';
  return 'Pending';
}

export default function RequirementReview({ scope, title = 'Student Clearance & Document Audit Queue' }) {
  const { user } = useAuth();
  const { db, update, audit } = useData();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [inspectId, setInspectId] = useState(null);
  const [returning, setReturning] = useState(null); // requirement row
  const [torFor, setTorFor] = useState(null); // requirement row
  const [preview, setPreview] = useState(null);

  // OVCSAS sees ONLY the items it verifies: requirements 5–8 (FR-2.07, NFR-PRV-01).
  const typeOf = (typeId) => db.requirementTypes.find((x) => x.requirement_type_id === typeId);
  const visibleType = (typeId) => (scope === 'ovcsas' ? typeOf(typeId)?.verifier === 'OVCSAS' : true);
  // Each requirement is verified by the office named in its type (revised design).
  const canVerify = (typeId) => {
    if (typeId === TOR_TYPE_ID) return false; // TOR is recorded by the Chairperson only
    const verifier = typeOf(typeId)?.verifier;
    if (scope === 'ovcsas') return verifier === 'OVCSAS';
    return verifier === 'Coordinator' && ['coordinator', 'chair'].includes(scope);
  };

  const rows = scopedDeployments(db, user)
    .filter((d) => d.deployment.placement_status === 'Approved' && d.deployment.status !== 'Completed')
    .map((d) => {
      const reqs = d.requirements.filter((r) => visibleType(r.requirement_type_id));
      return { ...d, visibleReqs: reqs, overall: overallStatus(reqs) };
    })
    .filter((d) => {
      const q = search.trim().toLowerCase();
      const matches = !q || fullName(d.user).toLowerCase().includes(q) || d.student.student_no.includes(q);
      return matches && (statusFilter === 'All' || d.overall === statusFilter);
    });

  const inspected = inspectId ? rows.find((r) => r.deployment.deployment_id === inspectId) : null;
  const typeName = (id) => db.requirementTypes.find((t) => t.requirement_type_id === id)?.name;

  function verify(req) {
    update('studentRequirements', req.requirement_id, { status: 'Verified', verified_by: user.user_id, verified_at: new Date().toISOString() });
    audit(user.user_id, `Verified requirement: ${typeName(req.requirement_type_id)}`, 'StudentRequirements', req.requirement_id);
    toast.show('Requirement verified.');
  }

  function doReturn(remarks) {
    update('studentRequirements', returning.requirement_id, { status: 'Returned', remarks, verified_by: user.user_id, verified_at: new Date().toISOString() });
    audit(user.user_id, `Returned requirement: ${typeName(returning.requirement_type_id)}`, 'StudentRequirements', returning.requirement_id);
    toast.show('Requirement returned to the student with remarks.', 'warning');
    setReturning(null);
  }

  const columns = [
    { key: 'student', label: 'Student', render: (r) => (<><strong>{fullName(r.user)}</strong><div className="muted small">{r.student.student_no}</div></>) },
    { key: 'program', label: 'Program', render: (r) => r.program?.program_name },
    { key: 'hte', label: 'HTE', render: (r) => r.hte?.company_name },
    { key: 'progress', label: 'Verified', render: (r) => `${r.visibleReqs.filter((x) => x.status === 'Verified').length} / ${r.visibleReqs.length}` },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.overall} /> },
    { key: 'action', label: 'Action', render: (r) => <button type="button" className="btn btn-sm" onClick={() => setInspectId(r.deployment.deployment_id)}>Inspect</button> },
  ];

  return (
    <Card
      title={title}
      actions={(
        <div className="filters">
          <input type="search" placeholder="Search student or ID…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search student" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
            {['All', 'Pending', 'Submitted', 'Returned', 'Verified'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      )}
    >
      <DataTable columns={columns} rows={rows} rowKey={(r) => r.deployment.deployment_id} empty="No students match your filters." />

      {inspected && (
        <Modal wide title={`Requirements — ${fullName(inspected.user)}`} onClose={() => setInspectId(null)}>
          <ul className="req-list">
            {inspected.visibleReqs.map((req) => {
              const type = db.requirementTypes.find((t) => t.requirement_type_id === req.requirement_type_id);
              const isTor = req.requirement_type_id === TOR_TYPE_ID;
              return (
                <li key={req.requirement_id} className={`req-item req-${req.status.toLowerCase()}`}>
                  <div className="req-main">
                    <strong>{type.name}</strong>
                    {type.is_sensitive && <span className="tag">Sensitive</span>}
                    <StatusBadge status={req.status} />
                  </div>
                  <div className="muted small">
                    {isTor ? 'Offline check — no file upload (FR-2.08)' : `File: ${fileNameFromPath(req.file_path)}`}
                    {req.verified_at && ` • Last action ${formatDate(req.verified_at)} by ${fullName(db.users.find((u) => u.user_id === req.verified_by))}`}
                  </div>
                  {req.remarks && <div className="remarks">Remarks: {req.remarks}</div>}
                  <div className="req-actions">
                    {!isTor && req.file_path && <button type="button" className="btn btn-sm btn-ghost" onClick={() => setPreview(req)}>View</button>}
                    {canVerify(req.requirement_type_id) && req.status === 'Submitted' && (
                      <>
                        <button type="button" className="btn btn-sm btn-success" onClick={() => verify(req)}>Verify</button>
                        <button type="button" className="btn btn-sm btn-danger-outline" onClick={() => setReturning(req)}>Return</button>
                      </>
                    )}
                    {isTor && scope === 'chair' && <button type="button" className="btn btn-sm" onClick={() => setTorFor(req)}>Record TOR result</button>}
                  </div>
                </li>
              );
            })}
          </ul>
        </Modal>
      )}

      {preview && (
        <Modal title="Document preview" onClose={() => setPreview(null)}>
          <div className="doc-preview">
            <p><strong>{typeName(preview.requirement_type_id)}</strong></p>
            <p className="muted">{fileNameFromPath(preview.file_path)}</p>
            <p className="small muted">Mock preview only. In the full system the scanned file is loaded from the server.</p>
          </div>
        </Modal>
      )}

      {returning && (
        <ReturnModal itemLabel={typeName(returning.requirement_type_id)} onCancel={() => setReturning(null)} onConfirm={doReturn} />
      )}

      {torFor && (
        <TorModal
          onCancel={() => setTorFor(null)}
          onSave={(eligible, remarks) => {
            update('studentRequirements', torFor.requirement_id, {
              status: eligible ? 'Verified' : 'Returned', file_path: null, remarks: eligible ? null : remarks,
              verified_by: user.user_id, verified_at: new Date().toISOString(),
            });
            audit(user.user_id, `Recorded TOR eligibility: ${eligible ? 'Eligible' : 'Not eligible'}`, 'StudentRequirements', torFor.requirement_id);
            toast.show('TOR eligibility result recorded.');
            setTorFor(null);
          }}
        />
      )}
    </Card>
  );
}

// FR-2.08: Chairperson records the result of the offline TOR check.
function TorModal({ onCancel, onSave }) {
  const [eligible, setEligible] = useState('yes');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();
    if (eligible === 'no' && remarks.trim().length < 5) {
      setError('Please give the reason the student is not eligible.');
      return;
    }
    onSave(eligible === 'yes', remarks.trim());
  }

  return (
    <Modal
      title="Record TOR eligibility (offline check)"
      onClose={onCancel}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button type="submit" form="tor-form" className="btn">Save result</button>
        </>
      )}
    >
      <form id="tor-form" onSubmit={submit} noValidate>
        <p className="muted small">No TOR file is uploaded. Only the result of your offline check is saved.</p>
        <div className="radio-row">
          <label><input type="radio" name="tor" value="yes" checked={eligible === 'yes'} onChange={() => setEligible('yes')} /> Eligible</label>
          <label><input type="radio" name="tor" value="no" checked={eligible === 'no'} onChange={() => setEligible('no')} /> Not eligible</label>
        </div>
        {eligible === 'no' && (
          <Field label="Reason" required error={error}>
            <textarea rows={3} value={remarks} onChange={(e) => { setRemarks(e.target.value); setError(''); }} />
          </Field>
        )}
      </form>
    </Modal>
  );
}
