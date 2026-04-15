import mongoose, { Schema, Document, Model } from "mongoose";

export interface IMatchDocument extends Document {
  users: [mongoose.Types.ObjectId, mongoose.Types.ObjectId];
  score: number;
  scoreBreakdown: {
    subjectScore: number;
    availabilityScore: number;
    skillScore: number;
    goalScore: number;
  };
  explanation: string[];
  status: "pending" | "accepted" | "rejected";
  createdAt: Date;
}

const MatchSchema = new Schema<IMatchDocument>(
  {
    users: [{ type: Schema.Types.ObjectId, ref: "User", required: true }],
    score: { type: Number, required: true, min: 0, max: 100 },
    scoreBreakdown: {
      subjectScore: { type: Number, default: 0 },
      availabilityScore: { type: Number, default: 0 },
      skillScore: { type: Number, default: 0 },
      goalScore: { type: Number, default: 0 },
    },
    explanation: [{ type: String }],
    status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
  },
  { timestamps: true }
);

// Ensure unique pairs
MatchSchema.index({ users: 1 }, { unique: true });
MatchSchema.index({ score: -1 });

const Match: Model<IMatchDocument> =
  mongoose.models.Match || mongoose.model<IMatchDocument>("Match", MatchSchema);

export default Match;
