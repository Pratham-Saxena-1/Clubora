const mongoose = require('mongoose');

const recruitmentSchema = new mongoose.Schema(
  {
    clubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      trim: true,
    },
    formId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Form',
    },
    description: {
      type: String,
    },
    status: {
      type: String,
      enum: ['Open', 'Closed'],
      default: 'Open',
    },
    deadline: {
      type: Date,
    },
    requirements: [
      {
        type: String,
      },
    ],
  },
  { timestamps: true }
);

recruitmentSchema.index({ clubId: 1, status: 1 });

module.exports = mongoose.model('Recruitment', recruitmentSchema);
