const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    recruitmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recruitment',
      required: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Shortlisted', 'Not Shortlisted', 'Interview Scheduled', 'Interviewed', 'Hired', 'Not Hired', 'Accepted', 'Rejected'],
      default: 'Pending',
    },
    formResponseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FormResponse',
    },
    interview: {
      date: Date,
      time: String,
      link: String,
    },
    resume: {
      type: String, // file path
    },
  },
  { timestamps: true }
);

applicationSchema.index({ recruitmentId: 1, studentId: 1 }, { unique: true });
applicationSchema.index({ studentId: 1 });

module.exports = mongoose.model('Application', applicationSchema);
