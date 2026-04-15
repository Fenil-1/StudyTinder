import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import User from "@/models/User";
import Group from "@/models/Group";
import Session from "@/models/Session";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/utils/api";

/**
 * GET /api/suggestions
 *
 * Returns smart suggestions:
 * 1. Groups the user should join (based on their subjects + skill level)
 * 2. Users they should connect with (high-skill users in their weak subjects)
 */
export async function GET(req: NextRequest) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();

    const currentUser = await User.findById(payload.userId);
    if (!currentUser || !currentUser.isProfileComplete) {
      return successResponse({ groupSuggestions: [], userSuggestions: [] });
    }

    // ── 1. Group suggestions ──
    // Find groups covering user's subjects that they're NOT already in
    const userGroupIds = (
      await Group.find({ members: currentUser._id }).select("_id")
    ).map((g) => g._id.toString());

    const suggestedGroups = await Group.find({
      _id: { $nin: userGroupIds },
      subject: { $in: currentUser.subjects },
      $expr: { $lt: [{ $size: "$members" }, "$maxMembers"] }, // not full
    })
      .populate("members", "name skillLevel")
      .limit(5)
      .lean();

    const groupSuggestions = suggestedGroups.map((g) => ({
      group: g,
      reason: `Covers ${g.subject}, which is one of your study subjects`,
    }));

    // ── 2. User suggestions (find Advanced users in user's subjects) ──
    // Useful when current user is Beginner/Intermediate
    let userSuggestions: unknown[] = [];

    if (currentUser.skillLevel !== "Advanced") {
      const advancedUsers = await User.find({
        _id: { $ne: currentUser._id },
        isProfileComplete: true,
        skillLevel: "Advanced",
        subjects: { $in: currentUser.subjects },
      })
        .select("name college branch subjects skillLevel reputation")
        .limit(5)
        .lean();

      userSuggestions = advancedUsers.map((u) => {
        const sharedSubjects = (u as { subjects: string[] }).subjects.filter((s: string) =>
          currentUser.subjects.includes(s)
        );
        return {
          user: u,
          reason: `Advanced in ${sharedSubjects.slice(0, 2).join(", ")} — great mentor match`,
        };
      });
    }

    // ── 3. Session count insight ──
    const completedSessions = await Session.countDocuments({
      group: { $in: userGroupIds },
      status: "completed",
    });

    return successResponse({
      groupSuggestions,
      userSuggestions,
      insight:
        completedSessions === 0
          ? "Complete your first study session to start building your reputation."
          : `You've completed ${completedSessions} session${completedSessions > 1 ? "s" : ""}. Keep it up!`,
    });
  } catch (err) {
    console.error("[SUGGESTIONS]", err);
    return errorResponse("Internal server error", 500);
  }
}
