import { NextRequest, NextResponse } from "next/server";
import { loginSchema } from "@/lib/validators";
import { signToken } from "@/lib/auth";

export const POST = async (request: NextRequest) => {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { login, password } = parsed.data;
    const adminLogin = process.env.ADMIN_LOGIN ?? "admin";
    const adminPassword = process.env.ADMIN_PASSWORD ?? "admin123";

    if (login !== adminLogin || password !== adminPassword) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const token = await signToken({ login, role: "admin" });

    const response = NextResponse.json({ success: true });

    response.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch (error) {
    console.error("[Auth] Login error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
};
