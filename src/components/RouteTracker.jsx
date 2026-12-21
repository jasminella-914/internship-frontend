import { SO_ROUTE_STEPS } from '../data/mockData';
import { formatDate } from '../utils/helpers';

// Where the Special Order packet is: one step per office (shared by every role).
// packet: a row of db.soPackets.
export default function RouteTracker({ packet }) {
  if (!packet) return null;
  const waitingIndex = SO_ROUTE_STEPS.findIndex((s) => !packet[s.key]);
  return (
    <ol className="route">
      {SO_ROUTE_STEPS.map((s, i) => {
        const done = Boolean(packet[s.key]);
        const now = i === waitingIndex && !packet.returned_by;
        return (
          <li key={s.key} className={`route-step ${done ? 'done' : ''} ${now ? 'now' : ''}`}>
            <span className="route-dot">{done ? '✓' : i + 1}</span>
            <span className="route-body">
              <strong>{s.office}</strong>
              <span>{done ? `${s.done} • ${formatDate(packet[s.key])}` : now ? 'Waiting for this office' : 'Not yet'}</span>
            </span>
          </li>
        );
      })}
      {packet.returned_by && (
        <li className="route-step returned">
          <span className="route-dot">!</span>
          <span className="route-body">
            <strong>Returned by {packet.returned_by}</strong>
            <span>{packet.return_remarks}</span>
          </span>
        </li>
      )}
    </ol>
  );
}
