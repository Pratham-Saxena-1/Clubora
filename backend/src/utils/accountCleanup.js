const Application = require('../models/Application');
const Certificate = require('../models/Certificate');
const Club = require('../models/Club');
const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const Form = require('../models/Form');
const FormResponse = require('../models/FormResponse');
const Membership = require('../models/Membership');
const Notification = require('../models/Notification');
const Recruitment = require('../models/Recruitment');
const Ticket = require('../models/Ticket');
const { removeUpload } = require('./uploads');

async function removeResponses(filter) {
  const responses = await FormResponse.find(filter).select('answers').lean();
  const files = new Set();
  for (const response of responses) {
    for (const { value } of response.answers) {
      if (typeof value === 'string' && /^\/uploads\/file[\w-]*-\d{13}-\d+(?:\.[\w-]+)?$/.test(value)) {
        files.add(value);
      }
    }
  }
  await FormResponse.deleteMany(filter);
  if (files.size) {
    // A text answer may also contain the path to an existing upload.
    const referenced = await FormResponse.distinct('answers.value', { 'answers.value': { $in: [...files] } });
    for (const url of referenced) files.delete(url);
    files.forEach(removeUpload);
  }
}

async function removeParticipants(regFilter, appFilter, keepCertificates) {
  const regs = await EventRegistration.find(regFilter).select('qrTicket paymentScreenshot certificate').lean();
  const apps = await Application.find(appFilter).select('resume').lean();
  await EventRegistration.deleteMany(regFilter);
  await Application.deleteMany(appFilter);
  for (const reg of regs) {
    removeUpload(reg.qrTicket);
    removeUpload(reg.paymentScreenshot);
    if (!keepCertificates) removeUpload(reg.certificate);
  }
  for (const app of apps) removeUpload(app.resume);
}

async function removeClub(club) {
  const clubId = club._id;
  const events = await Event.find({ clubId });
  const roleIds = await Recruitment.distinct('_id', { clubId });
  const formIds = await Form.distinct('_id', { clubId });

  // Backfill older credentials while their original event and issuer still exist.
  for (const event of events) {
    await Certificate.updateMany({ clubId, eventId: event._id, issuerName: null }, {
      $set: { issuerName: club.name, eventTitle: event.title, eventDate: event.dateTime, eventLocation: event.location }
    });
  }
  await Certificate.updateMany({ clubId, issuerName: null }, { $set: { issuerName: club.name } });
  await removeParticipants({ eventId: { $in: events.map(e => e._id) } }, { recruitmentId: { $in: roleIds } }, true);
  await removeResponses({ formId: { $in: formIds } });
  await Promise.all([
    Event.deleteMany({ clubId }), Recruitment.deleteMany({ clubId }), Form.deleteMany({ clubId }),
    Membership.deleteMany({ clubId }), Ticket.deleteMany({ clubId }),
  ]);
  await club.deleteOne();
  for (const event of events) [event.coverImage, event.qrImage, ...event.galleryImages].forEach(removeUpload);
  for (const gallery of club.galleries) [gallery.thumbnailUrl, ...gallery.images].forEach(removeUpload);
  for (const member of club.teamMembers) removeUpload(member.photoUrl);
  removeUpload(club.logo);
}

async function removeAccountData(user) {
  const userId = user._id;
  if (user.role === 'Host') {
    for (const club of await Club.find({ hostId: userId })) await removeClub(club);
  } else {
    const filter = { studentId: userId };
    await removeParticipants(filter, filter, false);
    await removeResponses(filter);
    const files = await Certificate.distinct('fileUrl', filter);
    await Certificate.deleteMany(filter);
    files.forEach(removeUpload);
  }
  await Promise.all([
    Membership.deleteMany({ userId }), Ticket.deleteMany({ userId }), Notification.deleteMany({ userId }),
  ]);
  await user.deleteOne();
  removeUpload(user.profilePic);
}

module.exports = { removeAccountData, removeResponses };
