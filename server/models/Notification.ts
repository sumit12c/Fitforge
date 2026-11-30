import mongoose, { Schema, type Document } from 'mongoose';

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  type: 'weight_checkin' | 'workout_reminder' | 'pr_achieved' | 'system';
  title: string;
  message: string;
  dateKey: string; // YYYY-MM-DD
  read: boolean;
  actionUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      required: true,
      enum: ['weight_checkin', 'workout_reminder', 'pr_achieved', 'system'],
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    dateKey: { type: String, required: true, index: true },
    read: { type: Boolean, default: false, index: true },
    actionUrl: { type: String, trim: true, default: '/body-metrics' },
  },
  { timestamps: true, collection: 'notifications' }
);

// Prevent duplicate daily check-in notifications per user per day per type
NotificationSchema.index({ userId: 1, type: 1, dateKey: 1 }, { unique: true });

export const Notification =
  mongoose.models.Notification || mongoose.model<INotification>('Notification', NotificationSchema);
