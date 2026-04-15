import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import Session from "@/models/Session";
import Group from "@/models/Group";
import User from "@/models/User";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse } from "@/lib/utils/api";

// PATCH /api/sessions/[sessionId] — update status (admin/creator only)
export async function PATCH(
  req: NextRequest,
  { params }: { params: { sessionId: string } }
) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    const body = await req.json();
    const schema = z.object({
      status: z.enum(["upcoming", "ongoing", "completed", "cancelled"]).optional(),
      link: z.string().url().optional().or(z.literal("")),
      notes: z.string().max(1000).optional(),
    });

    const parsed = schema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.errors[0].message);

    await connectDB();

    const session = await Session.findById(params.sessionId);
    if (!session) return notFoundResponse("Session");

    if (session.createdBy.toString() !== payload.userId) {
      return errorResponse("Only the session creator can update it", 403);
    }

    Object.assign(session, parsed.data);
    await session.save();

    // If completed, increment totalSessions for all group members
    if (parsed.data.status === "completed") {
      const group = await Group.findById(session.group).select("members");
      if (group) {
        await User.updateMany(
          { _id: { $in: group.members } },
          { $inc: { totalSessions: 1 } }
        );
      }
    }

    const populated = await Session.findById(session._id)
      .populate("group", "name subject")
      .populate("createdBy", "name avatar")
      .lean();

    return successResponse({ session: populated });
  } catch (err) {
    console.error("[SESSION PATCH]", err);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/sessions/[sessionId]
export async function DELETE(
  req: NextRequest,
  { params }: { params: { sessionId: string } }
) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();

    const session = await Session.findById(params.sessionId);
    if (!session) return notFoundResponse("Session");

    if (session.createdBy.toString() !== payload.userId) {
      return errorResponse("Only the session creator can delete it", 403);
    }

    await session.deleteOne();
    return successResponse({ message: "Session deleted" });
  } catch (err) {
    console.error("[SESSION DELETE]", err);
    return errorResponse("Internal server error", 500);
  }
}
