const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { z } = require('zod');

const Club = require('../src/models/Club');
const Membership = require('../src/models/Membership');
const Event = require('../src/models/Event');
const User = require('../src/models/User');
const Notification = require('../src/models/Notification');
const Form = require('../src/models/Form');
const Recruitment = require('../src/models/Recruitment');
const Application = require('../src/models/Application');

const { getClubs, updateClub } = require('../src/controllers/clubController');
const { updateProfile } = require('../src/controllers/userController');
const { markAsRead } = require('../src/controllers/notificationController');
const { updateForm } = require('../src/controllers/formController');
const { deleteRecruitment } = require('../src/controllers/recruitmentController');
const { validate } = require('../src/middleware/validate');
const { authorizeOwner } = require('../src/middleware/auth');
const errorHandler = require('../src/middleware/errorHandler');
const { generateQRToken } = require('../src/utils/qrHelper');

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

test('getClubs batches member/event counts across clubs without N+1 queries', async () => {
  const origFind = Club.find;
  const origMemAgg = Membership.aggregate;
  const origEvAgg = Event.aggregate;

  let memAggCalls = 0;
  let evAggCalls = 0;

  const clubs = [
    {
      _id: 'c1',
      name: 'Club 1',
      teamMembers: [{ _id: 'tm1' }],
      toObject() { return { _id: 'c1', name: 'Club 1', hostId: { name: 'H1' }, teamMembers: this.teamMembers }; },
    },
    {
      _id: 'c2',
      name: 'Club 2',
      teamMembers: [],
      toObject() { return { _id: 'c2', name: 'Club 2', hostId: { name: 'H2' }, teamMembers: this.teamMembers }; },
    },
  ];

  Club.find = () => ({ populate: async () => clubs });
  Membership.aggregate = async () => {
    memAggCalls += 1;
    return [{ _id: 'c1', count: 4 }, { _id: 'c2', count: 2 }];
  };
  Event.aggregate = async () => {
    evAggCalls += 1;
    return [{ _id: 'c1', count: 3 }];
  };

  try {
    const res = mockRes();
    await getClubs({ query: {} }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(memAggCalls, 1);
    assert.equal(evAggCalls, 1);
    assert.equal(res.jsonBody[0].memberCount, 5);
    assert.equal(res.jsonBody[0].eventsHosted, 3);
    assert.equal(res.jsonBody[1].memberCount, 2);
    assert.equal(res.jsonBody[1].eventsHosted, 0);
  } finally {
    Club.find = origFind;
    Membership.aggregate = origMemAgg;
    Event.aggregate = origEvAgg;
  }
});

test('updateClub returns 404 for missing club and returns populated hostId + counts on success', async () => {
  const origFindByIdAndUpdate = Club.findByIdAndUpdate;
  const origFindById = Club.findById;
  const origMemAgg = Membership.aggregate;
  const origEvCount = Event.countDocuments;

  Membership.aggregate = async () => [{ count: 1 }];
  Event.countDocuments = async () => 2;

  try {
    Club.findByIdAndUpdate = async () => null;
    const missingRes = mockRes();
    await updateClub({ params: { id: 'missing' }, body: { name: 'X' } }, missingRes, (e) => { throw e; });
    assert.equal(missingRes.statusCode, 404);

    const updatedDoc = {
      _id: 'c1',
      name: 'Renamed Club',
      hostId: { _id: 'h1', name: 'Host' },
      teamMembers: [],
      toObject() { return { _id: 'c1', name: 'Renamed Club', hostId: this.hostId, teamMembers: [] }; },
    };
    Club.findByIdAndUpdate = async () => updatedDoc;
    Club.findById = () => ({ populate: async () => updatedDoc });

    const okRes = mockRes();
    await updateClub({ params: { id: 'c1' }, body: { name: 'Renamed Club' } }, okRes, (e) => { throw e; });
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.jsonBody.hostId.name, 'Host');
    assert.equal(okRes.jsonBody.eventsHosted, 2);
  } finally {
    Club.findByIdAndUpdate = origFindByIdAndUpdate;
    Club.findById = origFindById;
    Membership.aggregate = origMemAgg;
    Event.countDocuments = origEvCount;
  }
});

