import { useState } from 'react';
import { LuCircleCheck, LuCircle, LuLock, LuUpload } from 'react-icons/lu';
import { useAuth, useData, useToast } from '../../context/hooks';
import { HTE_RATING_QUESTIONS } from '../../data/mockData';
import { formatDate } from '../../utils/helpers';
import { Card, Field, StatusBadge } from '../../components/ui';

function Checklist({ items }) {
  return (
    <ul className="check-list">
      {items.map((c) => (
        <li key={c.label} className={c.ok ? 'ok' : ''}>
          {c.ok ? <LuCircleCheck aria-hidden="true" /> : <LuCircle aria-hidden="true" />}
          <span><strong>{c.label}</strong><span className="small muted">{c.detail}</span></span>
        </li>
      ))}
    </ul>
  );
}

// Exit Requirements tab (revised design): self-assessment, certificate of completion,
// and the student's rating of the HTE. The supervisor sees the rating only after the grade is released.
export default function ExitRequirements({ ctx, items }) {
  const { user } = useAuth();
  const { db, insert, update, audit } = useData();
  const toast = useToast();
  const dep = ctx.dep;
  const exit = db.exitRequirements.find((x) => x.deployment_id === dep.deployment_id);
  const rating = db.hteRatings.find((r) => r.deployment_id === dep.deployment_id);
  const evaluation = db.evaluations.find((e) => e.deployment_id === dep.deployment_id);
  const [self, setSelf] = useState({ skills_gained: exit?.skills_gained || '', reflection: exit?.reflection || '' });
  const [answers, setAnswers] = useState({});
  const [recommend, setRecommend] = useState('');
  const [comments, setComments] = useState('');
  const [errors, setErrors] = useState({});

  if (!items.every((c) => c.ok)) {
    return (
      <Card>
        <div className="locked-box">
          <span className="locked-icon"><LuLock aria-hidden="true" /></span>
          <h2>Exit Requirements locked</h2>
          <p className="small muted">Opens when every item below is done. Your DTR and Weekly Journal then lock.</p>
        </div>
        <Checklist items={items} />
      </Card>
    );
  }

  function saveExit(changes, message) {
    if (exit) update('exitRequirements', exit.exit_id, changes);
    else insert('exitRequirements', { deployment_id: dep.deployment_id, skills_gained: '', reflection: '', certificate_path: null, submitted_at: null, ...changes });
    toast.show(message);
  }

  function submitSelf(e) {
    e.preventDefault();
    const errs = {};
    if (self.skills_gained.trim().length < 20) errs.skills = 'Write at least 20 characters.';
    if (self.reflection.trim().length < 20) errs.reflection = 'Write at least 20 characters.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    saveExit({ ...self, submitted_at: new Date().toISOString() }, 'Self-assessment saved.');
    audit(user.user_id, 'Submitted self-assessment', 'ExitRequirements', exit?.exit_id ?? null);
  }

  function uploadCertificate(file) {
    if (!file) return;
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) { toast.show('Only PDF, JPG or PNG files.', 'danger'); return; }
    saveExit({ certificate_path: `uploads/exit/dep${dep.deployment_id}-${file.name}` }, 'Certificate of completion uploaded.');
  }

  function submitRating(e) {
    e.preventDefault();
    if (!recommend) { setErrors({ recommend: 'Choose Yes or No.' }); return; }
    const responses = Object.fromEntries(HTE_RATING_QUESTIONS.map((_, i) => [`q${i + 1}`, Boolean(answers[`q${i + 1}`])]));
    insert('hteRatings', { deployment_id: dep.deployment_id, responses, recommend, comments: comments.trim(), submitted_at: new Date().toISOString() });
    audit(user.user_id, 'Submitted HTE rating', 'HteRatings', null);
    toast.show('Thank you. Your rating was submitted.');
  }

  return (
    <div className="stack">
      <Card title="Completion checklist" actions={<StatusBadge status="Complete" tone="success" />}>
        <Checklist items={items} />
        <p className="small muted">HTE supervisor&apos;s evaluation: {evaluation ? `submitted ${formatDate(evaluation.submitted_at)}` : 'not yet submitted'}.</p>
      </Card>

      <Card title="1. Self-assessment" actions={exit?.submitted_at && <StatusBadge status="Submitted" />}>
        <form onSubmit={submitSelf} noValidate>
          <Field label="Skills you gained" required error={errors.skills}><textarea rows={3} value={self.skills_gained} onChange={(e) => setSelf({ ...self, skills_gained: e.target.value })} /></Field>
          <Field label="How did you do? What would you improve?" required error={errors.reflection}><textarea rows={3} value={self.reflection} onChange={(e) => setSelf({ ...self, reflection: e.target.value })} /></Field>
          <button type="submit" className="btn">{exit?.submitted_at ? 'Update self-assessment' : 'Save self-assessment'}</button>
        </form>
      </Card>

      <Card title="2. Certificate of completion" actions={exit?.certificate_path && <StatusBadge status="Submitted" />}>
        <p className="small muted">Upload the certificate signed by your HTE. {exit?.certificate_path ? `Current file: ${exit.certificate_path.split('/').pop()}` : ''}</p>
        <label className="btn btn-ghost file-btn"><LuUpload aria-hidden="true" /> {exit?.certificate_path ? 'Replace file' : 'Upload certificate'}
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => uploadCertificate(e.target.files[0])} />
        </label>
      </Card>

      <Card title={`3. Rate ${ctx.details?.hte?.company_name ?? 'your HTE'}`} actions={rating && <StatusBadge status="Submitted" />}>
        {rating ? (
          <p className="small muted">Submitted {formatDate(rating.submitted_at)}. Your supervisor sees it only after your grade is released, so it cannot affect your evaluation.</p>
        ) : (
          <form onSubmit={submitRating} noValidate>
            <p className="small muted">Check each statement that is true. Your supervisor sees this only after your grade is released.</p>
            {HTE_RATING_QUESTIONS.map((q, i) => (
              <label key={q} className="check">
                <input type="checkbox" checked={Boolean(answers[`q${i + 1}`])} onChange={(e) => setAnswers({ ...answers, [`q${i + 1}`]: e.target.checked })} />
                <span>{q}</span>
              </label>
            ))}
            <Field label="Would you recommend this HTE to future interns?" required error={errors.recommend}>
              <div className="radio-row">
                {['Yes', 'No'].map((v) => (
                  <label key={v} className="check"><input type="radio" name="recommend" checked={recommend === v} onChange={() => setRecommend(v)} /> {v}</label>
                ))}
              </div>
            </Field>
            <Field label="Comments (optional)"><textarea rows={3} value={comments} onChange={(e) => setComments(e.target.value)} /></Field>
            <button type="submit" className="btn">Submit rating</button>
          </form>
        )}
      </Card>
    </div>
  );
}
