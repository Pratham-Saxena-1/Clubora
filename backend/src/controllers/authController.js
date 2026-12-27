const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { generateAccessToken, generateRefreshToken } = require('../utils/token');

function getRefreshCookieOptions(includeMaxAge = true) {
  const isProd = process.env.NODE_ENV === 'production';
  const options = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };
  if (includeMaxAge) {
    options.maxAge = 7 * 24 * 60 * 60 * 1000;
  }
  return options;
}

exports.getRefreshCookieOptions = getRefreshCookieOptions;

exports.signup = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    let user = await User.findOne({ email: normalizedEmail });
    if (user) {
      return res.status(400).json({ error: { message: 'User already exists', code: 'USER_EXISTS' } });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    user = await User.create({
      name: String(name || '').trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role
    });

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id, user.tokenVersion);

    res.cookie('refreshToken', refreshToken, getRefreshCookieOptions(true));

    res.status(201).json({
      accessToken,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, profilePic: user.profilePic }
    });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ error: { message: 'Invalid credentials', code: 'UNAUTHORIZED' } });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: { message: 'Invalid credentials', code: 'UNAUTHORIZED' } });
    }

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id, user.tokenVersion);

    res.cookie('refreshToken', refreshToken, getRefreshCookieOptions(true));

    res.json({
      accessToken,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, profilePic: user.profilePic }
    });
  } catch (error) {
    next(error);
  }
};

exports.refresh = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      return res.status(401).json({ error: { message: 'No refresh token provided', code: 'UNAUTHORIZED' } });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);

    if (!user || user.tokenVersion !== decoded.tokenVersion) {
      res.clearCookie('refreshToken', getRefreshCookieOptions(false));
      return res.status(401).json({ error: { message: 'Invalid refresh token', code: 'UNAUTHORIZED' } });
    }

    const accessToken = generateAccessToken(user._id, user.role);
    const nextRefreshToken = generateRefreshToken(user._id, user.tokenVersion);
    res.cookie('refreshToken', nextRefreshToken, getRefreshCookieOptions(true));
    res.json({ accessToken });
  } catch {
    res.clearCookie('refreshToken', getRefreshCookieOptions(false));
    res.status(401).json({ error: { message: 'Invalid refresh token', code: 'UNAUTHORIZED' } });
  }
};

exports.logout = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (refreshToken) {
      try {
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        await User.findOneAndUpdate(
          { _id: decoded.id, tokenVersion: decoded.tokenVersion },
          { $inc: { tokenVersion: 1 } }
        );
      } catch {
        // Token expired/invalid; clear cookie cleanly
      }
    }
    res.clearCookie('refreshToken', getRefreshCookieOptions(false));
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};
