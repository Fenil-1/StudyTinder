import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import Group from "@/models/Group";
import Message from "@/models/Message";
import User from "@/models/User";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse } from "@/lib/utils/api";

export async function POST(req: NextRequest, { params }: { params: { groupId: string } }) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();

    const group = await Group.findById(params.groupId);
    if (!group) return notFoundResponse("Group");

    if (group.members.some((m) => m.toString() === payload.userId)) {
      return errorResponse("Already a member");
    }
    if (group.members.length >= group.maxMembers) {
      return errorResponse("Group is full");
    }

    group.members.push(payload.userId as unknown as import("mongoose").Types.ObjectId);
    group.invites = group.invites.filter((id) => id.toString() !== payload.userId);
    await group.save();

    const user = await User.findById(payload.userId).select("name").lean();
    const userName = (user as { name: string } | null)?.name ?? "Someone";

    await Message.create({
      group: group._id,
      sender: payload.userId,
      content: `${userName} joined the group`,
      type: "system",
    });

    if (global.io) {
      global.io.to(`group:${params.groupId}`).emit("member-joined", {
        userId: payload.userId,
        name: userName,
      });
    }

    return successResponse({ message: "Joined group successfully" });
  } catch (err) {
    console.error("[GROUP JOIN]", err);
    return errorResponse("Internal server error", 500);
  }
}
