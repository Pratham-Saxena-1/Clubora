const Recruitment = require('../models/Recruitment');
const { isOpen } = require('../utils/recruitment');

exports.getRecruitments = async (req, res, next) => {
  try {
    const recruitments = await Recruitment.find({ status: 'Open' }).populate('clubId', 'name logo').populate('formId');
    res.json(recruitments.filter(role => isOpen(role)));
  } catch (error) {
    next(error);
  }
};

exports.getClubRecruitments = async (req, res, next) => {
  try {
    const recruitments = await Recruitment.find({ clubId: req.params.clubId }).populate('clubId', 'name logo').populate('formId');
    // Keep closed roles in the host's history, without changing the stored status.
    res.json(recruitments.map(role => role.status === 'Open' && !isOpen(role)
      ? { ...role.toObject(), status: 'Expired' } : role));
  } catch (error) {
    next(error);
  }
};

exports.getRecruitment = async (req, res, next) => {
  try {
    const recruitment = await Recruitment.findById(req.params.id).populate('clubId', 'name logo').populate('formId');
    if (!recruitment) {
      return res.status(404).json({ error: { message: 'Recruitment not found', code: 'NOT_FOUND' } });
    }
    res.json(recruitment);
  } catch (error) {
    next(error);
  }
};

exports.createRecruitment = async (req, res, next) => {
  try {
    const recruitment = await Recruitment.create(req.body);
    res.status(201).json(recruitment);
  } catch (error) {
    next(error);
  }
};

exports.updateRecruitment = async (req, res, next) => {
  try {
    const recruitment = await Recruitment.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    res.json(recruitment);
  } catch (error) {
    next(error);
  }
};

exports.deleteRecruitment = async (req, res, next) => {
  try {
    const recruitment = await Recruitment.findByIdAndDelete(req.params.id);
    if (!recruitment) {
      return res.status(404).json({ error: { message: 'Recruitment not found', code: 'NOT_FOUND' } });
    }
    // Delete associated applications
    const Application = require('../models/Application');
    await Application.deleteMany({ recruitmentId: req.params.id });
    
    res.json({ message: 'Recruitment deleted successfully' });
  } catch (error) {
    next(error);
  }
};
