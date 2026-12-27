const Ticket = require('../models/Ticket');
const Notification = require('../models/Notification');
const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const Club = require('../models/Club');
const hostInbox = require('./hostInbox');

exports.createTicket = async (req, res, next) => {
  try {
    const { type = 'Support', eventId, clubId } = req.body;
    const payload = {
      ...req.body,
      type,
      userId: req.user.id,
    };

    if (type === 'Feedback') {
      if (!eventId) {
        return res.status(400).json({
          error: { message: 'Event ID is required when submitting feedback.', code: 'VALIDATION_ERROR' },
        });
      }

      const event = await Event.findById(eventId);
      if (!event) {
        return res.status(404).json({ error: { message: 'Event not found', code: 'NOT_FOUND' } });
      }

      const registration = await EventRegistration.findOne({ eventId, studentId: req.user.id });
      if (!registration || !registration.attended) {
        return res.status(403).json({
          error: {
            message: 'Feedback is only available after you attend and check in to the event.',
            code: 'ATTENDANCE_REQUIRED',
          },
        });
      }

      const existingFeedback = await Ticket.exists({
        userId: req.user.id,
        eventId,
        type: 'Feedback',
      });
      if (existingFeedback) {
        return res.status(409).json({
          error: {
            message: 'You have already submitted feedback for this event.',
            code: 'DUPLICATE_FEEDBACK',
          },
        });
      }

      payload.clubId = clubId || event.clubId;
    } else {
      if (!clubId) {
        return res.status(400).json({
          error: {
            message: 'Please select a campus club so your inquiry reaches a host inbox.',
            code: 'CLUB_REQUIRED',
          },
        });
      }

      const club = await Club.findById(clubId);
      if (!club) {
        return res.status(404).json({
          error: { message: 'Selected club was not found.', code: 'NOT_FOUND' },
        });
      }
    }

    const ticket = await Ticket.create(payload);

    if (ticket.clubId) {
      const club = await Club.findById(ticket.clubId);
      if (club && club.hostId) {
        await Notification.create({
          userId: club.hostId,
          text: `New query received: ${ticket.subject}`,
          type: 'system',
          link: '/host/support',
        });
      }
    }

    res.status(201).json(ticket);
  } catch (error) {
    next(error);
  }
};

exports.getMyTickets = async (req, res, next) => {
  try {
    const tickets = await Ticket.find({ userId: req.user.id })
      .populate('userId', 'name email settings regNumber')
      .populate('clubId', 'name logo')
      .populate('eventId', 'title')
      .sort({ createdAt: -1 });
    res.json(tickets);
  } catch (error) {
    next(error);
  }
};

exports.getAllTickets = async (req, res, next) => {
  try {
    const club = await Club.findOne({ hostId: req.user.id });


    if (!club) {
      return res.json([]);
    }

    const tickets = await Ticket.find({ clubId: club._id })
      .populate('userId', 'name email settings regNumber profilePic contactNumber')
      .populate('eventId', 'title')
      .sort({ createdAt: -1 });

    res.json(hostInbox(tickets));
  } catch (error) {
    next(error);
  }
};

exports.replyToTicket = async (req, res, next) => {
  try {
    const { text } = req.body;
    const ticket = await Ticket.findOne({ _id: req.params.id, type: { $ne: 'Feedback' } });
    if (!ticket) return res.status(404).json({ error: { message: 'Not found' } });


    ticket.messages.push({
      sender: req.user.name || (req.user.role === 'Host' ? 'Host' : 'User'),
      role: req.user.role === 'Host' ? 'host' : 'user',
      text,
    });
    await ticket.save();

    if (req.user.role === 'Host' && ticket.userId) {
      await Notification.create({
        userId: ticket.userId,
        text: `New reply on your ticket: ${ticket.subject}`,
        type: 'system',
        link: '/student/support',
      });
    }

    res.json(ticket);
  } catch (error) {
    next(error);
  }
};

exports.resolveTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findOneAndUpdate(
      { _id: req.params.id, type: { $ne: 'Feedback' } },
      { status: 'Resolved' },
      { new: true }
    );
    if (!ticket) return res.status(404).json({ error: { message: 'Not found' } });
    res.json(ticket);
  } catch (error) {
    next(error);
  }
};
