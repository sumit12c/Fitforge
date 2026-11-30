import { Router, type Response } from 'express';
import mongoose from 'mongoose';
import { body } from 'express-validator';
import { BodyMetric } from '../models/BodyMetric.ts';
import { Goal } from '../models/Goal.ts';
import { PersonalRecord } from '../models/PersonalRecord.ts';
import { WorkoutSession } from '../models/WorkoutSession.ts';
import { User } from '../models/User.ts';
import { Notification } from '../models/Notification.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { handleValidationErrors, sanitizeString } from '../middleware/validate.ts';
import { calculateBmi, getLocalDateKey } from '../utils/fitnessMath.ts';

const router = Router();

// GET /api/metrics/body — Full historical body metrics + weekly averages & progression summary
router.get('/body', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const metrics = await BodyMetric.find({ userId: req.user!._id })
      .sort({ date: -1 })
      .limit(180)
      .lean();

    const startingWeight =
      req.user!.onboarding?.fitnessGoals?.startingWeightKg ||
      (metrics.length > 0 ? metrics[metrics.length - 1].weightKg : null);
    const currentWeight =
      metrics.length > 0 ? metrics[0].weightKg : req.user!.onboarding?.personal?.currentWeightKg || null;
    const targetWeight = req.user!.onboarding?.fitnessGoals?.targetWeightKg || null;

    // Weekly average (last 7 days) & previous 7 days
    const now = Date.now();
    const last7 = metrics.filter((m) => now - new Date(m.date).getTime() <= 7 * 86400000);
    const prev7 = metrics.filter((m) => {
      const age = now - new Date(m.date).getTime();
      return age > 7 * 86400000 && age <= 14 * 86400000;
    });
    const last30 = metrics.filter((m) => now - new Date(m.date).getTime() <= 30 * 86400000);

    const avg = (arr: typeof metrics) =>
      arr.length ? Number((arr.reduce((s, m) => s + m.weightKg, 0) / arr.length).toFixed(2)) : null;

    const weeklyAvg = avg(last7);
    const prevWeeklyAvg = avg(prev7);
    const monthlyAvg = avg(last30);

    const totalChange =
      startingWeight !== null && currentWeight !== null
        ? Number((currentWeight - startingWeight).toFixed(2))
        : null;

    const weeklyTrend =
      weeklyAvg !== null && prevWeeklyAvg !== null
        ? Number((weeklyAvg - prevWeeklyAvg).toFixed(2))
        : null;

    return res.json({
      success: true,
      metrics,
      summary: {
        startingWeight,
        currentWeight,
        targetWeight,
        totalChange,
        weeklyAvg,
        prevWeeklyAvg,
        weeklyTrend,
        monthlyAvg,
        heightCm: req.user!.onboarding?.personal?.heightCm || 170,
      },
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load body metrics.' });
  }
});

// POST /api/metrics/body — Append new historical body measurement record
router.post(
  '/body',
  requireAuth,
  [
    body('weightKg').isFloat({ min: 25, max: 350 }).withMessage('Valid weight in kg is required.'),
    body('heightCm').optional().isFloat({ min: 100, max: 250 }),
  ],
  handleValidationErrors,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const tz = req.user!.reminders?.timezone || 'UTC';
      const dateKey = sanitizeString(req.body.dateKey, 15) || getLocalDateKey(new Date(), tz);
      const weightKg = Number(req.body.weightKg);
      const heightCm = Number(req.body.heightCm) || req.user!.onboarding?.personal?.heightCm || 170;
      const { bmi, category } = calculateBmi(weightKg, heightCm);

      const entry = await BodyMetric.create({
        userId: req.user!._id,
        dateKey,
        date: new Date(`${dateKey}T08:00:00.000Z`),
        weightKg,
        heightCm,
        bmi,
        bmiCategory: category,
        waistCm: req.body.waistCm ? Number(req.body.waistCm) : undefined,
        chestCm: req.body.chestCm ? Number(req.body.chestCm) : undefined,
        armsCm: req.body.armsCm ? Number(req.body.armsCm) : undefined,
        thighsCm: req.body.thighsCm ? Number(req.body.thighsCm) : undefined,
        bodyFatPercent: req.body.bodyFatPercent ? Number(req.body.bodyFatPercent) : undefined,
        notes: sanitizeString(req.body.notes, 500),
      });

      // Keep user's current weight synced & update active weight goal current value
      await User.updateOne(
        { _id: req.user!._id },
        {
          $set: {
            'onboarding.personal.currentWeightKg': weightKg,
            'onboarding.personal.heightCm': heightCm,
          },
        }
      );
      await Goal.updateMany(
        { userId: req.user!._id, category: 'weight', status: 'active' },
        { $set: { currentValue: weightKg } }
      );
      // Mark today's weight check-in notification as read if one exists
      await Notification.updateMany(
        { userId: req.user!._id, type: 'weight_checkin', dateKey },
        { $set: { read: true } }
      );

      return res.status(201).json({ success: true, metric: entry });
    } catch {
      return res.status(500).json({ success: false, message: 'Failed to save body metric.' });
    }
  }
);

// DELETE /api/metrics/body/:id
router.delete('/body/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid metric ID.' });
    }
    const deleted = await BodyMetric.findOneAndDelete({ _id: req.params.id, userId: req.user!._id });
    if (!deleted) return res.status(404).json({ success: false, message: 'Measurement record not found.' });
    return res.json({ success: true, message: 'Measurement record deleted.' });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to delete measurement record.' });
  }
});

// GET /api/metrics/goals
router.get('/goals', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const goals = await Goal.find({ userId: req.user!._id }).sort({ status: 1, createdAt: -1 }).lean();
    return res.json({ success: true, goals });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load goals.' });
  }
});

