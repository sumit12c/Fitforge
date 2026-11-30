import { Router, type Response } from 'express';
import { body } from 'express-validator';
import { User } from '../models/User.ts';
import { BodyMetric } from '../models/BodyMetric.ts';
import { Goal } from '../models/Goal.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { handleValidationErrors, sanitizeString, sanitizeStringArray } from '../middleware/validate.ts';
import {
  calculateAgeFromDob,
  calculateBmi,
  calculateConservativeTargets,
  getLocalDateKey,
} from '../utils/fitnessMath.ts';

const router = Router();

// GET /api/user/profile
router.get('/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  return res.json({
    success: true,
    user: {
      id: req.user!._id.toString(),
      fullName: req.user!.fullName,
      email: req.user!.email,
      dateOfBirth: req.user!.dateOfBirth,
      role: req.user!.role,
      onboardingCompleted: req.user!.onboardingCompleted,
      onboarding: req.user!.onboarding,
      reminders: req.user!.reminders,
    },
  });
});

// PUT /api/user/profile
router.put(
  '/profile',
  requireAuth,
  [
    body('fullName').optional().isString().trim().isLength({ min: 2, max: 120 }),
    body('dateOfBirth').optional().isISO8601(),
  ],
  handleValidationErrors,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = await User.findById(req.user!._id);
      if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

      if (req.body.fullName) user.fullName = sanitizeString(req.body.fullName, 120);
      if (req.body.dateOfBirth) user.dateOfBirth = new Date(req.body.dateOfBirth);

      await user.save();
      return res.json({
        success: true,
        message: 'Profile updated.',
        user: {
          id: user._id.toString(),
          fullName: user.fullName,
          email: user.email,
          dateOfBirth: user.dateOfBirth,
          role: user.role,
          onboardingCompleted: user.onboardingCompleted,
          onboarding: user.onboarding,
          reminders: user.reminders,
        },
      });
    } catch {
      return res.status(500).json({ success: false, message: 'Failed to update profile.' });
    }
  }
);

