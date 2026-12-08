import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { DataStore } from '../dataStore.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'jais_cart_secret_key_2026';

const isMongoConnected = () => mongoose.connection.readyState === 1;

// @route   POST /api/auth/signup
// @desc    Register a new user in database
router.post('/signup', async (req, res) => {
  try {
    const { username, phoneOrEmail, password } = req.body;

    if (!username || !phoneOrEmail || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields (username, phone/email, password).'
      });
    }

    if (password.length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 4 characters long.'
      });
    }

    if (isMongoConnected()) {
      const cleanUsername = username.trim();
      const normalizedInput = phoneOrEmail.trim().toLowerCase();

      const existing = await User.findOne({
        $or: [
          { phoneOrEmail: normalizedInput },
          { username: { $regex: new RegExp(`^${cleanUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } }
        ]
      });

      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'An account already exists with this Email/Phone or Username. Please Sign In!'
        });
      }

      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      const newUser = await User.create({
        username: cleanUsername,
        phoneOrEmail: normalizedInput,
        password: passwordHash
      });

      const token = jwt.sign(
        { id: newUser._id.toString(), username: newUser.username, phoneOrEmail: newUser.phoneOrEmail, role: newUser.role },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.status(201).json({
        success: true,
        message: 'Sign up successful! Account created.',
        token,
        user: {
          id: newUser._id.toString(),
          username: newUser.username,
          phoneOrEmail: newUser.phoneOrEmail,
          role: newUser.role
        }
      });
    }

    const result = await DataStore.signup({ username, phoneOrEmail, password });
    return res.status(201).json({
      success: true,
      message: 'Sign up successful! Account created.',
      token: result.token,
      user: result.user
    });

  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message || 'Signup failed.'
    });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user credentials
router.post('/login', async (req, res) => {
  try {
    const { phoneOrEmailOrUsername, password } = req.body;

    if (!phoneOrEmailOrUsername || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your Username/Phone and Password.'
      });
    }

    if (isMongoConnected()) {
      const query = phoneOrEmailOrUsername.trim().toLowerCase();
      const escapedQuery = phoneOrEmailOrUsername.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      const user = await User.findOne({
        $or: [
          { phoneOrEmail: query },
          { username: { $regex: new RegExp(`^${escapedQuery}$`, 'i') } }
        ]
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          code: 'ACCOUNT_NOT_FOUND',
          message: 'No registered account found with these credentials. Please Sign Up first to create your account!'
        });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          code: 'INVALID_PASSWORD',
          message: 'Login Failed: Incorrect password entered. Please try again.'
        });
      }

      const token = jwt.sign(
        { id: user._id.toString(), username: user.username, phoneOrEmail: user.phoneOrEmail, role: user.role },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.status(200).json({
        success: true,
        message: "Login successful! Welcome to JAI's Cart.",
        token,
        user: {
          id: user._id.toString(),
          username: user.username,
          phoneOrEmail: user.phoneOrEmail,
          role: user.role
        }
      });
    }

    const result = await DataStore.login({ phoneOrEmailOrUsername, password });
    return res.status(200).json({
      success: true,
      message: "Login successful! Welcome to JAI's Cart.",
      token: result.token,
      user: result.user
    });

  } catch (err) {
    const status = err.message === 'ACCOUNT_NOT_FOUND' ? 404 : 401;
    return res.status(status).json({
      success: false,
      code: err.message,
      message: err.customMessage || 'Login failed.'
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get logged in user info
router.get('/me', verifyToken, (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user
  });
});

export default router;
