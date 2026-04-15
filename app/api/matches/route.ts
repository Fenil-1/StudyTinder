import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import User, { IUserDocument } from "@/models/User";
import Match from "@/models/Match";
import Notification from "@/models/Notification";
import { findTopMatches } from "@/lib/matching/algorithm";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/utils/api";

// GET /api/matches — get current user's top matches
export async function GET(req: NextRequest) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();

    const currentUser = await User.findById(payload.userId);
    if (!currentUser) return errorResponse("User not found", 404);
    if (!currentUser.isProfileComplete) {
      return errorResponse("Complete your profile to see matches", 400);
    }

    // Find candidates: same college or overlapping subjects
    const candidates = await User.find({
      _id: { $ne: currentUser._id },
      isProfileComplete: true,
      $or: [
        { college: currentUser.college },
        { subjects: { $in: currentUser.subjects } },
      ],
    }).limit(100);

    const topMatches = findTopMatches(currentUser as IUserDocument, candidates as IUserDocument[]);

    // Upsert matches in DB
    const matchDocs = await Promise.all(
      topMatches.map(async (m) => {
        const userIds = [currentUser._id, m.userId].sort();
        const existing = await Match.findOne({ users: { $all: userIds } });

        if (existing) return existing;

        const newMatch = await Match.create({
          users: userIds,
          score: m.score,
          scoreBreakdown: m.breakdown,
          explanation: m.explanation,
        });

        // Notify the matched user
        await Notification.create({
          user: m.userId,
          type: "match",
          title: "New Study Match Found!",
          message: `You matched with ${currentUser.name} with a score of ${m.score}/100`,
          data: { matchId: newMatch._id, userId: currentUser._id },
        });

        // Emit real-time notification
        if (global.io) {
          global.io.to(`user:${m.userId}`).emit("new-notification", {
            type: "match",
            message: `New match: ${currentUser.name}`,
          });
        }

        return newMatch;
      })
    );

    // Populate user data for response
    const populated = await Promise.all(
      topMatches.map(async (m, i) => {
        const user = await User.findById(m.userId).lean();
        return {
          match: matchDocs[i],
          user,
          score: m.score,
          explanation: m.explanation,
          breakdown: m.breakdown,
        };
      })
    );

    return successResponse({ matches: populated });
  } catch (err) {
    console.error("[MATCHES GET]", err);
    return errorResponse("Internal server error", 500);
  }
}
