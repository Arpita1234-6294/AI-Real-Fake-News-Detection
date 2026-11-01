const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Authentication middleware to verify JWT and attach user context to request
 */
const protect = async (req, res, next) => {
  let token;

  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized: No authentication token provided in request headers.',
    });
  }

  try {
    // Verify token validity and expiration
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch user without password field and bind to request object
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized: User account associated with this token no longer exists.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    let message = 'Not authorized: Token verification failed.';

    if (error.name === 'TokenExpiredError') {
      message = 'Not authorized: Token has expired. Please log in again.';
    } else if (error.name === 'JsonWebTokenError') {
      message = 'Not authorized: Invalid token signature.';
    }

    return res.status(401).json({
      success: false,
      message,
    });
  }
};

/**
 * Role-based authorization middleware restricting access to administrators
 */
const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: Access denied. Administrator privileges required.',
    });
  }
};

module.exports = { protect, admin };
