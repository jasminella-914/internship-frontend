import { useState } from 'react';
import { LuCamera } from 'react-icons/lu';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { scopedDeployments } from '../../utils/selectors';
import { formatDate, fullName } from '../../utils/helpers';
import { Card, EmptyState, Loading, Modal, PageHeader } from '../../components/ui';
import ReturnModal from '../../components/ReturnModal';

// FR-3.03 approve/return DTRs and journals of ASSIGNED interns only. UI-04.
// initialTab: 'dtr' (Time Records menu) or 'journal' (Weekly Reports menu).
export default function ReviewQueue({ initialTab = 'dtr' }) {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, update } = useData();
  const toast = useToast();
  const [tab, setTab] = useState(initialTab);
  const [returning, setReturning] = useState(null); // { table, id, label }
  const [photo, setPhoto] = useState(null);
  if (!ready) return <Loading />;

  const mine = scopedDeployments(db, user);
  const byDep = Object.fromEntries(mine.map((d) => [d.deployment.deployment_id, d]));
  const dtrs = db.dtrEntries.filter((e) => byDep[e.deployment_id] && e.status === 'Pending');
  const journals = db.journals.filter((j) => byDep[j.deployment_id] && j.status === 'Submitted');

  function approve(table, id) {
    update(table, id, { status: 'Approved', reviewed_by: user.user_id, reviewed_at: new Date().toISOString() });
    toast.show(table === 'dtrEntries' ? 'DTR approved. Hours added to the intern total.' : 'Journal approved.');
  }

  function doReturn(remarks) {
    const pk = returning.table === 'dtrEntries' ? 'DTR' : 'Journal';
    update(returning.table, returning.id, { status: 'Returned', remarks, reviewed_by: user.user_id, reviewed_at: new Date().toISOString() });
    toast.show(`${pk} returned to the intern with remarks.`, 'warning');
    setReturning(null);
  }

  return (
    <>
      <PageHeader title="Pending Reviews" subtitle="Approve or return your interns' submissions." />
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'dtr'} className={tab === 'dtr' ? 'active' : ''} onClick={() => setTab('dtr')}>DTR entries ({dtrs.length})</button>
        <button type="button" role="tab" aria-selected={tab === 'journal'} className={tab === 'journal' ? 'active' : ''} onClick={() => setTab('journal')}>Weekly journals ({journals.length})</button>
      </div>

      {tab === 'dtr' && (
        <Card>
          {dtrs.length === 0 ? <EmptyState message="No DTR entries waiting for review." /> : (
            <ul className="req-list">
              {dtrs.map((e) => (
                <li key={e.dtr_id} className="req-item">
                  <div className="req-main"><strong>{fullName(byDep[e.deployment_id].user)}</strong><span className="muted small">{formatDate(e.entry_date)}</span></div>
                  <div className="small">{e.time_in} – {e.time_out} • <strong>{e.hours_logged} h</strong></div>
                  {e.remarks && <div className="remarks">Previous remarks: {e.remarks}</div>}
                  <div className="req-actions">
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => setPhoto(e)}><LuCamera aria-hidden="true" /> Photo</button>
                    <button type="button" className="btn btn-sm btn-success" onClick={() => approve('dtrEntries', e.dtr_id)}>Approve</button>
                    <button type="button" className="btn btn-sm btn-danger-outline" onClick={() => setReturning({ table: 'dtrEntries', id: e.dtr_id, label: `DTR ${formatDate(e.entry_date)}` })}>Return</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {tab === 'journal' && (
        <Card>
          {journals.length === 0 ? <EmptyState message="No journals waiting for review." /> : (
            <ul className="req-list">
              {journals.map((j) => (
                <li key={j.journal_id} className="req-item">
                  <div className="req-main"><strong>{fullName(byDep[j.deployment_id].user)}</strong><span className="muted small">Week {j.week_number}</span></div>
                  <p className="small"><strong>Activities:</strong> {j.activities}</p>
                  {j.learning_outcomes && <p className="small"><strong>Learning:</strong> {j.learning_outcomes}</p>}
                  {j.challenges && <p className="small"><strong>Challenges:</strong> {j.challenges}</p>}
                  <div className="req-actions">
                    <button type="button" className="btn btn-sm btn-success" onClick={() => approve('journals', j.journal_id)}>Approve</button>
                    <button type="button" className="btn btn-sm btn-danger-outline" onClick={() => setReturning({ table: 'journals', id: j.journal_id, label: `Week ${j.week_number} journal` })}>Return</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {photo && (
        <Modal title="Attendance photo" onClose={() => setPhoto(null)}>
          {photo.photo_preview
            ? <img className="photo-preview" src={photo.photo_preview} alt="Attendance" />
            : <div className="doc-preview"><LuCamera size={40} aria-hidden="true" /><p className="small muted">{photo.photo_path.split('/').pop()} (mock — the real photo is loaded from the server)</p></div>}
        </Modal>
      )}
      {returning && <ReturnModal itemLabel={returning.label} onCancel={() => setReturning(null)} onConfirm={doReturn} />}
    </>
  );
}
