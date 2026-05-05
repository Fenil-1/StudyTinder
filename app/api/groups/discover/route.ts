import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import Group from "@/models/Group";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/utils/api";

// GET /api/groups/discover - Get groups that the user is not a member of
export async function GET(req: NextRequest) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();

    // Find groups where members array does not contain the current user ID
    // and the group is not full
    const groups = await Group.find({
      members: { $ne: payload.userId },
      $expr: { $lt: [{ $size: "$members" }, "$maxMembers"] }
    })
      .populate("members", "name email avatar skillLevel")
      .populate("admin", "name email avatar")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return successResponse({ groups });
  } catch (err) {
    console.error("[GROUPS DISCOVER]", err);
    return errorResponse("Internal server error", 500);
  }
}