// POST /api/metrics/goals
router.post(
  '/goals',
  requireAuth,
  [
    body('title').isString().trim().isLength({ min: 2, max: 140 }),
    body('category').isIn(['weight', 'strength', 'consistency', 'nutrition', 'recovery']),
    body('currentValue').isFloat(),
    body('targetValue').isFloat(),
  ],
  handleValidationErrors,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const goal = await Goal.create({
        userId: req.user!._id,
        title: sanitizeString(req.body.title, 140),
        category: req.body.category,
        startValue: Number(req.body.startValue ?? req.body.currentValue),
        currentValue: Number(req.body.currentValue),
        targetValue: Number(req.body.targetValue),
        unit: sanitizeString(req.body.unit, 20) || 'kg',
        targetDate: req.body.targetDate ? new Date(req.body.targetDate) : undefined,
        status: 'active',
        notes: sanitizeString(req.body.notes, 500),
      });
      return res.status(201).json({ success: true, goal });
    } catch {
      return res.status(500).json({ success: false, message: 'Failed to create goal.' });
    }
  }
);

// PUT /api/metrics/goals/:id
router.put('/goals/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid goal ID.' });
    }
    const goal = await Goal.findOne({ _id: req.params.id, userId: req.user!._id });
    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found.' });

    if (req.body.title) goal.title = sanitizeString(req.body.title, 140);
    if (typeof req.body.currentValue === 'number') goal.currentValue = req.body.currentValue;
    if (typeof req.body.targetValue === 'number') goal.targetValue = req.body.targetValue;
    if (['active', 'completed', 'paused'].includes(req.body.status)) goal.status = req.body.status;
    if (typeof req.body.notes === 'string') goal.notes = sanitizeString(req.body.notes, 500);
    if (req.body.targetDate) goal.targetDate = new Date(req.body.targetDate);

    await goal.save();
    return res.json({ success: true, goal });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to update goal.' });
  }
});

// DELETE /api/metrics/goals/:id
router.delete('/goals/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid goal ID.' });
    }
    const deleted = await Goal.findOneAndDelete({ _id: req.params.id, userId: req.user!._id });
    if (!deleted) return res.status(404).json({ success: false, message: 'Goal not found.' });
    return res.json({ success: true, message: 'Goal deleted.' });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to delete goal.' });
  }
});

// GET /api/metrics/records — Personal records, workout streak & milestone achievements
router.get('/records', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const [records, completedSessions] = await Promise.all([
      PersonalRecord.find({ userId: req.user!._id }).sort({ achievedAt: -1 }).lean(),
      WorkoutSession.find({ userId: req.user!._id, status: 'completed' })
        .sort({ dateKey: -1 })
        .select('dateKey durationMinutes exercises planName')
        .lean(),
    ]);

    // Calculate current & longest daily/weekly workout streak from unique dateKeys
    const uniqueDates = Array.from(new Set(completedSessions.map((s) => s.dateKey))).sort().reverse();
    let currentStreak = 0;
    let longestStreak = 0;

    if (uniqueDates.length > 0) {
      // Check contiguous or 48h-tolerant training streaks (or exact day streaks)
      const sortedAsc = [...uniqueDates].sort();
      let tempStreak = 1;
      longestStreak = 1;
      for (let i = 1; i < sortedAsc.length; i++) {
        const prev = new Date(`${sortedAsc[i - 1]}T00:00:00Z`).getTime();
        const curr = new Date(`${sortedAsc[i]}T00:00:00Z`).getTime();
        const diffDays = Math.round((curr - prev) / 86400000);
        if (diffDays <= 2) {
          tempStreak++;
          if (tempStreak > longestStreak) longestStreak = tempStreak;
        } else {
          tempStreak = 1;
        }
      }

      // Current streak from today/yesterday
      const todayKey = getLocalDateKey(new Date(), req.user!.reminders?.timezone || 'UTC');
      const todayTime = new Date(`${todayKey}T00:00:00Z`).getTime();
      const latestTime = new Date(`${uniqueDates[0]}T00:00:00Z`).getTime();
      if (Math.round((todayTime - latestTime) / 86400000) <= 2) {
        currentStreak = 1;
        for (let i = 1; i < uniqueDates.length; i++) {
          const d1 = new Date(`${uniqueDates[i - 1]}T00:00:00Z`).getTime();
          const d2 = new Date(`${uniqueDates[i]}T00:00:00Z`).getTime();
          if (Math.round((d1 - d2) / 86400000) <= 2) currentStreak++;
          else break;
        }
      }
    }

    const totalSessions = completedSessions.length;
    const totalMinutes = completedSessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);

    const milestones = [
      { id: 'first_session', title: 'First Completed Workout', unlocked: totalSessions >= 1, progress: `${Math.min(1, totalSessions)} / 1` },
      { id: 'five_sessions', title: '5 Workouts Logged', unlocked: totalSessions >= 5, progress: `${Math.min(5, totalSessions)} / 5` },
      { id: 'twenty_sessions', title: '20 Workouts Milestone', unlocked: totalSessions >= 20, progress: `${Math.min(20, totalSessions)} / 20` },
      { id: 'first_pr', title: 'First Personal Record', unlocked: records.length >= 1, progress: `${Math.min(1, records.length)} / 1` },
      { id: 'streak_7', title: '7-Session Consistency Streak', unlocked: longestStreak >= 7, progress: `${Math.min(7, longestStreak)} / 7` },
    ];

    return res.json({
      success: true,
      records,
      stats: {
        totalSessions,
        totalMinutes,
        currentStreak,
        longestStreak,
        totalPRs: records.length,
      },
      milestones,
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load personal records.' });
  }
});

export default router;
