import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LuDownload, LuFileText, LuFolderArchive, LuLock, LuUpload } from 'react-icons/lu';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { TOR_TYPE_ID } from '../../data/mockData';
import { TEMPLATES, fillTemplate } from '../../data/templates';
import { fileNameFromPath, formatDate, fullName } from '../../utils/helpers';
import { isPastDue, phase3Unlocked, requirementsOf } from '../../utils/phase';
import { studentContext } from '../../utils/student';
import { Card, EmptyState, Field, Loading, Modal, PageHeader, StatusBadge } from '../../components/ui';
import PhaseStepper from '../../components/student/PhaseStepper';

const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_MB = 5;

// Upload or replace one requirement (FR-2.06, FR-2.07).
function UploadModal({ req, onClose, onSave }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');

  function pick(f) {
    if (!f) return;
    if (!ALLOWED.includes(f.type)) return setError('Only PDF, JPG, or PNG files are allowed.');
    if (f.size > MAX_MB * 1024 * 1024) return setError(`File is too large. Maximum is ${MAX_MB} MB.`);
    setError('');
    setFile(f);
  }

  return (
    <Modal
      title={`${req.file_path ? 'Replace' : 'Upload'}: ${req.type.name}`}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="button" className="btn" disabled={!file} onClick={() => onSave(file)}>Upload</button>
        </>
      )}
    >
      {req.status === 'Returned' && req.remarks && <div className="remarks"><strong>Returned:</strong> {req.remarks}</div>}
      <label className="drop-zone">
        <LuUpload size={22} aria-hidden="true" />
        <strong>{file ? file.name : 'Choose a scanned copy'}</strong>
        <span className="small muted">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : `PDF, JPG or PNG, up to ${MAX_MB} MB`}</span>
        <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => pick(e.target.files[0])} />
      </label>
      {error && <p className="field-error">{error}</p>}
      <p className="small muted">
        Checked by the {req.type.verifier}.{req.type.is_sensitive ? ' This document is sensitive: only you and the authorized offices can open it.' : ''}
      </p>
    </Modal>
  );
}

// Fill in, edit and download a requirement's template as a Word (.doc) file.
function TemplateModal({ req, ctx, onClose }) {
  const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const [text, setText] = useState(() => fillTemplate(TEMPLATES[req.requirement_type_id], {
    STUDENT_NAME: fullName(ctx.user), PROGRAM: ctx.program?.program_name ?? '', HOURS: String(ctx.requiredHours), DATE: today,
  }));

  function download() {
    // A .doc file that holds plain text opens in Word, where it can be edited and printed.
    const blob = new Blob([text], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${req.type.name.replace(/[^a-z0-9]+/gi, '_')}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Modal
      wide
      title={`Template: ${req.type.name}`}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
          <button type="button" className="btn" onClick={download}><LuDownload aria-hidden="true" /> Download (.doc)</button>
        </>
      )}
    >
      <p className="small muted">Your name, program and today&apos;s date are filled in. Edit the text if needed, download it, print and sign it, then upload the signed copy{req.type.name.includes('Notarized') ? ' after it is notarized' : ''}.</p>
      <Field label="Template text">
        <textarea className="template-text" rows={14} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
    </Modal>
  );
}

