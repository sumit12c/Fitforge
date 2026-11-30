import { Router, type Response } from 'express';
import mongoose from 'mongoose';
import { body } from 'express-validator';
import { FoodItem } from '../models/FoodItem.ts';
import { Meal } from '../models/Meal.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { escapeRegex, handleValidationErrors, sanitizeString } from '../middleware/validate.ts';
import { getLocalDateKey } from '../utils/fitnessMath.ts';

const router = Router();

function computeMealTotals(items: any[]) {
  return items.reduce(
    (acc, item) => {
      const qty = Math.max(0.1, Number(item.quantity) || 1);
      acc.calories += Math.round((Number(item.calories) || 0) * qty);
      acc.protein += Number(((Number(item.protein) || 0) * qty).toFixed(1));
      acc.carbohydrates += Number(((Number(item.carbohydrates) || 0) * qty).toFixed(1));
      acc.fat += Number(((Number(item.fat) || 0) * qty).toFixed(1));
      acc.fiber += Number(((Number(item.fiber) || 0) * qty).toFixed(1));
      return acc;
    },
    { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0 }
  );
}

// GET /api/nutrition/foods — Search verified + user's custom food items
router.get('/foods', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const search = sanitizeString(req.query.search, 100);
    const category = sanitizeString(req.query.category, 60);
    const filter: Record<string, unknown> = {
      $or: [{ isCustom: false }, { createdBy: req.user!._id }],
    };

    if (category && category !== 'All') filter.category = category;
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$and = [{ $or: [{ name: rx }, { category: rx }] }];
    }

    const foods = await FoodItem.find(filter)
      .sort({ isIndianStaple: -1, isVerified: -1, name: 1 })
      .limit(80)
      .lean();

    return res.json({ success: true, foods });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to search food database.' });
  }
});

// POST /api/nutrition/foods — Create user's custom food item
router.post(
  '/foods',
  requireAuth,
  [
    body('name').isString().trim().isLength({ min: 2, max: 140 }),
    body('servingSize').isString().trim().notEmpty(),
    body('calories').isFloat({ min: 0, max: 5000 }),
    body('protein').isFloat({ min: 0, max: 500 }),
    body('carbohydrates').isFloat({ min: 0, max: 500 }),
    body('fat').isFloat({ min: 0, max: 500 }),
  ],
  handleValidationErrors,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const food = await FoodItem.create({
        name: sanitizeString(req.body.name, 140),
        category: sanitizeString(req.body.category, 60) || 'Custom',
        servingSize: sanitizeString(req.body.servingSize, 60),
        calories: Number(req.body.calories),
        protein: Number(req.body.protein),
        carbohydrates: Number(req.body.carbohydrates),
        fat: Number(req.body.fat),
        fiber: Number(req.body.fiber) || 0,
        isVerified: false,
        isIndianStaple: false,
        isCustom: true,
        createdBy: req.user!._id,
      });
      return res.status(201).json({ success: true, food });
    } catch {
      return res.status(500).json({ success: false, message: 'Failed to create custom food.' });
    }
  }
);

// GET /api/nutrition/meals?dateKey=YYYY-MM-DD
router.get('/meals', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const tz = req.user!.reminders?.timezone || 'UTC';
    const dateKey = sanitizeString(req.query.dateKey, 15) || getLocalDateKey(new Date(), tz);
    const meals = await Meal.find({ userId: req.user!._id, dateKey }).sort({ createdAt: 1 }).lean();

    const dailyTotals = meals.reduce(
      (acc, m) => {
        acc.calories += m.totals?.calories || 0;
        acc.protein += m.totals?.protein || 0;
        acc.carbohydrates += m.totals?.carbohydrates || 0;
        acc.fat += m.totals?.fat || 0;
        acc.fiber += m.totals?.fiber || 0;
        acc.waterMl += m.waterMl || 0;
        return acc;
      },
      { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0, waterMl: 0 }
    );

    return res.json({
      success: true,
      dateKey,
      meals,
      dailyTotals: {
        calories: Math.round(dailyTotals.calories),
        protein: Number(dailyTotals.protein.toFixed(1)),
        carbohydrates: Number(dailyTotals.carbohydrates.toFixed(1)),
        fat: Number(dailyTotals.fat.toFixed(1)),
        fiber: Number(dailyTotals.fiber.toFixed(1)),
        waterMl: Math.round(dailyTotals.waterMl),
      },
      targets: req.user!.onboarding?.targets,
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load meals.' });
  }
});

