import mongoose, { Schema, type Document } from 'mongoose';

export interface IPlanExercise {
  exerciseId?: mongoose.Types.ObjectId;
  exerciseName: string;
  muscleGroup: string;
  targetSets: number;
  targetReps: number;
  targetWeightKg: number;
  restSeconds: number;
  notes?: string;
}

export interface IWorkoutPlan extends Document {
  userId?: mongoose.Types.ObjectId;
  name: string;
  description: string;
  splitType: string;
  isTemplate: boolean;
  templateKey?: string;
  workoutLocation: 'Home' | 'Gym';
  estimatedDurationMin: number;
  scheduledDays: string[];
  status: 'active' | 'archived';
  exercises: IPlanExercise[];
  createdAt: Date;
  updatedAt: Date;
}

const PlanExerciseSchema = new Schema<IPlanExercise>(
  {
    exerciseId: { type: Schema.Types.ObjectId, ref: 'Exercise' },
    exerciseName: { type: String, required: true, trim: true },
    muscleGroup: { type: String, required: true, trim: true },
    targetSets: { type: Number, required: true, min: 1, max: 20, default: 3 },
    targetReps: { type: Number, required: true, min: 1, max: 100, default: 10 },
    targetWeightKg: { type: Number, min: 0, max: 1000, default: 0 },
    restSeconds: { type: Number, min: 15, max: 600, default: 90 },
    notes: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const WorkoutPlanSchema = new Schema<IWorkoutPlan>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, trim: true, default: '' },
    splitType: { type: String, trim: true, default: 'Custom' },
    isTemplate: { type: Boolean, default: false, index: true },
    templateKey: { type: String, trim: true },
    workoutLocation: { type: String, enum: ['Home', 'Gym'], default: 'Gym' },
    estimatedDurationMin: { type: Number, default: 45, min: 10, max: 240 },
    scheduledDays: [{ type: String }],
    status: { type: String, enum: ['active', 'archived'], default: 'active' },
    exercises: [PlanExerciseSchema],
  },
  { timestamps: true, collection: 'workoutPlans' }
);

WorkoutPlanSchema.index({ userId: 1, status: 1 });

export const WorkoutPlan =
  mongoose.models.WorkoutPlan || mongoose.model<IWorkoutPlan>('WorkoutPlan', WorkoutPlanSchema);
