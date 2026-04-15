import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import Session from "@/models/Session";
import User from "@/models/User";
import Group from "@/models/Group";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/utils/api";

const rateSchema = z.object({
  score: z.number().min(1).max(5),
  comment: z.string().max(300).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: { sessionId: string } }
) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    const body = await req.json();
    const parsed = rateSchema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.errors[0].message);

    await connectDB();

    const session = await Session.findById(params.sessionId);
    if (!session) return errorResponse("Session not found", 404);
    if (session.status !== "completed") {
      return errorResponse("Can only rate completed sessions");
    }

    const alreadyRated = session.ratings.some(
      (r) => r.user.toString() === payload.userId
    );
    if (alreadyRated) return errorResponse("Already rated this session");

    session.ratings.push({
      user: payload.userId as unknown as import("mongoose").Types.ObjectId,
      score: parsed.data.score,
      comment: parsed.data.comment ?? "",
    });
    await session.save();

    // Recalculate reputation for all group members based on avg rating received
    const group = await Group.findById(session.group).select("members");
    if (group) {
      for (const memberId of group.members) {
        if (memberId.toString() === payload.userId) continue;

        // Get all sessions this member participated in that have ratings
        const memberSessions = await Session.find({
          group: { $in: await Group.find({ members: memberId }).distinct("_id") },
          "ratings.0": { $exists: true },
        });

        const allScores = memberSessions.flatMap((s) => s.ratings.map((r) => r.score));
        if (allScores.length > 0) {
          const avg = allScores.reduce((a, b) => a + b, 0) / allScores.length;
          // Scale 1–5 → 0–100
          await User.findByIdAndUpdate(memberId, {
            reputation: Math.round(avg * 20),
          });
        }
      }
    }

    return successResponse({ message: "Rating submitted successfully" });
  } catch (err) {
    console.error("[RATE SESSION]", err);
    return errorResponse("Internal server error", 500);
  }
}
