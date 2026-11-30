import { Router, type Response } from 'express';
import mongoose from 'mongoose';
import { body } from 'express-validator';
import { WorkoutPlan } from '../models/WorkoutPlan.ts';
import { WorkoutSession } from '../models/WorkoutSession.ts';
import { PersonalRecord } from '../models/PersonalRecord.ts';
import { Notification } from '../models/Notification.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { handleValidationErrors, sanitizeString, sanitizeStringArray } from '../middleware/validate.ts';
import { getLocalDateKey } from '../utils/fitnessMath.ts';

const router = Router();

// GET /api/workouts/templates — Predefined templates
router.get('/templates', requireAuth, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const templates = await WorkoutPlan.find({ isTemplate: true }).sort({ name: 1 }).lean();
    return res.json({ success: true, templates });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to fetch workout templates.' });
  }
});

// POST /api/workouts/templates/:id/clone — Customize/adopt a template
router.post('/templates/:id/clone', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid template ID.' });
    }
    const tpl = await WorkoutPlan.findOne({ _id: req.params.id, isTemplate: true }).lean();
    if (!tpl) return res.status(404).json({ success: false, message: 'Template not found.' });

    const cloned = await WorkoutPlan.create({
      userId: req.user!._id,
      name: sanitizeString(req.body.name, 140) || tpl.name,
      description: tpl.description,
      splitType: tpl.splitType,
      isTemplate: false,
      workoutLocation: tpl.workoutLocation,
      estimatedDurationMin: tpl.estimatedDurationMin,
      scheduledDays: tpl.scheduledDays,
      status: 'active',
      exercises: tpl.exercises,
    });

    return res.status(201).json({ success: true, plan: cloned });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to clone template.' });
  }
});

// GET /api/workouts/plans
router.get('/plans', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const plans = await WorkoutPlan.find({ userId: req.user!._id, isTemplate: false })
      .sort({ updatedAt: -1 })
      .lean();
    return res.json({ success: true, plans });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load workout plans.' });
  }
});

// POST /api/workouts/plans
router.post(
  '/plans',
  requireAuth,
  [
    body('name').isString().trim().isLength({ min: 2, max: 140 }).withMessage('Plan name is required.'),
    body('exercises').isArray({ min: 1 }).withMessage('Include at least one exercise.'),
  ],
  handleValidationErrors,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const exercises = (req.body.exercises as any[]).map((ex) => ({
        exerciseId: mongoose.isValidObjectId(ex.exerciseId) ? ex.exerciseId : undefined,
        exerciseName: sanitizeString(ex.exerciseName, 140),
        muscleGroup: sanitizeString(ex.muscleGroup, 40) || 'Full body',
        targetSets: Math.max(1, Math.min(20, Number(ex.targetSets) || 3)),
        targetReps: Math.max(1, Math.min(100, Number(ex.targetReps) || 10)),
        targetWeightKg: Math.max(0, Math.min(1000, Number(ex.targetWeightKg) || 0)),
        restSeconds: Math.max(15, Math.min(600, Number(ex.restSeconds) || 90)),
        notes: sanitizeString(ex.notes, 200),
      }));

      const plan = await WorkoutPlan.create({
        userId: req.user!._id,
        name: sanitizeString(req.body.name, 140),
        description: sanitizeString(req.body.description, 500),
        splitType: sanitizeString(req.body.splitType, 60) || 'Custom',
        isTemplate: false,
        workoutLocation: req.body.workoutLocation === 'Home' ? 'Home' : 'Gym',
        estimatedDurationMin: Math.max(10, Math.min(240, Number(req.body.estimatedDurationMin) || 45)),
        scheduledDays: sanitizeStringArray(req.body.scheduledDays, 7, 20),
        status: 'active',
        exercises,
      });

      return res.status(201).json({ success: true, plan });
    } catch {
      return res.status(500).json({ success: false, message: 'Failed to create workout plan.' });
    }
  }
);

