import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET || 'jais_cart_secret_key_2026';

export const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Access denied. Authorization token required.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ success: false, message: 'Invalid or expired session token. Please sign in again.' });
  }
};

export const verifyAdminAccount = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(req.user.id)) {
      const dbUser = await User.findById(req.user.id).select('role username phoneOrEmail');
      if (!dbUser || dbUser.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Forbidden. Admin access only.' });
      }
      req.user.role = dbUser.role;
      req.user.username = dbUser.username;
      req.user.phoneOrEmail = dbUser.phoneOrEmail;
      return next();
    }

    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Forbidden. Admin access only.' });
    }
    return next();
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Admin verification failed.' });
  }
};

export const verifyAdmin = async (req, res, next) => {
  await verifyAdminAccount(req, res, () => {
    if (!req.user.adminPinVerified) {
      return res.status(403).json({
        success: false,
        code: 'PIN_REQUIRED',
        message: 'Admin Security Code verification required.'
      });
    }
    return next();
  });
};
