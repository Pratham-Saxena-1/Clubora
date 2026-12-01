const express = require('express');
const { getMyCertificates, removeMyCertificate, verifyCertificate } = require('../controllers/certificateController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Public verification route - accessible without authentication
router.get('/verify/:id', verifyCertificate);

router.get('/student/me', authenticate, authorize('Student'), getMyCertificates);
router.delete('/student/:id', authenticate, authorize('Student'), removeMyCertificate);

module.exports = router;
