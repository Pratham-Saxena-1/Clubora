const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const { validateEnv } = require('../src/config/env');
const { verifyCertificate } = require('../src/controllers/certificateController');
const { createApplication } = require('../src/controllers/applicationController');
const { registerForEvent } = require('../src/controllers/eventController');
const { getClubs } = require('../src/controllers/clubController');
const { submitFormResponse } = require('../src/controllers/formController');
const Club = require('../src/models/Club');
const Event = require('../src/models/Event');
const Form = require('../src/models/Form');
const Recruitment = require('../src/models/Recruitment');
const Application = require('../src/models/Application');
const Certificate = require('../src/models/Certificate');

function mockRes() {
  return {
    statusCode: 200,
    jsonBody: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.jsonBody = b; return this; },
  };
}

test('validateEnv throws when required production secrets are missing', () => {
  assert.throws(
    () => validateEnv({ NODE_ENV: 'production', MONGO_URI: 'x' }),
    /JWT_ACCESS_SECRET/
  );
  assert.doesNotThrow(() =>
    validateEnv({
      NODE_ENV: 'production',
      MONGO_URI: 'mongodb://localhost/test',
      JWT_ACCESS_SECRET: 'a',
      JWT_REFRESH_SECRET: 'b',
    })
  );
});

test('verifyCertificate strips private student email/profilePic and handles malformed IDs safely', async () => {
  const origFindById = Certificate.findById;

  const badRes = mockRes();
  await verifyCertificate({ params: { id: 'not-an-objectid' } }, badRes, (e) => { throw e; });
  assert.equal(badRes.statusCode, 404);
  assert.equal(badRes.jsonBody.valid, false);

  const validId = new mongoose.Types.ObjectId().toString();
  const fakeCert = {
    _id: validId,
    title: 'Cert',
    issueDate: new Date('2026-05-01'),
    fileUrl: '/uploads/certificates/c.pdf',
    studentId: { name: 'Riya', email: 'private@edu.in', profilePic: '/p.png', settings: { regNumber: '23BCE0142' } },
    clubId: { name: 'HAC', logo: '/l.png', description: 'Club' },
    eventId: { title: 'Summit', dateTime: new Date('2026-05-01'), location: 'Hall' },
  };

  const chain = {
    populate() { return chain; },
    then(onF, onR) { return Promise.resolve(fakeCert).then(onF, onR); },
  };
  Certificate.findById = () => chain;

  try {
    const okRes = mockRes();
    await verifyCertificate({ params: { id: validId } }, okRes, (e) => { throw e; });
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.jsonBody.certificate.student.name, 'Riya');
    assert.equal(okRes.jsonBody.certificate.student.email, undefined);
    assert.equal(okRes.jsonBody.certificate.student.profilePic, undefined);
  } finally {
    Certificate.findById = origFindById;
  }
});

test('createApplication and registerForEvent block bypassing attached forms and invalid JSON', async () => {
  const origRecFindById = Recruitment.findById;
  const origEventFindById = Event.findById;
  const origAppExists = Application.exists;

  Application.exists = async () => false;
  Recruitment.findById = async () => ({
    _id: 'rec1',
    status: 'Open',
    deadline: new Date(Date.now() + 86400000),
    formId: new mongoose.Types.ObjectId(),
  });
  Event.findById = async () => ({
    _id: 'ev1',
    formId: new mongoose.Types.ObjectId(),
  });

  try {
    const appRes = mockRes();
    await createApplication(
      { user: { id: 'stu1' }, body: { recruitmentId: 'rec1', answers: '[]' } },
      appRes,
      (e) => { throw e; }
    );
    assert.equal(appRes.statusCode, 400);
    assert.equal(appRes.jsonBody.error.code, 'FORM_REQUIRED');

    Recruitment.findById = async () => ({
      _id: 'rec1',
      status: 'Open',
      deadline: new Date(Date.now() + 86400000),
      formId: null,
    });
    const badJsonRes = mockRes();
    await createApplication(
      { user: { id: 'stu1' }, body: { recruitmentId: 'rec1', answers: '{bad-json' } },
      badJsonRes,
      (e) => { throw e; }
    );
    assert.equal(badJsonRes.statusCode, 400);
    assert.equal(badJsonRes.jsonBody.error.code, 'VALIDATION_ERROR');

    const regRes = mockRes();
    await registerForEvent(
      { params: { id: 'ev1' }, user: { id: 'stu1' } },
      regRes,
      (e) => { throw e; }
    );
    assert.equal(regRes.statusCode, 400);
    assert.equal(regRes.jsonBody.error.code, 'FORM_REQUIRED');
  } finally {
    Recruitment.findById = origRecFindById;
    Event.findById = origEventFindById;
    Application.exists = origAppExists;
  }
});

test('submitFormResponse rejects mismatched formId against Event', async () => {
  const origFormFindById = Form.findById;
  const origEventFindById = Event.findById;
  const formA = new mongoose.Types.ObjectId();
  const formB = new mongoose.Types.ObjectId();

  Form.findById = async () => ({ _id: formA, fields: [] });
  Event.findById = async () => ({ _id: 'ev1', formId: formB });

  try {
    const res = mockRes();
    await submitFormResponse(
      { params: { id: formA.toString() }, user: { id: 'stu1' }, body: { contextType: 'Event', contextId: 'ev1', answers: '[]' } },
      res,
      (e) => { throw e; }
    );
    assert.equal(res.statusCode, 400);
    assert.equal(res.jsonBody.error.code, 'FORM_MISMATCH');
  } finally {
    Form.findById = origFormFindById;
    Event.findById = origEventFindById;
  }
});

test('getClubs escapes ReDoS regex metacharacters cleanly', async () => {
  const origClubFind = Club.find;
  let capturedQuery = null;
  Club.find = (q) => {
    capturedQuery = q;
    return { populate: async () => [] };
  };

  try {
    const res = mockRes();
    await getClubs({ query: { search: '(a+)+$[' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(capturedQuery.$or[0].name.$regex, '\\(a\\+\\)\\+\\$\\[');
  } finally {
    Club.find = origClubFind;
  }
});
