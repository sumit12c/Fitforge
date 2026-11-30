import { Router, type Response } from 'express';
import mongoose from 'mongoose';
import { body } from 'express-validator';
import { ChatConversation } from '../models/ChatConversation.ts';
import { WorkoutSession } from '../models/WorkoutSession.ts';
import { WorkoutPlan } from '../models/WorkoutPlan.ts';
import { User } from '../models/User.ts';
import { Goal } from '../models/Goal.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { handleValidationErrors, sanitizeString } from '../middleware/validate.ts';
import { generatePersonalizedCoachReply } from '../services/aiCoachService.ts';
import { getLocalDateKey } from '../utils/fitnessMath.ts';

const router = Router();

// GET /api/ai-coach/conversations
router.get('/conversations', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const conversations = await ChatConversation.find({ userId: req.user!._id })
      .sort({ updatedAt: -1 })
      .limit(30)
      .lean();
    return res.json({ success: true, conversations });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load conversations.' });
  }
});

// POST /api/ai-coach/conversations
router.post('/conversations', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const title = sanitizeString(req.body?.title, 120) || 'New Coaching Thread';
    const conversation = await ChatConversation.create({
      userId: req.user!._id,
      title,
      messages: [],
    });
    return res.status(201).json({ success: true, conversation });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to create conversation.' });
  }
});

// DELETE /api/ai-coach/conversations/:id
router.delete('/conversations/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
    }
    const deleted = await ChatConversation.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!._id,
    });
    if (!deleted) return res.status(404).json({ success: false, message: 'Conversation not found.' });
    return res.json({ success: true, message: 'Conversation cleared.' });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to delete conversation.' });
  }
});

// POST /api/ai-coach/conversations/:id/messages
router.post(
  '/conversations/:id/messages',
  requireAuth,
  [body('message').isString().trim().isLength({ min: 1, max: 2000 }).withMessage('Message cannot be empty.')],
  handleValidationErrors,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
      }
      const conversation = await ChatConversation.findOne({
        _id: req.params.id,
        userId: req.user!._id,
      });
      if (!conversation) {
        return res.status(404).json({ success: false, message: 'Conversation not found.' });
      }

      const userMessage = sanitizeString(req.body.message, 2000);
      const historySnapshot = conversation.messages.map((m: any) => ({
        role: m.role,
        content: m.content,
      }));

      let aiResult;
      try {
        aiResult = await generatePersonalizedCoachReply({
          userId: req.user!._id,
          userMessage,
          recentHistory: historySnapshot,
        });
      } catch (aiErr: any) {
        const msg = aiErr instanceof Error ? aiErr.message : 'AI Coach service is currently unavailable.';
        return res.status(503).json({
          success: false,
          code: 'AI_UNAVAILABLE',
          message: msg,
        });
      }

      conversation.messages.push({
        role: 'user',
        content: userMessage,
        createdAt: new Date(),
      });

      conversation.messages.push({
        role: 'assistant',
        content: aiResult.reply,
        suggestedAction: aiResult.suggestedAction,
        actionStatus: aiResult.suggestedAction ? 'pending' : undefined,
        createdAt: new Date(),
      });

      if (conversation.messages.length <= 2 && conversation.title === 'New Coaching Thread') {
        conversation.title = userMessage.slice(0, 60) + (userMessage.length > 60 ? '...' : '');
      }

      await conversation.save();
      return res.json({ success: true, conversation });
    } catch (err) {
      console.error('[AI Coach Message Error]', err);
      return res.status(500).json({ success: false, message: 'Failed to process coaching message.' });
    }
  }
);

