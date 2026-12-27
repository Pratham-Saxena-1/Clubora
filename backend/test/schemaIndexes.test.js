const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const Certificate = require('../src/models/Certificate');
const Club = require('../src/models/Club');
const Event = require('../src/models/Event');
const EventRegistration = require('../src/models/EventRegistration');
const Application = require('../src/models/Application');
const Membership = require('../src/models/Membership');
const Recruitment = require('../src/models/Recruitment');
const Form = require('../src/models/Form');
const FormResponse = require('../src/models/FormResponse');
const Notification = require('../src/models/Notification');
const Ticket = require('../src/models/Ticket');

const hasIndex = (model, expectedFields, checkOptions) => {
  const indexes = model.schema.indexes();
  return indexes.some(([fields, options]) => {
    const fieldKeys = Object.keys(fields);
    const expectedKeys = Object.keys(expectedFields);
    if (fieldKeys.length !== expectedKeys.length) return false;
    const keysMatch = expectedKeys.every((k) => fields[k] === expectedFields[k]);
    if (!keysMatch) return false;
    return checkOptions ? checkOptions(options || {}) : true;
  });
};

test('models define expected indexes for queries and uniqueness constraints', () => {
  assert.ok(
    hasIndex(
      Certificate,
      { studentId: 1, eventId: 1 },
      (opts) =>
        opts.unique === true &&
        opts.partialFilterExpression?.eventId?.$type === 'objectId'
    ),
    'Certificate should have unique partial index on (studentId, eventId)'
  );
  assert.ok(hasIndex(Certificate, { clubId: 1 }));

  assert.ok(
    hasIndex(Club, { hostId: 1 }, (opts) => !opts.unique),
    'Club.hostId index must remain non-unique for multi-club hosts'
  );
  assert.equal(typeof Club.schema.path('establishedYear').defaultValue, 'function');

  assert.ok(hasIndex(Event, { clubId: 1, dateTime: 1 }));
  assert.ok(hasIndex(EventRegistration, { studentId: 1 }));
  assert.ok(hasIndex(Application, { studentId: 1 }));
  assert.ok(hasIndex(Membership, { userId: 1 }));
  assert.ok(hasIndex(Recruitment, { clubId: 1, status: 1 }));
  assert.ok(hasIndex(Form, { clubId: 1 }));
  assert.ok(hasIndex(FormResponse, { formId: 1 }));
  assert.ok(hasIndex(FormResponse, { studentId: 1 }));
  assert.ok(hasIndex(Notification, { userId: 1, createdAt: -1 }));
  assert.ok(hasIndex(Ticket, { userId: 1, createdAt: -1 }));
  assert.ok(hasIndex(Ticket, { clubId: 1, createdAt: -1 }));
});

test('Event model enforces min bounds on capacity and fee while allowing unlimited capacity', async () => {
  const clubId = new mongoose.Types.ObjectId();

  const unlimited = new Event({ clubId, title: 'Open Talk', dateTime: new Date(), capacity: null, fee: 0 });
  await unlimited.validate();

  const zeroCap = new Event({ clubId, title: 'Bad Cap', dateTime: new Date(), capacity: 0 });
  await assert.rejects(zeroCap.validate(), (err) => Boolean(err?.errors?.capacity));

  const negFee = new Event({ clubId, title: 'Bad Fee', dateTime: new Date(), fee: -10 });
  await assert.rejects(negFee.validate(), (err) => Boolean(err?.errors?.fee));

  const valid = new Event({ clubId, title: 'Valid Event', dateTime: new Date(), capacity: 50, fee: 199 });
  await valid.validate();
});
