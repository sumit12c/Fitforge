import mongoose, { Schema, type Document } from 'mongoose';

export interface IGoal extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  category: 'weight' | 'strength' | 'consistency' | 'nutrition' | 'recovery';
  startValue: number;
  currentValue: number;
  targetValue: number;
  unit: string;
  targetDate?: Date;
  status: 'active' | 'completed' | 'paused';
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const GoalSchema = new Schema<IGoal>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    category: {
      type: String,
      required: true,
      enum: ['weight', 'strength', 'consistency', 'nutrition', 'recovery'],
      default: 'weight',
    },
    startValue: { type: Number, default: 0 },
    currentValue: { type: Number, required: true },
    targetValue: { type: Number, required: true },
    unit: { type: String, required: true, trim: true, default: 'kg' },
    targetDate: { type: Date },
    status: { type: String, enum: ['active', 'completed', 'paused'], default: 'active', index: true },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
  },
  { timestamps: true, collection: 'goals' }
);

GoalSchema.index({ userId: 1, status: 1 });

export const Goal = mongoose.models.Goal || mongoose.model<IGoal>('Goal', GoalSchema);
