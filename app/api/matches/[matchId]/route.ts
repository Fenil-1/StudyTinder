import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import Match from "@/models/Match";
import Notification from "@/models/Notification";
import User from "@/models/User";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse } from "@/lib/utils/api";

// PATCH /api/matches/[matchId] — accept or reject
export async function PATCH(
  req: NextRequest,
  { params }: { params: { matchId: string } }
) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    const { status } = await req.json();
    if (!["accepted", "rejected"].includes(status)) {
      return errorResponse("Status must be 'accepted' or 'rejected'");
    }

    await connectDB();

    const match = await Match.findById(params.matchId);
    if (!match) return notFoundResponse("Match");

    const isParticipant = match.users.some((u) => u.toString() === payload.userId);
    if (!isParticipant) return errorResponse("Forbidden", 403);

    match.status = status;
    await match.save();

    // Notify the other user when accepted
    if (status === "accepted") {
      const otherUserId = match.users.find((u) => u.toString() !== payload.userId);
      const currentUser = await User.findById(payload.userId).select("name").lean();

      if (otherUserId && currentUser) {
        await Notification.create({
          user: otherUserId,
          type: "match",
          title: "Match Accepted!",
          message: `${(currentUser as { name: string }).name} accepted your study match request`,
          data: { matchId: match._id },
        });

        if (global.io) {
          global.io.to(`user:${otherUserId.toString()}`).emit("new-notification", {
            type: "match",
            message: `${(currentUser as { name: string }).name} accepted your match`,
          });
        }
      }
    }

    return successResponse({ match });
  } catch (err) {
    console.error("[MATCH PATCH]", err);
    return errorResponse("Internal server error", 500);
  }
}
