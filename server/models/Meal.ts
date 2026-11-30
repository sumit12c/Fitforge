import mongoose, { Schema, type Document } from 'mongoose';

export interface IMealFoodEntry {
  foodItemId?: mongoose.Types.ObjectId;
  name: string;
  servingSize: string;
  quantity: number;
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber: number;
  isVerified: boolean;
}

export interface IMeal extends Document {
  userId: mongoose.Types.ObjectId;
  dateKey: string; // YYYY-MM-DD
  date: Date;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snacks';
  items: IMealFoodEntry[];
  waterMl: number;
  notes: string;
  totals: {
    calories: number;
    protein: number;
    carbohydrates: number;
    fat: number;
    fiber: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const MealFoodEntrySchema = new Schema<IMealFoodEntry>(
  {
    foodItemId: { type: Schema.Types.ObjectId, ref: 'FoodItem' },
    name: { type: String, required: true, trim: true },
    servingSize: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0.1, max: 50, default: 1 },
    calories: { type: Number, required: true, min: 0 },
    protein: { type: Number, required: true, min: 0 },
    carbohydrates: { type: Number, required: true, min: 0 },
    fat: { type: Number, required: true, min: 0 },
    fiber: { type: Number, default: 0, min: 0 },
    isVerified: { type: Boolean, default: false },
  },
  { _id: false }
);

const MealSchema = new Schema<IMeal>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    dateKey: { type: String, required: true, index: true },
    date: { type: Date, required: true, default: Date.now, index: true },
    mealType: {
      type: String,
      required: true,
      enum: ['breakfast', 'lunch', 'dinner', 'snacks'],
    },
    items: [MealFoodEntrySchema],
    waterMl: { type: Number, default: 0, min: 0, max: 15000 },
    notes: { type: String, trim: true, default: '' },
    totals: {
      calories: { type: Number, default: 0 },
      protein: { type: Number, default: 0 },
      carbohydrates: { type: Number, default: 0 },
      fat: { type: Number, default: 0 },
      fiber: { type: Number, default: 0 },
    },
  },
  { timestamps: true, collection: 'meals' }
);

MealSchema.index({ userId: 1, dateKey: -1 });

export const Meal = mongoose.models.Meal || mongoose.model<IMeal>('Meal', MealSchema);