// POST /api/nutrition/meals
router.post(
  '/meals',
  requireAuth,
  [
    body('mealType').isIn(['breakfast', 'lunch', 'dinner', 'snacks']),
    body('items').isArray(),
  ],
  handleValidationErrors,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const tz = req.user!.reminders?.timezone || 'UTC';
      const dateKey = sanitizeString(req.body.dateKey, 15) || getLocalDateKey(new Date(), tz);
      const items = (req.body.items as any[]).map((it) => ({
        foodItemId: mongoose.isValidObjectId(it.foodItemId) ? it.foodItemId : undefined,
        name: sanitizeString(it.name, 140),
        servingSize: sanitizeString(it.servingSize, 60) || '1 serving',
        quantity: Math.max(0.1, Math.min(50, Number(it.quantity) || 1)),
        calories: Math.max(0, Number(it.calories) || 0),
        protein: Math.max(0, Number(it.protein) || 0),
        carbohydrates: Math.max(0, Number(it.carbohydrates) || 0),
        fat: Math.max(0, Number(it.fat) || 0),
        fiber: Math.max(0, Number(it.fiber) || 0),
        isVerified: Boolean(it.isVerified),
      }));

      const totals = computeMealTotals(items);
      const meal = await Meal.create({
        userId: req.user!._id,
        dateKey,
        date: new Date(`${dateKey}T12:00:00.000Z`),
        mealType: req.body.mealType,
        items,
        waterMl: Math.max(0, Math.min(15000, Number(req.body.waterMl) || 0)),
        notes: sanitizeString(req.body.notes, 300),
        totals,
      });

      return res.status(201).json({ success: true, meal });
    } catch {
      return res.status(500).json({ success: false, message: 'Failed to save meal.' });
    }
  }
);

// PUT /api/nutrition/meals/:id
router.put('/meals/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid meal ID.' });
    }
    const meal = await Meal.findOne({ _id: req.params.id, userId: req.user!._id });
    if (!meal) return res.status(404).json({ success: false, message: 'Meal not found.' });

    if (['breakfast', 'lunch', 'dinner', 'snacks'].includes(req.body.mealType)) {
      meal.mealType = req.body.mealType;
    }
    if (Array.isArray(req.body.items)) {
      meal.items = req.body.items.map((it: any) => ({
        foodItemId: mongoose.isValidObjectId(it.foodItemId) ? it.foodItemId : undefined,
        name: sanitizeString(it.name, 140),
        servingSize: sanitizeString(it.servingSize, 60) || '1 serving',
        quantity: Math.max(0.1, Math.min(50, Number(it.quantity) || 1)),
        calories: Math.max(0, Number(it.calories) || 0),
        protein: Math.max(0, Number(it.protein) || 0),
        carbohydrates: Math.max(0, Number(it.carbohydrates) || 0),
        fat: Math.max(0, Number(it.fat) || 0),
        fiber: Math.max(0, Number(it.fiber) || 0),
        isVerified: Boolean(it.isVerified),
      }));
      meal.totals = computeMealTotals(meal.items);
    }
    if (typeof req.body.waterMl === 'number') {
      meal.waterMl = Math.max(0, Math.min(15000, req.body.waterMl));
    }
    if (typeof req.body.notes === 'string') {
      meal.notes = sanitizeString(req.body.notes, 300);
    }

    await meal.save();
    return res.json({ success: true, meal });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to update meal.' });
  }
});

// DELETE /api/nutrition/meals/:id
router.delete('/meals/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid meal ID.' });
    }
    const deleted = await Meal.findOneAndDelete({ _id: req.params.id, userId: req.user!._id });
    if (!deleted) return res.status(404).json({ success: false, message: 'Meal not found.' });
    return res.json({ success: true, message: 'Meal deleted.' });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to delete meal.' });
  }
});

// POST /api/nutrition/water — Quick water intake log for dateKey
router.post('/water', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const tz = req.user!.reminders?.timezone || 'UTC';
    const dateKey = sanitizeString(req.body.dateKey, 15) || getLocalDateKey(new Date(), tz);
    const addMl = Math.max(50, Math.min(5000, Number(req.body.waterMl) || 250));

    let meal = await Meal.findOne({ userId: req.user!._id, dateKey, mealType: 'snacks' });
    if (!meal) {
      meal = await Meal.create({
        userId: req.user!._id,
        dateKey,
        date: new Date(`${dateKey}T12:00:00.000Z`),
        mealType: 'snacks',
        items: [],
        waterMl: addMl,
        notes: 'Hydration log',
        totals: { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0 },
      });
    } else {
      meal.waterMl = Math.min(15000, (meal.waterMl || 0) + addMl);
      await meal.save();
    }

    return res.json({ success: true, meal });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to log water intake.' });
  }
});

export default router;
