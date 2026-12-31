import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { AdminAuditLogModel } from "@/app/api/models/admin-audit-log-schema";
import { requireAdmin, revokeEmployeeSessions } from "@/app/lib/auth";

export async function PATCH(req, context) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await connectDB();
    const { id } = await context.params;
    const { accountStatus } = await req.json();

    if (!["active", "inactive"].includes(accountStatus)) {
      return NextResponse.json(
        { success: false, error: "accountStatus must be 'active' or 'inactive'." },
        { status: 400 }
      );
    }

    const query = /^EMP-/i.test(id)
      ? { employeeId: id.toUpperCase() }
      : { _id: id };

    const updated = await EmployeeModel.findOneAndUpdate(
      query,
      { accountStatus },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Employee not found." },
        { status: 404 }
      );
    }

    if (accountStatus === "inactive") {
      await revokeEmployeeSessions(updated.employeeId, "Revoked");
    }

    await AdminAuditLogModel.create({
      action: "employee_status_changed",
      targetEmployeeId: updated.employeeId,
      targetEmployeeName: updated.name,
      performedBy: auth.session.email || "Admin",
      details: `Account status changed to ${accountStatus}.${
        accountStatus === "inactive" ? " Active sessions revoked." : ""
      }`,
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: `Employee ${updated.employeeId} marked ${accountStatus}.`,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
