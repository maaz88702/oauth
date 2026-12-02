const { verifyToken } = require('../config/jwt.js');
const User = require('../models/User.model');

const auth = async (req, res, next) => {
  let decoded;
  let token;
  try {
    const authHeader = req.headers.authorization;
    const bearerToken = /^Bearer\s+/i.test(authHeader || '')
      ? authHeader.replace(/^Bearer\s+/i, '').trim()
      : null;
    token = bearerToken || req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        message: 'No token provided. Unauthorized access.',
        success: false
      });
    }

    decoded = verifyToken(token);

    if (!decoded || !decoded.id) {
      return res.status(401).json({
        message: 'Invalid token or user ID missing.',
        success: false
      });
    }

  } catch (error) {
    return res.status(401).json({
      message: 'Token verification failed',
      success: false
    });
  }

  try {
    const user = await User.findById(decoded.id).select('authVersion');
    if (!user || Number(decoded.authVersion || 0) !== Number(user.authVersion || 0)) {
      return res.status(401).json({ message: 'Session expired. Please sign in again.', success: false });
    }

    req.user = decoded;
    req.token = token;
    return next();
  } catch (error) {
    console.error('Unable to verify authenticated user:', error);
    return res.status(500).json({ message: 'Unable to verify session.', success: false });
  }
};

const requireAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('role');

    if (!user) {
      return res.status(401).json({
        message: 'Account not found. Unauthorized access.',
        success: false
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        message: 'Admin access required.',
        success: false
      });
    }

    req.admin = user;
    next();
  } catch (error) {
    return res.status(401).json({
      message: 'Unable to verify admin access',
      success: false
    });
  }
};

module.exports = { auth, requireAdmin };
