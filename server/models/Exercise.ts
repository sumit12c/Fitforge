import mongoose, { Schema, type Document } from 'mongoose';

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Legs'
  | 'Glutes'
  | 'Core'
  | 'Full body'
  | 'Cardio';

export interface IExercise extends Document {
  name: string;
  description: string;
  muscleGroup: MuscleGroup;
  equipment: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  instructions: string[];
  mediaUrl?: string;
  isCustom: boolean;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ExerciseSchema = new Schema<IExercise>(
  {
    name: { type: String, required: true, trim: true, maxlength: 140, index: true },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    muscleGroup: {
      type: String,
      required: true,
      enum: ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Glutes', 'Core', 'Full body', 'Cardio'],
      index: true,
    },
    equipment: { type: String, required: true, trim: true, default: 'Bodyweight' },
    difficulty: {
      type: String,
      required: true,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    instructions: [{ type: String, trim: true }],
    mediaUrl: { type: String, trim: true, default: '' },
    isCustom: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'exercises' }
);

ExerciseSchema.index({ name: 'text', description: 'text', equipment: 'text' });

export const Exercise = mongoose.models.Exercise || mongoose.model<IExercise>('Exercise', ExerciseSchema);
