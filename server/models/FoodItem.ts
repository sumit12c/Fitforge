import mongoose, { Schema, type Document } from 'mongoose';

export interface IFoodItem extends Document {
  name: string;
  category: string;
  servingSize: string;
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber: number;
  isVerified: boolean;
  isIndianStaple: boolean;
  isCustom: boolean;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const FoodItemSchema = new Schema<IFoodItem>(
  {
    name: { type: String, required: true, trim: true, maxlength: 140, index: true },
    category: { type: String, required: true, trim: true, default: 'General', index: true },
    servingSize: { type: String, required: true, trim: true, default: '100g' },
    calories: { type: Number, required: true, min: 0, max: 5000 },
    protein: { type: Number, required: true, min: 0, max: 500 },
    carbohydrates: { type: Number, required: true, min: 0, max: 500 },
    fat: { type: Number, required: true, min: 0, max: 500 },
    fiber: { type: Number, min: 0, max: 200, default: 0 },
    isVerified: { type: Boolean, default: false },
    isIndianStaple: { type: Boolean, default: false },
    isCustom: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  },
  { timestamps: true, collection: 'foodItems' }
);

FoodItemSchema.index({ name: 'text', category: 'text' });

export const FoodItem =
  mongoose.models.FoodItem || mongoose.model<IFoodItem>('FoodItem', FoodItemSchema);
