const test = require('node:test');
const assert = require('node:assert/strict');
const hostInbox = require('../src/controllers/hostInbox');

function feedback(score, id = 'event-1') {
  return {
    _id: 'private-ticket',
    userId: { name: 'Private student' },
    eventId: { _id: id, title: 'Exhibition' },
    type: 'Feedback',
    status: 'Open',
    description: `Event: Exhibition\nRating: ${score} Stars\nFeedback: A comment\nRating: 1 Stars`,
    messages: [{ sender: 'Private student' }],
  };
}

test('the host receives counts per event with no student, ticket, or comment details', () => {
  const inbox = hostInbox([feedback(5), { ...feedback(4), status: 'Resolved' }, feedback(5), feedback(1, 'event-2')]);
  assert.deepEqual(inbox, [
    { type: 'Feedback', eventId: { _id: 'event-1', title: 'Exhibition' }, ratings: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 2 } },
    { type: 'Feedback', eventId: { _id: 'event-2', title: 'Exhibition' }, ratings: { 1: 1, 2: 0, 3: 0, 4: 0, 5: 0 } },
  ]);
});

test('missing or invalid ratings are excluded and missing events are handled without exposing feedback', () => {
  assert.deepEqual(hostInbox([feedback(11), feedback(0), { type: 'Feedback' }]), []);
  const ticket = { ...feedback(3), eventId: null };
  assert.deepEqual(hostInbox([ticket]), [
    { type: 'Feedback', eventId: null, ratings: { 1: 0, 2: 0, 3: 1, 4: 0, 5: 0 } },
  ]);
});

test('support conversations remain available, including resolved issues', () => {
  const open = { type: 'Support', status: 'Open', description: 'Rating: 5 Stars' };
  const closed = { type: 'Support', status: 'Resolved', messages: [{ text: 'Done' }] };
  assert.deepEqual(hostInbox([open, closed]), [open, closed]);
});
