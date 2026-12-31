import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { EmployeeLoginLogModel } from "@/app/api/models/employee-login-log-schema";
import { requireAdmin } from "@/app/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req, context) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await connectDB();
    const { id } = await context.params;
    const logs = await EmployeeLoginLogModel.find({
      employeeId: id.toUpperCase(),
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({ success: true, data: logs });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
