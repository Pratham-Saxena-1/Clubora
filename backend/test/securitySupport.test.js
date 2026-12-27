const test = require('node:test');
const assert = require('node:assert/strict');

const Ticket = require('../src/models/Ticket');
const Club = require('../src/models/Club');
const User = require('../src/models/User');
const Notification = require('../src/models/Notification');
const { replyToTicket, resolveTicket } = require('../src/controllers/supportController');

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

test('Support IDOR blocked: unrelated student or rival host cannot reply to or resolve another user ticket', async () => {
  const origTicketFindOne = Ticket.findOne;
  const origClubExists = Club.exists;
  const origUserFindById = User.findById;
  const origNotificationCreate = Notification.create;

  const ticketDoc = {
    _id: 'tick1',
    type: 'Support',
    userId: 'stu_owner',
    clubId: 'club_owner',
    subject: 'Payment stuck',
    status: 'Open',
    messages: [],
    async save() {
      return this;
    },
  };

  Ticket.findOne = async () => ticketDoc;
  Club.exists = async ({ _id, hostId }) => _id === 'club_owner' && hostId === 'host_owner';
  User.findById = (id) => ({
    select: async () => ({ _id: id, name: id === 'host_owner' ? 'Club Coordinator' : 'Riya' }),
  });
  Notification.create = async () => ({});

  try {
    // Rival student tries to reply -> 403
    const intruderReply = mockRes();
    await replyToTicket(
      { params: { id: 'tick1' }, user: { id: 'stu_other', role: 'Student' }, body: { text: 'snooping' } },
      intruderReply,
      (e) => { throw e; }
    );
    assert.equal(intruderReply.statusCode, 403);
    assert.equal(ticketDoc.messages.length, 0);

    // Rival host tries to resolve -> 403
    const rivalHostResolve = mockRes();
    await resolveTicket(
      { params: { id: 'tick1' }, user: { id: 'host_rival', role: 'Host' } },
      rivalHostResolve,
      (e) => { throw e; }
    );
    assert.equal(rivalHostResolve.statusCode, 403);
    assert.equal(ticketDoc.status, 'Open');

    // Ticket owner student can reply -> 200 with real sender name
    const ownerReply = mockRes();
    await replyToTicket(
      { params: { id: 'tick1' }, user: { id: 'stu_owner', role: 'Student' }, body: { text: 'UTR attached' } },
      ownerReply,
      (e) => { throw e; }
    );
    assert.equal(ownerReply.statusCode, 200);
    assert.equal(ticketDoc.messages[0].sender, 'Riya');

    // Owning host can reply & resolve -> 200
    const hostResolve = mockRes();
    await resolveTicket(
      { params: { id: 'tick1' }, user: { id: 'host_owner', role: 'Host' } },
      hostResolve,
      (e) => { throw e; }
    );
    assert.equal(hostResolve.statusCode, 200);
    assert.equal(ticketDoc.status, 'Resolved');
  } finally {
    Ticket.findOne = origTicketFindOne;
    Club.exists = origClubExists;
    User.findById = origUserFindById;
    Notification.create = origNotificationCreate;
  }
});
