export function scheduleFor(registrations, view, now) {
  const dated = registrations.filter(reg => Number.isFinite(Date.parse(reg.eventId?.dateTime)));
  if (view === 'upcoming') {
    return dated.filter(reg => Date.parse(reg.eventId.dateTime) >= now)
      .sort((a, b) => Date.parse(a.eventId.dateTime) - Date.parse(b.eventId.dateTime));
  }
  return dated.filter(reg => Date.parse(reg.eventId.dateTime) < now)
    .sort((a, b) => Date.parse(b.eventId.dateTime) - Date.parse(a.eventId.dateTime));
}

// Registrations can carry the same file as a certificate record. Prefer the
// issued record for its title and date, retaining registration-only uploads.
export function earnedCertificates(registrations, certificates) {
  const files = new Set();
  const events = new Map(registrations.filter(reg => reg.eventId?._id)
    .map(reg => [reg.eventId._id, reg.eventId]));
  const items = certificates.map(cert => {
    const eventId = cert.eventId?._id || cert.eventId;
    const event = events.get(eventId);
    if (cert.fileUrl) files.add(cert.fileUrl);
    return {
      id: cert._id,
      eventId,
      source: 'certificate',
      title: cert.title || event?.title || 'Certificate',
      club: cert.clubId?.name || event?.clubId?.name,
      issued: cert.issueDate,
      file: cert.fileUrl
    };
  });
  for (const reg of registrations) {
    if (!reg.certificate || files.has(reg.certificate)) continue;
    files.add(reg.certificate);
    items.push({
      id: reg._id,
      eventId: reg.eventId?._id,
      source: 'registration',
      title: reg.eventId?.title || 'Certificate',
      club: reg.eventId?.clubId?.name,
      file: reg.certificate
    });
  }
  return items;
}

export const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL
  || import.meta.env?.VITE_API_URL
  || 'http://localhost:5000'
).replace(/\/$/, '');

export function assetUrl(file) {
  if (!file) return null;
  if (
    /^https?:\/\//i.test(file)
    || /^data:image\/(png|jpeg|webp|gif);base64,/i.test(file)
    || /^data:application\/pdf;base64,/i.test(file)
  ) {
    return file;
  }
  return API_BASE_URL + '/' + file.replace(/^\/+/, '');
}
