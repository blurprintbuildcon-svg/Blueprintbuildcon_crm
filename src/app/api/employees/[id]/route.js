import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { EmployeeLoginLogModel } from "@/app/api/models/employee-login-log-schema";
import { AdminAuditLogModel } from "@/app/api/models/admin-audit-log-schema";
import { LeadModel } from "@/app/api/models/lm/lead-schema";
import { requireAdmin, revokeEmployeeSessions } from "@/app/lib/auth";

export const dynamic = "force-dynamic";

async function findEmployee(id) {
  if (/^EMP-/i.test(id)) {
    return EmployeeModel.findOne({ employeeId: id.toUpperCase() }).lean();
  }
  return EmployeeModel.findById(id).lean();
}

export async function GET(req, context) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await connectDB();
    const { id } = await context.params;
    const emp = await findEmployee(id);
    if (!emp) {
      return NextResponse.json(
        { success: false, error: "Employee not found." },
        { status: 404 }
      );
    }

    const [loginHistory, assignedCount, convertedCount] = await Promise.all([
      EmployeeLoginLogModel.find({ employeeId: emp.employeeId })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      LeadModel.countDocuments({ assignedTo: emp.employeeId }),
      LeadModel.countDocuments({
        assignedTo: emp.employeeId,
        status: "converted",
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: { ...emp, totalAssigned: assignedCount, convertedLeads: convertedCount },
      loginHistory,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(req, context) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await connectDB();
    const { id } = await context.params;
    const existing = await findEmployee(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Employee not found." },
        { status: 404 }
      );
    }

    const body = await req.json();
    const updates = {};
    for (const key of [
      "name",
      "email",
      "phone",
      "designation",
      "department",
      "joiningDate",
      "permissionTemplate",
      "permissions",
      "isAvailable",
      "maxActiveLeads",
      "states",
      "services",
    ]) {
      if (body[key] !== undefined) updates[key] = body[key];
    }

    if (updates.email) {
      updates.email = String(updates.email).trim().toLowerCase();
      const dup = await EmployeeModel.findOne({
        email: updates.email,
        _id: { $ne: existing._id },
      }).lean();
      if (dup) {
        return NextResponse.json(
          { success: false, error: "Email already in use by another employee." },
          { status: 409 }
        );
      }
    }

    const updated = await EmployeeModel.findByIdAndUpdate(
      existing._id,
      updates,
      { new: true }
    );

    await AdminAuditLogModel.create({
      action: body.permissions ? "permissions_updated" : "employee_updated",
      targetEmployeeId: existing.employeeId,
      targetEmployeeName: updated.name,
      performedBy: auth.session.email || "Admin",
      details: body.permissions
        ? `Updated permissions (template: ${updated.permissionTemplate}).`
        : "Updated employee profile information.",
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: "Employee updated successfully.",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(req, context) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await connectDB();
    const { id } = await context.params;
    const existing = await findEmployee(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Employee not found." },
        { status: 404 }
      );
    }

    await revokeEmployeeSessions(existing.employeeId, "Revoked");
    await EmployeeModel.findByIdAndDelete(existing._id);

    await AdminAuditLogModel.create({
      action: "employee_deleted",
      targetEmployeeId: existing.employeeId,
      targetEmployeeName: existing.name,
      performedBy: auth.session.email || "Admin",
      details: `Deleted employee ${existing.name} (${existing.employeeId}).`,
    });

    return NextResponse.json({
      success: true,
      message: `Employee ${existing.employeeId} deleted.`,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