// PUT /api/workouts/plans/:id
router.put('/plans/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid plan ID.' });
    }
    const plan = await WorkoutPlan.findOne({ _id: req.params.id, userId: req.user!._id, isTemplate: false });
    if (!plan) return res.status(404).json({ success: false, message: 'Workout plan not found.' });

    if (req.body.name) plan.name = sanitizeString(req.body.name, 140);
    if (typeof req.body.description === 'string') plan.description = sanitizeString(req.body.description, 500);
    if (typeof req.body.splitType === 'string') plan.splitType = sanitizeString(req.body.splitType, 60);
    if (req.body.workoutLocation === 'Home' || req.body.workoutLocation === 'Gym') {
      plan.workoutLocation = req.body.workoutLocation;
    }
    if (req.body.estimatedDurationMin) {
      plan.estimatedDurationMin = Math.max(10, Math.min(240, Number(req.body.estimatedDurationMin)));
    }
    if (Array.isArray(req.body.scheduledDays)) {
      plan.scheduledDays = sanitizeStringArray(req.body.scheduledDays, 7, 20);
    }
    if (Array.isArray(req.body.exercises) && req.body.exercises.length > 0) {
      plan.exercises = req.body.exercises.map((ex: any) => ({
        exerciseId: mongoose.isValidObjectId(ex.exerciseId) ? ex.exerciseId : undefined,
        exerciseName: sanitizeString(ex.exerciseName, 140),
        muscleGroup: sanitizeString(ex.muscleGroup, 40) || 'Full body',
        targetSets: Math.max(1, Math.min(20, Number(ex.targetSets) || 3)),
        targetReps: Math.max(1, Math.min(100, Number(ex.targetReps) || 10)),
        targetWeightKg: Math.max(0, Math.min(1000, Number(ex.targetWeightKg) || 0)),
        restSeconds: Math.max(15, Math.min(600, Number(ex.restSeconds) || 90)),
        notes: sanitizeString(ex.notes, 200),
      }));
    }

    await plan.save();
    return res.json({ success: true, plan });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to update workout plan.' });
  }
});

// DELETE /api/workouts/plans/:id
router.delete('/plans/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid plan ID.' });
    }
    const deleted = await WorkoutPlan.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!._id,
      isTemplate: false,
    });
    if (!deleted) return res.status(404).json({ success: false, message: 'Workout plan not found.' });
    return res.json({ success: true, message: 'Workout plan deleted.' });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to delete workout plan.' });
  }
});

// GET /api/workouts/sessions — List workout sessions with pagination & filters
router.get('/sessions', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const status = sanitizeString(req.query.status, 30);
    const startDate = sanitizeString(req.query.startDate, 20);
    const endDate = sanitizeString(req.query.endDate, 20);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));

    const filter: Record<string, unknown> = { userId: req.user!._id };
    if (status && status !== 'all') filter.status = status;
    if (startDate || endDate) {
      filter.dateKey = {};
      if (startDate) (filter.dateKey as any).$gte = startDate;
      if (endDate) (filter.dateKey as any).$lte = endDate;
    }

    const sessions = await WorkoutSession.find(filter)
      .sort({ dateKey: -1, createdAt: -1 })
      .limit(limit)
      .lean();

    return res.json({ success: true, sessions });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to fetch workout sessions.' });
  }
});

// GET /api/workouts/overload/:exerciseName — Previous session performance comparison & conservative overload hint
router.get('/overload/:exerciseName', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const exerciseName = decodeURIComponent(req.params.exerciseName);
    const recentCompleted = await WorkoutSession.find({
      userId: req.user!._id,
      status: 'completed',
      'exercises.exerciseName': exerciseName,
    })
      .sort({ completedAt: -1 })
      .limit(5)
      .lean();

    const pr = await PersonalRecord.findOne({ userId: req.user!._id, exerciseName }).lean();

    const history = recentCompleted.map((session: any) => {
      const ex = (session.exercises || []).find((e: any) => e.exerciseName === exerciseName);
      const completedSets = (ex?.sets || []).filter((s: any) => s.completed);
      const topWeight = Math.max(0, ...completedSets.map((s: any) => s.actualWeightKg));
      const totalReps = completedSets.reduce((acc: number, s: any) => acc + s.actualReps, 0);
      const totalVolume = completedSets.reduce((acc: number, s: any) => acc + s.actualWeightKg * s.actualReps, 0);
      return {
        dateKey: session.dateKey,
        topWeightKg: topWeight,
        totalReps,
        totalVolume,
        setsCount: completedSets.length,
      };
    });

    let suggestion = 'Complete a session with this exercise to build your progressive overload baseline.';
    if (history.length >= 1) {
      const last = history[0];
      if (last.topWeightKg > 0 && last.setsCount >= 3) {
        suggestion = `Last logged top weight: ${last.topWeightKg} kg (${last.totalReps} total reps). If all target reps felt controlled, consider adding 1–2 reps per set or +1.25–2.5 kg.`;
      } else {
        suggestion = `Last logged ${last.totalReps} total reps across ${last.setsCount} sets. Aim to match or add 1 controlled rep when ready.`;
      }
    }

    return res.json({
      success: true,
      exerciseName,
      personalRecord: pr || null,
      history,
      suggestion,
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load progressive overload comparison.' });
  }
});

