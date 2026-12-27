const test = require('node:test');
const assert = require('node:assert/strict');

const Event = require('../src/models/Event');
const EventRegistration = require('../src/models/EventRegistration');
const { checkInAttendee } = require('../src/controllers/eventController');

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

function queryStub(promiseOrValue) {
  const resolveValue = () => Promise.resolve(promiseOrValue);
  return {
    populate() {
      return resolveValue();
    },
    select() {
      return resolveValue();
    },
    then(onFulfilled, onRejected) {
      return resolveValue().then(onFulfilled, onRejected);
    },
  };
}

test('QR check-in succeeds once atomically and rejects subsequent scans as already scanned', async () => {
  const origEventFindById = Event.findById;
  const origFindOneAndUpdate = EventRegistration.findOneAndUpdate;
  const origFindOne = EventRegistration.findOne;

  const student = { _id: 'stu1', name: 'Riya Sharma', email: 'riya@edu.in' };
  const record = {
    _id: 'reg1',
    eventId: 'ev1',
    qrToken: 'tok-abc-123',
    attended: false,
    checkInTime: null,
    studentId: student,
  };

  Event.findById = async (id) => (id === 'ev1' ? { _id: 'ev1', title: 'Tech Summit' } : null);
  EventRegistration.findOneAndUpdate = (filter, update) => {
    const canClaim =
      filter.eventId === record.eventId &&
      filter.qrToken === record.qrToken &&
      filter.attended?.$ne === true &&
      !record.attended;

    if (!canClaim) return queryStub(null);
    record.attended = update.$set.attended;
    record.checkInTime = update.$set.checkInTime;
    return queryStub({ ...record });
  };
  EventRegistration.findOne = (filter) => {
    if (filter.qrToken === record.qrToken && (!filter.eventId || filter.eventId === record.eventId)) {
      return queryStub({ ...record });
    }
    return queryStub(null);
  };

  try {
    // Scan 1: succeeds
    const res1 = mockRes();
    await checkInAttendee(
      { params: { id: 'ev1' }, body: { qrToken: '  tok-abc-123  ' } },
      res1,
      (err) => { throw err; }
    );
    assert.equal(res1.statusCode, 200);
    assert.equal(res1.jsonBody.success, true);
    assert.equal(res1.jsonBody.attended, true);
    assert.equal(res1.jsonBody.student.name, 'Riya Sharma');
    const firstCheckInTime = res1.jsonBody.checkInTime;
    assert.ok(firstCheckInTime);

    // Scan 2: blocked with 409 ALREADY_SCANNED & preserves original checkInTime
    const res2 = mockRes();
    await checkInAttendee(
      { params: { id: 'ev1' }, body: { qrToken: 'tok-abc-123' } },
      res2,
      (err) => { throw err; }
    );
    assert.equal(res2.statusCode, 409);
    assert.equal(res2.jsonBody.error.code, 'ALREADY_SCANNED');
    assert.match(res2.jsonBody.error.message, /Already scanned/i);
    assert.equal(res2.jsonBody.alreadyScanned, true);
    assert.equal(res2.jsonBody.alreadyAttended, true);
    assert.equal(res2.jsonBody.student.name, 'Riya Sharma');
    assert.equal(res2.jsonBody.checkInTime, firstCheckInTime);
  } finally {
    Event.findById = origEventFindById;
    EventRegistration.findOneAndUpdate = origFindOneAndUpdate;
    EventRegistration.findOne = origFindOne;
  }
});

test('Concurrent double scans only allow one check-in', async () => {
  const origEventFindById = Event.findById;
  const origFindOneAndUpdate = EventRegistration.findOneAndUpdate;
  const origFindOne = EventRegistration.findOne;

  const student = { _id: 'stu2', name: 'Kabir Verma', email: 'kabir@edu.in' };
  const record = {
    _id: 'reg2',
    eventId: 'ev1',
    qrToken: 'tok-race-999',
    attended: false,
    checkInTime: null,
    studentId: student,
  };

  Event.findById = async () => ({ _id: 'ev1', title: 'Tech Summit' });
  EventRegistration.findOneAndUpdate = (filter, update) => {
    if (record.attended) return queryStub(null);
    record.attended = update.$set.attended;
    record.checkInTime = update.$set.checkInTime;
    return queryStub({ ...record });
  };
  EventRegistration.findOne = (filter) => {
    if (filter.qrToken === record.qrToken) return queryStub({ ...record });
    return queryStub(null);
  };

  try {
    const r1 = mockRes();
    const r2 = mockRes();
    await Promise.all([
      checkInAttendee({ params: { id: 'ev1' }, body: { qrToken: 'tok-race-999' } }, r1, (e) => { throw e; }),
      checkInAttendee({ params: { id: 'ev1' }, body: { qrToken: 'tok-race-999' } }, r2, (e) => { throw e; }),
    ]);

    const statuses = [r1.statusCode, r2.statusCode].sort();
    assert.deepEqual(statuses, [200, 409]);
  } finally {
    Event.findById = origEventFindById;
    EventRegistration.findOneAndUpdate = origFindOneAndUpdate;
    EventRegistration.findOne = origFindOne;
  }
});

test('QR check-in rejects blank tokens and tokens belonging to another event', async () => {
  const origEventFindById = Event.findById;
  const origFindOneAndUpdate = EventRegistration.findOneAndUpdate;
  const origFindOne = EventRegistration.findOne;

  Event.findById = async () => ({ _id: 'ev1', title: 'Tech Summit' });
  EventRegistration.findOneAndUpdate = () => queryStub(null);
  EventRegistration.findOne = (filter) => {
    if (!filter.eventId && filter.qrToken === 'other-event-tok') {
      return queryStub({ _id: 'reg99', eventId: 'ev2' });
    }
    return queryStub(null);
  };

  try {
    const blankRes = mockRes();
    await checkInAttendee({ params: { id: 'ev1' }, body: { qrToken: '   ' } }, blankRes, (e) => { throw e; });
    assert.equal(blankRes.statusCode, 400);
    assert.equal(blankRes.jsonBody.error.code, 'INVALID_QR_TOKEN');

    const wrongEventRes = mockRes();
    await checkInAttendee(
      { params: { id: 'ev1' }, body: { qrToken: 'other-event-tok' } },
      wrongEventRes,
      (e) => { throw e; }
    );
    assert.equal(wrongEventRes.statusCode, 404);
    assert.equal(wrongEventRes.jsonBody.error.code, 'WRONG_EVENT');
  } finally {
    Event.findById = origEventFindById;
    EventRegistration.findOneAndUpdate = origFindOneAndUpdate;
    EventRegistration.findOne = origFindOne;
  }
});
