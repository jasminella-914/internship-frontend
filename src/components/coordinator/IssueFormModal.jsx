import { useState } from 'react';
import { useAuth, useData, useToast } from '../../context/hooks';
import { CURRENT_SCHOOL_YEAR } from '../../data/mockData';
import { Field, Modal } from '../ui';

const SOURCES = ['Site visit', 'Journal', 'Phone call or message', 'HTE Supervisor', 'Student', 'Coordinator'];

// Log an issue found during monitoring (it goes into the SIP Form 03 draft).
// students: [{ id, name, dep }] the Coordinator can pick from.
export default function IssueFormModal({ students, initial = {}, onClose }) {
  const { user } = useAuth();
  const { insert, audit } = useData();
  const toast = useToast();
  const [form, setForm] = useState({
    student_id: initial.student_id ? String(initial.student_id) : '',
    source: initial.source || 'Site visit',
    description: initial.description || '',
    solution: '',
    recommendation: '',
  });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    if (form.description.trim().length < 10) { setError('Describe the issue (at least 10 characters).'); return; }
    const picked = students.find((s) => String(s.id) === form.student_id);
    insert('issueLogs', {
      school_year: picked?.dep?.school_year || CURRENT_SCHOOL_YEAR,
      program_id: user.program_id,
      source: form.source,
      deployment_id: picked?.dep?.deployment_id ?? null,
      student_id: picked ? picked.id : null,
      description: form.description.trim(),
      solution: form.solution.trim() || null,
      recommendation: form.recommendation.trim() || null,
      logged_by: user.user_id,
      logged_at: new Date().toISOString(),
    });
    audit(user.user_id, 'Logged monitoring issue', 'IssueLogs', null);
    toast.show('Issue logged. It will appear in the SIP Form 03 draft.');
    onClose();
  }

  return (
    <Modal
      title="Log an Issue"
      onClose={onClose}
      footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="submit" form="issue-form" className="btn">Save Issue</button></>}
    >
      <form id="issue-form" onSubmit={submit} noValidate className="stack">
        <div className="form-grid">
          <Field label="Student (optional)">
            <select value={form.student_id} onChange={set('student_id')}>
              <option value="">— Whole batch / not one student —</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Source" required>
            <select value={form.source} onChange={set('source')}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select>
          </Field>
        </div>
        <Field label="What happened" required error={error}>
          <textarea rows={3} value={form.description} onChange={(e) => { set('description')(e); setError(''); }} placeholder="e.g., The intern was given tasks unrelated to the program in week 2." />
        </Field>
        <Field label="Action taken"><textarea rows={2} value={form.solution} onChange={set('solution')} /></Field>
        <Field label="Recommendation"><textarea rows={2} value={form.recommendation} onChange={set('recommendation')} /></Field>
      </form>
    </Modal>
  );
}
