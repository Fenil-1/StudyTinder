import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import User from "@/models/User";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse } from "@/lib/utils/api";

// GET /api/users/[userId] — public profile view
export async function GET(req: NextRequest, { params }: { params: { userId: string } }) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();

    const user = await User.findById(params.userId)
      .select("-password")
      .lean();

    if (!user) return notFoundResponse("User");

    return successResponse({ user });
  } catch (err) {
    console.error("[USER GET]", err);
    return errorResponse("Internal server error", 500);
  }
}
