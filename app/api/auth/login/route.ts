import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db/mongoose";
import { signToken } from "@/lib/auth/jwt";
import User from "@/models/User";
import { successResponse, errorResponse } from "@/lib/utils/api";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.errors[0].message);

    await connectDB();

    const { email, password } = parsed.data;

    const user = await User.findOne({ email }).select("+password");
    if (!user) return errorResponse("Invalid credentials", 401);

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return errorResponse("Invalid credentials", 401);

    const token = signToken({ userId: user._id.toString(), email: user.email });

    const userObj = user.toObject();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _pw, ...safeUser } = userObj;

    return successResponse({ user: safeUser, token });
  } catch (err) {
    console.error("[LOGIN]", err);
    return errorResponse("Internal server error", 500);
  }
}
