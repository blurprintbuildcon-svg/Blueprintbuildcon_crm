import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import {
  ADMIN_COOKIE,
  AUTH_COOKIE,
  getCookieSession,
} from "@/app/lib/auth";
import { EmployeeSessionModel } from "@/app/api/models/employee-session-schema";
import { EmployeeLoginLogModel } from "@/app/api/models/employee-login-log-schema";
import { formatDateParts, formatDuration } from "@/app/lib/parseUserAgent";
import { sendLogoutActivityAlertEmail } from "@/app/lib/mailer";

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
      const logDoc = await EmployeeLoginLogModel.findOneAndUpdate(
        { sessionId: payload.sessionId },
        {
          sessionStatus: "Logged Out",
          logoutDate: dateStr,
          logoutTime: timeStr,
          sessionDuration: duration,
        },
        { new: true }
      ).lean();

      try {
        await sendLogoutActivityAlertEmail({
          employeeName: logDoc?.employeeName || payload.name || "",
          employeeId: logDoc?.employeeId || payload.employeeId || "",
          email: logDoc?.email || payload.email || "",
          loginDate: logDoc?.loginDate || "",
          loginTime: logDoc?.loginTime || "",
          logoutDate: dateStr,
          logoutTime: timeStr,
          sessionDuration: formatDuration(duration),
          ipAddress: logDoc?.ipAddress || "Unknown",
          browser: logDoc?.browser || "Unknown",
          operatingSystem: logDoc?.operatingSystem || "Unknown",
          device: logDoc?.device || "Desktop",
          sessionStatus: "Logged Out",
        });
      } catch (mailErr) {
        console.error("Logout alert mail error:", mailErr.message);
      }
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
