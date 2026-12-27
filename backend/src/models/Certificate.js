const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    clubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      required: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
    },
    title: {
      type: String,
      required: true,
    },
    // Preserve provenance if the organizer later deletes their account.
    issuerName: String,
    eventTitle: String,
    eventDate: Date,
    eventLocation: String,
    issueDate: {
      type: Date,
      default: Date.now,
    },
    fileUrl: {
      type: String, // Path to the uploaded certificate PDF or image
    },
  },
  { timestamps: true }
);

certificateSchema.index(
  { studentId: 1, eventId: 1 },
  {
    unique: true,
    partialFilterExpression: { eventId: { $type: 'objectId' } },
  }
);
certificateSchema.index({ clubId: 1 });

module.exports = mongoose.model('Certificate', certificateSchema);
