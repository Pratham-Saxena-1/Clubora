const bcrypt = require('bcrypt');
const User = require('../models/User');
const { removeUpload, discardReqFiles } = require('../utils/uploads');
const { removeAccountData } = require('../utils/accountCleanup');
const { generateRefreshToken } = require('../utils/token');
const { getRefreshCookieOptions } = require('./authController');

exports.getProfile = async (req, res, next) => {
  try {
    if (req.user.id !== req.params.id) {
      return res.status(403).json({ error: { message: 'Forbidden', code: 'FORBIDDEN' } });
    }
    const user = await User.findById(req.params.id).select('-password -tokenVersion');
    if (!user) {
      return res.status(404).json({ error: { message: 'User not found', code: 'NOT_FOUND' } });
    }
    res.json(user);
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    // Cannot update email or password through this route
    const { name, contactNumber, settings } = req.body;

    // Only allow users to update their own profile
    if (req.user.id !== req.params.id) {
      return res.status(403).json({ error: { message: 'Cannot update another user profile', code: 'FORBIDDEN' } });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, contactNumber, settings },
      { new: true, runValidators: true }
    ).select('-password -tokenVersion');

    if (!user) {
      return res.status(404).json({ error: { message: 'User not found', code: 'NOT_FOUND' } });
    }

    res.json(user);
  } catch (error) {
    next(error);
  }
};

exports.uploadProfilePic = async (req, res, next) => {
  try {
    if (req.user.id !== req.params.id) {
      discardReqFiles(req);
      return res.status(403).json({ error: { message: 'Cannot update another user profile', code: 'FORBIDDEN' } });
    }

    if (!req.file) {
      return res.status(400).json({ error: { message: 'Please upload an image', code: 'BAD_REQUEST' } });
    }

    const previous = await User.findById(req.params.id).select('profilePic');
    if (!previous) {
      discardReqFiles(req);
      return res.status(404).json({ error: { message: 'User not found', code: 'NOT_FOUND' } });
    }
    const filePath = `/uploads/profile-pics/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { profilePic: filePath },
      { new: true }
    ).select('-password -tokenVersion');
    if (user) removeUpload(previous?.profilePic);

    res.json(user);
  } catch (error) {
    next(error);
  }
};

exports.deleteAccount = async (req, res, next) => {
  try {
    const userId = req.user.id;
    if (userId !== req.params.id) {
      return res.status(403).json({ error: { message: 'Cannot delete another user account', code: 'FORBIDDEN' } });
    }

    const { email, password } = req.body || {};
    if (!password) {
      return res.status(400).json({ error: { message: 'Password confirmation is required', code: 'VALIDATION_ERROR' } });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: { message: 'User not found', code: 'NOT_FOUND' } });
    }

    if (email && String(email).trim().toLowerCase() !== String(user.email).toLowerCase()) {
      return res.status(401).json({ error: { message: 'Incorrect email or password', code: 'UNAUTHORIZED' } });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: { message: 'Incorrect email or password', code: 'UNAUTHORIZED' } });
    }

    await removeAccountData(user);
    res.clearCookie('refreshToken', getRefreshCookieOptions(false));
    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    if (req.user.id !== req.params.id) {
      return res.status(403).json({ error: { message: 'Cannot change another user password', code: 'FORBIDDEN' } });
    }

    const { email, currentPassword, newPassword } = req.body;
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

      if (!normalizedEmail || !currentPassword || !newPassword) {
        return res.status(400).json({ error: { message: 'Email, current password, and new password are required', code: 'VALIDATION_ERROR' } });
      }
      if (String(newPassword).length < 6) {
        return res.status(400).json({ error: { message: 'New password must be at least 6 characters', code: 'VALIDATION_ERROR' } });
      }

      const user = await User.findById(req.user.id);
        if (!user || String(user.email).toLowerCase() !== normalizedEmail) {
          return res.status(401).json({ error: { message: 'Incorrect email provided', code: 'UNAUTHORIZED' } });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
          return res.status(401).json({ error: { message: 'Current password is incorrect', code: 'UNAUTHORIZED' } });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        user.password = hashedPassword;
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        await user.save();

        if (process.env.JWT_REFRESH_SECRET) {
          const nextRefresh = generateRefreshToken(user._id, user.tokenVersion);
          res.cookie('refreshToken', nextRefresh, getRefreshCookieOptions(true));
        }

        res.json({ message: 'Password changed successfully' });
      } catch (error) {
        next(error);
      }
    };