// POST /api/user/onboarding — Save or update multi-step onboarding & calculate initial targets
router.post('/onboarding', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = await User.findById(req.user!._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const { personal, health, fitnessGoals, nutritionPreferences } = req.body;
    const wasAlreadyOnboarded = user.onboardingCompleted;

    if (personal) {
      user.onboarding.personal = {
        gender: ['male', 'female', 'non_binary', 'prefer_not_to_say'].includes(personal.gender)
          ? personal.gender
          : 'prefer_not_to_say',
        heightCm: Math.max(100, Math.min(250, Number(personal.heightCm) || 170)),
        currentWeightKg: Math.max(25, Math.min(350, Number(personal.currentWeightKg) || 70)),
        activityLevel: ['sedentary', 'light', 'moderate', 'active', 'very_active'].includes(personal.activityLevel)
          ? personal.activityLevel
          : 'moderate',
        experienceLevel: ['Beginner', 'Intermediate', 'Advanced'].includes(personal.experienceLevel)
          ? personal.experienceLevel
          : 'Beginner',
      };
    }

    if (health) {
      const preferNot = Boolean(health.preferNotToDisclose);
      const consent = Boolean(health.consentGiven);
      user.onboarding.health = {
        consentGiven: consent,
        consentTimestamp: consent ? new Date() : user.onboarding.health.consentTimestamp,
        preferNotToDisclose: preferNot,
        conditions: preferNot || !consent ? [] : sanitizeStringArray(health.conditions),
        injuries: preferNot || !consent ? [] : sanitizeStringArray(health.injuries),
        mobilityLimitations: preferNot || !consent ? [] : sanitizeStringArray(health.mobilityLimitations),
        foodAllergies: preferNot || !consent ? [] : sanitizeStringArray(health.foodAllergies),
        dietaryRestrictions: preferNot || !consent ? [] : sanitizeStringArray(health.dietaryRestrictions),
        medications: preferNot || !consent ? '' : sanitizeString(health.medications, 400),
        exerciseRestrictions: preferNot || !consent ? '' : sanitizeString(health.exerciseRestrictions, 400),
      };
    }

    if (fitnessGoals) {
      user.onboarding.fitnessGoals = {
        primaryGoal: [
          'weight_loss',
          'muscle_gain',
          'weight_maintenance',
          'general_fitness',
          'strength_endurance',
        ].includes(fitnessGoals.primaryGoal)
          ? fitnessGoals.primaryGoal
          : 'general_fitness',
        startingWeightKg: Math.max(25, Math.min(350, Number(fitnessGoals.startingWeightKg) || user.onboarding.personal.currentWeightKg)),
        targetWeightKg: Math.max(25, Math.min(350, Number(fitnessGoals.targetWeightKg) || user.onboarding.personal.currentWeightKg)),
        targetDate: fitnessGoals.targetDate ? new Date(fitnessGoals.targetDate) : undefined,
        preferredWorkoutDays: sanitizeStringArray(fitnessGoals.preferredWorkoutDays, 7, 20),
        workoutLocation: fitnessGoals.workoutLocation === 'Home' ? 'Home' : 'Gym',
        preferredWorkoutDurationMin: Math.max(15, Math.min(180, Number(fitnessGoals.preferredWorkoutDurationMin) || 45)),
      };
    }

    if (nutritionPreferences) {
      user.onboarding.nutritionPreferences = {
        dietType: ['vegetarian', 'non_vegetarian', 'vegan', 'eggetarian', 'other'].includes(nutritionPreferences.dietType)
          ? nutritionPreferences.dietType
          : 'vegetarian',
        otherDietaryNotes: sanitizeString(nutritionPreferences.otherDietaryNotes, 300),
        allergies: sanitizeStringArray(nutritionPreferences.allergies),
        mealsPerDay: Math.max(1, Math.min(8, Number(nutritionPreferences.mealsPerDay) || 4)),
        preferredMealTimes: sanitizeStringArray(nutritionPreferences.preferredMealTimes, 8, 20),
      };
    }

    const age = calculateAgeFromDob(user.dateOfBirth);
    const targets = calculateConservativeTargets({
      age,
      gender: user.onboarding.personal.gender,
      heightCm: user.onboarding.personal.heightCm,
      weightKg: user.onboarding.personal.currentWeightKg,
      activityLevel: user.onboarding.personal.activityLevel,
      goalType: user.onboarding.fitnessGoals.primaryGoal,
      targetWeightKg: user.onboarding.fitnessGoals.targetWeightKg,
    });

    user.onboarding.targets = targets;
    user.onboardingCompleted = true;
    await user.save();

    // Seed initial historical BodyMetric & primary weight Goal on first onboarding completion
    if (!wasAlreadyOnboarded) {
      const tz = user.reminders?.timezone || 'UTC';
      const todayKey = getLocalDateKey(new Date(), tz);
      const { bmi, category } = calculateBmi(
        user.onboarding.personal.currentWeightKg,
        user.onboarding.personal.heightCm
      );
      await BodyMetric.create({
        userId: user._id,
        dateKey: todayKey,
        date: new Date(),
        weightKg: user.onboarding.personal.currentWeightKg,
        heightCm: user.onboarding.personal.heightCm,
        bmi,
        bmiCategory: category,
        notes: 'Initial onboarding baseline measurement',
      });

      const existingWeightGoal = await Goal.findOne({ userId: user._id, category: 'weight' });
      if (!existingWeightGoal) {
        await Goal.create({
          userId: user._id,
          title: 'Target Body Weight',
          category: 'weight',
          startValue: user.onboarding.fitnessGoals.startingWeightKg,
          currentValue: user.onboarding.personal.currentWeightKg,
          targetValue: user.onboarding.fitnessGoals.targetWeightKg,
          unit: 'kg',
          targetDate: user.onboarding.fitnessGoals.targetDate,
          status: 'active',
          notes: 'Created from onboarding fitness goals.',
        });
      }
    }

    return res.json({
      success: true,
      message: 'Onboarding profile saved and daily targets calculated.',
      onboarding: user.onboarding,
      onboardingCompleted: true,
    });
  } catch (err) {
    console.error('[Onboarding Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to save onboarding details.' });
  }
});

// DELETE /api/user/health-data — Erase sensitive voluntary health information
router.delete('/health-data', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = await User.findById(req.user!._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    user.onboarding.health = {
      consentGiven: false,
      preferNotToDisclose: true,
      conditions: [],
      injuries: [],
      mobilityLimitations: [],
      foodAllergies: [],
      dietaryRestrictions: [],
      medications: '',
      exerciseRestrictions: '',
    };
    await user.save();

    return res.json({
      success: true,
      message: 'Sensitive health information cleared from your profile.',
      health: user.onboarding.health,
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to delete health information.' });
  }
});

// PUT /api/user/reminders
router.put('/reminders', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = await User.findById(req.user!._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const { dailyWeightCheckIn, reminderTime, timezone, frequency } = req.body;
    user.reminders = {
      dailyWeightCheckIn: Boolean(dailyWeightCheckIn),
      reminderTime: typeof reminderTime === 'string' && /^\d{2}:\d{2}$/.test(reminderTime) ? reminderTime : '08:00',
      timezone: sanitizeString(timezone, 80) || 'UTC',
      frequency: ['daily', 'every_3_days', 'weekly'].includes(frequency) ? frequency : 'daily',
    };
    await user.save();

    return res.json({
      success: true,
      message: 'Reminder preferences updated.',
      reminders: user.reminders,
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to update reminder preferences.' });
  }
});

export default router;
