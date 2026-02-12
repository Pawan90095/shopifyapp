const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Business = require('../models/Business');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const { BillingService } = require('../services/BillingService');
const winston = require('winston');

const router = express.Router();

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// JWT middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// User registration
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('firstName').trim().isLength({ min: 1 }),
  body('lastName').trim().isLength({ min: 1 }),
  body('businessName').trim().isLength({ min: 1 }),
  body('shopDomain').trim().isLength({ min: 1 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, firstName, lastName, businessName, shopDomain } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists with this email' });
    }

    // Check if business already exists
    const existingBusiness = await Business.findOne({ shopDomain });
    if (existingBusiness) {
      return res.status(400).json({ error: 'Business already exists with this shop domain' });
    }

    // Get starter plan
    const starterPlan = await SubscriptionPlan.findOne({ name: 'starter' });
    if (!starterPlan) {
      return res.status(500).json({ error: 'Starter plan not found' });
    }

    // Create business
    const business = new Business({
      shopDomain,
      shopName: businessName,
      shopEmail: email,
      businessName,
      businessEmail: email,
      subscription: {
        plan: 'starter',
        status: 'trial',
        trialEndsAt: new Date(Date.now() + starterPlan.trialDays * 24 * 60 * 60 * 1000)
      },
      limits: {
        maxRefundsPerMonth: starterPlan.limits.maxRefundsPerMonth,
        maxFraudChecksPerMonth: starterPlan.limits.maxFraudChecksPerMonth,
        maxUsers: starterPlan.limits.maxUsers,
        maxStorageMB: starterPlan.limits.maxStorageMB
      }
    });

    await business.save();

    // Create user
    const user = new User({
      email,
      password,
      firstName,
      lastName,
      businessId: business._id,
      role: 'owner',
      permissions: ['view_refunds', 'process_refunds', 'manage_settings', 'view_analytics', 'manage_billing', 'manage_users', 'admin_access']
    });

    await user.save();

    // Generate email verification token
    const verificationToken = user.generateEmailVerificationToken();
    await user.save();

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user._id, 
        email: user.email,
        businessId: business._id,
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Log activity
    user.addActivity('account_created', { businessId: business._id }, req.ip, req.get('User-Agent'));
    await user.save();

    logger.info('User registered successfully', {
      userId: user._id,
      businessId: business._id,
      email: user.email
    });

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        isEmailVerified: user.isEmailVerified
      },
      business: {
        id: business._id,
        shopDomain: business.shopDomain,
        shopName: business.shopName,
        subscription: business.subscription
      }
    });

  } catch (error) {
    logger.error('Registration error', error);
    res.status(500).json({ error: 'Registration failed', message: error.message });
  }
});

// User login
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').exists()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email }).populate('businessId');
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(401).json({ error: 'Account is suspended' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update last login
    user.updateLastLogin(req.ip);
    user.addActivity('login', {}, req.ip, req.get('User-Agent'));
    await user.save();

    const token = jwt.sign(
      { 
        userId: user._id, 
        email: user.email,
        businessId: user.businessId._id,
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    logger.info('User logged in successfully', {
      userId: user._id,
      email: user.email
    });

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        permissions: user.permissions,
        isEmailVerified: user.isEmailVerified,
        lastLoginAt: user.lastLoginAt
      },
      business: {
        id: user.businessId._id,
        shopDomain: user.businessId.shopDomain,
        shopName: user.businessId.shopName,
        subscription: user.businessId.subscription,
        isTrialActive: user.businessId.isTrialActive,
        trialDaysRemaining: user.businessId.trialDaysRemaining
      }
    });

  } catch (error) {
    logger.error('Login error', error);
    res.status(500).json({ error: 'Login failed', message: error.message });
  }
});

// Get current user
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).populate('businessId');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        permissions: user.permissions,
        isActive: user.isActive,
        isEmailVerified: user.isEmailVerified,
        avatar: user.avatar,
        preferences: user.preferences,
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt
      },
      business: {
        id: user.businessId._id,
        shopDomain: user.businessId.shopDomain,
        shopName: user.businessId.shopName,
        shopEmail: user.businessId.shopEmail,
        businessName: user.businessId.businessName,
        subscription: user.businessId.subscription,
        limits: user.businessId.limits,
        usage: user.businessId.usage,
        settings: user.businessId.settings,
        isTrialActive: user.businessId.isTrialActive,
        trialDaysRemaining: user.businessId.trialDaysRemaining
      }
    });
  } catch (error) {
    logger.error('Error fetching user profile', error);
    res.status(500).json({ error: 'Failed to fetch profile', message: error.message });
  }
});

// Update user profile
router.put('/profile', authenticateToken, [
  body('firstName').optional().trim().isLength({ min: 1 }),
  body('lastName').optional().trim().isLength({ min: 1 }),
  body('phoneNumber').optional().trim(),
  body('timezone').optional().isIn(['UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Asia/Tokyo']),
  body('language').optional().isIn(['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { firstName, lastName, phoneNumber, timezone, language, preferences } = req.body;

    if (firstName !== undefined) user.firstName = firstName;
    if (lastName !== undefined) user.lastName = lastName;
    if (phoneNumber !== undefined) user.phoneNumber = phoneNumber;
    if (timezone !== undefined) user.timezone = timezone;
    if (language !== undefined) user.language = language;
    if (preferences !== undefined) user.preferences = { ...user.preferences, ...preferences };

    await user.save();

    user.addActivity('profile_updated', { changes: Object.keys(req.body) }, req.ip, req.get('User-Agent'));

    logger.info('User profile updated', {
      userId: user._id,
      changes: Object.keys(req.body)
    });

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        phoneNumber: user.phoneNumber,
        timezone: user.timezone,
        language: user.language,
        preferences: user.preferences
      }
    });
  } catch (error) {
    logger.error('Error updating profile', error);
    res.status(500).json({ error: 'Failed to update profile', message: error.message });
  }
});

// Change password
router.put('/password', authenticateToken, [
  body('currentPassword').exists(),
  body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    user.addActivity('password_changed', {}, req.ip, req.get('User-Agent'));

    logger.info('Password changed successfully', {
      userId: user._id
    });

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    logger.error('Error changing password', error);
    res.status(500).json({ error: 'Failed to change password', message: error.message });
  }
});

// Request password reset
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(200).json({ message: 'If an account exists, a password reset email has been sent' });
    }

    const resetToken = user.generatePasswordResetToken();
    await user.save();

    // TODO: Send email with reset token
    logger.info('Password reset requested', {
      userId: user._id,
      resetToken: resetToken // In production, don't log the actual token
    });

    res.json({ message: 'If an account exists, a password reset email has been sent' });
  } catch (error) {
    logger.error('Error requesting password reset', error);
    res.status(500).json({ error: 'Failed to process password reset', message: error.message });
  }
});

// Reset password
router.post('/reset-password', [
  body('token').exists(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { token, password } = req.body;
    
    // Hash the token to match stored version
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    user.addActivity('password_reset', {}, req.ip, req.get('User-Agent'));

    logger.info('Password reset successfully', {
      userId: user._id
    });

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    logger.error('Error resetting password', error);
    res.status(500).json({ error: 'Failed to reset password', message: error.message });
  }
});

module.exports = router;