import mongoose, { Schema, type Document } from 'mongoose';

export interface IBodyMetric extends Document {
  userId: mongoose.Types.ObjectId;
  dateKey: string; // YYYY-MM-DD
  date: Date;
  weightKg: number;
  heightCm: number;
  bmi: number;
  bmiCategory: string;
  waistCm?: number;
  chestCm?: number;
  armsCm?: number;
  thighsCm?: number;
  bodyFatPercent?: number;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const BodyMetricSchema = new Schema<IBodyMetric>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    dateKey: { type: String, required: true, index: true },
    date: { type: Date, required: true, default: Date.now, index: true },
    weightKg: { type: Number, required: true, min: 25, max: 350 },
    heightCm: { type: Number, required: true, min: 100, max: 250 },
    bmi: { type: Number, required: true, min: 5, max: 100 },
    bmiCategory: { type: String, required: true },
    waistCm: { type: Number, min: 30, max: 250 },
    chestCm: { type: Number, min: 40, max: 250 },
    armsCm: { type: Number, min: 15, max: 100 },
    thighsCm: { type: Number, min: 25, max: 150 },
    bodyFatPercent: { type: Number, min: 3, max: 70 },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
  },
  { timestamps: true, collection: 'bodyMetrics' }
);

BodyMetricSchema.index({ userId: 1, date: -1 });
BodyMetricSchema.index({ userId: 1, dateKey: 1 });

export const BodyMetric =
  mongoose.models.BodyMetric || mongoose.model<IBodyMetric>('BodyMetric', BodyMetricSchema);
