import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import User from "@/models/User";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/utils/api";

export async function GET(req: NextRequest) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();
    const user = await User.findById(payload.userId).lean();
    if (!user) return errorResponse("User not found", 404);

    return successResponse({ user });
  } catch (err) {
    console.error("[ME]", err);
    return errorResponse("Internal server error", 500);
  }
}
