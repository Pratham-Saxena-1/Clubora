const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const Club = require('../models/Club');
const { register, certificateEligible } = require('../utils/registration');
const Certificate = require('../models/Certificate');
const { removeUpload: deleteLocalFileIfExists, discardUploads } = require('../utils/uploads');
const { removeResponses } = require('../utils/accountCleanup');
const { readTicket } = require('../utils/ticketReader');
const { generateQRToken, generateQRCodeBuffer } = require('../utils/qrHelper');
const { signResponseUploads } = require('../utils/fileAccess');

async function addAvailability(events) {
  const limited = events.filter(event => event.capacity > 0);
  if (!limited.length) return;
  const counts = await EventRegistration.aggregate([
    { $match: { eventId: { $in: limited.map(event => event._id) } } },
    { $group: { _id: '$eventId', total: { $sum: 1 } } },
  ]);
  const byEvent = new Map(counts.map(row => [String(row._id), row.total]));
  for (const event of limited) {
    event.set('isFull', (byEvent.get(String(event._id)) || 0) >= event.capacity, { strict: false });
  }
}

exports.getEvents = async (req, res, next) => {
  try {
    const { clubId } = req.query;
    let query = {};
    if (clubId) query.clubId = clubId;
    const events = await Event.find(query).populate('clubId', 'name logo').populate('formId');
    await addAvailability(events);
    res.json(events);
  } catch (error) {
    next(error);
  }
};

exports.getEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate('clubId', 'name logo').populate('formId');
    if (!event) {
      return res.status(404).json({ error: { message: 'Event not found', code: 'NOT_FOUND' } });
    }
    await addAvailability([event]);
    res.json(event);
  } catch (error) {
    next(error);
  }
};

exports.createEvent = async (req, res, next) => {
  try {
    const payload = { ...req.body };
    if (req.file) {
      payload.coverImage = `/uploads/${req.file.filename}`;
    }
    const event = await Event.create(payload);
    res.status(201).json(event);
  } catch (error) {
    next(error);
  }
};

exports.updateEvent = async (req, res, next) => {
  try {
    const payload = { ...req.body };
    if (req.file) {
      payload.coverImage = `/uploads/${req.file.filename}`;
    }

    const previous = req.file ? await Event.findById(req.params.id).select('coverImage') : null;
    if (payload.capacity && await EventRegistration.countDocuments({ eventId: req.params.id }) > payload.capacity) {
      discardUploads([req.file]);
      return res.status(409).json({ error: { message: 'Capacity cannot be less than the current registration count.' } });
    }
    const shouldClearForm = payload.formId === '' || payload.formId === 'null' || payload.formId === null;
    if (shouldClearForm) {
      delete payload.formId;
    }

    const updateDoc = shouldClearForm
      ? { $set: payload, $unset: { formId: 1 } }
      : { $set: payload };

    const event = await Event.findByIdAndUpdate(
      req.params.id,
      updateDoc,
      { new: true, runValidators: true }
    );
    if (event && previous) deleteLocalFileIfExists(previous.coverImage);
    res.json(event);
  } catch (error) {
    next(error);
  }
};

exports.deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: { message: 'Event not found' } });
    }

    const [regs, certs] = await Promise.all([
      EventRegistration.find({ eventId: event._id }).select('qrTicket paymentScreenshot certificate formResponseId').lean(),
      Certificate.find({ eventId: event._id }).select('fileUrl').lean(),
    ]);
    for (const reg of regs) {
      deleteLocalFileIfExists(reg.qrTicket);
      deleteLocalFileIfExists(reg.paymentScreenshot);
      deleteLocalFileIfExists(reg.certificate);
    }
    for (const cert of certs) {
      deleteLocalFileIfExists(cert.fileUrl);
    }
    const responseIds = regs.map((r) => r.formResponseId).filter(Boolean);

    await Promise.all([
      EventRegistration.deleteMany({ eventId: event._id }),
      Certificate.deleteMany({ eventId: event._id }),
      responseIds.length ? removeResponses({ _id: { $in: responseIds } }) : Promise.resolve(),
    ]);
    await event.deleteOne();
    [event.coverImage, event.qrImage, ...event.galleryImages].forEach(deleteLocalFileIfExists);
    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.registerForEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      discardUploads([req.file]);
      return res.status(404).json({ error: { message: 'Event not found' } });
    }
    if (event.formId) {
      discardUploads([req.file]);
      return res.status(400).json({
        error: { message: 'This event requires completing the registration form.', code: 'FORM_REQUIRED' }
      });
    }
    const registration = await register(event, req.user.id, req.file);
    res.status(201).json(signResponseUploads(registration));
  } catch (error) {
    discardUploads([req.file]);
    next(error);
  }
};

