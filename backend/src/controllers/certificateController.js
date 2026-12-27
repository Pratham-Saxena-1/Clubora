const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Certificate = require('../models/Certificate');
const Club = require('../models/Club');
const EventRegistration = require('../models/EventRegistration');

const deleteCertFileIfLocal = (fileUrl) => {
  if (!fileUrl || fileUrl.startsWith('http')) return;
  try {
    const filePath = path.join(__dirname, '..', '..', fileUrl.replace(/^\//, ''));
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.warn('Could not delete certificate file:', err.message);
  }
};

exports.getMyCertificates = async (req, res, next) => {
  try {
    const certificates = await Certificate.find({ studentId: req.user.id })
      .populate('clubId', 'name logo')
      .sort('-issueDate');
    res.json(certificates);
  } catch (error) {
    next(error);
  }
};

exports.removeMyCertificate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: { message: 'Certificate not found', code: 'NOT_FOUND' } });
    }

    // 1. Check Certificate collection first
    const certDoc = await Certificate.findOne({ _id: id, studentId });
    if (certDoc) {
      deleteCertFileIfLocal(certDoc.fileUrl);

      if (certDoc.eventId) {
        await EventRegistration.updateMany(
          { studentId, eventId: certDoc.eventId },
          { $set: { certificate: null } }
        );
      }

      await Certificate.deleteOne({ _id: certDoc._id });
      return res.json({ message: 'Certificate removed successfully' });
    }

    // 2. Otherwise check EventRegistration collection
    const registration = await EventRegistration.findOne({ _id: id, studentId });
    if (registration && registration.certificate) {
      deleteCertFileIfLocal(registration.certificate);

      const certFilter = { studentId };
      if (registration.eventId) {
        certFilter.$or = [
          { eventId: registration.eventId },
          { fileUrl: registration.certificate }
        ];
      } else {
        certFilter.fileUrl = registration.certificate;
      }

      await Certificate.deleteMany(certFilter);

      registration.certificate = null;
      await registration.save();

      return res.json({ message: 'Certificate removed successfully' });
    }

    return res.status(404).json({ error: { message: 'Certificate not found', code: 'NOT_FOUND' } });
  } catch (error) {
    next(error);
  }
};

exports.verifyCertificate = async (req, res, next) => {
  try {
    const cert = await Certificate.findById(req.params.id)
      .populate('studentId', 'name email profilePic settings')
      .populate('clubId', 'name logo description instagram')
      .populate('eventId', 'title dateTime location description coverImage');

    if (!cert) {
      return res.status(404).json({ error: { message: 'Certificate not found or ID is invalid' }, valid: false });
    }

    res.json({
      valid: true,
      certificate: {
        id: cert._id,
        title: cert.title,
        issueDate: cert.issueDate,
        fileUrl: cert.fileUrl,
        student: {
          name: cert.studentId?.name || 'Distinguished Participant',
          email: cert.studentId?.email,
          profilePic: cert.studentId?.profilePic,
          regNumber: cert.studentId?.settings?.regNumber || cert.studentId?.regNumber
        },
        club: {
          name: cert.clubId?.name || 'Campus Club',
          logo: cert.clubId?.logo,
          description: cert.clubId?.description,
          instagram: cert.clubId?.instagram
        },
        event: {
          title: cert.eventId?.title || cert.title,
          dateTime: cert.eventId?.dateTime,
          location: cert.eventId?.location,
          coverImage: cert.eventId?.coverImage
        }
      }
    });
  } catch (error) {
    next(error);
  }
};
