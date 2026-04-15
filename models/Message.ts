import mongoose, { Schema, Document, Model } from "mongoose";

export interface IMessageDocument extends Document {
  group: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  content: string;
  type: "text" | "system";
  createdAt: Date;
}

const MessageSchema = new Schema<IMessageDocument>(
  {
    group: { type: Schema.Types.ObjectId, ref: "Group", required: true },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, maxlength: 2000 },
    type: { type: String, enum: ["text", "system"], default: "text" },
  },
  { timestamps: true }
);

// Compound index for efficient group message queries
MessageSchema.index({ group: 1, createdAt: -1 });

const Message: Model<IMessageDocument> =
  mongoose.models.Message || mongoose.model<IMessageDocument>("Message", MessageSchema);

export default Message;
