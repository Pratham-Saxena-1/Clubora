const express = require('express');
const { z } = require('zod');
const router = express.Router();
const formController = require('../controllers/formController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const upload = require('../middleware/upload');

const fieldSchema = z.object({
  id: z.string().trim().min(1),
  type: z.enum(['short_answer', 'long_answer', 'email', 'phone', 'number', 'dropdown', 'multiple_choice', 'checkboxes', 'date', 'url', 'file_upload']),
  label: z.string().trim().min(1).max(300),
  required: z.boolean().optional(),
  options: z.array(z.string().max(300)).optional(),
});

const createFormSchema = z.object({
  title: z.string().trim().min(1, 'Form title is required').max(200),
  description: z.string().max(2000).optional(),
  fields: z.array(fieldSchema).max(100),
});

const updateFormSchema = createFormSchema.partial();

router.post('/', authenticate, authorize('Host'), validate(createFormSchema), formController.createForm);
router.get('/:id', formController.getForm);
router.put('/:id', authenticate, authorize('Host'), validate(updateFormSchema), formController.updateForm);
router.get('/:id/responses', authenticate, authorize('Host'), formController.getFormResponses);
router.post('/:id/submit', authenticate, authorize('Student'), upload.any(), formController.submitFormResponse);

module.exports = router;