test('validate, authorizeOwner, and production errorHandler discard uploads and mask 500 errors', async () => {
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });

  const makeTempFile = (tag) => {
    const abs = path.join(uploadsDir, `test-discard-${tag}-${Date.now()}.png`);
    fs.writeFileSync(abs, 'temp');
    return { path: abs };
  };

  const f1 = makeTempFile('val');
  const valMw = validate(z.object({ name: z.string().min(1) }));
  const res1 = mockRes();
  valMw({ body: { name: '' }, file: f1 }, res1, () => {});
  assert.equal(res1.statusCode, 400);
  assert.equal(fs.existsSync(f1.path), false);

  const f2 = makeTempFile('own');
  const ownMw = authorizeOwner(async () => false);
  const res2 = mockRes();
  await ownMw({ file: f2 }, res2, () => {});
  assert.equal(res2.statusCode, 403);
  assert.equal(fs.existsSync(f2.path), false);

  const origNodeEnv = process.env.NODE_ENV;
  const origConsoleError = console.error;
  process.env.NODE_ENV = 'production';
  console.error = () => {};
  const f3 = makeTempFile('err');
  try {
    const res3 = mockRes();
    errorHandler(new Error('sensitive db string'), { file: f3 }, res3, () => {});
    assert.equal(res3.statusCode, 500);
    assert.equal(res3.jsonBody.error.message, 'Internal server error');
    assert.equal(fs.existsSync(f3.path), false);
  } finally {
    process.env.NODE_ENV = origNodeEnv;
    console.error = origConsoleError;
  }
});

test('updateProfile 404s on missing user, markAsRead 404s on missing notice, updateForm clears description', async () => {
  const origUserUpdate = User.findByIdAndUpdate;
  const origNotifUpdate = Notification.findOneAndUpdate;
  const origClubFindOne = Club.findOne;
  const origFormFindById = Form.findById;

  User.findByIdAndUpdate = () => ({ select: async () => null });
  Notification.findOneAndUpdate = async () => null;
  Club.findOne = async () => ({ _id: 'club1' });
  const formDoc = {
    _id: 'f1',
    clubId: 'club1',
    title: 'Old Title',
    description: 'Old Desc',
    fields: [],
    async save() { return this; },
  };
  Form.findById = async () => formDoc;

  try {
    const userRes = mockRes();
    await updateProfile({ params: { id: 'u1' }, user: { id: 'u1' }, body: { name: 'N' } }, userRes, (e) => { throw e; });
    assert.equal(userRes.statusCode, 404);

    const notifRes = mockRes();
    await markAsRead({ params: { id: 'n1' }, user: { id: 'u1' } }, notifRes, (e) => { throw e; });
    assert.equal(notifRes.statusCode, 404);

    const formRes = mockRes();
    await updateForm({ params: { id: 'f1' }, user: { id: 'h1' }, body: { description: '' } }, formRes, (e) => { throw e; });
    assert.equal(formRes.statusCode, 200);
    assert.equal(formRes.jsonBody.description, '');
  } finally {
    User.findByIdAndUpdate = origUserUpdate;
    Notification.findOneAndUpdate = origNotifUpdate;
    Club.findOne = origClubFindOne;
    Form.findById = origFormFindById;
  }
});

test('generateQRToken handles populated event objects and deleteRecruitment removes application files', async () => {
  const token = generateQRToken('reg1', { _id: 'ev1', title: 'Summit' }, 'stu1');
  assert.match(token, /^[0-9a-f]{64}$/);

  const resumesDir = path.join(__dirname, '..', 'uploads', 'resumes');
  fs.mkdirSync(resumesDir, { recursive: true });
  const resumeName = `test-resume-${Date.now()}.pdf`;
  const resumeAbs = path.join(resumesDir, resumeName);
  fs.writeFileSync(resumeAbs, '%PDF-1.4');

  const origRecDelete = Recruitment.findByIdAndDelete;
  const origAppFind = Application.find;
  const origAppDeleteMany = Application.deleteMany;

  Recruitment.findByIdAndDelete = async () => ({ _id: 'rec1' });
  Application.find = () => ({
    select() { return this; },
    lean: async () => [{ resume: `/uploads/resumes/${resumeName}` }],
  });
  Application.deleteMany = async () => ({ deletedCount: 1 });

  try {
    const res = mockRes();
    await deleteRecruitment({ params: { id: 'rec1' } }, res, (e) => { throw e; });
    assert.equal(res.statusCode, 200);
    assert.equal(fs.existsSync(resumeAbs), false);
  } finally {
    Recruitment.findByIdAndDelete = origRecDelete;
    Application.find = origAppFind;
    Application.deleteMany = origAppDeleteMany;
    if (fs.existsSync(resumeAbs)) fs.unlinkSync(resumeAbs);
  }
});
