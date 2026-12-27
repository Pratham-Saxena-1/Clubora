const express = require('express');
const { z } = require('zod');
const { getEvents, getEvent, createEvent, updateEvent, registerForEvent, getMyRegistrations, verifyPayment, uploadQrTicket, deleteQrTicket, deleteCertificate, getEventRegistrations, getClubRegistrations, uploadGalleryImage, deleteEvent, checkInAttendee, bulkIssueCertificates, bulkIssueAllCertificates, issueSingleCertificate } = require('../controllers/eventController');
const { authenticate, authorizeOwner, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { validate } = require('../middleware/validate');
const { removeUpload } = require('../utils/uploads');
const { removeResponses } = require('../utils/accountCleanup');
const Club = require('../models/Club');
const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');

const router = express.Router();

const eventSchema = z.object({
  clubId: z.string(),
  title: z.string().min(1),
  description: z.string().optional(),
  location: z.string().optional(),
  dateTime: z.string().datetime().or(z.date()),
  capacity: z.preprocess(value => value === '' || value === null ? null : value,
    z.coerce.number().int().positive().nullable().optional()),
  isPaid: z.union([z.boolean(), z.string().transform(v => v === 'true')]).optional(),
  fee: z.coerce.number().min(0, 'Fee cannot be negative').optional(),
  formId: z.string().nullable().optional(),
});

const updateEventSchema = eventSchema.omit({ clubId: true }).partial();

const isClubOwner = async (req) => {
  const clubId = req.body.clubId;
  if (!clubId) return false;
  const club = await Club.findById(clubId);
  return club && club.hostId.toString() === req.user.id;
};

const isEventOwner = async (req) => {
  const eventId = req.params.id;
  if (!eventId) return false;
  const event = await Event.findById(eventId);
  if (!event) return false;
  const club = await Club.findById(event.clubId);
  return club && club.hostId.toString() === req.user.id;
};

const isRegistrationOwner = async (req) => {
  const reg = await EventRegistration.findById(req.params.id);
  if (!reg) return false;
  const event = await Event.findById(reg.eventId);
  if (!event) return false;
  const club = await Club.findById(event.clubId);
  return club && club.hostId.toString() === req.user.id;
};

// Public Event Browsing
router.get('/', getEvents);
router.get('/:id', getEvent);

// Host Event Management
router.get('/registrations/club', authenticate, authorize('Host'), getClubRegistrations);
router.post('/', authenticate, authorize('Host'), upload.single('coverImage'), authorizeOwner(isClubOwner), validate(eventSchema), createEvent);
router.put('/:id', authenticate, authorize('Host'), authorizeOwner(isEventOwner), upload.single('coverImage'), validate(updateEventSchema), updateEvent);
router.delete('/:id', authenticate, authorize('Host'), authorizeOwner(isEventOwner), deleteEvent);
router.get('/:id/registrations', authenticate, authorize('Host'), authorizeOwner(isEventOwner), getEventRegistrations);
router.post('/:id/gallery', authenticate, authorize('Host'), authorizeOwner(isEventOwner), upload.array('galleryImages', 10), uploadGalleryImage);
router.post('/:id/check-in', authenticate, authorize('Host'), authorizeOwner(isEventOwner), checkInAttendee);
router.post('/bulk-certificates/all', authenticate, authorize('Host'), bulkIssueAllCertificates);
router.post('/:id/bulk-certificates', authenticate, authorize('Host'), authorizeOwner(isEventOwner), bulkIssueCertificates);

// Student Registration
router.get('/registrations/student/me', authenticate, authorize('Student'), getMyRegistrations);
router.post('/:id/register', authenticate, authorize('Student'), upload.single('paymentScreenshot'), registerForEvent);

// Payment and QR ticket (Host Action on Registration)
  router.put('/registrations/:id/payment', authenticate, authorize('Host'), authorizeOwner(isRegistrationOwner), verifyPayment);
  router.post('/registrations/:id/qr-ticket', authenticate, authorize('Host'), authorizeOwner(isRegistrationOwner), upload.single('qrTicket'), uploadQrTicket);
  router.delete('/registrations/:id/qr-ticket', authenticate, authorize('Host'), authorizeOwner(isRegistrationOwner), deleteQrTicket);
  router.delete('/registrations/:id/certificate', authenticate, authorize('Host'), authorizeOwner(isRegistrationOwner), deleteCertificate);
  router.post('/registrations/:id/issue-certificate', authenticate, authorize('Host'), authorizeOwner(isRegistrationOwner), issueSingleCertificate);
  router.delete('/registrations/:id', authenticate, authorize('Host'), authorizeOwner(isRegistrationOwner), async (req, res, next) => {
    try {
      const reg = await EventRegistration.findByIdAndDelete(req.params.id);
      if (!reg) return res.status(404).json({ error: { message: 'Registration not found' } });
      removeUpload(reg.qrTicket);
      removeUpload(reg.paymentScreenshot);
      removeUpload(reg.certificate);
      if (reg.formResponseId) {
        await removeResponses({ _id: reg.formResponseId });
      }
      res.json({ message: 'Registration deleted' });
    } catch (err) {
      next(err);
    }
  });

  module.exports = router;
