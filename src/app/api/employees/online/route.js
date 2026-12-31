import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { EmployeeSessionModel } from "@/app/api/models/employee-session-schema";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { requireAdmin } from "@/app/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await connectDB();
    const sessions = await EmployeeSessionModel.find({
      sessionStatus: "Active",
      expiresAt: { $gt: new Date() },
    }).lean();

    const ids = [...new Set(sessions.map((s) => s.employeeId))];
    const employees = await EmployeeModel.find({ employeeId: { $in: ids } })
      .select("employeeId name email department designation")
      .lean();

    return NextResponse.json({
      success: true,
      count: employees.length,
      data: employees,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
