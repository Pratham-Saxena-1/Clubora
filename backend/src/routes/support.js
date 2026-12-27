const express = require('express');
const { z } = require('zod');
const { createTicket, getMyTickets, getAllTickets, replyToTicket, resolveTicket } = require('../controllers/supportController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

const ticketSchema = z.object({
  subject: z.string().trim().min(1, 'Subject is required').max(200),
  description: z.string().trim().max(5000).optional(),
  type: z.enum(['Support', 'Feedback']).optional(),
  eventId: z.string().optional(),
  clubId: z.string().optional(),
});

const replySchema = z.object({
  text: z.string().trim().min(1, 'Reply message cannot be empty').max(5000),
});

router.post('/', authenticate, validate(ticketSchema), createTicket);
router.get('/me', authenticate, getMyTickets);
router.get('/all', authenticate, authorize('Host'), getAllTickets);
router.post('/:id/reply', authenticate, validate(replySchema), replyToTicket);
router.put('/:id/resolve', authenticate, authorize('Host'), resolveTicket);

module.exports = router;
