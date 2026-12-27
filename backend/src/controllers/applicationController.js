const Application = require('../models/Application');
const Recruitment = require('../models/Recruitment');
const { requireOpenRole } = require('../utils/recruitment');
const { discardUploads } = require('../utils/uploads');
const { signResponseUploads } = require('../utils/fileAccess');

exports.createApplication = async (req, res, next) => {
  try {
    const { recruitmentId, answers } = req.body;
    const recruitment = await requireOpenRole(recruitmentId);
    if (recruitment?.formId) {
      discardUploads([req.file]);
      return res.status(400).json({
        error: { message: 'This role requires submitting its attached application form.', code: 'FORM_REQUIRED' }
      });
    }

    const existing = await Application.exists({ recruitmentId, studentId: req.user.id });
    if (existing) {
      discardUploads([req.file]);
      return res.status(409).json({
        error: { message: 'You have already applied for this recruitment role.', code: 'DUPLICATE_KEY' }
      });
    }

    let parsedAnswers = [];
    if (answers !== undefined) {
      try {
        parsedAnswers = typeof answers === 'string' ? JSON.parse(answers) : answers;
      } catch {
        discardUploads([req.file]);
        return res.status(400).json({ error: { message: 'Invalid answers JSON format.', code: 'VALIDATION_ERROR' } });
      }
    }

    let resume = undefined;
    if (req.file) {
      resume = `/uploads/resumes/${req.file.filename}`;
    }

    const application = await Application.create({
      recruitmentId,
      studentId: req.user.id,
      answers: parsedAnswers,
      resume
    });
    res.status(201).json(signResponseUploads(application));
  } catch (error) {
    discardUploads([req.file]);
    next(error);
  }
};

exports.getStudentApplications = async (req, res, next) => {
  try {
    if (req.user.id !== req.params.studentId) {
      return res.status(403).json({ error: { message: 'Forbidden', code: 'FORBIDDEN' } });
    }
    const applications = await Application.find({ studentId: req.params.studentId }).populate({
      path: 'recruitmentId',
      populate: { path: 'clubId', select: 'name logo' }
    }).populate({ path: 'formResponseId', populate: { path: 'formId' } });
    res.json(signResponseUploads(applications));
  } catch (error) {
    next(error);
  }
};

exports.getRecruitmentApplicants = async (req, res, next) => {
  try {
    const applications = await Application.find({ recruitmentId: req.params.recruitmentId })
      .populate('studentId', 'name email profilePic contactNumber settings')
      .populate({ path: 'formResponseId', populate: { path: 'formId' } });
    res.json(signResponseUploads(applications));
  } catch (error) {
    next(error);
  }
};

exports.updateApplicationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const application = await Application.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    ).populate('recruitmentId', 'title');
    if (!application) {
      return res.status(404).json({ error: { message: 'Application not found', code: 'NOT_FOUND' } });
    }

    // Notify student
    if (application.studentId) {
      const Notification = require('../models/Notification');
      await Notification.create({
        userId: application.studentId,
        text: `Your application for ${application.recruitmentId?.title || 'a role'} was updated to: ${status}`,
        type: 'system',
        link: '/student/dashboard'
      });
    }

    res.json(application);
  } catch (error) {
    next(error);
  }
};

exports.scheduleInterview = async (req, res, next) => {
  try {
    const { date, time, link } = req.body;
    const existing = await Application.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: { message: 'Application not found', code: 'NOT_FOUND' } });
    }

    const nextStatus = existing.status === 'Interviewed' ? 'Interviewed' : 'Interview Scheduled';
    const application = await Application.findByIdAndUpdate(
      req.params.id,
      { interview: { date, time, link }, status: nextStatus },
      { new: true, runValidators: true }
    ).populate('recruitmentId', 'title');

    if (application?.studentId) {
      const Notification = require('../models/Notification');
      const parsedDate = new Date(date);
      const formattedDate = Number.isFinite(parsedDate.getTime())
        ? parsedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : date;
      await Notification.create({
        userId: application.studentId,
        text: `Interview scheduled for ${application.recruitmentId?.title || 'your application'} on ${formattedDate} at ${time} (${link}).`,
        type: 'system',
        link: '/student/dashboard'
      });
    }

    res.json(application);
  } catch (error) {
    next(error);
  }
};

exports.getClubApplications = async (req, res, next) => {
  try {
    const Club = require('../models/Club');
    const club = await Club.findOne({ hostId: req.user.id });
    if (!club) return res.json([]);
    const recruitments = await Recruitment.find({ clubId: club._id });
    const recruitmentIds = recruitments.map(r => r._id);
    const applications = await Application.find({ recruitmentId: { $in: recruitmentIds } })
      .populate('studentId', 'name email profilePic contactNumber settings')
      .populate('recruitmentId', 'title type')
      .populate({ path: 'formResponseId', populate: { path: 'formId' } });
    res.json(signResponseUploads(applications));
  } catch (error) {
    next(error);
  }
};
