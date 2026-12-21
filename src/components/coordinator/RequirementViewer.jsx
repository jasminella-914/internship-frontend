import { useEffect, useRef, useState } from 'react';
import { LuDownload, LuLock, LuPrinter } from 'react-icons/lu';
import { useAuth, useData, useToast } from '../../context/hooks';
import { fileNameFromPath, formatDate } from '../../utils/helpers';
import { isPastDue, requirementDue } from '../../utils/phase';
import { coordinatorVerifies } from '../../utils/coordinator';
import ReturnModal from '../ReturnModal';
import { Modal, StatusBadge } from '../ui';

const STATUS_LABEL = { Pending: 'Not uploaded' };

// A sample "scan" so the panel can see what the Coordinator checks.
// Real files are never stored in this demo (sample data only).
function Preview({ advisee, req }) {
  const hte = advisee.details?.hte?.company_name || 'the HTE';
  const who = <><strong>{advisee.name}</strong> ({advisee.student.student_no}), {advisee.program?.program_name}</>;
  const lines = {
    1: <p>Application of {who} to the Student Internship Program, with the signed agreement to follow the SIP rules.</p>,
    2: <div className="scan-photo">2×2 photo<br />white background</div>,
    3: <p>Résumé and application letter of {who}.</p>,
    4: <p>This certifies that {who} is of good moral character and has no pending disciplinary case.</p>,
    5: <p>This certifies that {who} was examined at the school infirmary and is fit for the internship.</p>,
    6: <p>I, the parent or guardian of {who}, allow my child to take part in the Student Internship Program. Notarized.</p>,
    7: <p>This certifies that {who} has completed the required subjects and is eligible for the internship. Notarized.</p>,
    8: <p>Insured: {who}. Coverage: the internship period, including travel to and from the HTE.</p>,
    9: <p>This confirms that {who} is accepted as a student intern at <strong>{hte}</strong>.</p>,
    10: <p>Internship contract between {who}, MSU at Naawan and <strong>{hte}</strong>. Signed and notarized.</p>,
    11: <p>Documents asked for by {hte} for {who}.</p>,
    12: <p>{who} is enrolled in the On-the-Job Training course this term.</p>,
  };
  return (
    <div className="scan-paper">
      <span className="scan-tag">Scanned copy • sample preview</span>
      <p className="scan-title">{req.type.name}</p>
      {lines[req.type.num] || <p>{who}</p>}
    </div>
  );
}

// View one uploaded requirement; verify it or return it with remarks.
export default function RequirementViewer({ advisee, req, onClose }) {
  const { user } = useAuth();
  const { db, update, audit } = useData();
  const toast = useToast();
  const [returning, setReturning] = useState(false);
  const logged = useRef(false);
  const due = requirementDue(db, advisee.student.student_id, req.type);
  const late = due && req.submitted_at && req.submitted_at.slice(0, 10) > due;
  const canAct = req.status === 'Submitted' && coordinatorVerifies(req.type);

  // Opening a sensitive file is recorded in the audit log.
  useEffect(() => {
    if (req.type.is_sensitive && !logged.current) {
      logged.current = true;
      audit(user.user_id, `Viewed sensitive requirement: ${req.type.name}`, 'StudentRequirements', req.requirement_id);
    }
  }, [audit, req, user.user_id]);

  function verify() {
    update('studentRequirements', req.requirement_id, { status: 'Verified', remarks: null, verified_by: user.user_id, verified_at: new Date().toISOString() });
    audit(user.user_id, 'Verified requirement', 'StudentRequirements', req.requirement_id);
    toast.show(`Verified "${req.type.name}" for ${advisee.name}.`);
    onClose();
  }

  function sendBack(remarks) {
    update('studentRequirements', req.requirement_id, { status: 'Returned', remarks, verified_by: user.user_id, verified_at: new Date().toISOString() });
    audit(user.user_id, 'Returned requirement', 'StudentRequirements', req.requirement_id);
    toast.show(`Returned "${req.type.name}" to ${advisee.name} with your remarks.`);
    onClose();
  }

  if (returning) {
    return <ReturnModal title="Return document" itemLabel={`${advisee.name} • ${req.type.name}`} onCancel={() => setReturning(false)} onConfirm={sendBack} />;
  }

  return (
    <Modal title={`${req.type.num}. ${req.type.name}`} onClose={onClose} wide>
      <div className="viewer">
        <div className="viewer-doc"><Preview advisee={advisee} req={req} /></div>
        <div className="viewer-side stack">
          <p className="small muted">{advisee.name} • {advisee.student.student_no}<br />{fileNameFromPath(req.file_path) || 'No file'}</p>
          <p className="small">
            <StatusBadge status={STATUS_LABEL[req.status] || req.status} tone={req.status === 'Submitted' ? 'warning' : undefined} />
            {late && <> <StatusBadge status="Submitted late" tone="warning" /></>}
            {isPastDue(due, req.status) && <> <StatusBadge status="Past due" /></>}
          </p>
          <dl className="kv small">
            <div><dt>Due</dt><dd>{formatDate(due)}</dd></div>
            <div><dt>Uploaded</dt><dd>{formatDate(req.submitted_at)}</dd></div>
            <div><dt>Verified by</dt><dd>{req.type.verifier}</dd></div>
          </dl>
          {req.status === 'Returned' && req.remarks && <div className="remarks"><strong>Returned:</strong> {req.remarks}</div>}
          {canAct && (
            <div className="stack">
              <button type="button" className="btn btn-success" onClick={verify}>Verify</button>
              <button type="button" className="btn btn-danger-outline" onClick={() => setReturning(true)}>Return to Student</button>
            </div>
          )}
          {req.status === 'Submitted' && !canAct && <p className="small muted">The {req.type.verifier} verifies this document.</p>}
          <div className="row-actions">
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => toast.show('Demo: this would download the scanned file.')}><LuDownload aria-hidden="true" /> Download</button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => toast.show('Demo: this would open the print dialog.')}><LuPrinter aria-hidden="true" /> Print</button>
          </div>
          {req.type.is_sensitive && <p className="small muted"><LuLock aria-hidden="true" /> Sensitive file. Opening it is recorded in the audit log.</p>}
        </div>
      </div>
    </Modal>
  );
}
