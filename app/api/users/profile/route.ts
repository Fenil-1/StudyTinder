import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import User from "@/models/User";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/utils/api";

const profileSchema = z.object({
  college: z.string().min(2).max(100),
  branch: z.string().min(2).max(100),
  year: z.number().min(1).max(6),
  subjects: z.array(z.string()).min(1).max(10),
  skillLevel: z.enum(["Beginner", "Intermediate", "Advanced"]),
  goals: z.array(z.enum(["exam_prep", "coding", "revision", "project", "research"])).min(1),
  availability: z.array(
    z.object({
      day: z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
      startTime: z.string().regex(/^\d{2}:\d{2}$/),
      endTime: z.string().regex(/^\d{2}:\d{2}$/),
    })
  ).min(1),
  studyMode: z.enum(["online", "offline", "both"]),
  bio: z.string().max(500).optional(),
});

export async function PUT(req: NextRequest) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    const body = await req.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.errors[0].message);

    await connectDB();

    const user = await User.findByIdAndUpdate(
      payload.userId,
      { ...parsed.data, isProfileComplete: true },
      { new: true, runValidators: true }
    ).lean();

    if (!user) return errorResponse("User not found", 404);

    return successResponse({ user });
  } catch (err) {
    console.error("[PROFILE UPDATE]", err);
    return errorResponse("Internal server error", 500);
  }
}

export async function GET(req: NextRequest) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();
    const user = await User.findById(payload.userId).lean();
    if (!user) return errorResponse("User not found", 404);

    return successResponse({ user });
  } catch (err) {
    console.error("[PROFILE GET]", err);
    return errorResponse("Internal server error", 500);
  }
}