// POST /api/workouts/sessions — Schedule, start, or log rest day
router.post('/sessions', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const tz = req.user!.reminders?.timezone || 'UTC';
    const dateKey = sanitizeString(req.body.dateKey, 15) || getLocalDateKey(new Date(), tz);
    const scheduledDate = new Date(`${dateKey}T09:00:00.000Z`);
    const status = ['scheduled', 'in_progress', 'rest'].includes(req.body.status)
      ? req.body.status
      : 'scheduled';

    let planName = sanitizeString(req.body.planName, 140) || (status === 'rest' ? 'Rest & Recovery Day' : 'Custom Workout');
    let exercisesPayload: any[] = [];

    if (req.body.planId && mongoose.isValidObjectId(req.body.planId)) {
      const plan = await WorkoutPlan.findOne({
        _id: req.body.planId,
        $or: [{ userId: req.user!._id }, { isTemplate: true }],
      }).lean();

      if (plan) {
        planName = plan.name;
        exercisesPayload = (plan.exercises || []).map((ex: any) => ({
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          muscleGroup: ex.muscleGroup,
          targetSets: ex.targetSets,
          targetReps: ex.targetReps,
          targetWeightKg: ex.targetWeightKg,
          restSeconds: ex.restSeconds,
          skipped: false,
          sets: Array.from({ length: ex.targetSets }, (_, i) => ({
            setNumber: i + 1,
            targetReps: ex.targetReps,
            targetWeightKg: ex.targetWeightKg,
            actualReps: ex.targetReps,
            actualWeightKg: ex.targetWeightKg,
            completed: false,
          })),
        }));
      }
    } else if (Array.isArray(req.body.exercises)) {
      exercisesPayload = req.body.exercises.map((ex: any) => {
        const targetSets = Math.max(1, Math.min(20, Number(ex.targetSets) || 3));
        const targetReps = Math.max(1, Math.min(100, Number(ex.targetReps) || 10));
        const targetWeightKg = Math.max(0, Math.min(1000, Number(ex.targetWeightKg) || 0));
        return {
          exerciseId: mongoose.isValidObjectId(ex.exerciseId) ? ex.exerciseId : undefined,
          exerciseName: sanitizeString(ex.exerciseName, 140),
          muscleGroup: sanitizeString(ex.muscleGroup, 40) || 'Full body',
          targetSets,
          targetReps,
          targetWeightKg,
          restSeconds: Math.max(15, Math.min(600, Number(ex.restSeconds) || 90)),
          skipped: false,
          sets: Array.from({ length: targetSets }, (_, i) => ({
            setNumber: i + 1,
            targetReps,
            targetWeightKg,
            actualReps: targetReps,
            actualWeightKg: targetWeightKg,
            completed: false,
          })),
        };
      });
    }

    const session = await WorkoutSession.create({
      userId: req.user!._id,
      planId: mongoose.isValidObjectId(req.body.planId) ? req.body.planId : undefined,
      planName,
      dateKey,
      scheduledDate,
      startedAt: status === 'in_progress' ? new Date() : undefined,
      status,
      notes: sanitizeString(req.body.notes, 500),
      exercises: status === 'rest' ? [] : exercisesPayload,
    });

    return res.status(201).json({ success: true, session });
  } catch (err) {
    console.error('[Create Session Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to create workout session.' });
  }
});

