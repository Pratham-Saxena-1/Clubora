const fs = require('fs');
const Form = require('../models/Form');
const FormResponse = require('../models/FormResponse');
const Club = require('../models/Club');
const Application = require('../models/Application');
const EventRegistration = require('../models/EventRegistration');

function unlinkFiles(files = []) {
  for (const file of files) {
    if (file?.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch {
        // Best-effort cleanup of rejected upload
      }
    }
  }
}

function validateRequiredAnswers(form, answers) {
  const answerMap = new Map((answers || []).map(a => [a.fieldId, a.value]));
  for (const field of form.fields || []) {
    if (!field.required) continue;
    const val = answerMap.get(field.id);
    if (field.type === 'checkboxes') {
      if (!Array.isArray(val) || val.length === 0) {
        return `Please select at least one option for "${field.label}".`;
      }
      continue;
    }
    if (val === undefined || val === null || String(val).trim() === '') {
      return `"${field.label}" is required.`;
    }
  }
  return null;
}

exports.createForm = async (req, res, next) => {
  try {
    const club = await Club.findOne({ hostId: req.user.id });
    if (!club) {
      return res.status(403).json({ error: { message: 'Club profile required to create forms' } });
    }

    const { title, description, fields } = req.body;
    const form = await Form.create({
      clubId: club._id,
      title,
      description,
      fields
    });

    res.status(201).json(form);
  } catch (error) {
    next(error);
  }
};

exports.getForm = async (req, res, next) => {
  try {
    const form = await Form.findById(req.params.id);
    if (!form) {
      return res.status(404).json({ error: { message: 'Form not found' } });
    }
    res.json(form);
  } catch (error) {
    next(error);
  }
};

exports.updateForm = async (req, res, next) => {
  try {
    const club = await Club.findOne({ hostId: req.user.id });
    const form = await Form.findById(req.params.id);

    if (!form) return res.status(404).json({ error: { message: 'Form not found' } });
    if (!club || form.clubId.toString() !== club._id.toString()) {
      return res.status(403).json({ error: { message: 'Forbidden' } });
    }

    const { title, description, fields } = req.body;
    form.title = title || form.title;
    form.description = description || form.description;
    form.fields = fields || form.fields;

    await form.save();
    res.json(form);
  } catch (error) {
    next(error);
  }
};

exports.getFormResponses = async (req, res, next) => {
  try {
    const club = await Club.findOne({ hostId: req.user.id });
    const form = await Form.findById(req.params.id);

    if (!form) return res.status(404).json({ error: { message: 'Form not found' } });
    if (!club || form.clubId.toString() !== club._id.toString()) {
      return res.status(403).json({ error: { message: 'Forbidden' } });
    }

    const responses = await FormResponse.find({ formId: form._id }).populate('studentId', 'name email');
    res.json(responses);
  } catch (error) {
    next(error);
  }
};

