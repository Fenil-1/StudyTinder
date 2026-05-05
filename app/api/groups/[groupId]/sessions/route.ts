import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import Session from "@/models/Session";
import Group from "@/models/Group";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse } from "@/lib/utils/api";

// GET /api/groups/[groupId]/sessions - Get all sessions for a specific group
export async function GET(req: NextRequest, { params }: { params: { groupId: string } }) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();

    const group = await Group.findById(params.groupId);
    if (!group) return notFoundResponse("Group");

    // Check if user is a member
    const isMember = group.members.some((m) => m.toString() === payload.userId);
    if (!isMember) return errorResponse("Forbidden", 403);

    const sessions = await Session.find({
      group: params.groupId,
      status: { $in: ["upcoming", "ongoing"] },
    })
      .populate("createdBy", "name avatar")
      .sort({ scheduledAt: 1 })
      .lean();

    return successResponse({ sessions });
  } catch (err) {
    console.error("[GROUP SESSIONS GET]", err);
    return errorResponse("Internal server error", 500);
  }
}
