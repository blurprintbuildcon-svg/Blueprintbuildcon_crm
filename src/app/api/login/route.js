import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import {
  ADMIN_COOKIE,
  AUTH_COOKIE,
  SESSION_MAX_AGE_SEC,
  signAuthToken,
} from "@/app/lib/auth";

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminPasswordHash =
      process.env.ADMIN_PASSWORD_HASH ||
      "$2b$10$iVFY2OTP6fntxaY80TbunOBQ7GSmL4AxhkLbaxPQXjeQmkJ1FF1.e";

    if (email !== adminEmail) {
      return NextResponse.json(
        { success: false, error: "Invalid email." },
        { status: 401 }
      );
    }

    const isValidPassword =
      (adminPassword && password === adminPassword) ||
      (await bcrypt.compare(password, adminPasswordHash));

    if (!isValidPassword) {
      return NextResponse.json(
        { success: false, error: "Invalid password." },
        { status: 401 }
      );
    }

    const token = await signAuthToken({
      role: "admin",
      name: "Admin",
      email: adminEmail,
    });

    const isProd = process.env.NODE_ENV === "production";
    const response = NextResponse.json(
      { success: true, role: "admin", message: "Login successfully!" },
      { status: 200 }
    );

    response.cookies.set(ADMIN_COOKIE, "true", {
      httpOnly: true,
      secure: isProd,
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_MAX_AGE_SEC,
    });

    response.cookies.set(AUTH_COOKIE, token, {
      httpOnly: true,
      secure: isProd,
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_MAX_AGE_SEC,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
