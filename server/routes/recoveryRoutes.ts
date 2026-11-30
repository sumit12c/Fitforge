import { Router, type Response } from 'express';
import mongoose from 'mongoose';
import { body } from 'express-validator';
import { RecoveryLog } from '../models/RecoveryLog.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { handleValidationErrors, sanitizeString } from '../middleware/validate.ts';
import { generateRecoveryGuidance, getLocalDateKey } from '../utils/fitnessMath.ts';

const router = Router();

// GET /api/recovery
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limit = Math.min(90, Math.max(1, Number(req.query.limit) || 30));
    const logs = await RecoveryLog.find({ userId: req.user!._id })
      .sort({ dateKey: -1 })
      .limit(limit)
      .lean();
    return res.json({ success: true, logs });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load recovery logs.' });
  }
});

// POST /api/recovery — Upsert daily recovery check-in with rule-based non-medical guidance
router.post(
  '/',
  requireAuth,
  [
    body('sleepDurationHours').isFloat({ min: 0, max: 24 }),
    body('sleepQuality').isInt({ min: 1, max: 10 }),
    body('muscleSoreness').isInt({ min: 1, max: 10 }),
    body('fatigue').isInt({ min: 1, max: 10 }),
  ],
  handleValidationErrors,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const tz = req.user!.reminders?.timezone || 'UTC';
      const dateKey = sanitizeString(req.body.dateKey, 15) || getLocalDateKey(new Date(), tz);
      const sleepDurationHours = Number(req.body.sleepDurationHours);
      const sleepQuality = Number(req.body.sleepQuality);
      const muscleSoreness = Number(req.body.muscleSoreness);
      const fatigue = Number(req.body.fatigue);

      const guidance = generateRecoveryGuidance({
        sleepDurationHours,
        sleepQuality,
        muscleSoreness,
        fatigue,
      });

      const log = await RecoveryLog.findOneAndUpdate(
        { userId: req.user!._id, dateKey },
        {
          userId: req.user!._id,
          dateKey,
          date: new Date(`${dateKey}T08:00:00.000Z`),
          sleepDurationHours,
          sleepQuality,
          muscleSoreness,
          fatigue,
          notes: sanitizeString(req.body.notes, 1000),
          guidanceLevel: guidance.level,
          guidanceSummary: guidance.summary,
        },
        { upsert: true, new: true }
      );

      return res.status(201).json({ success: true, log });
    } catch {
      return res.status(500).json({ success: false, message: 'Failed to save recovery log.' });
    }
  }
);

// DELETE /api/recovery/:id
router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid log ID.' });
    }
    const deleted = await RecoveryLog.findOneAndDelete({ _id: req.params.id, userId: req.user!._id });
    if (!deleted) return res.status(404).json({ success: false, message: 'Recovery log not found.' });
    return res.json({ success: true, message: 'Recovery log deleted.' });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to delete recovery log.' });
  }
});

export default router;
