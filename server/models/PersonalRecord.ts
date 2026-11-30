import mongoose, { Schema, type Document } from 'mongoose';

export interface IPRHistoryEntry {
  weightKg: number;
  reps: number;
  volume: number;
  achievedAt: Date;
  sessionId?: mongoose.Types.ObjectId;
}

export interface IPersonalRecord extends Document {
  userId: mongoose.Types.ObjectId;
  exerciseId?: mongoose.Types.ObjectId;
  exerciseName: string;
  muscleGroup: string;
  maxWeightKg: number;
  maxReps: number;
  bestVolume: number;
  achievedAt: Date;
  sessionId?: mongoose.Types.ObjectId;
  history: IPRHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const PRHistoryEntrySchema = new Schema<IPRHistoryEntry>(
  {
    weightKg: { type: Number, required: true },
    reps: { type: Number, required: true },
    volume: { type: Number, required: true },
    achievedAt: { type: Date, default: Date.now },
    sessionId: { type: Schema.Types.ObjectId, ref: 'WorkoutSession' },
  },
  { _id: false }
);

const PersonalRecordSchema = new Schema<IPersonalRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    exerciseId: { type: Schema.Types.ObjectId, ref: 'Exercise', index: true },
    exerciseName: { type: String, required: true, trim: true },
    muscleGroup: { type: String, required: true, trim: true, default: 'General' },
    maxWeightKg: { type: Number, default: 0, min: 0 },
    maxReps: { type: Number, default: 0, min: 0 },
    bestVolume: { type: Number, default: 0, min: 0 },
    achievedAt: { type: Date, default: Date.now },
    sessionId: { type: Schema.Types.ObjectId, ref: 'WorkoutSession' },
    history: [PRHistoryEntrySchema],
  },
  { timestamps: true, collection: 'personalRecords' }
);

PersonalRecordSchema.index({ userId: 1, exerciseName: 1 }, { unique: true });

export const PersonalRecord =
  mongoose.models.PersonalRecord || mongoose.model<IPersonalRecord>('PersonalRecord', PersonalRecordSchema);
