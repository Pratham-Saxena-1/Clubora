const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Club = require('../src/models/Club');
const Membership = require('../src/models/Membership');
const Event = require('../src/models/Event');
const { createClub, uploadLogo } = require('../src/controllers/clubController');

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

test('uploadLogo rejects missing file with 400 and updates logo while keeping hostId populated and deleting old local file', async () => {
  const origClubFindById = Club.findById;
  const origMembershipCount = Membership.aggregate;
  const origEventCount = Event.countDocuments;

  const logosDir = path.join(__dirname, '..', 'uploads', 'logos');
  fs.mkdirSync(logosDir, { recursive: true });
  const oldFileName = `old-logo-${Date.now()}.png`;
  const oldAbsPath = path.join(logosDir, oldFileName);
  fs.writeFileSync(oldAbsPath, 'old-logo-bytes');

  const populatedHost = {
    _id: 'h1',
    name: 'Aarav',
    email: 'aarav@edu.in',
    contactNumber: '9876543210',
  };

  const doc = {
    _id: 'club1',
    name: 'HAC',
    logo: `/uploads/logos/${oldFileName}`,
    hostId: populatedHost,
    teamMembers: [{ _id: 'm1', name: 'A' }],
    async save() {
      return this;
    },
    toObject() {
      return {
        _id: this._id,
        name: this.name,
        logo: this.logo,
        hostId: this.hostId,
        teamMembers: this.teamMembers,
      };
    },
  };

  Club.findById = (id) => ({
    populate() {
      return Promise.resolve(id === 'club1' ? doc : null);
    },
    then(onF, onR) {
      return Promise.resolve(id === 'club1' ? doc : null).then(onF, onR);
    },
  });
  Membership.aggregate = async pipeline => {
    assert.deepEqual(pipeline[0], { $match: { clubId: 'club1' } });
    assert.ok(pipeline.some(stage => stage.$match?.['member.0']?.$exists));
    return [{ count: 2 }];
  };
  Event.countDocuments = async () => 1;

  try {
    const missingRes = mockRes();
    await uploadLogo({ params: { id: 'club1' } }, missingRes, (e) => { throw e; });
    assert.equal(missingRes.statusCode, 400);

    const okRes = mockRes();
    await uploadLogo(
      { params: { id: 'club1' }, file: { filename: 'new-hac-logo.png' } },
      okRes,
      (e) => { throw e; }
    );
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.jsonBody.logo, '/uploads/logos/new-hac-logo.png');
    assert.equal(okRes.jsonBody.hostId.name, 'Aarav');
    assert.equal(okRes.jsonBody.memberCount, 3);
    assert.equal(fs.existsSync(oldAbsPath), false, 'Old local club logo should be deleted on replace');
  } finally {
    Club.findById = origClubFindById;
    Membership.aggregate = origMembershipCount;
    Event.countDocuments = origEventCount;
    if (fs.existsSync(oldAbsPath)) fs.unlinkSync(oldAbsPath);
  }
});

test('createClub returns populated hostId and enriched counts immediately', async () => {
  const origClubCreate = Club.create;
  const origClubFindById = Club.findById;
  const origMembershipCount = Membership.aggregate;
  const origEventCount = Event.countDocuments;

  const createdDoc = {
    _id: 'club_new',
    name: 'HAC',
    hostId: { _id: 'h1', name: 'President', email: 'pres@edu.in' },
    teamMembers: [],
    toObject() {
      return {
        _id: this._id,
        name: this.name,
        hostId: this.hostId,
        teamMembers: this.teamMembers,
      };
    },
  };

  Club.create = async () => ({ _id: 'club_new' });
  Club.findById = () => ({
    populate: async () => createdDoc,
  });
  Membership.aggregate = async () => [];
  Event.countDocuments = async () => 0;

  try {
    const res = mockRes();
    await createClub(
      { user: { id: 'h1' }, body: { name: 'HAC', categories: ['overall'] } },
      res,
      (e) => { throw e; }
    );
    assert.equal(res.statusCode, 201);
    assert.equal(res.jsonBody.hostId.email, 'pres@edu.in');
    assert.equal(res.jsonBody.memberCount, 0);
  } finally {
    Club.create = origClubCreate;
    Club.findById = origClubFindById;
    Membership.aggregate = origMembershipCount;
    Event.countDocuments = origEventCount;
  }
});
