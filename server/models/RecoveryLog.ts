import mongoose, { Schema, type Document } from 'mongoose';

export interface IRecoveryLog extends Document {
  userId: mongoose.Types.ObjectId;
  dateKey: string; // YYYY-MM-DD
  date: Date;
  sleepDurationHours: number;
  sleepQuality: number; // 1-10
  muscleSoreness: number; // 1-10
  fatigue: number; // 1-10
  notes: string;
  guidanceLevel: 'optimal' | 'moderate' | 'caution';
  guidanceSummary: string;
  createdAt: Date;
  updatedAt: Date;
}

const RecoveryLogSchema = new Schema<IRecoveryLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    dateKey: { type: String, required: true, index: true },
    date: { type: Date, required: true, default: Date.now, index: true },
    sleepDurationHours: { type: Number, required: true, min: 0, max: 24 },
    sleepQuality: { type: Number, required: true, min: 1, max: 10 },
    muscleSoreness: { type: Number, required: true, min: 1, max: 10 },
    fatigue: { type: Number, required: true, min: 1, max: 10 },
    notes: { type: String, trim: true, default: '', maxlength: 1000 },
    guidanceLevel: { type: String, enum: ['optimal', 'moderate', 'caution'], default: 'optimal' },
    guidanceSummary: { type: String, default: '' },
  },
  { timestamps: true, collection: 'recoveryLogs' }
);

RecoveryLogSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

export const RecoveryLog =
  mongoose.models.RecoveryLog || mongoose.model<IRecoveryLog>('RecoveryLog', RecoveryLogSchema);
