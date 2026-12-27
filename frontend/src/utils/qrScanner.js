export function parseQrToken(decodedText) {
  if (typeof decodedText !== 'string') return '';
  const trimmed = decodedText.trim();
  if (!trimmed) return '';
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object') {
      const token = parsed.qrToken ?? parsed.token;
      if (typeof token === 'string' && token.trim()) {
        return token.trim();
      }
    }
  } catch {
    // Plain token string
  }
  return trimmed;
}

export function formatCheckInTime(value) {
  if (!value) return '';
  const dt = new Date(value);
  if (!Number.isFinite(dt.getTime())) return '';
  return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function classifyCheckInError(err) {
  const data = err?.response?.data || {};
  const errData = data.error || {};
  const code = errData.code || '';
  const httpStatus = err?.response?.status;
  const isAlreadyScanned =
    httpStatus === 409 ||
    code === 'ALREADY_SCANNED' ||
    code === 'ALREADY_CHECKED_IN' ||
    Boolean(data.alreadyScanned) ||
    Boolean(data.alreadyAttended);

  if (isAlreadyScanned) {
    const scannedAt = formatCheckInTime(data.checkInTime);
    const defaultMsg = scannedAt
      ? `Already scanned at ${scannedAt}`
      : 'QR ticket has already been scanned';
    return {
      status: 'warning',
      title: 'Already Scanned',
      message: errData.message || defaultMsg,
      student: data.student || null,
      time: data.checkInTime || null,
      note: 'This QR pass can only be scanned once. Entry was already recorded.'
    };
  }

  return {
    status: 'error',
    title: 'Invalid Ticket',
    message: errData.message || 'Invalid ticket or registration not found.',
    student: null,
    time: null,
    note: null
  };
}
