import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUserDocument extends Document {
  name: string;
  email: string;
  password: string;
  college: string;
  branch: string;
  year: number;
  subjects: string[];
  skillLevel: "Beginner" | "Intermediate" | "Advanced";
  goals: string[];
  availability: { day: string; startTime: string; endTime: string }[];
  studyMode: "online" | "offline" | "both";
  bio: string;
  avatar: string;
  reputation: number;
  totalSessions: number;
  isProfileComplete: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const TimeSlotSchema = new Schema({
  day: { type: String, enum: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
}, { _id: false });

const UserSchema = new Schema<IUserDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    college: { type: String, default: "" },
    branch: { type: String, default: "" },
    year: { type: Number, min: 1, max: 6, default: 1 },
    subjects: [{ type: String, trim: true }],
    skillLevel: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], default: "Beginner" },
    goals: [{ type: String, enum: ["exam_prep", "coding", "revision", "project", "research"] }],
    availability: [TimeSlotSchema],
    studyMode: { type: String, enum: ["online", "offline", "both"], default: "online" },
    bio: { type: String, default: "", maxlength: 500 },
    avatar: { type: String, default: "" },
    reputation: { type: Number, default: 0, min: 0 },
    totalSessions: { type: Number, default: 0 },
    isProfileComplete: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Indexes for matching performance
UserSchema.index({ subjects: 1 });
UserSchema.index({ skillLevel: 1 });
UserSchema.index({ college: 1 });
UserSchema.index({ "availability.day": 1 });

const User: Model<IUserDocument> =
  mongoose.models.User || mongoose.model<IUserDocument>("User", UserSchema);

export default User;
