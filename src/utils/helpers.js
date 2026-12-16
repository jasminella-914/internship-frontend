// Small pure helper functions. Keeping logic here (not inside components)
// makes it easy to explain and to unit test later.

// Computed once when the module loads (not during render).
const now = new Date();
export const TODAY = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

export function fullName(user) {
  return user ? `${user.first_name} ${user.last_name}` : '—';
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return d.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const ms = new Date(`${dateStr}T00:00:00`).getTime() - new Date(`${TODAY}T00:00:00`).getTime();
  return Math.round(ms / 86400000);
}

// DVR-03: time_out must be later than time_in and hours must be > 0.
// Assumption: a 1-hour unpaid lunch break is deducted when the span is
// 5 hours or more. Confirm this rule with your coordinator.
export function computeHours(timeIn, timeOut) {
  if (!timeIn || !timeOut) return 0;
  const [h1, m1] = timeIn.split(':').map(Number);
  const [h2, m2] = timeOut.split(':').map(Number);
  let hours = (h2 * 60 + m2 - (h1 * 60 + m1)) / 60;
  if (hours <= 0) return 0;
  if (hours >= 5) hours -= 1;
  return Math.round(hours * 100) / 100;
}

// FR-2.05 / DVR-06: flag a deployment whose MOA is missing, not Executed,
// or already expired. Also warn when the MOA expires within 60 days.
export function moaCompliance(moa) {
  if (!moa) return { flagged: true, tone: 'danger', label: 'No MOA on record' };
  if (moa.status !== 'Executed') return { flagged: true, tone: 'danger', label: `MOA ${moa.status}` };
  const days = daysUntil(moa.expiration_date);
  if (days !== null && days < 0) return { flagged: true, tone: 'danger', label: 'MOA expired' };
  if (days !== null && days <= 60) return { flagged: false, tone: 'warning', label: `MOA expires in ${days} day(s)` };
  return { flagged: false, tone: 'success', label: 'MOA executed' };
}

// FR-3.05: only APPROVED entries count toward rendered hours.
export function approvedHours(dtrEntries, deploymentId) {
  const total = dtrEntries
    .filter((e) => e.deployment_id === deploymentId && e.status === 'Approved')
    .reduce((sum, e) => sum + Number(e.hours_logged), 0);
  return Math.round(total * 100) / 100;
}

// FR-4.02: weighted total = sum((score / max_score) * weight). Result is 0–100.
export function evaluationTotal(criteria, scoresByCriterion) {
  const total = criteria.reduce((sum, c) => {
    const score = Number(scoresByCriterion[c.criterion_id] ?? 0);
    return sum + (score / Number(c.max_score)) * Number(c.weight);
  }, 0);
  return Math.round(total * 100) / 100;
}

// FR-4.05: recommended grade from program-specific GradeComponents weights.
// Each component is first expressed as a 0–100 value.
export function computeGrade({ components, evaluationScore, hours, targetHours, coordinatorAssessment }) {
  const values = {
    'HTE Evaluation': Number(evaluationScore ?? 0),
    'Rendered Hours': targetHours ? Math.min(hours / targetHours, 1) * 100 : 0,
    'Coordinator Assessment': Number(coordinatorAssessment ?? 0),
  };
  const total = components.reduce((sum, c) => sum + ((values[c.component_name] ?? 0) * Number(c.weight)) / 100, 0);
  return Math.round(total * 100) / 100;
}

export function nextId(rows, idField) {
  return rows.reduce((max, r) => Math.max(max, r[idField]), 0) + 1;
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Builds a CSV file in the browser (editable in Excel / Google Sheets).
export function downloadCsv(filename, rows) {
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(escape).join(',')).join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function fileNameFromPath(path) {
  return path ? path.split('/').pop() : '—';
}
