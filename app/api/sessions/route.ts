import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import Session from "@/models/Session";
import Group from "@/models/Group";
import Notification from "@/models/Notification";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/utils/api";

const sessionSchema = z.object({
  groupId: z.string(),
  title: z.string().min(2).max(100),
  scheduledAt: z.string().datetime(),
  duration: z.number().min(15).max(480).default(60),
  link: z.string().url().optional().or(z.literal("")),
  notes: z.string().max(1000).optional(),
});

// GET /api/sessions — get upcoming sessions for user's groups
export async function GET(req: NextRequest) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();

    const userGroups = await Group.find({ members: payload.userId }).select("_id");
    const groupIds = userGroups.map((g) => g._id);

    const sessions = await Session.find({
      group: { $in: groupIds },
      status: { $in: ["upcoming", "ongoing"] },
      scheduledAt: { $gte: new Date() },
    })
      .populate("group", "name subject")
      .populate("createdBy", "name avatar")
      .sort({ scheduledAt: 1 })
      .lean();

    return successResponse({ sessions });
  } catch (err) {
    console.error("[SESSIONS GET]", err);
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/sessions — schedule a session
export async function POST(req: NextRequest) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    const body = await req.json();
    const parsed = sessionSchema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.errors[0].message);

    await connectDB();

    const group = await Group.findById(parsed.data.groupId).populate("members", "_id");
    if (!group) return errorResponse("Group not found", 404);

    const isMember = group.members.some(
      (m: { _id: { toString: () => string } }) => m._id.toString() === payload.userId
    );
    if (!isMember) return errorResponse("Forbidden", 403);

    const session = await Session.create({
      group: parsed.data.groupId,
      title: parsed.data.title,
      scheduledAt: new Date(parsed.data.scheduledAt),
      duration: parsed.data.duration,
      link: parsed.data.link ?? "",
      notes: parsed.data.notes ?? "",
      createdBy: payload.userId,
    });

    // Notify all group members
    const memberIds = group.members
      .map((m: { _id: { toString: () => string } }) => m._id.toString())
      .filter((id: string) => id !== payload.userId);

    await Promise.all(
      memberIds.map((uid: string) =>
        Notification.create({
          user: uid,
          type: "session_reminder",
          title: "Study Session Scheduled",
          message: `"${parsed.data.title}" scheduled in ${group.name}`,
          data: { sessionId: session._id, groupId: group._id },
        })
      )
    );

    if (global.io) {
      memberIds.forEach((uid: string) => {
        global.io.to(`user:${uid}`).emit("new-notification", {
          type: "session_reminder",
          message: `New session: ${parsed.data.title}`,
        });
      });
    }

    const populated = await Session.findById(session._id)
      .populate("group", "name subject")
      .populate("createdBy", "name avatar")
      .lean();

    return successResponse({ session: populated }, 201);
  } catch (err) {
    console.error("[SESSIONS POST]", err);
    return errorResponse("Internal server error", 500);
  }
}
