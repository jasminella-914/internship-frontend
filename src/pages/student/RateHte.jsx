import { useState } from 'react';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { studentDeployment } from '../../utils/selectors';
import { HTE_RATING_QUESTIONS } from '../../data/mockData';
import { Card, EmptyState, Field, Loading, PageHeader } from '../../components/ui';

// FR-4.03: checkbox-style rating of the HTE, saved as JSON (HteRatings.responses).
export default function RateHte() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, insert } = useData();
  const toast = useToast();
  const [answers, setAnswers] = useState({});
  const [comments, setComments] = useState('');
  if (!ready) return <Loading />;

  const dep = studentDeployment(db, user.user_id);
  const existing = dep && db.hteRatings.find((r) => r.deployment_id === dep.deployment_id);
  const hte = dep && db.htes.find((h) => h.hte_id === dep.hte_id);

  if (!dep || !['Ongoing', 'Completed'].includes(dep.status)) {
    return (<><PageHeader title="Rate your HTE" /><Card><EmptyState message="You can rate your HTE once your internship is ongoing." /></Card></>);
  }
  if (existing) {
    return (<><PageHeader title="Rate your HTE" /><Card><EmptyState message={`Thank you. Your rating of ${hte.company_name} was submitted.`} /></Card></>);
  }

  function submit(e) {
    e.preventDefault();
    const responses = Object.fromEntries(HTE_RATING_QUESTIONS.map((_, i) => [`q${i + 1}`, Boolean(answers[`q${i + 1}`])]));
    if (!window.confirm('Submit your rating? You cannot change it afterwards.')) return;
    insert('hteRatings', { deployment_id: dep.deployment_id, responses, comments: comments.trim(), submitted_at: new Date().toISOString() });
    toast.show('HTE rating submitted.');
  }

  return (
    <>
      <PageHeader title="Rate your HTE" subtitle={hte.company_name} />
      <Card>
        <form onSubmit={submit}>
          <p className="muted small">Check every statement that is true for your internship.</p>
          {HTE_RATING_QUESTIONS.map((q, i) => (
            <label key={q} className="check">
              <input type="checkbox" checked={Boolean(answers[`q${i + 1}`])} onChange={(e) => setAnswers({ ...answers, [`q${i + 1}`]: e.target.checked })} />
              {q}
            </label>
          ))}
          <Field label="Comments (optional)">
            <textarea rows={3} value={comments} onChange={(e) => setComments(e.target.value)} />
          </Field>
          <button type="submit" className="btn">Submit rating</button>
        </form>
      </Card>
    </>
  );
}
