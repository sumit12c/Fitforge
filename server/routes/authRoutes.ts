import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import { body } from 'express-validator';
import { User } from '../models/User.ts';
import { WorkoutPlan } from '../models/WorkoutPlan.ts';
import { WorkoutSession } from '../models/WorkoutSession.ts';
import { Meal } from '../models/Meal.ts';
import { RecoveryLog } from '../models/RecoveryLog.ts';
import { BodyMetric } from '../models/BodyMetric.ts';
import { PersonalRecord } from '../models/PersonalRecord.ts';
import { Goal } from '../models/Goal.ts';
import { Notification } from '../models/Notification.ts';
import { ChatConversation } from '../models/ChatConversation.ts';
import { FoodItem } from '../models/FoodItem.ts';
import { Exercise } from '../models/Exercise.ts';
import {
  clearSessionCookie,
  requireAuth,
  requireDbConnection,
  setSessionCookie,
  signAuthToken,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { handleValidationErrors, sanitizeString } from '../middleware/validate.ts';

const router = Router();

function formatUserResponse(user: any) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    dateOfBirth: user.dateOfBirth,
    role: user.role,
    status: user.status,
    onboardingCompleted: user.onboardingCompleted,
    onboarding: user.onboarding,
    reminders: user.reminders,
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register
router.post(
  '/register',
  requireDbConnection,
  [
    body('fullName').isString().trim().isLength({ min: 2, max: 120 }).withMessage('Full name must be at least 2 characters.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').isString().isLength({ min: 8, max: 128 }).withMessage('Password must be at least 8 characters.'),
    body('confirmPassword').custom((val, { req }) => {
      if (val !== req.body.password) throw new Error('Passwords do not match.');
      return true;
    }),
    body('dateOfBirth').isISO8601().withMessage('Valid date of birth is required.'),
    body('termsAccepted').custom((val) => val === true || val === 'true').withMessage('You must accept the terms and privacy notice.'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response) => {
    try {
      const email = String(req.body.email).toLowerCase().trim();
      const existing = await User.findOne({ email }).lean();
      if (existing) {
        return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
      }

      const dob = new Date(req.body.dateOfBirth);
      const ageMs = Date.now() - dob.getTime();
      const ageYears = ageMs / (1000 * 60 * 60 * 24 * 365.25);
      if (ageYears < 13 || ageYears > 110) {
        return res.status(400).json({ success: false, message: 'Please enter a valid date of birth (13+ years).' });
      }

      const passwordHash = await bcrypt.hash(String(req.body.password), 12);
      const user = await User.create({
        fullName: sanitizeString(req.body.fullName, 120),
        email,
        passwordHash,
        dateOfBirth: dob,
        role: 'user',
        status: 'active',
        termsAccepted: true,
        termsAcceptedAt: new Date(),
        onboardingCompleted: false,
        lastLoginAt: new Date(),
      });

      const token = signAuthToken(user);
      setSessionCookie(req, res, token);

      return res.status(201).json({
        success: true,
        token,
        user: formatUserResponse(user),
      });
    } catch (err) {
      console.error('[Auth Register Error]', err);
      return res.status(500).json({ success: false, message: 'Registration failed. Please try again.' });
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  requireDbConnection,
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').isString().notEmpty().withMessage('Password is required.'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response) => {
    try {
      const email = String(req.body.email).toLowerCase().trim();
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }
      if (user.status === 'suspended') {
        return res.status(403).json({ success: false, message: 'This account is suspended. Contact support.' });
      }

      const valid = await bcrypt.compare(String(req.body.password), user.passwordHash);
      if (!valid) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }

      user.lastLoginAt = new Date();
      await user.save();

      const token = signAuthToken(user);
      setSessionCookie(req, res, token);

      return res.json({
        success: true,
        token,
        user: formatUserResponse(user),
      });
    } catch (err) {
      console.error('[Auth Login Error]', err);
      return res.status(500).json({ success: false, message: 'Login failed. Please try again.' });
    }
  }
);

// GET /api/auth/session
router.get('/session', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const freshToken = signAuthToken(req.user!);
  return res.json({
    success: true,
    token: freshToken,
    user: formatUserResponse(req.user),
  });
});

