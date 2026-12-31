import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import {
  ADMIN_COOKIE,
  AUTH_COOKIE,
  getCookieSession,
} from "@/app/lib/auth";
import { EmployeeSessionModel } from "@/app/api/models/employee-session-schema";
import { EmployeeLoginLogModel } from "@/app/api/models/employee-login-log-schema";
import { formatDateParts } from "@/app/lib/parseUserAgent";

export async function POST() {
  try {
    const payload = await getCookieSession();
    if (payload?.role === "employee" && payload?.sessionId) {
      await connectDB();
      const now = new Date();
      const { dateStr, timeStr } = formatDateParts(now);
      const sess = await EmployeeSessionModel.findOneAndUpdate(
        { sessionId: payload.sessionId },
        { sessionStatus: "Logged Out", logoutAt: now }
      );
      const duration = sess?.loginAt
        ? Math.max(0, Math.floor((now.getTime() - new Date(sess.loginAt).getTime()) / 1000))
        : 0;
      await EmployeeLoginLogModel.findOneAndUpdate(
        { sessionId: payload.sessionId },
        {
          sessionStatus: "Logged Out",
          logoutDate: dateStr,
          logoutTime: timeStr,
          sessionDuration: duration,
        }
      );
    }
  } catch (err) {
    console.error("Logout session update error:", err.message);
  }

  const response = NextResponse.json({ success: true, message: "Logged out" });
  response.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    path: "/",
    expires: new Date(0),
  });
  response.cookies.set(AUTH_COOKIE, "", {
    httpOnly: true,
    path: "/",
    expires: new Date(0),
  });
  return response;
}
