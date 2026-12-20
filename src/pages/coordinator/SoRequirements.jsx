import { useRef, useState } from 'react';
import { LuSend, LuUpload } from 'react-icons/lu';
import { useAuth, useData, useSimulatedLoad, useToast } from '../../context/hooks';
import { SO_PACKET_ITEMS, SO_ROUTE_STEPS } from '../../data/mockData';
import { TODAY, fileNameFromPath, formatDate } from '../../utils/helpers';
import { currentBatch, packetState, programBatches } from '../../utils/coordinator';
import RouteTracker from '../../components/RouteTracker';
import { Loading, PageHeader, StatusBadge } from '../../components/ui';

const MAX_MB = 10;
const TONE = { Pending: 'neutral', Ready: 'info', Sent: 'navy', Checked: 'success', Returned: 'danger' };
const LABEL = { Pending: 'Missing', Ready: 'Ready', Sent: 'With the Chairperson', Checked: 'Checked', Returned: 'Returned' };

export default function SoRequirements() {
  const ready = useSimulatedLoad();
  const { user } = useAuth();
  const { db, update, audit } = useData();
  const toast = useToast();
  const fileInput = useRef(null);
  const [target, setTarget] = useState(null);
  const batches = programBatches(db, user.program_id);
  const [batchId, setBatchId] = useState(() => currentBatch(db, user.program_id)?.batch_id ?? null);
  if (!ready) return <Loading />;

  const packet = db.soPackets.find((p) => p.batch_id === batchId);
  const state = packetState(db, packet);
  const batch = batches.find((b) => b.batch_id === batchId);

  function pick(item) {
    setTarget(item);
    fileInput.current?.click();
  }

  function onFile(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file || !target) return;
    if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) { toast.show('Upload a PDF, JPG or PNG scan.', 'danger'); return; }
    if (file.size > MAX_MB * 1024 * 1024) { toast.show(`The file is larger than ${MAX_MB} MB.`, 'danger'); return; }
    update('soPacketItems', target.item_id, { status: 'Ready', file_path: `uploads/so/packet${packet.packet_id}-item${target.num}-${file.name}`, uploaded_at: new Date().toISOString(), remarks: target.status === 'Returned' ? target.remarks : null });
    audit(user.user_id, `Uploaded SO packet item: ${target.title}`, 'SoPacketItems', target.item_id);
    toast.show(`Uploaded "${target.title}".`);
    setTarget(null);
  }

  function send() {
    state.items.forEach((i) => update('soPacketItems', i.item_id, { status: i.status === 'Checked' ? 'Checked' : 'Sent' }));
    update('soPackets', packet.packet_id, { sent_at: TODAY, returned_by: null, returned_at: null, return_remarks: null });
    audit(user.user_id, 'Sent the Special Order packet to the Department Chairperson', 'SoPackets', packet.packet_id);
    toast.show('Packet sent to the Department Chairperson. You will be notified if anything is returned.');
  }

  if (!packet || !state) {
    return <PageHeader title="Special Order Requirements" subtitle="No Special Order packet is set up for this batch yet." />;
  }

  const waiting = SO_ROUTE_STEPS.find((s) => !packet[s.key]);
  const done = state.items.filter((i) => ['Ready', 'Sent', 'Checked'].includes(i.status)).length;

  return (
    <div className="stack">
      <PageHeader
        title="Special Order Requirements"
        subtitle={`Scan and upload the batch documents for the Special Order. The packet goes to the Department Chairperson only when all ${state.items.length} items are ready.`}
        actions={state.editable && (
          <button type="button" className="btn" disabled={!state.canSend} onClick={send}>
            <LuSend aria-hidden="true" /> {packet.returned_by ? 'Send Again to Chairperson' : 'Send to Chairperson'}
          </button>
        )}
      />
      <div className="toolbar">
        <select value={batchId ?? ''} onChange={(e) => setBatchId(Number(e.target.value))} aria-label="Batch">
          {batches.map((b) => <option key={b.batch_id} value={b.batch_id}>{b.term}, {b.school_year}</option>)}
        </select>
        <p className="small muted">{state.studentCount} students • Special Order requested by {formatDate(batch?.so_date)} • deployment {formatDate(batch?.start_date)}</p>
      </div>

      <div className="kpi-grid">
        <div className="stat-card"><span className="stat-label">Items ready</span><strong className="stat-value mono">{done}/{state.items.length}</strong><span className="small muted">{state.missing.length ? `${state.missing.length} still missing` : 'Complete'}</span></div>
        <div className="stat-card"><span className="stat-label">Packet</span><strong className="stat-value">{packet.so_at ? 'SO issued' : packet.returned_by ? 'Returned' : packet.sent_at ? 'Routing' : 'Not sent'}</strong><span className="small muted">{packet.so_number || (packet.sent_at ? `Sent ${formatDate(packet.sent_at)}` : 'Upload the missing items')}</span></div>
        <div className="stat-card"><span className="stat-label">Waiting on</span><strong className="stat-value">{waiting ? waiting.office : 'Done'}</strong><span className="small muted">{packet.so_at ? `Issued ${formatDate(packet.so_at)}` : ''}</span></div>
      </div>

      <section className="card">
        <div className="card-head"><h2>Route of the packet</h2></div>
        <RouteTracker packet={packet} />
        {packet.so_at && <p className="small text-success"><strong>{packet.so_number}</strong> issued {formatDate(packet.so_at)}. Every student of the batch with a verified placement can be deployed.</p>}
      </section>

      <section className="card card-flush">
        <div className="card-head padded"><h2>Packet items</h2><span className="small muted">Scanned copies only</span></div>
        <ul className="req-rows">
          {state.items.map((i) => {
            const meta = SO_PACKET_ITEMS.find((m) => m.num === i.num);
            const canUpload = state.editable && i.kind === 'upload' && ['Pending', 'Returned', 'Ready'].includes(i.status);
            return (
              <li key={i.item_id} className={`req-row req-${i.status.toLowerCase()}`}>
                <span className="req-num">{i.num}</span>
                <div className="req-body">
                  <div className="req-title">{i.title}{meta?.copies ? <span className="muted small"> ({meta.copies})</span> : null}</div>
                  <p className="req-meta">{meta?.description}</p>
                  <p className="req-meta">{i.linked ? `From student records: ${i.linked.text}` : i.file_path ? `${fileNameFromPath(i.file_path)} • uploaded ${formatDate(i.uploaded_at)}` : 'Not uploaded'}</p>
                  {i.status === 'Returned' && i.remarks && <div className="remarks"><strong>Returned by {packet.returned_by || 'the Chairperson'}:</strong> {i.remarks}</div>}
                </div>
                <div className="req-side">
                  <StatusBadge status={LABEL[i.status] || i.status} tone={TONE[i.status]} />
                  {canUpload && (
                    <button type="button" className={`btn btn-sm ${i.status === 'Ready' ? 'btn-ghost' : ''}`} onClick={() => pick(i)}>
                      <LuUpload aria-hidden="true" /> {i.status === 'Ready' ? 'Replace' : i.status === 'Returned' ? 'Upload again' : 'Upload'}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <input ref={fileInput} type="file" accept=".pdf,.jpg,.jpeg,.png" hidden onChange={onFile} />
      <p className="small muted">Items 4, 5, 7 and 8 are filled from the students&apos; verified requirements and the executed MOAs. The signed originals still go to the Chancellor&apos;s Office on paper with the Special Order request.</p>
    </div>
  );
}
