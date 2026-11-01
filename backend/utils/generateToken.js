const jwt = require('jsonwebtoken');

/**
 * Generate a cryptographically signed JSON Web Token
 * @param {string|mongoose.Types.ObjectId} id - User identification payload
 * @returns {string} Encoded JWT token
 */
const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing in environment variables.');
  }

  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  });
};

module.exports = generateToken;
