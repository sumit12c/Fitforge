import mongoose, { Schema, type Document } from 'mongoose';

export interface ISuggestedAction {
  type: 'workout_plan' | 'meal_adjustment' | 'rest_day' | 'nutrition_target' | 'goal_adjustment';
  title: string;
  summary: string;
  payload: Record<string, unknown>;
}

export interface IChatMessage {
  _id?: mongoose.Types.ObjectId;
  role: 'user' | 'assistant';
  content: string;
  suggestedAction?: ISuggestedAction;
  actionStatus?: 'pending' | 'accepted' | 'dismissed';
  createdAt: Date;
}

export interface IChatConversation extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  messages: IChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const SuggestedActionSchema = new Schema<ISuggestedAction>(
  {
    type: {
      type: String,
      enum: ['workout_plan', 'meal_adjustment', 'rest_day', 'nutrition_target', 'goal_adjustment'],
      required: true,
    },
    title: { type: String, required: true },
    summary: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    suggestedAction: { type: SuggestedActionSchema },
    actionStatus: { type: String, enum: ['pending', 'accepted', 'dismissed'], default: 'pending' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const ChatConversationSchema = new Schema<IChatConversation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, default: 'FitForge Coaching Session' },
    messages: [ChatMessageSchema],
  },
  { timestamps: true, collection: 'chatConversations' }
);

ChatConversationSchema.index({ userId: 1, updatedAt: -1 });

export const ChatConversation =
  mongoose.models.ChatConversation ||
  mongoose.model<IChatConversation>('ChatConversation', ChatConversationSchema);
