import mongoose, { Schema, Document, Model } from "mongoose";

export interface IGroupDocument extends Document {
  name: string;
  subject: string;
  members: mongoose.Types.ObjectId[];
  admin: mongoose.Types.ObjectId;
  maxMembers: number;
  description: string;
  invites: mongoose.Types.ObjectId[];
  createdAt: Date;
}

const GroupSchema = new Schema<IGroupDocument>(
  {
    name: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    members: [{ type: Schema.Types.ObjectId, ref: "User" }],
    admin: { type: Schema.Types.ObjectId, ref: "User", required: true },
    maxMembers: { type: Number, default: 5, min: 2, max: 10 },
    description: { type: String, default: "", maxlength: 500 },
    invites: [{ type: Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

GroupSchema.index({ members: 1 });
GroupSchema.index({ subject: 1 });

const Group: Model<IGroupDocument> =
  mongoose.models.Group || mongoose.model<IGroupDocument>("Group", GroupSchema);

export default Group;
