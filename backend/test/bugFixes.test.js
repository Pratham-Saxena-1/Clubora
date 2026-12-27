const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { z } = require('zod');
const multer = require('multer');

const { validate } = require('../src/middleware/validate');
const errorHandler = require('../src/middleware/errorHandler');
const upload = require('../src/middleware/upload');
const { generateCertificatePDF } = require('../src/utils/certificateGenerator');
const hostInbox = require('../src/controllers/hostInbox');
const Recruitment = require('../src/models/Recruitment');
const Application = require('../src/models/Application');
const Ticket = require('../src/models/Ticket');

function mockRes() {
  return {
    statusCode: 200,
    jsonBody: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.jsonBody = payload;
      return this;
    },
  };
}

test('#11 Recruitment schema persists vacancy type', () => {
  assert.ok(Recruitment.schema.path('type'));
});

test('#14 Application status enum includes Interview Scheduled and Interviewed separately', () => {
  const values = Application.schema.path('status').enumValues;
  assert.ok(values.includes('Interview Scheduled'));
  assert.ok(values.includes('Interviewed'));
  assert.ok(values.includes('Hired'));
  assert.ok(values.includes('Not Hired'));
});

test('#26 Ticket schema defines unique partial index for feedback per userId + eventId', () => {
  const indexes = Ticket.schema.indexes();
  const feedbackIndex = indexes.find(
    ([fields, opts]) => fields.userId === 1 && fields.eventId === 1 && opts?.unique
  );
  assert.ok(feedbackIndex, 'Expected unique partial index on (userId, eventId)');
});

test('#24 Zod v4 validation failure returns HTTP 400 with field-level message instead of 500 map error', () => {
  const schema = z.object({
    email: z.string().email('Please provide a valid email'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  });
  const req = { body: { email: 'not-an-email', password: '12' } };
  const res = mockRes();
  let nextCalled = false;

  validate(schema)(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 400);
  assert.equal(res.jsonBody.error.code, 'VALIDATION_ERROR');
  assert.match(res.jsonBody.error.message, /email/i);
  assert.match(res.jsonBody.error.message, /valid email/i);
});

test('#25 errorHandler maps Multer size, file count, unexpected field, and file type errors to HTTP 400', () => {
  const origConsoleError = console.error;
  console.error = () => {};
  try {
    for (const err of [
      new multer.MulterError('LIMIT_FILE_SIZE', 'avatar'),
      new multer.MulterError('LIMIT_FILE_COUNT', 'images'),
      new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'badField'),
      Object.assign(new Error('Only PDF or image files are allowed.'), {
        code: 'INVALID_FILE_TYPE',
        status: 400,
      }),
    ]) {
      const res = mockRes();
      errorHandler(err, {}, res, () => {});
      assert.equal(res.statusCode, 400);
      assert.ok(res.jsonBody?.error?.message?.length > 5);
    }
  } finally {
    console.error = origConsoleError;
  }
});

test('#15/#16/#21 upload.fileFilter accepts PDFs for qrTicket and multiple dynamic form file_<id> fields', () => {
  const runFilter = (fieldname, mimetype) =>
    new Promise((resolve) => {
      upload.fileFilter({}, { fieldname, mimetype }, (err, accepted) => {
        resolve({ err, accepted });
      });
    });

  return Promise.all([
    runFilter('qrTicket', 'application/pdf').then((r) => assert.equal(r.accepted, true)),
    runFilter('qrTicket', 'image/png').then((r) => assert.equal(r.accepted, true)),
    runFilter('qrTicket', 'text/plain').then((r) => {
      assert.ok(r.err);
      assert.equal(r.accepted, false);
    }),
    runFilter('file_resume_1', 'application/pdf').then((r) => assert.equal(r.accepted, true)),
    runFilter('file_portfolio_2', 'image/jpeg').then((r) => assert.equal(r.accepted, true)),
    runFilter('resume', 'image/png').then((r) => {
      assert.ok(r.err);
      assert.equal(r.accepted, false);
    }),
  ]);
});

test('#22 certificateGenerator renders Hindi Devanagari + English text without WinAnsi encoding crash', async () => {
  const fileUrl = await generateCertificatePDF({
    studentName: 'प्रथम शर्मा',
    eventName: 'HAC कला Showcase 2026',
    completionDate: 'May 10, 2026',
    clubName: 'हिन्दी कला परिषद',
    certificateId: 'test-hindi-cert',
  });

  const absPath = path.join(__dirname, '..', fileUrl);
  try {
    assert.ok(fileUrl.startsWith('/uploads/certificates/'));
    assert.ok(fs.existsSync(absPath), 'Generated certificate PDF should exist on disk');
    const bytes = fs.readFileSync(absPath);
    assert.equal(bytes.subarray(0, 5).toString('ascii'), '%PDF-');
    assert.ok(bytes.length > 50000, 'Embedded fonts should produce a non-trivial PDF');
  } finally {
    if (fs.existsSync(absPath)) fs.unlinkSync(absPath);
  }
});

test('#26 hostInbox deduplicates multiple feedback tickets submitted by the same studentId for one event', () => {
  const inbox = hostInbox([
    {
      _id: 'f1',
      type: 'Feedback',
      description: 'Event: Summit\nRating: 5 Stars\nFeedback: First submission',
      userId: { _id: 'stu1', name: 'Asha' },
      eventId: { _id: 'ev1', title: 'Summit' },
      createdAt: '2026-04-01T10:00:00Z',
    },
    {
      _id: 'f2',
      type: 'Feedback',
      description: 'Event: Summit\nRating: 5 Stars\nFeedback: Duplicate submission',
      userId: { _id: 'stu1', name: 'Asha' },
      eventId: { _id: 'ev1', title: 'Summit' },
      createdAt: '2026-04-01T10:05:00Z',
    },
  ]);

  assert.equal(inbox.length, 1);
  assert.equal(inbox[0].type, 'Feedback');
  assert.deepEqual(inbox[0].ratings, { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 });
});
