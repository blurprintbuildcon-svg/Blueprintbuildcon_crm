import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { connectDB } from "@/app/api/libs/db";
import { getActiveSession } from "@/app/lib/auth";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { AdminAuditLogModel } from "@/app/api/models/admin-audit-log-schema";

export async function POST(request) {
  try {
    const session = await getActiveSession();
    if (!session || session.role !== "employee") {
      return NextResponse.json(
        { success: false, error: "Employee authentication required." },
        { status: 401 }
      );
    }

    const { currentPassword, newPassword } = await request.json();
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return NextResponse.json(
        {
          success: false,
          error: "Current password and a new password (min 6 chars) are required.",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const emp = await EmployeeModel.findOne({
      employeeId: session.employeeId,
    }).select("+password");

    if (!emp || !emp.password) {
      return NextResponse.json(
        { success: false, error: "Employee record not found." },
        { status: 404 }
      );
    }

    const match = await bcrypt.compare(currentPassword, emp.password);
    if (!match) {
      return NextResponse.json(
        { success: false, error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    emp.password = await bcrypt.hash(newPassword, 10);
    await emp.save();

    await AdminAuditLogModel.create({
      action: "employee_changed_password",
      targetEmployeeId: emp.employeeId,
      targetEmployeeName: emp.name,
      performedBy: emp.employeeId,
      details: "Employee changed their own password.",
    });

    return NextResponse.json({
      success: true,
      message: "Password updated successfully.",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message || "Password update failed." },
      { status: 500 }
    );
  }
}
