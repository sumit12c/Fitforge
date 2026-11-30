import { Router, type Response } from 'express';
import mongoose from 'mongoose';
import { Notification } from '../models/Notification.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { evaluateUserDailyCheckIn } from '../services/reminderService.ts';

const router = Router();

// GET /api/notifications
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await evaluateUserDailyCheckIn(req.user!, false);
    const notifications = await Notification.find({ userId: req.user!._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    const unreadCount = notifications.filter((n) => !n.read).length;
    return res.json({ success: true, notifications, unreadCount });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load notifications.' });
  }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }
    const updated = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!._id },
      { $set: { read: true } },
      { new: true }
    );
    if (!updated) return res.status(404).json({ success: false, message: 'Notification not found.' });
    return res.json({ success: true, notification: updated });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to update notification.' });
  }
});

// PUT /api/notifications/read-all
router.put('/read-all', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await Notification.updateMany({ userId: req.user!._id, read: false }, { $set: { read: true } });
    return res.json({ success: true, message: 'All notifications marked as read.' });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to mark notifications read.' });
  }
});

// DELETE /api/notifications/:id
router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }
    await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user!._id });
    return res.json({ success: true, message: 'Notification dismissed.' });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to dismiss notification.' });
  }
});

export default router;
