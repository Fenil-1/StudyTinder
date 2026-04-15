import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import Group from "@/models/Group";
import Message from "@/models/Message";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/utils/api";

// GET /api/groups/[groupId]/messages?page=1&limit=50
export async function GET(req: NextRequest, { params }: { params: { groupId: string } }) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();

    const group = await Group.findById(params.groupId).select("members");
    if (!group) return errorResponse("Group not found", 404);

    const isMember = group.members.some((m) => m.toString() === payload.userId);
    if (!isMember) return errorResponse("Forbidden", 403);

    const url = new URL(req.url);
    const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1"));
    const limit = Math.min(100, parseInt(url.searchParams.get("limit") ?? "50"));
    const skip = (page - 1) * limit;

    const messages = await Message.find({ group: params.groupId })
      .populate("sender", "name avatar")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return successResponse({ messages: messages.reverse() });
  } catch (err) {
    console.error("[MESSAGES GET]", err);
    return errorResponse("Internal server error", 500);
  }
}

const messageSchema = z.object({ content: z.string().min(1).max(2000) });

// POST /api/groups/[groupId]/messages
export async function POST(req: NextRequest, { params }: { params: { groupId: string } }) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    const body = await req.json();
    const parsed = messageSchema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.errors[0].message);

    await connectDB();

    const group = await Group.findById(params.groupId).select("members");
    if (!group) return errorResponse("Group not found", 404);

    const isMember = group.members.some((m) => m.toString() === payload.userId);
    if (!isMember) return errorResponse("Forbidden", 403);

    const message = await Message.create({
      group: params.groupId,
      sender: payload.userId,
      content: parsed.data.content,
    });

    const populated = await Message.findById(message._id)
      .populate("sender", "name avatar")
      .lean();

    // Broadcast via Socket.io — all group members receive it in real-time
    if (global.io) {
      global.io.to(`group:${params.groupId}`).emit("new-message", populated);
    }

    return successResponse({ message: populated }, 201);
  } catch (err) {
    console.error("[MESSAGES POST]", err);
    return errorResponse("Internal server error", 500);
  }
}
