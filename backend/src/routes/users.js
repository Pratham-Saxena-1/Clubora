const express = require('express');
const { z } = require('zod');
const { getProfile, updateProfile, uploadProfilePic, deleteAccount, changePassword } = require('../controllers/userController');
const { authenticate, authorizeOwner } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const upload = require('../middleware/upload');

const router = express.Router();

const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  contactNumber: z.string().trim().max(30).optional(),
  settings: z.object({
    presidentEmail: z.string().trim().max(150).optional(),
    instagramUrl: z.string().trim().max(250).optional(),
    regNumber: z.string().trim().max(60).optional(),
    gender: z.string().trim().max(40).optional(),
    department: z.string().trim().max(100).optional(),
    year: z.string().trim().max(40).optional(),
  }).passthrough().optional(),
});

const changePasswordSchema = z.object({
  email: z.string().trim().email('Invalid email'),
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

const deleteAccountSchema = z.object({
  email: z.string().trim().email('Invalid email').optional(),
  password: z.string().min(1, 'Password confirmation is required'),
});

const isSelfProfile = (req) => req.user?.id === req.params.id;

router.get('/:id', authenticate, getProfile);
router.put('/:id', authenticate, validate(updateProfileSchema), updateProfile);
router.post('/:id/profile-pic', authenticate, authorizeOwner(isSelfProfile), upload.single('profilePic'), uploadProfilePic);
router.delete('/:id', authenticate, validate(deleteAccountSchema), deleteAccount);
router.put('/:id/password', authenticate, validate(changePasswordSchema), changePassword);

module.exports = router;
