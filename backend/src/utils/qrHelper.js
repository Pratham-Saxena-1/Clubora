const crypto = require('crypto');
const QRCode = require('qrcode');

let ephemeralQrSecret = null;

function getQrSecret() {
  const secret = process.env.QR_SECRET || process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('QR_SECRET or JWT_ACCESS_SECRET must be set in production');
  }
  if (!ephemeralQrSecret) {
    ephemeralQrSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralQrSecret;
}

const generateQRToken = (registrationId, eventId, studentId) => {
  const resolvedEventId = eventId?._id || eventId;
  return crypto
    .createHmac('sha256', getQrSecret())
    .update(`${registrationId}:${resolvedEventId}:${studentId}:${crypto.randomUUID()}`)
    .digest('hex');
};

const generateQRCodeBuffer = async (text) => {
  return await QRCode.toDataURL(text, {
    errorCorrectionLevel: 'H',
    type: 'image/png',
    margin: 2,
    scale: 8,
  });
};

const confirmAndAttachQR = async (registration, eventTitle) => {
  const qrToken = generateQRToken(registration._id, registration.eventId, registration.studentId);
  const qrDataUrl = await generateQRCodeBuffer(qrToken);

  registration.qrToken = qrToken;
  registration.qrTicket = qrDataUrl;
  registration.companionQr = undefined;
  await registration.save();

  if (registration.studentId) {
    const Notification = require('../models/Notification');
    try {
      await Notification.create({
        userId: registration.studentId,
        text: `Your entry ticket for ${eventTitle || 'the event'} is ready.`,
        type: 'system',
        link: '/student/dashboard',
      });
    } catch (err) {
      console.error('Notification error:', err);
    }
  }

  return registration;
};

module.exports = {
  generateQRToken,
  generateQRCodeBuffer,
  confirmAndAttachQR,
};
