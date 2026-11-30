import { Router, type Response } from 'express';
import { body } from 'express-validator';
import { Exercise } from '../models/Exercise.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { escapeRegex, handleValidationErrors, sanitizeString, sanitizeStringArray } from '../middleware/validate.ts';

const router = Router();

// GET /api/exercises
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const search = sanitizeString(req.query.search, 100);
    const muscleGroup = sanitizeString(req.query.muscleGroup, 40);
    const difficulty = sanitizeString(req.query.difficulty, 30);
    const equipment = sanitizeString(req.query.equipment, 50);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

    const filter: Record<string, unknown> = {};
    if (muscleGroup && muscleGroup !== 'All') filter.muscleGroup = muscleGroup;
    if (difficulty && difficulty !== 'All') filter.difficulty = difficulty;
    if (equipment && equipment !== 'All') {
      filter.equipment = { $regex: escapeRegex(equipment), $options: 'i' };
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: rx }, { description: rx }, { equipment: rx }, { muscleGroup: rx }];
    }

    const [items, total] = await Promise.all([
      Exercise.find(filter)
        .sort({ muscleGroup: 1, name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Exercise.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      exercises: items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load exercise library.' });
  }
});

// POST /api/exercises/custom
router.post(
  '/custom',
  requireAuth,
  [
    body('name').isString().trim().isLength({ min: 2, max: 140 }),
    body('muscleGroup').isIn(['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Glutes', 'Core', 'Full body', 'Cardio']),
    body('equipment').isString().trim().notEmpty(),
    body('difficulty').isIn(['Beginner', 'Intermediate', 'Advanced']),
  ],
  handleValidationErrors,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const created = await Exercise.create({
        name: sanitizeString(req.body.name, 140),
        description: sanitizeString(req.body.description, 1000) || 'Custom user exercise.',
        muscleGroup: req.body.muscleGroup,
        equipment: sanitizeString(req.body.equipment, 80),
        difficulty: req.body.difficulty,
        instructions: sanitizeStringArray(req.body.instructions, 10, 300),
        isCustom: true,
        createdBy: req.user!._id,
      });

      return res.status(201).json({ success: true, exercise: created });
    } catch {
      return res.status(500).json({ success: false, message: 'Failed to create custom exercise.' });
    }
  }
);

export default router;
