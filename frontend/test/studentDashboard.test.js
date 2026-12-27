import assert from 'node:assert/strict';
import test from 'node:test';
import { assetUrl, earnedCertificates, scheduleFor } from '../src/data/studentDashboard.js';

test('the next event comes first, history is newest first and undated entries stay out of both', () => {
  const now = Date.parse('2026-02-01T09:00:00Z');
  const rows = [2, -2, 1, 0, -1].map(offset => ({
    _id: offset, eventId: { dateTime: new Date(now + offset * 60000).toISOString() }
  }));
  rows.push({ eventId: null }, { eventId: { dateTime: 'invalid' } });
  const ids = view => scheduleFor(rows, view, now).map(row => row._id);
  assert.deepEqual(ids('upcoming'), [0, 1, 2]);
  assert.deepEqual(ids('past'), [-1, -2]);
});

test('a copied certificate appears once with the issued title, date and deletion ID', () => {
  const registration = {
    _id: 'reg', certificate: '/shared.pdf',
    eventId: { _id: 'event', title: 'Workshop', clubId: { name: 'Arts' } }
  };
  const issued = {
    _id: 'cert', eventId: 'event', title: 'Participation', fileUrl: '/shared.pdf', issueDate: '2026-02-02'
  };
  assert.deepEqual(earnedCertificates([registration], [issued]), [{
    id: 'cert', eventId: 'event', source: 'certificate', title: 'Participation', file: '/shared.pdf', issued: '2026-02-02', club: 'Arts'
  }]);
});

test('a registration-only certificate keeps its registration ID and has no invented issue date', () => {
  const [award] = earnedCertificates([{ _id: 'reg', certificate: '/upload.pdf', eventId: null }], []);
  assert.equal(award.id, 'reg');
  assert.equal(award.source, 'registration');
  assert.equal(award.file, '/upload.pdf');
  assert.equal(award.issued, undefined);
});

test('ticket and certificate links support uploads, hosted files and inline QR images', () => {
  assert.equal(assetUrl(null), null);
  assert.equal(assetUrl('/uploads/qr.png'), 'http://localhost:5000/uploads/qr.png');
  for (const file of ['https://example.org/sample.pdf', 'data:image/png;base64,AA==']) {
    assert.equal(assetUrl(file), file);
  }
});
