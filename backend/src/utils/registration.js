const fs = require('node:fs/promises');
const { decodeImage } = require('./decodeImage');
const EventRegistration = require('../models/EventRegistration');
const { confirmAndAttachQR } = require('./qrHelper');

function reject(statusCode, code, message) {
  throw Object.assign(new Error(message), { statusCode, code });
}

async function validatePayment(file) {
  if (!file || !['image/png', 'image/jpeg', 'image/jpg'].includes(file.mimetype)) {
    reject(400, 'PAYMENT_PROOF_REQUIRED', 'Please upload a PNG or JPEG payment screenshot.');
  }
  const bytes = await fs.readFile(file.path);
  try {
    decodeImage(bytes);
  } catch {
    reject(400, 'INVALID_PROOF', 'Please upload a readable PNG or JPEG screenshot.');
  }
}

function certificateEligible(registration, event) {
  return !!registration.attended && (!event.isPaid || !!registration.paymentVerified);
}

// A unique (eventId, seat) index arbitrates simultaneous signups on standalone MongoDB.
// Existing registrations, including those from before a limit was set, also occupy seats.
async function availableSeat(event) {
  if (!event.capacity) return undefined;
  const existing = await EventRegistration.find({ eventId: event._id }).select('seat -_id').lean();
  if (existing.length >= event.capacity) reject(409, 'EVENT_FULL', 'This event is full.');
  const used = new Set(existing.map(row => row.seat));
  let seat = 1;
  while (used.has(seat)) seat++;
  return seat;
}

async function register(event, studentId, proof, formResponseId) {
  const eventId = event._id;
  if (await EventRegistration.exists({ eventId, studentId })) {
    reject(409, 'DUPLICATE_KEY', 'You are already registered for this event.');
  }
  if (event.isPaid) await validatePayment(proof);
  for (;;) {
    if (event.dateTime <= new Date()) reject(409, 'EVENT_CLOSED', 'Registration has closed for this event.');
    const seat = await availableSeat(event);
    const registration = new EventRegistration({
      eventId, studentId, seat, formResponseId,
      paymentScreenshot: proof ? `/uploads/${proof.filename}` : undefined,
    });
    try {
      if (event.isPaid) await registration.save();
      else await confirmAndAttachQR(registration, event.title);
      return registration;
    } catch (error) {
      if (error.code !== 11000 || !error.keyPattern?.seat) throw error;
      // Another request claimed this seat. Read the remaining seats again.
    }
  }
}

module.exports = { register, certificateEligible, availableSeat };
