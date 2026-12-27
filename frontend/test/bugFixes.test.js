import assert from 'node:assert/strict';
import test from 'node:test';
import { assetUrl } from '../src/data/studentDashboard.js';
import {
  formatInterviewDate,
  formatTicketRef,
  formatYmdLabel,
  getRegNumber,
  isExternalHttpUrl,
  isPdfAsset,
  toLocalYmd,
} from '../src/utils/formatters.js';
import {
  buildDynamicFormData,
  MAX_UPLOAD_BYTES,
  validateDynamicForm,
} from '../src/utils/formSubmission.js';

test('#18 validateDynamicForm enforces required checkboxes and required files under 5 MB', () => {
  const form = {
    fields: [
      { id: 'tracks', label: 'Tracks', type: 'checkboxes', required: true },
      { id: 'portfolio', label: 'Portfolio', type: 'file_upload', required: true },
      { id: 'bio', label: 'Bio', type: 'short_text', required: false },
    ],
  };

  const emptyResult = validateDynamicForm(form, { tracks: [] });
  assert.equal(emptyResult.valid, false);
  assert.match(emptyResult.errors.tracks, /select at least one option/i);
  assert.match(emptyResult.errors.portfolio, /upload a file/i);

  const oversized = new File([new Uint8Array(MAX_UPLOAD_BYTES + 1)], 'big.pdf', {
    type: 'application/pdf',
  });
  const bigResult = validateDynamicForm(form, {
    tracks: ['Design'],
    portfolio: oversized,
  });
  assert.equal(bigResult.valid, false);
  assert.match(bigResult.errors.portfolio, /5 MB/i);

  const okFile = new File(['hello'], 'portfolio.pdf', { type: 'application/pdf' });
  const okResult = validateDynamicForm(form, {
    tracks: ['Design'],
    portfolio: okFile,
  });
  assert.equal(okResult.valid, true);
  assert.deepEqual(okResult.errors, {});
});

test('#15/#16 buildDynamicFormData preserves multiple uploaded files separately from paymentScreenshot', () => {
  const resumeFile = new File(['pdf-resume'], 'resume.pdf', { type: 'application/pdf' });
  const portfolioFile = new File(['img-portfolio'], 'portfolio.png', { type: 'image/png' });
  const paymentFile = new File(['pay-proof'], 'upi.png', { type: 'image/png' });

  const formData = buildDynamicFormData({
    answers: {
      q_resume: resumeFile,
      q_portfolio: portfolioFile,
      q_tracks: ['Web', 'AI'],
    },
    contextType: 'Event',
    contextId: 'event-123',
    formId: 'form-456',
    paymentScreenshotFile: paymentFile,
  });

  assert.equal(formData.get('file_q_resume')?.name, 'resume.pdf');
  assert.equal(formData.get('file_q_portfolio')?.name, 'portfolio.png');
  assert.equal(formData.get('paymentScreenshot')?.name, 'upi.png');
  assert.equal(formData.get('contextType'), 'Event');
  assert.equal(formData.get('contextId'), 'event-123');
  assert.equal(formData.get('formId'), 'form-456');

  const parsedAnswers = JSON.parse(formData.get('answers'));
  assert.deepEqual(parsedAnswers, [
    { fieldId: 'q_resume', value: 'resume.pdf' },
    { fieldId: 'q_portfolio', value: 'portfolio.png' },
    { fieldId: 'q_tracks', value: ['Web', 'AI'] },
  ]);
});

test('#29 formatTicketRef produces distinct 8-char uppercase suffixes for IDs created close together', () => {
  const a = formatTicketRef('67f9a1b2c3d4e5f600000001');
  const b = formatTicketRef('67f9a1b2c3d4e5f600000002');
  const c = formatTicketRef('67f9a1b2c3d4e5f600000003');
  const d = formatTicketRef('67f9a1b2c3d4e5f600000004');
  assert.equal(new Set([a, b, c, d]).size, 4);
  assert.equal(a, '#00000001');
  assert.equal(d, '#00000004');
  assert.equal(formatTicketRef(''), '#SUBMITTED');
});

test('#20 getRegNumber reads settings.regNumber with top-level fallback', () => {
  assert.equal(getRegNumber({ settings: { regNumber: '23BCE0142' } }), '23BCE0142');
  assert.equal(getRegNumber({ regNumber: '23BCE0001' }), '23BCE0001');
  assert.equal(getRegNumber({}), '');
});

test('#21 isPdfAsset identifies PDF URLs and base64 PDFs while ignoring images', () => {
  assert.equal(isPdfAsset('/uploads/tickets/pass.pdf'), true);
  assert.equal(isPdfAsset('/uploads/tickets/pass.pdf?v=2'), true);
  assert.equal(isPdfAsset('data:application/pdf;base64,JVBERi0='), true);
  assert.equal(isPdfAsset('/uploads/tickets/pass.png'), false);
  assert.equal(isPdfAsset('data:image/png;base64,AA=='), false);
});

test('#23 assetUrl handles PDF data URIs while blocking inline SVG XSS data URIs', () => {
  const svg = 'data:image/svg+xml;base64,PHN2Zz4=';
  const pdf = 'data:application/pdf;base64,JVBERi0=';
  assert.notEqual(assetUrl(svg), svg);
  assert.equal(assetUrl(pdf), pdf);
  assert.equal(assetUrl('uploads/avatars/a.png'), 'http://localhost:5000/uploads/avatars/a.png');
});

test('#12/#33 interview formatting and local calendar YMD helpers', () => {
  assert.match(formatInterviewDate('2026-05-15T12:00:00Z'), /2026/);
  assert.equal(isExternalHttpUrl('https://meet.google.com/abc-defg-hij'), true);
  assert.equal(isExternalHttpUrl('Room 302, Academic Block'), false);
  assert.equal(toLocalYmd('invalid'), null);
  const ymd = toLocalYmd(new Date(2026, 4, 20, 18, 30));
  assert.equal(ymd, '2026-05-20');
  assert.ok(formatYmdLabel(ymd).length > 0);
});
