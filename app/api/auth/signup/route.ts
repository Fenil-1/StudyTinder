import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db/mongoose";
import { signToken } from "@/lib/auth/jwt";
import User from "@/models/User";
import { successResponse, errorResponse } from "@/lib/utils/api";

const signupSchema = z.object({
  name: z.string().min(2).max(50),
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.errors[0].message);

    await connectDB();

    const { name, email, password } = parsed.data;

    const existing = await User.findOne({ email });
    if (existing) return errorResponse("Email already registered", 409);

    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, password: hashed });

    const token = signToken({ userId: user._id.toString(), email: user.email });

    const userObj = user.toObject();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _pw, ...safeUser } = userObj;

    return successResponse({ user: safeUser, token }, 201);
  } catch (err) {
    console.error("[SIGNUP]", err);
    return errorResponse("Internal server error", 500);
  }
}
