const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    subject: {
      type: String,
      required: true,
    },
    description: {
      type: String,
    },
    status: {
      type: String,
      enum: ['Open', 'In Progress', 'Resolved'],
      default: 'Open',
    },
    type: {
      type: String,
      enum: ['Support', 'Feedback'],
    },
    clubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
    },
    messages: [
      {
        sender: String,
        role: { type: String, enum: ['user', 'host', 'system'] },
        text: String,
        timestamp: { type: Date, default: Date.now }
      }
    ]
  },
  { timestamps: true }
);

ticketSchema.index(
  { userId: 1, eventId: 1 },
  {
    unique: true,
    partialFilterExpression: { type: 'Feedback', eventId: { $type: 'objectId' } },
  }
);
ticketSchema.index({ userId: 1, createdAt: -1 });
ticketSchema.index({ clubId: 1, createdAt: -1 });

module.exports = mongoose.model('Ticket', ticketSchema);
