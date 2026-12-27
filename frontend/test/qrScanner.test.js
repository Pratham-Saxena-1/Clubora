import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyCheckInError, parseQrToken } from '../src/utils/qrScanner.js';

test('parseQrToken extracts plain strings and JSON qrToken payloads cleanly', () => {
  assert.equal(parseQrToken('  abc123  '), 'abc123');
  assert.equal(parseQrToken('{"qrToken":"tok-987"}'), 'tok-987');
  assert.equal(parseQrToken('{"token":"tok-654"}'), 'tok-654');
  assert.equal(parseQrToken('   '), '');
  assert.equal(parseQrToken(null), '');
});

test('classifyCheckInError flags duplicate QR scans clearly as Already Scanned', () => {
  const res = classifyCheckInError({
    response: {
      status: 409,
      data: {
        error: { code: 'ALREADY_SCANNED', message: 'Already scanned at 06:20 PM' },
        student: { name: 'Riya Sharma', email: 'riya@edu.in' },
        checkInTime: '2026-12-27T12:50:00.000Z',
        alreadyScanned: true,
      },
    },
  });

  assert.equal(res.status, 'warning');
  assert.equal(res.title, 'Already Scanned');
  assert.equal(res.message, 'Already scanned at 06:20 PM');
  assert.equal(res.student.name, 'Riya Sharma');
  assert.match(res.note, /only be scanned once/i);

  const legacyRes = classifyCheckInError({
    response: {
      status: 400,
      data: { error: { code: 'ALREADY_CHECKED_IN' }, alreadyAttended: true },
    },
  });
  assert.equal(legacyRes.status, 'warning');
  assert.equal(legacyRes.title, 'Already Scanned');

  const invalidRes = classifyCheckInError({
    response: { status: 404, data: { error: { message: 'Invalid ticket' } } },
  });
  assert.equal(invalidRes.status, 'error');
  assert.equal(invalidRes.title, 'Invalid Ticket');
});