// Requirements (revised design): Phase 1 (8 pre-OJT) and Phase 3 (4 post-acceptance).
export default function StudentRequirements() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, update, audit } = useData();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [needsActionOnly, setNeedsActionOnly] = useState(false);
  const [uploading, setUploading] = useState(null);
  const [template, setTemplate] = useState(null);
  if (!ready) return <Loading />;

  const ctx = studentContext(db, user.user_id);
  const unlocked = phase3Unlocked(db, user.user_id);
  const phase = params.get('phase') === '3' && unlocked ? 3 : 1;
  const due = phase === 3 ? ctx.batch?.phase3_due : ctx.batch?.phase1_due;
  const counts = phase === 3 ? ctx.p3 : ctx.p1;

  const all = requirementsOf(db, user.user_id);
  const tor = all.find((r) => r.requirement_type_id === TOR_TYPE_ID);
  const rows = all
    .filter((r) => r.type.phase === phase && r.requirement_type_id !== TOR_TYPE_ID)
    .filter((r) => !needsActionOnly || ['Pending', 'Returned'].includes(r.status));

  function save(req, file) {
    update('studentRequirements', req.requirement_id, {
      file_path: `uploads/student${user.user_id}/${file.name}`, status: 'Submitted', submitted_at: new Date().toISOString(),
    });
    audit(user.user_id, `Uploaded requirement: ${req.type.name}`, 'StudentRequirements', req.requirement_id);
    toast.show(`${req.type.name} uploaded. Waiting for the ${req.type.verifier}.`);
    setUploading(null);
  }

  if (!all.length) {
    return (
      <>
        <PageHeader title="OJT Requirements" />
        <Card><EmptyState message="Your checklist opens after the Coordinator records your orientation attendance." /></Card>
      </>
    );
  }

  return (
    <div className="stack">
      <PhaseStepper ctx={ctx} viewing={phase} />
      <PageHeader
        title="OJT Requirements"
        subtitle="Phase 1: upload your 8 pre-OJT requirements. Phase 2: choose your HTEs (no uploads). Phase 3: upload 4 post-acceptance requirements."
      />

      <div className="phase-tabs" role="tablist">
        {[1, 3].map((p) => {
          const c = p === 3 ? ctx.p3 : ctx.p1;
          const locked = p === 3 && !unlocked;
          return (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={phase === p}
              disabled={locked}
              className={`phase-tab ${phase === p ? 'active' : ''}`}
              onClick={() => setParams(p === 3 ? { phase: '3' } : {})}
            >
              <span className="phase-tab-title">{locked && <LuLock aria-hidden="true" />} Phase {p}: {p === 1 ? 'Pre-OJT' : 'Post-Acceptance'}</span>
              <span className="phase-tab-count mono">{locked ? 'Opens after acceptance' : `${c.verified}/${c.total} verified`}</span>
            </button>
          );
        })}
      </div>

      <Card>
        <div className="banner-row">
          <div>
            <strong>{counts.complete ? `Phase ${phase} is verified` : `Due ${formatDate(due)}, 11:59 PM`}</strong>
            <p className="muted small">
              {phase === 1
                ? 'Requirements 1–4 are checked by your Coordinator, 5–8 by the OVCSAS. Past-due items can still be uploaded.'
                : `After ${ctx.details?.hte?.company_name ?? 'your HTE'} accepted you. Your Coordinator checks these, then adds them to the Special Order packet.`}
            </p>
          </div>
          <div className="mini-counts">
            <span><b className="mono">{counts.verified}</b> verified</span>
            <span><b className="mono">{counts.submitted}</b> submitted</span>
            <span><b className="mono">{counts.returned}</b> returned</span>
            <span><b className="mono">{counts.pending}</b> to upload</span>
          </div>
        </div>
        {phase === 1 && tor && (
          <p className="small muted">
            Transcript of Records check (by your Chairperson, no upload): <StatusBadge status={tor.status === 'Verified' ? 'Eligible' : 'Pending'} tone={tor.status === 'Verified' ? 'success' : 'warning'} />
          </p>
        )}
        {phase === 1 && ctx.student.completion_note_at && (
          <p className="small"><StatusBadge status="Completion of Requirements Note issued" tone="success" /> {formatDate(ctx.student.completion_note_at)}</p>
        )}
      </Card>

      {phase === 1 && ctx.p1.complete && (
        <div className="alert alert-warning" role="note">
          <LuFolderArchive aria-hidden="true" />
          <div>
            <strong>Keep your hard copies in an envelope.</strong> Put the original signed and notarized copies in a long brown envelope
            labeled with your full name, student ID, program and HTE, for submission to your Coordinator.
          </div>
        </div>
      )}

      <div className="toolbar">
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={!needsActionOnly} className={needsActionOnly ? '' : 'active'} onClick={() => setNeedsActionOnly(false)}>All items</button>
          <button type="button" role="tab" aria-selected={needsActionOnly} className={needsActionOnly ? 'active' : ''} onClick={() => setNeedsActionOnly(true)}>Needs action</button>
        </div>
      </div>

      {rows.length === 0 ? <Card><EmptyState message="Nothing needs your action in this phase." /></Card> : (
        <ul className="req-rows">
          {rows.map((req) => {
            const pastDue = isPastDue(due, req.status);
            const canUpload = req.status !== 'Verified';
            return (
              <li key={req.requirement_id} className={`req-row req-${req.status.toLowerCase()} ${pastDue ? 'past-due' : ''}`}>
                <span className="req-num">{req.type.num}</span>
                <div className="req-body">
                  <div className="req-title">
                    <strong>{req.type.name}</strong>
                    {req.type.is_sensitive && <span className="tag">Sensitive</span>}
                    {!req.type.is_required && <span className="tag">If any</span>}
                  </div>
                  <p className="req-meta">
                    {req.type.source} • Checked by the {req.type.verifier}
                    {req.file_path && <> • <LuFileText aria-hidden="true" /> {fileNameFromPath(req.file_path)}</>}
                    {req.status === 'Verified' && req.verified_at && ` • Verified ${formatDate(req.verified_at)}`}
                  </p>
                  {req.status === 'Returned' && req.remarks && <div className="remarks"><strong>Returned:</strong> {req.remarks}</div>}
                  {(req.type.has_template || canUpload) && (
                    <div className="req-actions">
                      {req.type.has_template && (
                        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setTemplate(req)}><LuFileText aria-hidden="true" /> Template</button>
                      )}
                      {canUpload && (
                        <button type="button" className="btn btn-sm" onClick={() => setUploading(req)}>
                          <LuUpload aria-hidden="true" /> {req.file_path ? 'Replace file' : 'Upload'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="req-side">
                  <StatusBadge status={pastDue ? 'Past due' : req.status} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {!unlocked && <p className="muted small">Requirements 9–12 (post-acceptance) open after your HTE accepts you.</p>}

      {uploading && <UploadModal req={uploading} onClose={() => setUploading(null)} onSave={(file) => save(uploading, file)} />}
      {template && <TemplateModal req={template} ctx={ctx} onClose={() => setTemplate(null)} />}
    </div>
  );
}
