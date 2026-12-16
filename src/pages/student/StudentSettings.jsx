import { useState } from 'react';
import { useAuth, useData, useToast } from '../../context/hooks';
import { fullName } from '../../utils/helpers';
import { Card, Field, PageHeader } from '../../components/ui';

// Student profile (Students table) — contact number is the only editable field.
export default function StudentSettings() {
  const { user } = useAuth();
  const { db, update } = useData();
  const toast = useToast();
  const student = db.students.find((s) => s.student_id === user.user_id);
  const program = db.programs.find((p) => p.program_id === student.program_id);
  const [contact, setContact] = useState(student.contact_no || '');
  const [error, setError] = useState('');

  function save(e) {
    e.preventDefault();
    if (!/^09\d{9}$/.test(contact)) { setError('Use the 11-digit mobile format, e.g. 09171234567.'); return; }
    update('students', student.student_id, { contact_no: contact });
    toast.show('Contact number updated.');
  }

  return (
    <>
      <PageHeader title="Settings" />
      <Card title="My profile">
        <dl className="details">
          <dt>Name</dt><dd>{fullName(user)}</dd>
          <dt>Student No.</dt><dd>{student.student_no}</dd>
          <dt>Program</dt><dd>{program.program_name}</dd>
          <dt>Sex</dt><dd>{student.sex}</dd>
          <dt>Email</dt><dd>{user.email}</dd>
        </dl>
        <form onSubmit={save} noValidate>
          <Field label="Contact number" error={error}>
            <input inputMode="numeric" value={contact} onChange={(e) => { setContact(e.target.value); setError(''); }} />
          </Field>
          <button type="submit" className="btn">Save</button>
        </form>
      </Card>
      <Card title="Data Privacy Notice">
        <p className="small">Your personal data and documents are processed under the Data Privacy Act of 2012 (RA 10173). Sensitive documents (medical certificate, parental consent, insurance) are visible only to you and authorized university offices — never to HTE supervisors or other students.</p>
      </Card>
    </>
  );
}
