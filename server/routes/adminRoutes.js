import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import User from '../models/User.js';
import { DataStore } from '../dataStore.js';
import { verifyToken, verifyAdminAccount, verifyAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'jais_cart_secret_key_2026';
const DB_FILE = path.join(process.cwd(), 'server', 'db_data.json');

const isMongoConnected = () => mongoose.connection.readyState === 1;

// Simple in-memory rate limit for failed PIN attempts (5 attempts -> 15 min lockout)
const pinAttempts = new Map();
const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// @route   POST /api/admin/login
// @desc    Step 1: Restricted admin-only login (still requires Security Code in Step 2)
router.post('/login', async (req, res) => {
  try {
    const { phoneOrEmailOrUsername, password } = req.body;

    if (!phoneOrEmailOrUsername || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your Admin Username/Phone and Password.'
      });
    }

    if (!isMongoConnected()) {
      return res.status(503).json({
        success: false,
        message: 'Database is not connected. Please try again shortly.'
      });
    }

    const query = phoneOrEmailOrUsername.trim().toLowerCase();
    const escapedQuery = phoneOrEmailOrUsername.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const user = await User.findOne({
      $or: [
        { phoneOrEmail: query },
        { username: { $regex: new RegExp(`^${escapedQuery}$`, 'i') } }
      ]
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin credentials.'
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin credentials.'
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. This portal is restricted to Admin accounts only.'
      });
    }

    const token = jwt.sign(
      {
        id: user._id.toString(),
        username: user.username,
        phoneOrEmail: user.phoneOrEmail,
        role: user.role,
        adminPinVerified: false
      },
      JWT_SECRET,
      { expiresIn: '2h' }
    );

    return res.status(200).json({
      success: true,
      pinRequired: true,
      message: 'Credentials verified. Please enter your Admin Security Code.',
      token,
      user: {
        id: user._id.toString(),
        username: user.username,
        phoneOrEmail: user.phoneOrEmail,
        role: user.role
      }
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message || 'Admin login failed.'
    });
  }
});

// @route   POST /api/admin/verify-pin
// @desc    Step 2: Verify Admin Security Code (from ADMIN_PIN env var) and unlock admin session
router.post('/verify-pin', verifyToken, verifyAdminAccount, (req, res) => {
  const configuredPin = (process.env.ADMIN_PIN || '').trim();
  if (!configuredPin) {
    return res.status(500).json({
      success: false,
      message: 'Admin Security Code is not configured on the server.'
    });
  }

  const key = `${req.user.id}:${req.ip || 'unknown'}`;
  const record = pinAttempts.get(key) || { count: 0, lockedUntil: 0 };
  const now = Date.now();

  if (record.lockedUntil > now) {
    const minsLeft = Math.ceil((record.lockedUntil - now) / 60000);
    return res.status(429).json({
      success: false,
      message: `Too many wrong attempts. Admin lock is active for ${minsLeft} more minute(s).`
    });
  }

  const submittedPin = String(req.body?.pin || '').trim();
  if (!submittedPin || !safeEqual(submittedPin, configuredPin)) {
    const nextCount = record.count + 1;
    if (nextCount >= MAX_PIN_ATTEMPTS) {
      pinAttempts.set(key, { count: 0, lockedUntil: now + LOCKOUT_MS });
      return res.status(429).json({
        success: false,
        message: 'Too many wrong Security Code attempts. Locked for 15 minutes.'
      });
    }
    pinAttempts.set(key, { count: nextCount, lockedUntil: 0 });
    return res.status(401).json({
      success: false,
      message: `Incorrect Security Code. ${MAX_PIN_ATTEMPTS - nextCount} attempt(s) remaining.`
    });
  }

  pinAttempts.delete(key);

  const unlockedToken = jwt.sign(
    {
      id: req.user.id,
      username: req.user.username,
      phoneOrEmail: req.user.phoneOrEmail,
      role: 'admin',
      adminPinVerified: true
    },
    JWT_SECRET,
    { expiresIn: '12h' }
  );

  return res.status(200).json({
    success: true,
    pinVerified: true,
    message: 'Admin session unlocked.',
    token: unlockedToken,
    user: {
      id: req.user.id,
      username: req.user.username,
      phoneOrEmail: req.user.phoneOrEmail,
      role: 'admin'
    }
  });
});

// @route   GET /api/admin/me
// @desc    Check admin account and whether Security Code has been unlocked
router.get('/me', verifyToken, verifyAdminAccount, (req, res) => {
  return res.status(200).json({
    success: true,
    pinVerified: Boolean(req.user.adminPinVerified),
    user: {
      id: req.user.id,
      username: req.user.username,
      phoneOrEmail: req.user.phoneOrEmail,
      role: req.user.role
    }
  });
});

// @route   GET /api/admin/users
// @desc    Get all registered users from MongoDB
router.get('/users', verifyToken, verifyAdmin, async (req, res) => {
  try {
    if (!isMongoConnected()) {
      return res.status(503).json({ success: false, message: 'Database not connected.' });
    }
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: users.length,
      users
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load users.' });
  }
});

// @route   PATCH /api/admin/users/:id/role
// @desc    Update a user's role
router.patch('/users/:id/role', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { role } = req.body;
    if (!['user', 'seller', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role.' });
    }
    if (req.params.id === req.user.id && role !== 'admin') {
      return res.status(400).json({ success: false, message: 'You cannot remove your own admin role.' });
    }
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.status(200).json({ success: true, user: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update role.' });
  }
});

// @route   DELETE /api/admin/users/:id
// @desc    Delete a user account
router.delete('/users/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own admin account.' });
    }
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.status(200).json({ success: true, message: 'User deleted successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete user.' });
  }
});

// @route   GET /api/admin/products
// @desc    Get all product listings for admin management
router.get('/products', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const products = await DataStore.getProducts({});
    return res.status(200).json({
      success: true,
      count: products.length,
      products
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load products.' });
  }
});

// @route   DELETE /api/admin/products/:id
// @desc    Admin force-delete any product listing
router.delete('/products/:id', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const productId = req.params.id;
    if (!fs.existsSync(DB_FILE)) {
      return res.status(404).json({ success: false, message: 'Product store not found.' });
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const db = JSON.parse(raw);
    const before = (db.products || []).length;
    db.products = (db.products || []).filter((p) => String(p._id || p.id) !== String(productId));
    if (db.products.length === before) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    return res.status(200).json({ success: true, message: 'Product deleted by admin.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete product.' });
  }
});

export default router;
