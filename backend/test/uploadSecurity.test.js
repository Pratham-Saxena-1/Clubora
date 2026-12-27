const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const jwt = require('jsonwebtoken');

const upload = require('../src/middleware/upload');
const {
  isPrivateUploadPath,
  signUploadUrl,
  verifyUploadSignature,
  signResponseUploads,
  uploadsAccessMiddleware,
} = require('../src/utils/fileAccess');

test('upload.fileFilter rejects SVG images and enforces 10-file limit', async () => {
  const runFilter = (fieldname, mimetype) =>
    new Promise((resolve) => {
      upload.fileFilter({}, { fieldname, mimetype }, (err, accepted) => resolve({ err, accepted }));
    });

  const svgLogo = await runFilter('logo', 'image/svg+xml');
  assert.equal(svgLogo.accepted, false);
  assert.ok(svgLogo.err);

  const svgForm = await runFilter('file_q1', 'image/svg+xml');
  assert.equal(svgForm.accepted, false);
  assert.ok(svgForm.err);

  const pngLogo = await runFilter('logo', 'image/png');
  assert.equal(pngLogo.accepted, true);

  assert.equal(upload.limits.files, 10);
});

test('detectMagicMime & verifyUploadedFiles reject spoofed HTML/SVG disguised as PNG', async () => {
  assert.equal(upload.detectMagicMime(Buffer.from('%PDF-1.4\n...')), 'application/pdf');
  assert.equal(upload.detectMagicMime(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), 'image/png');
  assert.equal(upload.detectMagicMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
  assert.equal(upload.detectMagicMime(Buffer.from('<svg onload=alert(1)>')), null);

  const uploadsDir = path.join(__dirname, '..', 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });
  const fakePath = path.join(uploadsDir, `test-spoof-${Date.now()}.png`);
  fs.writeFileSync(fakePath, '<script>alert(1)</script>');

  let nextErr = null;
  await upload.verifyUploadedFiles(
    { file: { fieldname: 'logo', path: fakePath } },
    {},
    (err) => { nextErr = err || null; }
  );

  assert.ok(nextErr);
  assert.equal(nextErr.code, 'INVALID_FILE_TYPE');
  assert.equal(fs.existsSync(fakePath), false, 'Spoofed file must be unlinked after rejection');
});

test('private uploads require valid signature or bearer JWT and set sandbox security headers', () => {
  process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test_jwt_secret_for_unit_tests';
  assert.equal(isPrivateUploadPath('/uploads/resumes/resume-1.pdf'), true);
  assert.equal(isPrivateUploadPath('/uploads/paymentScreenshot-1.png'), true);
  assert.equal(isPrivateUploadPath('/uploads/file_q1-1.pdf'), true);
  assert.equal(isPrivateUploadPath('/uploads/event-qr/qr-1.png'), true);
  assert.equal(isPrivateUploadPath('/uploads/logos/hac.png'), false);

  const signed = signUploadUrl('/uploads/resumes/resume-1.pdf');
  const parsed = new URL(`http://localhost${signed}`);
  assert.equal(
    verifyUploadSignature('/uploads/resumes/resume-1.pdf', parsed.searchParams.get('exp'), parsed.searchParams.get('sig')),
    true
  );

  const makeRes = () => ({
    statusCode: 200,
    headers: {},
    jsonBody: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.jsonBody = b; return this; },
  });

  // Unauthenticated private resume -> 401
  const resDenied = makeRes();
  let passed = false;
  uploadsAccessMiddleware({ path: '/resumes/resume-1.pdf', query: {}, headers: {} }, resDenied, () => { passed = true; });
  assert.equal(passed, false);
  assert.equal(resDenied.statusCode, 401);
  assert.equal(resDenied.headers['X-Content-Type-Options'], 'nosniff');

  // Signed URL -> passes
  const resSigned = makeRes();
  let signedPassed = false;
  uploadsAccessMiddleware(
    {
      path: '/resumes/resume-1.pdf',
      query: { exp: parsed.searchParams.get('exp'), sig: parsed.searchParams.get('sig') },
      headers: {},
    },
    resSigned,
    () => { signedPassed = true; }
  );
  assert.equal(signedPassed, true);

  // Valid Bearer JWT -> passes
  const token = jwt.sign({ id: 'u1', role: 'Host' }, process.env.JWT_ACCESS_SECRET);
  const resBearer = makeRes();
  let bearerPassed = false;
  uploadsAccessMiddleware(
    { path: '/paymentScreenshot-1.png', query: {}, headers: { authorization: `Bearer ${token}` } },
    resBearer,
    () => { bearerPassed = true; }
  );
  assert.equal(bearerPassed, true);

  // Public logo -> passes with attachment header enforced on legacy .svg
  const resLegacySvg = makeRes();
  let svgPassed = false;
  uploadsAccessMiddleware({ path: '/logos/old.svg', query: {}, headers: {} }, resLegacySvg, () => { svgPassed = true; });
  assert.equal(svgPassed, true);
  assert.equal(resLegacySvg.headers['Content-Disposition'], 'attachment');

  // Response signing skips public paths and signs private paths while preserving Date instances
  const dt = new Date('2026-06-01T00:00:00Z');
  const wrapped = signResponseUploads({
    createdAt: dt,
    logo: '/uploads/logos/hac.png',
    resume: '/uploads/resumes/cv.pdf',
  });
  assert.equal(wrapped.createdAt, dt);
  assert.equal(wrapped.logo, '/uploads/logos/hac.png');
  assert.match(wrapped.resume, /^\/uploads\/resumes\/cv\.pdf\?exp=\d+&sig=[0-9a-f]+$/);
});
