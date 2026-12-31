import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { connectDB } from "@/app/api/libs/db";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { AdminAuditLogModel } from "@/app/api/models/admin-audit-log-schema";
import { requireAdmin, revokeEmployeeSessions } from "@/app/lib/auth";
import { sendEmployeeCredentialsEmail } from "@/app/lib/mailer";

export async function PATCH(req, context) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await connectDB();
    const { id } = await context.params;
    const { newPassword } = await req.json();

    if (!newPassword || String(newPassword).length < 6) {
      return NextResponse.json(
        { success: false, error: "New password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(String(newPassword), 10);
    const query = /^EMP-/i.test(id)
      ? { employeeId: id.toUpperCase() }
      : { _id: id };

    const updated = await EmployeeModel.findOneAndUpdate(
      query,
      { password: hashedPassword },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Employee not found." },
        { status: 404 }
      );
    }

    await revokeEmployeeSessions(updated.employeeId, "Revoked");

    await AdminAuditLogModel.create({
      action: "password_reset",
      targetEmployeeId: updated.employeeId,
      targetEmployeeName: updated.name,
      performedBy: auth.session.email || "Admin",
      details: "Password reset by Admin. Active sessions revoked.",
    });

    const origin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000";
    let emailSent = false;
    try {
      await sendEmployeeCredentialsEmail({
        name: updated.name,
        employeeId: updated.employeeId,
        email: updated.email,
        password: String(newPassword),
        department: updated.department,
        designation: updated.designation,
        loginUrl: `${origin}/employee-login`,
        isReset: true,
      });
      emailSent = true;
    } catch (mailErr) {
      console.error("Failed to send reset password email:", mailErr.message);
    }

    return NextResponse.json({
      success: true,
      emailSent,
      message: emailSent
        ? `Password reset for ${updated.name} (${updated.employeeId}) & new credentials emailed.`
        : `Password reset for ${updated.name} (${updated.employeeId}). Active sessions revoked.`,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
