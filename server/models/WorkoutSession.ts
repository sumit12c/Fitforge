import mongoose, { Schema, type Document } from 'mongoose';

export interface ISessionSet {
  setNumber: number;
  targetReps: number;
  targetWeightKg: number;
  actualReps: number;
  actualWeightKg: number;
  completed: boolean;
  completedAt?: Date;
}

export interface ISessionExercise {
  exerciseId?: mongoose.Types.ObjectId;
  exerciseName: string;
  muscleGroup: string;
  targetSets: number;
  targetReps: number;
  targetWeightKg: number;
  restSeconds: number;
  skipped: boolean;
  sets: ISessionSet[];
}

export interface IWorkoutSession extends Document {
  userId: mongoose.Types.ObjectId;
  planId?: mongoose.Types.ObjectId;
  planName: string;
  dateKey: string; // YYYY-MM-DD
  scheduledDate: Date;
  startedAt?: Date;
  completedAt?: Date;
  durationMinutes: number;
  status: 'scheduled' | 'in_progress' | 'paused' | 'completed' | 'cancelled' | 'missed' | 'rest';
  notes: string;
  exercises: ISessionExercise[];
  createdAt: Date;
  updatedAt: Date;
}

const SessionSetSchema = new Schema<ISessionSet>(
  {
    setNumber: { type: Number, required: true, min: 1 },
    targetReps: { type: Number, default: 10 },
    targetWeightKg: { type: Number, default: 0 },
    actualReps: { type: Number, default: 0, min: 0 },
    actualWeightKg: { type: Number, default: 0, min: 0 },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date },
  },
  { _id: false }
);

const SessionExerciseSchema = new Schema<ISessionExercise>(
  {
    exerciseId: { type: Schema.Types.ObjectId, ref: 'Exercise' },
    exerciseName: { type: String, required: true, trim: true },
    muscleGroup: { type: String, required: true, trim: true },
    targetSets: { type: Number, default: 3 },
    targetReps: { type: Number, default: 10 },
    targetWeightKg: { type: Number, default: 0 },
    restSeconds: { type: Number, default: 90 },
    skipped: { type: Boolean, default: false },
    sets: [SessionSetSchema],
  },
  { _id: false }
);

const WorkoutSessionSchema = new Schema<IWorkoutSession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    planId: { type: Schema.Types.ObjectId, ref: 'WorkoutPlan' },
    planName: { type: String, required: true, trim: true, default: 'Custom Workout' },
    dateKey: { type: String, required: true, index: true },
    scheduledDate: { type: Date, required: true, index: true },
    startedAt: { type: Date },
    completedAt: { type: Date },
    durationMinutes: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['scheduled', 'in_progress', 'paused', 'completed', 'cancelled', 'missed', 'rest'],
      default: 'scheduled',
      index: true,
    },
    notes: { type: String, trim: true, default: '' },
    exercises: [SessionExerciseSchema],
  },
  { timestamps: true, collection: 'workoutSessions' }
);

WorkoutSessionSchema.index({ userId: 1, dateKey: -1 });
WorkoutSessionSchema.index({ userId: 1, scheduledDate: -1 });
WorkoutSessionSchema.index({ 'exercises.exerciseId': 1 });

export const WorkoutSession =
  mongoose.models.WorkoutSession || mongoose.model<IWorkoutSession>('WorkoutSession', WorkoutSessionSchema);
