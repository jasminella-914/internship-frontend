// Small DTR helpers shared by the student and supervisor screens.
import { DTR_CORRECTION_DAYS } from '../data/mockData';

export function localDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function hhmm(d) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// "17:05" -> "5:05 PM"
export function to12h(value) {
  if (!value) return '—';
  const [h, m] = value.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

// Last moment to correct a returned record: DTR_CORRECTION_DAYS days after it was returned.
export function correctionDeadline(entry) {
  if (!entry.reviewed_at) return null;
  const d = new Date(entry.reviewed_at);
  d.setDate(d.getDate() + DTR_CORRECTION_DAYS);
  return d;
}
