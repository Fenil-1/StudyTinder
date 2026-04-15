import { NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongoose";
import { getUserFromRequest } from "@/lib/auth/jwt";
import Notification from "@/models/Notification";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/utils/api";

// GET /api/notifications
export async function GET(req: NextRequest) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();

    const notifications = await Notification.find({ user: payload.userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const unreadCount = await Notification.countDocuments({
      user: payload.userId,
      read: false,
    });

    return successResponse({ notifications, unreadCount });
  } catch (err) {
    console.error("[NOTIFICATIONS GET]", err);
    return errorResponse("Internal server error", 500);
  }
}

// PATCH /api/notifications — mark all as read
export async function PATCH(req: NextRequest) {
  try {
    const payload = getUserFromRequest(req);
    if (!payload) return unauthorizedResponse();

    await connectDB();

    await Notification.updateMany({ user: payload.userId, read: false }, { read: true });

    return successResponse({ message: "All notifications marked as read" });
  } catch (err) {
    console.error("[NOTIFICATIONS PATCH]", err);
    return errorResponse("Internal server error", 500);
  }
}
