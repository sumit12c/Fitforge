import { Router, type Response } from 'express';
import mongoose from 'mongoose';
import { body } from 'express-validator';
import { User } from '../models/User.ts';
import { Exercise } from '../models/Exercise.ts';
import { FoodItem } from '../models/FoodItem.ts';
import { WorkoutSession } from '../models/WorkoutSession.ts';
import { Meal } from '../models/Meal.ts';
import { AdminLog } from '../models/AdminLog.ts';
import { requireAdmin, requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { escapeRegex, handleValidationErrors, sanitizeString, sanitizeStringArray } from '../middleware/validate.ts';

const router = Router();

router.use(requireAuth, requireAdmin);

async function logAdminAction(
  req: AuthenticatedRequest,
  action: string,
  targetType: 'user' | 'exercise' | 'foodItem' | 'system',
  targetId: string | undefined,
  details: string
) {
  await AdminLog.create({
    adminId: req.user!._id,
    adminEmail: req.user!.email,
    action,
    targetType,
    targetId,
    details,
  });
}

// GET /api/admin/overview
router.get('/overview', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalSessions,
      totalMeals,
      exerciseCount,
      foodCount,
      recentLogs,
      recentSessionsCount,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ status: 'active' }),
      User.countDocuments({ status: 'suspended' }),
      WorkoutSession.countDocuments(),
      Meal.countDocuments(),
      Exercise.countDocuments(),
      FoodItem.countDocuments(),
      AdminLog.find().sort({ createdAt: -1 }).limit(20).lean(),
      WorkoutSession.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
    ]);

    return res.json({
      success: true,
      stats: {
        totalUsers,
        activeUsers,
        suspendedUsers,
        totalSessions,
        totalMeals,
        exerciseCount,
        foodCount,
        recentSessionsCount,
      },
      recentLogs,
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load admin overview.' });
  }
});

// GET /api/admin/users — Explicitly omit sensitive health details!
router.get('/users', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const search = sanitizeString(req.query.search, 100);
    const filter: Record<string, unknown> = {};
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ fullName: rx }, { email: rx }];
    }

    const users = await User.find(filter)
      .select('fullName email role status onboardingCompleted lastLoginAt createdAt')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.json({ success: true, users });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load users.' });
  }
});

// PUT /api/admin/users/:id/status
router.put('/users/:id/status', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }
    if (req.params.id === req.user!._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot suspend your own administrator account.' });
    }
    const status = req.body.status === 'suspended' ? 'suspended' : 'active';
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    ).select('fullName email role status');

    if (!updated) return res.status(404).json({ success: false, message: 'User not found.' });

    await logAdminAction(
      req,
      status === 'suspended' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
      'user',
      updated._id.toString(),
      `Set user ${updated.email} status to ${status}`
    );

    return res.json({ success: true, user: updated });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to update user status.' });
  }
});

// PUT /api/admin/users/:id/role
router.put('/users/:id/role', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }
    if (req.params.id === req.user!._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot change your own role here.' });
    }
    const role = req.body.role === 'admin' ? 'admin' : 'user';
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { role } },
      { new: true }
    ).select('fullName email role status');

    if (!updated) return res.status(404).json({ success: false, message: 'User not found.' });

    await logAdminAction(
      req,
      'USER_ROLE_UPDATED',
      'user',
      updated._id.toString(),
      `Changed role for ${updated.email} to ${role}`
    );

    return res.json({ success: true, user: updated });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to update user role.' });
  }
});

// POST /api/admin/exercises
router.post(
  '/exercises',
  [
    body('name').isString().trim().isLength({ min: 2, max: 140 }),
    body('muscleGroup').isIn(['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Glutes', 'Core', 'Full body', 'Cardio']),
    body('equipment').isString().trim().notEmpty(),
    body('difficulty').isIn(['Beginner', 'Intermediate', 'Advanced']),
  ],
  handleValidationErrors,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const exercise = await Exercise.create({
        name: sanitizeString(req.body.name, 140),
        description: sanitizeString(req.body.description, 1000) || 'Exercise catalog entry.',
        muscleGroup: req.body.muscleGroup,
        equipment: sanitizeString(req.body.equipment, 80),
        difficulty: req.body.difficulty,
        instructions: sanitizeStringArray(req.body.instructions, 12, 300),
        mediaUrl: sanitizeString(req.body.mediaUrl, 400),
        isCustom: false,
      });

      await logAdminAction(req, 'EXERCISE_CREATED', 'exercise', exercise._id.toString(), `Added exercise: ${exercise.name}`);
      return res.status(201).json({ success: true, exercise });
    } catch {
      return res.status(500).json({ success: false, message: 'Failed to create exercise.' });
    }
  }
);

