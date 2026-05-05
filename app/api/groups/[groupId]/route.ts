import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import Group from "@/models/Group";
import Message from "@/models/Message";
import User, { IUserDocument } from "@/models/User";
import { calculateMatchScore } from "@/lib/matching/algorithm";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse } from "@/lib/utils/api";

// GET /api/groups/[groupId]
export async function GET(req: NextRequest, { params }: { params: { groupId: string } }) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();

    const group = await Group.findById(params.groupId)
      .populate("members", "name email avatar skillLevel reputation subjects availability goals")
      .populate("admin", "name email avatar")
      .lean();

    if (!group) return notFoundResponse("Group");

    const currentUser = await User.findById(payload.userId).lean() as unknown as IUserDocument;
    if (!currentUser) return unauthorizedResponse();

    const membersWithScores = (group.members as any[]).map((member) => {
      const isSelf = member._id.toString() === payload.userId;
      if (isSelf) return { ...member, matchScore: 100 };

      // Calculate score between currentUser and this member
      try {
        const { score } = calculateMatchScore(currentUser, member as unknown as IUserDocument);
        return { ...member, matchScore: score };
      } catch (err) {
        console.error(`Score calc error for ${member._id}:`, err);
        return { ...member, matchScore: 0 };
      }
    });

    const isMember = membersWithScores.some(
      (m) => m._id.toString() === payload.userId
    );
    if (!isMember) return errorResponse("Forbidden", 403);

    return successResponse({ 
      group: { 
        ...group, 
        members: membersWithScores 
      } 
    });
  } catch (err) {
    console.error("[GROUP GET]", err);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/groups/[groupId] — admin only
export async function DELETE(req: NextRequest, { params }: { params: { groupId: string } }) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();

    const group = await Group.findById(params.groupId);
    if (!group) return notFoundResponse("Group");
    if (group.admin.toString() !== payload.userId) {
      return errorResponse("Only admin can delete group", 403);
    }

    // Clean up messages
    await Message.deleteMany({ group: params.groupId });
    await group.deleteOne();

    return successResponse({ message: "Group deleted" });
  } catch (err) {
    console.error("[GROUP DELETE]", err);
    return errorResponse("Internal server error", 500);
  }
}