exports.getMyRegistrations = async (req, res, next) => {
  try {
    const registrations = await EventRegistration.find({ studentId: req.user.id }).populate({
      path: 'eventId',
      populate: { path: 'clubId', select: 'name logo' }
    }).populate({ path: 'formResponseId', populate: { path: 'formId' } });

    // Sync from Certificate collection if any certificates were issued there
    try {
      const Certificate = require('../models/Certificate');
      const certs = await Certificate.find({ studentId: req.user.id });
      const certMap = {};
      for (const c of certs) {
        if (c.eventId) certMap[c.eventId.toString()] = c.fileUrl;
      }

      for (const reg of registrations) {
        if (reg.eventId && certMap[reg.eventId._id.toString()] && !reg.certificate) {
          reg.certificate = certMap[reg.eventId._id.toString()];
          await EventRegistration.findByIdAndUpdate(reg._id, { certificate: reg.certificate });
        }
      }
    } catch (syncErr) {
      console.warn('Error syncing certificates for student registrations:', syncErr.message);
    }

    res.json(signResponseUploads(registrations));
  } catch (error) {
    next(error);
  }
};

exports.verifyPayment = async (req, res, next) => {
  try {
    const registration = await EventRegistration.findById(req.params.id).populate('eventId', 'title isPaid fee');
    if (!registration) {
      return res.status(404).json({ error: { message: 'Registration not found' } });
    }

    if (registration.paymentVerified) return res.json(signResponseUploads(registration));
    registration.paymentVerified = true;
    const previous = registration.qrTicket;

    // Automatically generate QR entry pass when payment is verified
    const { confirmAndAttachQR } = require('../utils/qrHelper');
    await confirmAndAttachQR(registration, registration.eventId?.title);
    deleteLocalFileIfExists(previous);

    if (registration.studentId) {
      const Notification = require('../models/Notification');
      await Notification.create({
        userId: registration.studentId,
        text: `Your payment for ${registration.eventId?.title} has been verified and your ticket is ready.`,
        type: 'system',
        link: '/student/dashboard'
      });
    }

    res.json(signResponseUploads(registration));
  } catch (error) {
    next(error);
  }
};

exports.uploadQrTicket = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: { message: 'Please upload a PNG/JPEG image or PDF file', code: 'BAD_REQUEST' } });
    }

    const registration = await EventRegistration.findById(req.params.id).populate('eventId', 'title isPaid fee');
    if (!registration) {
      return res.status(404).json({ error: { message: 'Registration not found', code: 'NOT_FOUND' } });
    }

    let token;
    try {
      token = await readTicket(req.file);
    } catch {
      discardUploads([req.file]);
      return res.status(400).json({ error: { message: 'Please upload a readable ticket image or PDF.' } });
    }
    if (token && await EventRegistration.exists({ eventId: registration.eventId._id, qrToken: token })) {
      discardUploads([req.file]);
      return res.status(409).json({ error: { message: 'This QR is already in use. Choose a different pass.' } });
    }
    const previous = registration.qrTicket;
    const newToken = token || generateQRToken(registration._id, registration.eventId._id, registration.studentId);
    registration.companionQr = token ? undefined : await generateQRCodeBuffer(newToken);
    registration.qrToken = newToken;
    registration.qrTicket = `/uploads/event-qr/${req.file.filename}`;
    await registration.save();
    deleteLocalFileIfExists(previous);

    if (registration.studentId) {
      const Notification = require('../models/Notification');
      await Notification.create({
        userId: registration.studentId,
        text: `Your ticket for ${registration.eventId?.title} is ready.`,
        type: 'system',
        link: '/student/dashboard'
      });
    }

    res.json(signResponseUploads(registration));
  } catch (error) {
    next(error);
  }
};

exports.deleteQrTicket = async (req, res, next) => {
  try {
    const registration = await EventRegistration.findById(req.params.id);
    if (!registration) {
      return res.status(404).json({ error: { message: 'Registration not found', code: 'NOT_FOUND' } });
    }

    const previous = registration.qrTicket;
    registration.qrTicket = null;
    registration.qrToken = undefined;
    registration.companionQr = undefined;
    await registration.save();
    deleteLocalFileIfExists(previous);

    res.json(registration);
  } catch (error) {
    next(error);
  }
};

exports.deleteCertificate = async (req, res, next) => {
  try {
    const registration = await EventRegistration.findById(req.params.id);
    if (!registration) {
      return res.status(404).json({ error: { message: 'Registration not found', code: 'NOT_FOUND' } });
    }

    deleteLocalFileIfExists(registration.certificate);

    try {
      const existingCerts = await Certificate.find({
        studentId: registration.studentId,
        eventId: registration.eventId
      });
      for (const existing of existingCerts) {
        deleteLocalFileIfExists(existing.fileUrl);
      }
      await Certificate.deleteMany({
        studentId: registration.studentId,
        eventId: registration.eventId
      });
    } catch (e) {
      console.warn('Could not delete Certificate doc:', e.message);
    }

    registration.certificate = null;
    await registration.save();

    res.json(registration);
  } catch (error) {
    next(error);
  }
};

