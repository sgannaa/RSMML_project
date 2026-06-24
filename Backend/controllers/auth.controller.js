const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');


// Generate JWT Token
const generateToken = (user) => {

  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      email: user.email
    },
    process.env.JWT_SECRET,
    {
      expiresIn: '7d'
    }
  );

};


// ================= REGISTER USER =================
exports.registerUser = async (req, res, next) => {

  try {

    const {
      name,
      email,
      password,
      role
    } = req.body;

    // Validation
    if (!name || !email || !password) {

      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });

    }

    // Check existing user
    const existingUser = await User.findOne({ email });

    if (existingUser) {

      return res.status(400).json({
        success: false,
        message: 'User already exists'
      });

    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || 'Viewer'
    });

    // Remove password from response
    const userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token: generateToken(user),
      user: userResponse
    });

  } catch (error) {

    next(error);

  }

};


// ================= LOGIN USER =================
exports.loginUser = async (req, res, next) => {

  try {

    const {
      email,
      password
    } = req.body;

    // Validation
    if (!email || !password) {

      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });

    }

    // Find user
    const user = await User.findOne({ email });

    if (!user) {

      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });

    }

    // Compare passwords
    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {

      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });

    }

    // Remove password from response
    const userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token: generateToken(user),
      user: userResponse
    });

  } catch (error) {

    next(error);

  }

};


// ================= GET PROFILE =================
exports.getProfile = async (req, res, next) => {

  try {

    const user = await User.findById(req.user.id)
      .select('-password');

    if (!user) {

      return res.status(404).json({
        success: false,
        message: 'User not found'
      });

    }

    res.status(200).json({
      success: true,
      user
    });

  } catch (error) {

    next(error);

  }

};