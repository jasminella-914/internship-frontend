import { useState } from 'react';
import { Field, Modal } from './ui';

// DVR-04: returning a requirement, DTR entry or journal REQUIRES remarks.
export default function ReturnModal({ title = 'Return with remarks', itemLabel, onCancel, onConfirm }) {
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();
    if (remarks.trim().length < 5) {
      setError('Remarks are required (at least 5 characters) so the student knows what to fix.');
      return;
    }
    onConfirm(remarks.trim());
  }

  return (
    <Modal
      title={title}
      onClose={onCancel}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button type="submit" form="return-form" className="btn btn-danger">Return</button>
        </>
      )}
    >
      <form id="return-form" onSubmit={submit} noValidate>
        {itemLabel && <p className="muted">Item: <strong>{itemLabel}</strong></p>}
        <Field label="Remarks" required error={error}>
          <textarea rows={4} value={remarks} onChange={(e) => { setRemarks(e.target.value); setError(''); }} placeholder="Explain what is wrong and what must be corrected." />
        </Field>
      </form>
    </Modal>
  );
}