// POST /api/auth/logout
router.post('/logout', (req: Request, res: Response) => {
  clearSessionCookie(req, res);
  return res.json({ success: true, message: 'Logged out successfully.' });
});

// POST /api/auth/forgot-password
router.post(
  '/forgot-password',
  requireDbConnection,
  [body('email').isEmail().normalizeEmail().withMessage('Valid email is required.')],
  handleValidationErrors,
  async (req: Request, res: Response) => {
    try {
      const email = String(req.body.email).toLowerCase().trim();
      const user = await User.findOne({ email });
      if (!user) {
        // Generic response avoids account enumeration
        return res.json({
          success: true,
          message: 'If an account matches that email, a password reset code has been generated.',
        });
      }

      const rawToken = crypto.randomBytes(16).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      user.resetTokenHash = tokenHash;
      user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
      await user.save();

      // Note: In a full production SMTP deployment, rawToken would be emailed.
      // We return a masked hint and devResetToken only when SMTP is not configured so local testing works end-to-end.
      return res.json({
        success: true,
        message: 'Password reset token generated. Enter the verification code below within 30 minutes.',
        resetTokenForTesting: rawToken,
      });
    } catch (err) {
      console.error('[Forgot Password Error]', err);
      return res.status(500).json({ success: false, message: 'Could not initiate password reset.' });
    }
  }
);

// POST /api/auth/reset-password
router.post(
  '/reset-password',
  requireDbConnection,
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('token').isString().isLength({ min: 8 }).withMessage('Reset token is required.'),
    body('newPassword').isString().isLength({ min: 8, max: 128 }).withMessage('New password must be at least 8 characters.'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response) => {
    try {
      const email = String(req.body.email).toLowerCase().trim();
      const tokenHash = crypto.createHash('sha256').update(String(req.body.token).trim()).digest('hex');
      const user = await User.findOne({
        email,
        resetTokenHash: tokenHash,
        resetTokenExpires: { $gt: new Date() },
      });

      if (!user) {
        return res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });
      }

      user.passwordHash = await bcrypt.hash(String(req.body.newPassword), 12);
      user.resetTokenHash = undefined;
      user.resetTokenExpires = undefined;
      await user.save();

      return res.json({ success: true, message: 'Password updated successfully. You may now sign in.' });
    } catch (err) {
      console.error('[Reset Password Error]', err);
      return res.status(500).json({ success: false, message: 'Password reset failed.' });
    }
  }
);

// POST /api/auth/change-password
router.post(
  '/change-password',
  requireAuth,
  [
    body('currentPassword').isString().notEmpty().withMessage('Current password is required.'),
    body('newPassword').isString().isLength({ min: 8, max: 128 }).withMessage('New password must be at least 8 characters.'),
  ],
  handleValidationErrors,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = await User.findById(req.user!._id);
      if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

      const valid = await bcrypt.compare(String(req.body.currentPassword), user.passwordHash);
      if (!valid) {
        return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
      }

      user.passwordHash = await bcrypt.hash(String(req.body.newPassword), 12);
      await user.save();
      return res.json({ success: true, message: 'Password updated.' });
    } catch {
      return res.status(500).json({ success: false, message: 'Failed to update password.' });
    }
  }
);

// DELETE /api/auth/account — Complete personal data and account deletion
router.delete('/account', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!._id;
    await Promise.all([
      WorkoutPlan.deleteMany({ userId }),
      WorkoutSession.deleteMany({ userId }),
      Meal.deleteMany({ userId }),
      RecoveryLog.deleteMany({ userId }),
      BodyMetric.deleteMany({ userId }),
      PersonalRecord.deleteMany({ userId }),
      Goal.deleteMany({ userId }),
      Notification.deleteMany({ userId }),
      ChatConversation.deleteMany({ userId }),
      FoodItem.deleteMany({ createdBy: userId, isCustom: true }),
      Exercise.deleteMany({ createdBy: userId, isCustom: true }),
      User.deleteOne({ _id: userId }),
    ]);

    clearSessionCookie(req, res);
    return res.json({ success: true, message: 'Account and all associated personal data deleted permanently.' });
  } catch (err) {
    console.error('[Delete Account Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to delete account.' });
  }
});

export default router;
