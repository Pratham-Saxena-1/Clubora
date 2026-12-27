const express = require('express');
const router = express.Router();
const formController = require('../controllers/formController');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/', authenticate, authorize('Host'), formController.createForm);
router.get('/:id', formController.getForm);
router.put('/:id', authenticate, authorize('Host'), formController.updateForm);
router.get('/:id/responses', authenticate, authorize('Host'), formController.getFormResponses);
router.post('/:id/submit', authenticate, upload.any(), formController.submitFormResponse);

module.exports = router;
