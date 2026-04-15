import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISessionDocument extends Document {
  group: mongoose.Types.ObjectId;
  title: string;
  scheduledAt: Date;
  duration: number;
  link: string;
  notes: string;
  status: "upcoming" | "ongoing" | "completed" | "cancelled";
  createdBy: mongoose.Types.ObjectId;
  ratings: { user: mongoose.Types.ObjectId; score: number; comment: string }[];
  createdAt: Date;
}

const SessionSchema = new Schema<ISessionDocument>(
  {
    group: { type: Schema.Types.ObjectId, ref: "Group", required: true },
    title: { type: String, required: true, trim: true },
    scheduledAt: { type: Date, required: true },
    duration: { type: Number, default: 60, min: 15 }, // minutes
    link: { type: String, default: "" },
    notes: { type: String, default: "" },
    status: { type: String, enum: ["upcoming", "ongoing", "completed", "cancelled"], default: "upcoming" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    ratings: [
      {
        user: { type: Schema.Types.ObjectId, ref: "User" },
        score: { type: Number, min: 1, max: 5 },
        comment: { type: String, default: "" },
      },
    ],
  },
  { timestamps: true }
);

SessionSchema.index({ group: 1, scheduledAt: 1 });
SessionSchema.index({ status: 1, scheduledAt: 1 });

const Session: Model<ISessionDocument> =
  mongoose.models.Session || mongoose.model<ISessionDocument>("Session", SessionSchema);

export default Session;