// POST /api/ai-coach/conversations/:id/actions/:messageId/confirm
router.post(
  '/conversations/:id/actions/:messageId/confirm',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
      }
      const conversation = await ChatConversation.findOne({
        _id: req.params.id,
        userId: req.user!._id,
      });
      if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });

      const msg = conversation.messages.find((m: any) => m._id?.toString() === req.params.messageId);
      if (!msg || !msg.suggestedAction) {
        return res.status(404).json({ success: false, message: 'Suggested action not found.' });
      }
      if (msg.actionStatus !== 'pending') {
        return res.status(400).json({ success: false, message: 'This suggestion has already been processed.' });
      }

      const action = msg.suggestedAction;
      const tz = req.user!.reminders?.timezone || 'UTC';
      const payload = action.payload || {};
      let confirmationDetail = 'Action applied to your records.';

      if (action.type === 'rest_day') {
        const dateKey =
          typeof payload.restDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(payload.restDateKey)
            ? payload.restDateKey
            : getLocalDateKey(new Date(), tz);
        await WorkoutSession.create({
          userId: req.user!._id,
          planName: 'Coach-Recommended Rest Day',
          dateKey,
          scheduledDate: new Date(`${dateKey}T09:00:00.000Z`),
          status: 'rest',
          notes: action.summary,
          exercises: [],
        });
        confirmationDetail = `Scheduled a rest day for ${dateKey}.`;
      } else if (action.type === 'nutrition_target') {
        const user = await User.findById(req.user!._id);
        if (user) {
          const cal = Number(payload.calorieTarget);
          const prot = Number(payload.proteinGrams);
          if (cal >= 1200 && cal <= 5000) {
            user.onboarding.targets.calorieTarget = Math.round(cal);
          }
          if (prot >= 40 && prot <= 300) {
            user.onboarding.targets.proteinGrams = Math.round(prot);
          }
          await user.save();
          confirmationDetail = `Updated nutrition targets (${user.onboarding.targets.calorieTarget} kcal, ${user.onboarding.targets.proteinGrams}g protein).`;
        }
      } else if (action.type === 'workout_plan') {
        const template = await WorkoutPlan.findOne({ isTemplate: true }).lean();
        await WorkoutPlan.create({
          userId: req.user!._id,
          name: sanitizeString(payload.planName, 140) || action.title,
          description: action.summary,
          splitType: sanitizeString(payload.splitType, 60) || 'Coach Suggested',
          isTemplate: false,
          workoutLocation: req.user!.onboarding?.fitnessGoals?.workoutLocation || 'Gym',
          estimatedDurationMin: req.user!.onboarding?.fitnessGoals?.preferredWorkoutDurationMin || 45,
          scheduledDays: req.user!.onboarding?.fitnessGoals?.preferredWorkoutDays || ['Monday', 'Wednesday', 'Friday'],
          exercises: template?.exercises || [],
        });
        confirmationDetail = `Created workout plan "${sanitizeString(payload.planName, 140) || action.title}".`;
      } else if (action.type === 'goal_adjustment') {
        await Goal.create({
          userId: req.user!._id,
          title: sanitizeString(payload.goalTitle, 140) || action.title,
          category: 'consistency',
          startValue: 0,
          currentValue: 0,
          targetValue: Number(payload.goalTargetValue) || 4,
          unit: sanitizeString(payload.goalUnit, 20) || 'sessions/week',
          status: 'active',
          notes: action.summary,
        });
        confirmationDetail = `Added goal "${sanitizeString(payload.goalTitle, 140) || action.title}".`;
      }

      msg.actionStatus = 'accepted';
      await conversation.save();

      return res.json({ success: true, message: confirmationDetail, conversation });
    } catch (err) {
      console.error('[Confirm AI Action Error]', err);
      return res.status(500).json({ success: false, message: 'Failed to apply suggested action.' });
    }
  }
);

// POST /api/ai-coach/conversations/:id/actions/:messageId/dismiss
router.post(
  '/conversations/:id/actions/:messageId/dismiss',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
      }
      const conversation = await ChatConversation.findOne({
        _id: req.params.id,
        userId: req.user!._id,
      });
      if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });

      const msg = conversation.messages.find((m: any) => m._id?.toString() === req.params.messageId);
      if (!msg) return res.status(404).json({ success: false, message: 'Message not found.' });

      msg.actionStatus = 'dismissed';
      await conversation.save();
      return res.json({ success: true, conversation });
    } catch {
      return res.status(500).json({ success: false, message: 'Failed to dismiss suggestion.' });
    }
  }
);

export default router;
