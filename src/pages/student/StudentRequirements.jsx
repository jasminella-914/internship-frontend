import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { phase3Unlocked, requirementsOf } from '../../utils/phase';
import { fileNameFromPath, formatDate } from '../../utils/helpers';
import { TOR_TYPE_ID } from '../../data/mockData';
import { Card, EmptyState, Loading, PageHeader, StatusBadge } from '../../components/ui';

const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_MB = 5;

// FR-2.06 checklist + upload, FR-2.07 returned-item re-upload, UI-02.
export default function StudentRequirements() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, update } = useData();
  const toast = useToast();
  const [errors, setErrors] = useState({});
  if (!ready) return <Loading />;

  // Requirements belong to the student from orientation (revised design).
  // Phase 3 items appear once the HTE has accepted the student.
  const unlocked = phase3Unlocked(db, user.user_id);
  const reqs = requirementsOf(db, user.user_id).filter((r) => r.type.phase === 1 || unlocked);

  function handleFile(req, file) {
    if (!file) return;
    let error = '';
    if (!ALLOWED.includes(file.type)) error = 'Only PDF, JPG, or PNG files are allowed.';
    else if (file.size > MAX_MB * 1024 * 1024) error = `File is too large. Maximum is ${MAX_MB} MB.`;
    setErrors((e) => ({ ...e, [req.requirement_id]: error }));
    if (error) return;
    // Mock upload: we only save the file name. The real API uses multipart/form-data (CI-02).
    update('studentRequirements', req.requirement_id, { file_path: `uploads/student${user.user_id}/${file.name}`, status: 'Submitted', submitted_at: new Date().toISOString() });
    toast.show('File uploaded. Waiting for verification.');
  }

  return (
    <>
      <PageHeader title="Pre-Internship Requirements" subtitle="Upload a scanned copy of each requirement. You can replace a file until it is verified; returned items must be uploaded again." />
      {reqs.length === 0 ? (
        <Card>
          <EmptyState message="Your checklist appears after the coordinator records your orientation attendance." />
          <Link className="btn" to="/student/htes">Browse HTEs</Link>
        </Card>
      ) : (
        <Card title="Requirement Checklist">
          <ul className="req-list">
            {reqs.map((req) => {
              const type = db.requirementTypes.find((t) => t.requirement_type_id === req.requirement_type_id);
              const isTor = req.requirement_type_id === TOR_TYPE_ID;
              const canUpload = !isTor && ['Pending', 'Returned', 'Submitted'].includes(req.status);
              return (
                <li key={req.requirement_id} className={`req-item req-${req.status.toLowerCase()}`}>
                  <div className="req-main">
                    <strong>{type.name}</strong>
                    {type.is_sensitive && <span className="tag">Sensitive</span>}
                    <StatusBadge status={req.status} />
                  </div>
                  <div className="muted small">
                    {isTor ? 'Checked offline by your Department Chairperson. No upload needed.' : `File: ${fileNameFromPath(req.file_path)}`}
                    {req.status === 'Verified' && req.verified_at && ` • Verified ${formatDate(req.verified_at)}`}
                  </div>
                  {req.remarks && <div className="remarks">{req.status === 'Returned' ? 'Returned: ' : 'Previous remarks: '}{req.remarks}</div>}
                  {canUpload && (
                    <div className="req-actions">
                      <label className="btn btn-sm btn-ghost file-btn">
                        {req.status === 'Pending' ? 'Upload file' : 'Replace file'}
                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleFile(req, e.target.files[0])} />
                      </label>
                    </div>
                  )}
                  {errors[req.requirement_id] && <span className="field-error">{errors[req.requirement_id]}</span>}
                </li>
              );
            })}
          </ul>
          {!unlocked && <p className="muted small">Requirements 9–12 (post-acceptance) appear after your HTE accepts you.</p>}
        </Card>
      )}
    </>
  );
}
