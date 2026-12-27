const mongoose = require('mongoose');

const eventRegistrationSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    seat: { type: Number, min: 1 },
    formResponseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FormResponse',
    },
    paymentVerified: {
      type: Boolean,
      default: false,
    },
    paymentScreenshot: {
      type: String, // Path to payment screenshot
    },
    qrTicket: {
      type: String, // uploaded manually or auto-generated base64 data URL
    },
    // Companion code for a printable ticket with no machine-readable QR.
    companionQr: String,
    qrToken: {
      type: String,
    },
    attended: {
      type: Boolean,
      default: false,
    },
    checkInTime: {
      type: Date,
    },
    certificate: {
      type: String, // Path to uploaded certificate
    },
  },
  { timestamps: true }
);

eventRegistrationSchema.index({ eventId: 1, studentId: 1 }, { unique: true });

eventRegistrationSchema.index({ eventId: 1, seat: 1 }, {
  unique: true, partialFilterExpression: { seat: { $type: 'number' } }
});
eventRegistrationSchema.index({ eventId: 1, qrToken: 1 }, {
  unique: true, partialFilterExpression: { qrToken: { $type: 'string' } }
});
eventRegistrationSchema.index({ studentId: 1 });

module.exports = mongoose.model('EventRegistration', eventRegistrationSchema);