exports.uploadGalleryImage = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: { message: 'Please upload at least one image', code: 'BAD_REQUEST' } });
    }
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: { message: 'Event not found' } });

    req.files.forEach(file => {
      event.galleryImages.push(`/uploads/gallery/${file.filename}`);
    });

    await event.save();
    res.json(event);
  } catch (error) {
    next(error);
  }
};

exports.getEventRegistrations = async (req, res, next) => {
  try {
    const registrations = await EventRegistration.find({ eventId: req.params.id })
      .populate('studentId', 'name email profilePic settings regNumber')
      .populate({ path: 'formResponseId', populate: { path: 'formId' } });
    res.json(signResponseUploads(registrations));
  } catch (error) {
    next(error);
  }
};

exports.getClubRegistrations = async (req, res, next) => {
  try {
    const club = await Club.findOne({ hostId: req.user.id });
    if (!club) return res.json([]);
    const events = await Event.find({ clubId: club._id });
    const eventIds = events.map(e => e._id);
    const registrations = await EventRegistration.find({ eventId: { $in: eventIds } })
      .populate('studentId', 'name email settings regNumber')
      .populate('eventId', 'title isPaid fee')
      .populate({ path: 'formResponseId', populate: { path: 'formId' } });

    // Sync any existing certificates from Certificate collection
    try {
      const Certificate = require('../models/Certificate');
      const certs = await Certificate.find({ eventId: { $in: eventIds } });
      const certMap = {};
      for (const c of certs) {
        if (c.eventId && c.studentId) {
          certMap[`${c.eventId.toString()}_${c.studentId.toString()}`] = c.fileUrl;
        }
      }

      for (const reg of registrations) {
        if (reg.eventId && reg.studentId) {
          const key = `${reg.eventId._id.toString()}_${reg.studentId._id.toString()}`;
          if (certMap[key] && !reg.certificate) {
            reg.certificate = certMap[key];
            await EventRegistration.findByIdAndUpdate(reg._id, { certificate: certMap[key] });
          }
        }
      }
    } catch (syncErr) {
      console.warn('Error syncing certificates for club registrations:', syncErr.message);
    }

    res.json(signResponseUploads(registrations));
  } catch (error) {
    next(error);
  }
};

const formatScanTime = (value) => {
  if (!value) return null;
  const dt = new Date(value);
  if (!Number.isFinite(dt.getTime())) return null;
  return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

exports.checkInAttendee = async (req, res, next) => {
  try {
    const { qrToken } = req.body;
    const token = typeof qrToken === 'string' ? qrToken.trim() : '';
    const eventId = req.params.id;

    if (!token) {
      return res.status(400).json({ error: { code: 'INVALID_QR_TOKEN', message: 'QR Token is required' } });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: { message: 'Event not found' } });
    }

    // Atomically mark attendance only once so concurrent/duplicate scans cannot double check-in.
    const registration = await EventRegistration.findOneAndUpdate(
      { eventId, qrToken: token, qrTicket: { $ne: null }, attended: { $ne: true } },
      { $set: { attended: true, checkInTime: new Date() } },
      { new: true }
    ).populate('studentId', 'name email profilePic contactNumber settings');

    if (!registration) {
      const existing = await EventRegistration.findOne({
        eventId,
        qrToken: token
      }).populate('studentId', 'name email profilePic contactNumber settings');

      if (existing && existing.attended) {
        const scannedAt = formatScanTime(existing.checkInTime);
        return res.status(409).json({
          error: {
            code: 'ALREADY_SCANNED',
            message: scannedAt
              ? `Already scanned at ${scannedAt}`
              : 'QR ticket has already been scanned'
          },
          student: existing.studentId,
          checkInTime: existing.checkInTime,
          alreadyScanned: true,
          alreadyAttended: true
        });
      }

      const otherEventReg = await EventRegistration.findOne({ qrToken: token, qrTicket: { $ne: null } }).select('_id eventId');
      if (otherEventReg) {
        return res.status(404).json({
          error: { code: 'WRONG_EVENT', message: 'This QR ticket belongs to a different event' }
        });
      }

      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Invalid ticket or registration not found for this event' }
      });
    }

    res.json({
      success: true,
      message: 'Check-in confirmed!',
      student: registration.studentId,
      checkInTime: registration.checkInTime,
      attended: true
    });
  } catch (error) {
    next(error);
  }
};