// PUT /api/admin/exercises/:id
router.put('/exercises/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid exercise ID.' });
    }
    const ex = await Exercise.findById(req.params.id);
    if (!ex) return res.status(404).json({ success: false, message: 'Exercise not found.' });

    if (req.body.name) ex.name = sanitizeString(req.body.name, 140);
    if (req.body.description) ex.description = sanitizeString(req.body.description, 1000);
    if (req.body.muscleGroup) ex.muscleGroup = req.body.muscleGroup;
    if (req.body.equipment) ex.equipment = sanitizeString(req.body.equipment, 80);
    if (req.body.difficulty) ex.difficulty = req.body.difficulty;
    if (Array.isArray(req.body.instructions)) ex.instructions = sanitizeStringArray(req.body.instructions, 12, 300);
    if (typeof req.body.mediaUrl === 'string') ex.mediaUrl = sanitizeString(req.body.mediaUrl, 400);

    await ex.save();
    await logAdminAction(req, 'EXERCISE_UPDATED', 'exercise', ex._id.toString(), `Updated exercise: ${ex.name}`);
    return res.json({ success: true, exercise: ex });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to update exercise.' });
  }
});

// DELETE /api/admin/exercises/:id
router.delete('/exercises/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid exercise ID.' });
    }
    const deleted = await Exercise.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Exercise not found.' });
    await logAdminAction(req, 'EXERCISE_DELETED', 'exercise', req.params.id, `Deleted exercise: ${deleted.name}`);
    return res.json({ success: true, message: 'Exercise deleted.' });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to delete exercise.' });
  }
});

// POST /api/admin/foods
router.post(
  '/foods',
  [
    body('name').isString().trim().isLength({ min: 2, max: 140 }),
    body('servingSize').isString().trim().notEmpty(),
    body('calories').isFloat({ min: 0 }),
    body('protein').isFloat({ min: 0 }),
    body('carbohydrates').isFloat({ min: 0 }),
    body('fat').isFloat({ min: 0 }),
  ],
  handleValidationErrors,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const food = await FoodItem.create({
        name: sanitizeString(req.body.name, 140),
        category: sanitizeString(req.body.category, 60) || 'General',
        servingSize: sanitizeString(req.body.servingSize, 60),
        calories: Number(req.body.calories),
        protein: Number(req.body.protein),
        carbohydrates: Number(req.body.carbohydrates),
        fat: Number(req.body.fat),
        fiber: Number(req.body.fiber) || 0,
        isVerified: true,
        isIndianStaple: Boolean(req.body.isIndianStaple),
        isCustom: false,
      });

      await logAdminAction(req, 'FOOD_CREATED', 'foodItem', food._id.toString(), `Added food item: ${food.name}`);
      return res.status(201).json({ success: true, food });
    } catch {
      return res.status(500).json({ success: false, message: 'Failed to create food item.' });
    }
  }
);

// PUT /api/admin/foods/:id
router.put('/foods/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid food ID.' });
    }
    const food = await FoodItem.findById(req.params.id);
    if (!food) return res.status(404).json({ success: false, message: 'Food item not found.' });

    if (req.body.name) food.name = sanitizeString(req.body.name, 140);
    if (req.body.category) food.category = sanitizeString(req.body.category, 60);
    if (req.body.servingSize) food.servingSize = sanitizeString(req.body.servingSize, 60);
    if (typeof req.body.calories === 'number') food.calories = req.body.calories;
    if (typeof req.body.protein === 'number') food.protein = req.body.protein;
    if (typeof req.body.carbohydrates === 'number') food.carbohydrates = req.body.carbohydrates;
    if (typeof req.body.fat === 'number') food.fat = req.body.fat;
    if (typeof req.body.fiber === 'number') food.fiber = req.body.fiber;
    if (typeof req.body.isVerified === 'boolean') food.isVerified = req.body.isVerified;

    await food.save();
    await logAdminAction(req, 'FOOD_UPDATED', 'foodItem', food._id.toString(), `Updated food item: ${food.name}`);
    return res.json({ success: true, food });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to update food item.' });
  }
});

// DELETE /api/admin/foods/:id
router.delete('/foods/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid food ID.' });
    }
    const deleted = await FoodItem.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Food item not found.' });
    await logAdminAction(req, 'FOOD_DELETED', 'foodItem', req.params.id, `Deleted food item: ${deleted.name}`);
    return res.json({ success: true, message: 'Food item deleted.' });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to delete food item.' });
  }
});

export default router;
