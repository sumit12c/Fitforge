import mongoose, { Schema, type Document } from 'mongoose';

export interface IUser extends Document {
  fullName: string;
  email: string;
  passwordHash: string;
  dateOfBirth: Date;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  termsAccepted: boolean;
  termsAcceptedAt: Date;
  onboardingCompleted: boolean;
  onboarding: {
    personal: {
      gender: 'male' | 'female' | 'non_binary' | 'prefer_not_to_say';
      heightCm: number;
      currentWeightKg: number;
      activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
      experienceLevel: 'Beginner' | 'Intermediate' | 'Advanced';
    };
    health: {
      consentGiven: boolean;
      consentTimestamp?: Date;
      preferNotToDisclose: boolean;
      conditions: string[];
      injuries: string[];
      mobilityLimitations: string[];
      foodAllergies: string[];
      dietaryRestrictions: string[];
      medications: string;
      exerciseRestrictions: string;
    };
    fitnessGoals: {
      primaryGoal: 'weight_loss' | 'muscle_gain' | 'weight_maintenance' | 'general_fitness' | 'strength_endurance';
      startingWeightKg: number;
      targetWeightKg: number;
      targetDate?: Date;
      preferredWorkoutDays: string[];
      workoutLocation: 'Home' | 'Gym';
      preferredWorkoutDurationMin: number;
    };
    nutritionPreferences: {
      dietType: 'vegetarian' | 'non_vegetarian' | 'vegan' | 'eggetarian' | 'other';
      otherDietaryNotes: string;
      allergies: string[];
      mealsPerDay: number;
      preferredMealTimes: string[];
    };
    targets: {
      bmr: number;
      tdee: number;
      calorieTarget: number;
      proteinGrams: number;
      carbsGrams: number;
      fatGrams: number;
      waterTargetMl: number;
      safetyNote: string;
    };
  };
  reminders: {
    dailyWeightCheckIn: boolean;
    reminderTime: string; // HH:mm
    timezone: string;
    frequency: 'daily' | 'every_3_days' | 'weekly';
  };
  resetTokenHash?: string;
  resetTokenExpires?: Date;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    dateOfBirth: { type: Date, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
    status: { type: String, enum: ['active', 'suspended'], default: 'active', index: true },
    termsAccepted: { type: Boolean, required: true, default: false },
    termsAcceptedAt: { type: Date, default: Date.now },
    onboardingCompleted: { type: Boolean, default: false },
    onboarding: {
      personal: {
        gender: {
          type: String,
          enum: ['male', 'female', 'non_binary', 'prefer_not_to_say'],
          default: 'prefer_not_to_say',
        },
        heightCm: { type: Number, default: 170, min: 100, max: 250 },
        currentWeightKg: { type: Number, default: 70, min: 25, max: 350 },
        activityLevel: {
          type: String,
          enum: ['sedentary', 'light', 'moderate', 'active', 'very_active'],
          default: 'moderate',
        },
        experienceLevel: {
          type: String,
          enum: ['Beginner', 'Intermediate', 'Advanced'],
          default: 'Beginner',
        },
      },
      health: {
        consentGiven: { type: Boolean, default: false },
        consentTimestamp: { type: Date },
        preferNotToDisclose: { type: Boolean, default: false },
        conditions: [{ type: String, trim: true }],
        injuries: [{ type: String, trim: true }],
        mobilityLimitations: [{ type: String, trim: true }],
        foodAllergies: [{ type: String, trim: true }],
        dietaryRestrictions: [{ type: String, trim: true }],
        medications: { type: String, trim: true, default: '' },
        exerciseRestrictions: { type: String, trim: true, default: '' },
      },
      fitnessGoals: {
        primaryGoal: {
          type: String,
          enum: ['weight_loss', 'muscle_gain', 'weight_maintenance', 'general_fitness', 'strength_endurance'],
          default: 'general_fitness',
        },
        startingWeightKg: { type: Number, default: 70 },
        targetWeightKg: { type: Number, default: 70 },
        targetDate: { type: Date },
        preferredWorkoutDays: [{ type: String }],
        workoutLocation: { type: String, enum: ['Home', 'Gym'], default: 'Gym' },
        preferredWorkoutDurationMin: { type: Number, default: 45, min: 15, max: 180 },
      },
      nutritionPreferences: {
        dietType: {
          type: String,
          enum: ['vegetarian', 'non_vegetarian', 'vegan', 'eggetarian', 'other'],
          default: 'vegetarian',
        },
        otherDietaryNotes: { type: String, default: '' },
        allergies: [{ type: String }],
        mealsPerDay: { type: Number, default: 4, min: 1, max: 8 },
        preferredMealTimes: [{ type: String }],
      },
      targets: {
        bmr: { type: Number, default: 1650 },
        tdee: { type: Number, default: 2200 },
        calorieTarget: { type: Number, default: 2200 },
        proteinGrams: { type: Number, default: 120 },
        carbsGrams: { type: Number, default: 250 },
        fatGrams: { type: Number, default: 65 },
        waterTargetMl: { type: Number, default: 2500 },
        safetyNote: { type: String, default: 'Initial estimated targets based on user profile.' },
      },
    },
    reminders: {
      dailyWeightCheckIn: { type: Boolean, default: true },
      reminderTime: { type: String, default: '08:00' },
      timezone: { type: String, default: 'UTC' },
      frequency: { type: String, enum: ['daily', 'every_3_days', 'weekly'], default: 'daily' },
    },
    resetTokenHash: { type: String },
    resetTokenExpires: { type: Date },
    lastLoginAt: { type: Date },
  },
  { timestamps: true, collection: 'users' }
);

export const User = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
