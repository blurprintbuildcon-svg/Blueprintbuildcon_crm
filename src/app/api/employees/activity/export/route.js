import { NextResponse } from "next/server";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { connectDB } from "@/app/api/libs/db";
import { EmployeeLoginLogModel } from "@/app/api/models/employee-login-log-schema";
import { requireAdmin } from "@/app/lib/auth";
import { formatDuration } from "@/app/lib/parseUserAgent";

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await connectDB();
    const { searchParams } = new URL(req.url);
    const format = (searchParams.get("format") || "csv").toLowerCase();
    const employeeId = searchParams.get("employeeId") || "";
    const from = searchParams.get("from") || "";
    const to = searchParams.get("to") || "";

    const query = {};
    if (employeeId) query.employeeId = employeeId;
    if (from || to) {
      query.loginDate = {};
      if (from) query.loginDate.$gte = from;
      if (to) query.loginDate.$lte = to;
    }

    const logs = await EmployeeLoginLogModel.find(query)
      .sort({ createdAt: -1 })
      .limit(2000)
      .lean();

    const rows = logs.map((l) => ({
      "Employee Name": l.employeeName,
      "Employee ID": l.employeeId,
      "Login Date": l.loginDate,
      "Login Time": l.loginTime,
      "Logout Date": l.logoutDate || "",
      "Logout Time": l.logoutTime || "",
      "Session Duration": formatDuration(l.sessionDuration),
      "IP Address": l.ipAddress,
      Browser: l.browser,
      OS: l.operatingSystem,
      Device: l.device,
      "Login Status": l.loginStatus,
      "Session Status": l.sessionStatus,
    }));

    if (format === "xlsx" || format === "excel") {
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Employee Activity");
      const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
      return new NextResponse(buf, {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition":
            'attachment; filename="employee-activity-report.xlsx"',
        },
      });
    }

    const csv = Papa.unparse(rows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv;charset=utf-8",
        "Content-Disposition":
          'attachment; filename="employee-activity-report.csv"',
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
