export function formatTicketRef(id) {
  if (!id) return '#SUBMITTED';
  const str = String(id).trim();
  return `#${str.slice(-8).toUpperCase()}`;
}

export function getRegNumber(student) {
  return student?.settings?.regNumber || student?.regNumber || '';
}

export function isPdfAsset(url = '') {
  if (!url || typeof url !== 'string') return false;
  return /\.pdf(?:$|[?#])/i.test(url) || /^data:application\/pdf/i.test(url);
}

export function formatInterviewDate(dateValue) {
  if (!dateValue) return '';
  const dt = new Date(dateValue);
  if (!Number.isFinite(dt.getTime())) return String(dateValue);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function isExternalHttpUrl(value = '') {
  return /^https?:\/\//i.test(String(value).trim());
}

export function toLocalYmd(value) {
  if (!value) return null;
  const dt = new Date(value);
  if (!Number.isFinite(dt.getTime())) return null;
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function formatYmdLabel(ymd) {
  if (!ymd) return '';
  const parts = String(ymd).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return String(ymd);
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