const issueCertificateForRegistration = async (reg, event, club) => {
  if (!reg.studentId || !certificateEligible(reg, event)) return null;
  const { generateCertificatePDF } = require('../utils/certificateGenerator');
  const Certificate = require('../models/Certificate');
  const Notification = require('../models/Notification');
  const mongoose = require('mongoose');

  const studentId = reg.studentId._id || reg.studentId;
  const studentName = reg.studentId.name || 'Participant';

  let cert = await Certificate.findOne({
    studentId,
    eventId: event._id
  });

  const previousFiles = new Set([cert?.fileUrl, reg?.certificate].filter(Boolean));
  const certId = cert ? cert._id.toString() : new mongoose.Types.ObjectId().toString();

  const issueDate = new Date();
  const provenance = {
    issuerName: club?.name || event.clubId?.name, eventTitle: event.title,
    eventDate: event.dateTime, eventLocation: event.location
  };
  const fileUrl = await generateCertificatePDF({
    issueDate,
    studentName,
    eventName: event.title,
    completionDate: event.dateTime,
    clubName: club?.name || event.clubId?.name,
    clubLogoPath: club?.logo || event.clubId?.logo,
    certificateId: certId
  });

  if (!cert) {
    cert = await Certificate.create({
      _id: certId,
      studentId,
      clubId: club?._id || event.clubId?._id || event.clubId,
      eventId: event._id,
      title: `Certificate of Participation - ${event.title}`,
      ...provenance,
      issueDate,
      fileUrl
    });
  } else {
    cert.fileUrl = fileUrl;
    Object.assign(cert, provenance, { issueDate });
    await cert.save();
  }

  reg.certificate = fileUrl;
  await EventRegistration.findByIdAndUpdate(reg._id, { certificate: fileUrl });

  for (const prevUrl of previousFiles) {
    if (prevUrl !== fileUrl) {
      deleteLocalFileIfExists(prevUrl);
    }
  }

  try {
    await Notification.create({
      userId: studentId,
      text: `You have received a certificate for ${event.title}!`,
      type: 'system',
      link: '/student/dashboard'
    });
  } catch (err) {
    console.error('Error creating notification', err);
  }

  return fileUrl;
};

exports.bulkIssueCertificates = async (req, res, next) => {
  try {
    if (req.params.id === 'all') {
      return exports.bulkIssueAllCertificates(req, res, next);
    }

    const event = await Event.findById(req.params.id).populate('clubId');
    if (!event) return res.status(404).json({ error: { message: 'Event not found' } });

    // Only checked-in attendees with any required payment confirmed qualify.
    const registrations = await EventRegistration.find({ eventId: event._id }).populate('studentId', 'name email');

    if (registrations.length === 0) {
      return res.status(400).json({ error: { message: `No registrations found for ${event.title}.` } });
    }

    let issuedCount = 0;
    for (const reg of registrations) {
      const url = await issueCertificateForRegistration(reg, event, event.clubId);
      if (url) issuedCount++;
    }

    res.json({
      success: true,
      count: issuedCount,
      message: `Successfully generated and issued ${issuedCount} certificates for ${event.title}!`
    });
  } catch (error) {
    next(error);
  }
};

exports.bulkIssueAllCertificates = async (req, res, next) => {
  try {
    const club = await Club.findOne({ hostId: req.user.id });
    if (!club) return res.status(404).json({ error: { message: 'Club not found for this host' } });

    const events = await Event.find({ clubId: club._id });
    if (events.length === 0) {
      return res.status(400).json({ error: { message: 'No events found for your club.' } });
    }

    let totalIssued = 0;
    for (const event of events) {
      const registrations = await EventRegistration.find({ eventId: event._id }).populate('studentId', 'name email');
      for (const reg of registrations) {
        const url = await issueCertificateForRegistration(reg, event, club);
        if (url) totalIssued++;
      }
    }

    res.json({
      success: true,
      count: totalIssued,
      message: `Successfully generated and issued ${totalIssued} certificates across all club events!`
    });
  } catch (error) {
    next(error);
  }
};

exports.issueSingleCertificate = async (req, res, next) => {
  try {
    const reg = await EventRegistration.findById(req.params.id).populate('studentId', 'name email');
    if (!reg) return res.status(404).json({ error: { message: 'Registration not found' } });

    const event = await Event.findById(reg.eventId).populate('clubId');
    if (!event) return res.status(404).json({ error: { message: 'Event not found' } });

    if (!certificateEligible(reg, event)) {
      return res.status(409).json({
        error: {
          code: 'NOT_ELIGIBLE',
          message: 'Check-in and any required payment verification must be completed before issuance.'
        }
      });
    }
    await issueCertificateForRegistration(reg, event, event.clubId);

    const updated = await EventRegistration.findById(reg._id)
      .populate('studentId', 'name email settings regNumber')
      .populate('eventId', 'title isPaid fee');

    res.json(signResponseUploads(updated));
  } catch (error) {
    next(error);
  }
};
