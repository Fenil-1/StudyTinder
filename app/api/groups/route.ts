import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import Group from "@/models/Group";
import Message from "@/models/Message";
import Notification from "@/models/Notification";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/utils/api";

const createGroupSchema = z.object({
  name: z.string().min(2).max(80),
  subject: z.string().min(1).max(80),
  description: z.string().max(500).optional(),
  maxMembers: z.number().min(2).max(10).default(5),
  inviteUserIds: z.array(z.string()).max(9).optional(),
});

// GET /api/groups — get user's groups
export async function GET(req: NextRequest) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();

    const groups = await Group.find({ members: payload.userId })
      .populate("members", "name email avatar skillLevel")
      .populate("admin", "name email avatar")
      .lean();

    return successResponse({ groups });
  } catch (err) {
    console.error("[GROUPS GET]", err);
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/groups — create a group
export async function POST(req: NextRequest) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    const body = await req.json();
    const parsed = createGroupSchema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.errors[0].message);

    await connectDB();

    const { name, subject, description, maxMembers, inviteUserIds } = parsed.data;

    const group = await Group.create({
      name,
      subject,
      description,
      maxMembers,
      admin: payload.userId,
      members: [payload.userId],
      invites: inviteUserIds ?? [],
    });

    // Send invites
    if (inviteUserIds?.length) {
      await Promise.all(
        inviteUserIds.map((uid) =>
          Notification.create({
            user: uid,
            type: "group_invite",
            title: "Group Invite",
            message: `You've been invited to join "${name}"`,
            data: { groupId: group._id },
          })
        )
      );

      // Real-time notifications
      if (global.io) {
        inviteUserIds.forEach((uid) => {
          global.io.to(`user:${uid}`).emit("new-notification", {
            type: "group_invite",
            message: `You've been invited to "${name}"`,
          });
        });
      }
    }

    // System message
    await Message.create({
      group: group._id,
      sender: payload.userId,
      content: `Group "${name}" was created`,
      type: "system",
    });

    const populated = await Group.findById(group._id)
      .populate("members", "name email avatar skillLevel")
      .populate("admin", "name email avatar")
      .lean();

    return successResponse({ group: populated }, 201);
  } catch (err) {
    console.error("[GROUPS POST]", err);
    return errorResponse("Internal server error", 500);
  }
}
