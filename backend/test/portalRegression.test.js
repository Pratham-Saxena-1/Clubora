const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const QRCode = require('qrcode');
const { PDFDocument } = require('pdf-lib');
const { isOpen } = require('../src/utils/recruitment');
const { decodeImage } = require('../src/utils/decodeImage');
const { readTicket } = require('../src/utils/ticketReader');
const { register, availableSeat, certificateEligible } = require('../src/utils/registration');
const Registration = require('../src/models/EventRegistration');

test('attendance is required even with payment approval, and payment is required only on paid events', () => {
  for (const isPaid of [true, false]) {
    assert.equal(certificateEligible({ paymentVerified: true }, { isPaid }), false);
    assert.equal(certificateEligible({ attended: true }, { isPaid }), !isPaid);
    assert.equal(certificateEligible({ attended: true, paymentVerified: true }, { isPaid }), true);
  }
});

test('closed roles and the exact deadline are excluded', () => {
  const now = new Date(1000);
  assert.equal(isOpen({ status: 'Open', deadline: now }, now), false);
  assert.equal(isOpen({ status: 'Open', deadline: new Date(1001) }, now), true);
  assert.equal(isOpen({ status: 'Closed', deadline: new Date(1001) }, now), false);
  assert.equal(isOpen({ status: 'Open' }, now), true);
});

test('old registrations count toward capacity and cancelled seats can be reused', async t => {
  const rows = [{}, { seat: 2 }];
  t.mock.method(Registration, 'find', () => ({ select: () => ({ lean: async () => rows }) }));
  assert.equal(await availableSeat({}), undefined);
  assert.equal(await availableSeat({ capacity: 3 }), 1);
  await assert.rejects(availableSeat({ capacity: 2 }), { code: 'EVENT_FULL' });
});

test('registration rejects missing proof and past events before saving', async t => {
  t.mock.method(Registration, 'exists', async () => false);
  await assert.rejects(register({ isPaid: true }, 'student'), { code: 'PAYMENT_PROOF_REQUIRED' });
  await assert.rejects(register({ dateTime: new Date(0) }, 'student'), { code: 'EVENT_CLOSED' });
});

test('a PNG signature alone is not a payment screenshot', () => {
  assert.throws(() => decodeImage(Buffer.from('89504e470d0a1a0a', 'hex')));
});

test('read a plain image pass, a JSON code inside a PDF and a PDF without a code', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'clubora-pass-'));
  const file = path.join(dir, 'pass');
  t.after(async () => {
    await fs.rm(file, { force: true });
    await fs.rmdir(dir);
  });
  await fs.writeFile(file, await QRCode.toBuffer('ticket-one'));
  assert.equal(await readTicket({ path: file, mimetype: 'image/png' }), 'ticket-one');
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([300, 300]);
  const upload = { path: file, mimetype: 'application/pdf' };
  await fs.writeFile(file, await pdf.save());
  assert.equal(await readTicket(upload), null);
  const image = await pdf.embedPng(await QRCode.toBuffer(JSON.stringify({ qrToken: 'ticket-two' })));
  page.drawImage(image, { x: 50, y: 50, width: 200, height: 200 });
  await fs.writeFile(file, await pdf.save());
  assert.equal(await readTicket(upload), 'ticket-two');
});
