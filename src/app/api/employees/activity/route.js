import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { EmployeeLoginLogModel } from "@/app/api/models/employee-login-log-schema";
import { EmployeeSessionModel } from "@/app/api/models/employee-session-schema";
import { requireAdmin } from "@/app/lib/auth";
import { formatDateParts } from "@/app/lib/parseUserAgent";

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await connectDB();
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId") || "";
    const status = searchParams.get("status") || "";
    const from = searchParams.get("from") || "";
    const to = searchParams.get("to") || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get("limit") || "25", 10)));

    // Auto-expire past-due active sessions
    const now = new Date();
    const expired = await EmployeeSessionModel.find({
      sessionStatus: "Active",
      expiresAt: { $lt: now },
    }).lean();

    if (expired.length) {
      const { dateStr, timeStr } = formatDateParts(now);
      await EmployeeSessionModel.updateMany(
        { _id: { $in: expired.map((s) => s._id) } },
        { sessionStatus: "Expired", logoutAt: now }
      );
      for (const s of expired) {
        const dur = Math.max(
          0,
          Math.floor((now.getTime() - new Date(s.loginAt).getTime()) / 1000)
        );
        await EmployeeLoginLogModel.findOneAndUpdate(
          { sessionId: s.sessionId },
          {
            sessionStatus: "Expired",
            logoutDate: dateStr,
            logoutTime: timeStr,
            sessionDuration: dur,
          }
        );
      }
    }

    const query = {};
    if (employeeId) query.employeeId = employeeId;
    if (status) {
      if (status === "Success" || status === "Failed") {
        query.loginStatus = status;
      } else {
        query.sessionStatus = status;
      }
    }
    if (from || to) {
      query.loginDate = {};
      if (from) query.loginDate.$gte = from;
      if (to) query.loginDate.$lte = to;
    }

    const { dateStr: todayStr } = formatDateParts(now);

    const [
      totalLogs,
      logs,
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      onlineSessions,
      todayLogins,
    ] = await Promise.all([
      EmployeeLoginLogModel.countDocuments(query),
      EmployeeLoginLogModel.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      EmployeeModel.countDocuments(),
      EmployeeModel.countDocuments({ accountStatus: "active" }),
      EmployeeModel.countDocuments({ accountStatus: "inactive" }),
      EmployeeSessionModel.distinct("employeeId", {
        sessionStatus: "Active",
        expiresAt: { $gt: now },
      }),
      EmployeeLoginLogModel.countDocuments({
        loginDate: todayStr,
        loginStatus: "Success",
      }),
    ]);

    const currentlyLoggedIn = onlineSessions.length;
    const loggedOutCount = Math.max(0, activeEmployees - currentlyLoggedIn);

    return NextResponse.json({
      success: true,
      summary: {
        totalEmployees,
        activeEmployees,
        inactiveEmployees,
        currentlyLoggedIn,
        loggedOutCount,
        todayLoginCount: todayLogins,
      },
      data: logs,
      pagination: {
        total: totalLogs,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(totalLogs / limit)),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