exports.submitFormResponse = async (req, res, next) => {
  const uploadedFiles = Array.isArray(req.files) ? req.files : (req.file ? [req.file] : []);

  try {
    const { contextType, contextId } = req.body;
    const formId = req.params.id || req.body.formId;

    const form = await Form.findById(formId);
    if (!form) {
      unlinkFiles(uploadedFiles);
      return res.status(404).json({ error: { message: 'Form not found', code: 'NOT_FOUND' } });
    }

    let parsedAnswers = req.body.answers;
    if (typeof parsedAnswers === 'string') {
      try {
        parsedAnswers = JSON.parse(parsedAnswers);
      } catch {
        parsedAnswers = [];
      }
    }
    if (!Array.isArray(parsedAnswers)) {
      parsedAnswers = [];
    }

    const paymentScreenshotFile = uploadedFiles.find(f => f.fieldname === 'paymentScreenshot');
    const legacyNamedFiles = uploadedFiles.filter(f => f.fieldname === 'file' || f.fieldname === 'files');
    const consumedLegacy = new Set();

    // Map per-field uploads (`file_<fieldId>`) directly to their corresponding fieldId
    for (const file of uploadedFiles) {
      if (!file.fieldname.startsWith('file_')) continue;
      const fieldId = file.fieldname.slice(5);
      const url = `/uploads/${file.filename}`;
      const existingAns = parsedAnswers.find(a => a.fieldId === fieldId);
      if (existingAns) {
        existingAns.value = url;
      } else {
        parsedAnswers.push({ fieldId, value: url });
      }
    }

    // Backwards-compatible handling for generic `'file'` uploads
    for (const file of legacyNamedFiles) {
      const url = `/uploads/${file.filename}`;
      const match = parsedAnswers.find(
        (ans, idx) => !consumedLegacy.has(idx) && ans.value === file.originalname
      );
      if (match) {
        consumedLegacy.add(parsedAnswers.indexOf(match));
        match.value = url;
      } else if (contextType !== 'Event' || paymentScreenshotFile) {
        parsedAnswers.push({ fieldId: 'uploaded_file', value: url });
      }
    }

    // Check required fields including checkboxes
    const validationErr = validateRequiredAnswers(form, parsedAnswers);
    if (validationErr) {
      unlinkFiles(uploadedFiles);
      return res.status(400).json({ error: { message: validationErr, code: 'VALIDATION_ERROR' } });
    }

    // Pre-check duplicates and event existence BEFORE creating FormResponse so retries leave no orphans
    let targetEvent = null;
    if (contextType === 'Recruitment') {
      const duplicateApp = await Application.exists({ recruitmentId: contextId, studentId: req.user.id });
      if (duplicateApp) {
        unlinkFiles(uploadedFiles);
        return res.status(409).json({
          error: { message: 'You have already applied for this recruitment role.', code: 'DUPLICATE_KEY' }
        });
      }
    } else if (contextType === 'Event') {
      const Event = require('../models/Event');
      targetEvent = await Event.findById(contextId);
      if (!targetEvent) {
        unlinkFiles(uploadedFiles);
        return res.status(404).json({ error: { message: 'Event not found', code: 'NOT_FOUND' } });
      }
      const duplicateReg = await EventRegistration.exists({ eventId: contextId, studentId: req.user.id });
      if (duplicateReg) {
        unlinkFiles(uploadedFiles);
        return res.status(409).json({
          error: { message: 'You are already registered for this event.', code: 'DUPLICATE_KEY' }
        });
      }
    }

    const formResponse = await FormResponse.create({
      formId,
      studentId: req.user.id,
      answers: parsedAnswers,
    });

    if (contextType === 'Recruitment') {
      try {
        const application = await Application.create({
          recruitmentId: contextId,
          studentId: req.user.id,
          formResponseId: formResponse._id,
        });
        return res.status(201).json({ formResponse, application });
      } catch (err) {
        await FormResponse.findByIdAndDelete(formResponse._id);
        unlinkFiles(uploadedFiles);
        throw err;
      }
    }

    if (contextType === 'Event') {
      const resolvedPaymentFile = paymentScreenshotFile
        || (targetEvent?.isPaid && !legacyNamedFiles.some(f => parsedAnswers.some(a => a.value === `/uploads/${f.filename}`))
          ? legacyNamedFiles[0]
          : null);

      const payload = {
        eventId: contextId,
        studentId: req.user.id,
        formResponseId: formResponse._id,
      };
      if (resolvedPaymentFile) {
        payload.paymentScreenshot = `/uploads/${resolvedPaymentFile.filename}`;
      }

      try {
        const registration = await EventRegistration.create(payload);
        if (targetEvent && !targetEvent.isPaid) {
          const { confirmAndAttachQR } = require('../utils/qrHelper');
          await confirmAndAttachQR(registration, targetEvent.title);
        }
        return res.status(201).json({ formResponse, registration });
      } catch (err) {
        await FormResponse.findByIdAndDelete(formResponse._id);
        unlinkFiles(uploadedFiles);
        throw err;
      }
    }

    res.status(201).json(formResponse);
  } catch (error) {
    unlinkFiles(uploadedFiles);
    next(error);
  }
};