// PUT /api/workouts/sessions/:id — Save progress, reschedule, pause, resume, cancel, or complete + detect PRs
router.put('/sessions/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid session ID.' });
    }
    const session = await WorkoutSession.findOne({ _id: req.params.id, userId: req.user!._id });
    if (!session) return res.status(404).json({ success: false, message: 'Workout session not found.' });

    if (req.body.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(req.body.dateKey)) {
      session.dateKey = req.body.dateKey;
      session.scheduledDate = new Date(`${req.body.dateKey}T09:00:00.000Z`);
    }
    if (typeof req.body.planName === 'string' && req.body.planName.trim()) {
      session.planName = sanitizeString(req.body.planName, 140);
    }
    if (typeof req.body.notes === 'string') {
      session.notes = sanitizeString(req.body.notes, 500);
    }
    if (typeof req.body.durationMinutes === 'number') {
      session.durationMinutes = Math.max(0, Math.min(600, Math.round(req.body.durationMinutes)));
    }
    if (Array.isArray(req.body.exercises)) {
      session.exercises = req.body.exercises;
    }

    const nextStatus = req.body.status;
    const allowedStatuses = ['scheduled', 'in_progress', 'paused', 'completed', 'cancelled', 'missed', 'rest'];
    if (nextStatus && allowedStatuses.includes(nextStatus)) {
      if (nextStatus === 'in_progress' && !session.startedAt) {
        session.startedAt = new Date();
      }
      if (nextStatus === 'completed') {
        session.completedAt = new Date();
        if (!session.durationMinutes && session.startedAt) {
          session.durationMinutes = Math.max(
            1,
            Math.round((session.completedAt.getTime() - session.startedAt.getTime()) / 60000)
          );
        }
      }
      session.status = nextStatus;
    }

    await session.save();

    // Automatic Personal Record detection on workout completion
    const newRecords: string[] = [];
    if (session.status === 'completed') {
      for (const ex of session.exercises) {
        if (ex.skipped) continue;
        const completedSets = ex.sets.filter((s: any) => s.completed);
        if (completedSets.length === 0) continue;

        const maxWeight = Math.max(...completedSets.map((s: any) => s.actualWeightKg || 0));
        const maxReps = Math.max(...completedSets.map((s: any) => s.actualReps || 0));
        const bestVolume = Math.max(
          ...completedSets.map((s: any) => (s.actualWeightKg || 0) * (s.actualReps || 0))
        );

        let pr = await PersonalRecord.findOne({
          userId: req.user!._id,
          exerciseName: ex.exerciseName,
        });

        if (!pr) {
          pr = await PersonalRecord.create({
            userId: req.user!._id,
            exerciseId: ex.exerciseId,
            exerciseName: ex.exerciseName,
            muscleGroup: ex.muscleGroup,
            maxWeightKg: maxWeight,
            maxReps,
            bestVolume,
            achievedAt: session.completedAt || new Date(),
            sessionId: session._id,
            history: [
              {
                weightKg: maxWeight,
                reps: maxReps,
                volume: bestVolume,
                achievedAt: session.completedAt || new Date(),
                sessionId: session._id,
              },
            ],
          });
          newRecords.push(`${ex.exerciseName} (${maxWeight > 0 ? `${maxWeight} kg` : `${maxReps} reps`})`);
        } else {
          let improved = false;
          if (maxWeight > pr.maxWeightKg) {
            pr.maxWeightKg = maxWeight;
            improved = true;
          }
          if (maxReps > pr.maxReps) {
            pr.maxReps = maxReps;
            improved = true;
          }
          if (bestVolume > pr.bestVolume) {
            pr.bestVolume = bestVolume;
            improved = true;
          }
          if (improved) {
            pr.achievedAt = session.completedAt || new Date();
            pr.sessionId = session._id;
            pr.history.push({
              weightKg: maxWeight,
              reps: maxReps,
              volume: bestVolume,
              achievedAt: pr.achievedAt,
              sessionId: session._id,
            });
            await pr.save();
            newRecords.push(`${ex.exerciseName} (${maxWeight > 0 ? `${maxWeight} kg` : `${maxReps} reps`})`);
          }
        }
      }

      if (newRecords.length > 0) {
        try {
          await Notification.findOneAndUpdate(
            { userId: req.user!._id, type: 'pr_achieved', dateKey: session.dateKey },
            {
              userId: req.user!._id,
              type: 'pr_achieved',
              dateKey: session.dateKey,
              title: 'New Personal Record Achieved',
              message: `Personal record set in: ${newRecords.join(', ')}`,
              read: false,
              actionUrl: '/records',
            },
            { upsert: true, new: true }
          );
        } catch {
          // Non-blocking notification failure
        }
      }
    }

    return res.json({ success: true, session, newRecords });
  } catch (err) {
    console.error('[Update Session Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to update workout session.' });
  }
});

// DELETE /api/workouts/sessions/:id
router.delete('/sessions/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid session ID.' });
    }
    const deleted = await WorkoutSession.findOneAndDelete({ _id: req.params.id, userId: req.user!._id });
    if (!deleted) return res.status(404).json({ success: false, message: 'Session not found.' });
    return res.json({ success: true, message: 'Workout session deleted.' });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to delete session.' });
  }
});

export default router;
