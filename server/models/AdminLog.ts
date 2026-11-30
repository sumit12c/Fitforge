import mongoose, { Schema, type Document } from 'mongoose';

export interface IAdminLog extends Document {
  adminId: mongoose.Types.ObjectId;
  adminEmail: string;
  action: string;
  targetType: 'user' | 'exercise' | 'foodItem' | 'system';
  targetId?: string;
  details: string;
  createdAt: Date;
}

const AdminLogSchema = new Schema<IAdminLog>(
  {
    adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    adminEmail: { type: String, required: true, trim: true },
    action: { type: String, required: true, trim: true },
    targetType: {
      type: String,
      required: true,
      enum: ['user', 'exercise', 'foodItem', 'system'],
    },
    targetId: { type: String, trim: true },
    details: { type: String, required: true, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'adminLogs' }
);

AdminLogSchema.index({ createdAt: -1 });

export const AdminLog =
  mongoose.models.AdminLog || mongoose.model<IAdminLog>('AdminLog', AdminLogSchema);
