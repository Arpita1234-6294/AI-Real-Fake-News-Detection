const User = require('../models/User');
const generateToken = require('../utils/generateToken');

// RFC 5322 regex for fast pre-validation before query
const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

/**
 * @desc    Register a new user account
 * @route   POST /api/auth/register
 * @access  Public
 */
const registerUser = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;
    const name = req.body.name || req.body.username;

    console.log(`[Auth Debug] Registration attempt received for email: "${email || ''}", name: "${name || ''}"`);

    // Validate presence of required fields
    if (!name || !email || !password) {
      console.warn('[Auth Debug] Registration failed: Missing name, email, or password.');
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password.',
      });
    }

    // Validate email format
    const normalizedEmail = email.trim().toLowerCase();
    if (!emailRegex.test(normalizedEmail)) {
      console.warn(`[Auth Debug] Registration failed: Invalid email format "${normalizedEmail}".`);
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    // Validate password strength minimum
    if (password.length < 6) {
      console.warn('[Auth Debug] Registration failed: Password shorter than 6 characters.');
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    // Check if user already exists
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      console.warn(`[Auth Debug] Registration failed: Account with email "${normalizedEmail}" already exists.`);
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    // Create user (password hashed automatically via pre-save hook)
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: role && ['user', 'admin'].includes(role) ? role : 'user',
    });

    const token = generateToken(user._id);

    const userPayload = {
      _id: user._id,
      id: user._id,
      name: user.name,
      username: user.name,
      email: user.email,
      role: user.role,
    };

    console.log(`[Auth Debug] User registered successfully with ID: ${user._id}`);

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      token,
      user: userPayload,
      data: {
        ...userPayload,
        token,
      },
    });
  } catch (error) {
    console.error('[Auth Debug Error] Unexpected error during registerUser execution:', error);
    next(error);
  }
};

/**
 * @desc    Authenticate user and retrieve access token
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = async (req, res, next) => {
  try {
    const identifier = req.body.email || req.body.username || req.body.identifier;
    const password = req.body.password;

    console.log(`[Auth Debug] Login attempt received for identifier: "${identifier || ''}"`);

    if (!identifier || !password) {
      console.warn('[Auth Debug] Login failed: Missing identifier or password in request body.');
      return res.status(400).json({
        success: false,
        message: 'Please provide both email/username and password.',
      });
    }

    const trimmedIdentifier = identifier.trim();
    const normalizedEmail = trimmedIdentifier.toLowerCase();

    // Query user by email OR name/username, explicitly selecting password field
    const user = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { name: { $regex: new RegExp(`^${trimmedIdentifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } },
      ],
    }).select('+password');

    if (!user) {
      console.warn(
        `[Auth Debug] User lookup result: Not Found for identifier "${trimmedIdentifier}" in collection "users".`
      );
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password credentials.',
      });
    }

    console.log(
      `[Auth Debug] User lookup result: Found user "${user.name}" (ID: ${user._id}, Email: ${user.email}).`
    );

    const isMatch = await user.matchPassword(password);
    console.log(
      `[Auth Debug] Bcrypt comparison result for user "${user.email}": ${isMatch ? 'MATCHED' : 'FAILED'}`
    );

    if (!isMatch) {
      console.warn(`[Auth Debug] Authentication failed: Password mismatch for user "${user.email}".`);
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password credentials.',
      });
    }

    const token = generateToken(user._id);
    console.log(`[Auth Debug] Token successfully generated for user ID: ${user._id}`);

    const userPayload = {
      _id: user._id,
      id: user._id,
      name: user.name,
      username: user.name,
      email: user.email,
      role: user.role,
    };

    return res.status(200).json({
      success: true,
      message: 'Authentication successful.',
      token,
      user: userPayload,
      data: {
        ...userPayload,
        token,
      },
    });
  } catch (error) {
    console.error('[Auth Debug Error] Unexpected error during loginUser execution:', error);
    next(error);
  }
};

/**
 * @desc    Get current logged in user profile
 * @route   GET /api/auth/profile
 * @access  Private
 */
const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        _id: user._id,
        id: user._id,
        name: user.name,
        username: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
};
