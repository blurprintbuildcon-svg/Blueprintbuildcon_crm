import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { LeadModel } from "@/app/api/models/lm/lead-schema";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import {
  assignLeadToEmployee,
  logActivity,
  selectEmployeeByStrategy,
} from "@/app/lib/lm/leadService";

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    const {
      action,
      leadIds = [],
      employeeId = "",
      strategy = "round_robin",
      status = "",
      remarks = "",
      performedBy = "Admin",
    } = body;

    if (!Array.isArray(leadIds) || leadIds.length === 0) {
      return NextResponse.json(
        { success: false, error: "Select at least one lead." },
        { status: 400 }
      );
    }

    const leads = await LeadModel.find({ leadId: { $in: leadIds } }).lean();
    if (!leads.length) {
      return NextResponse.json(
        { success: false, error: "No matching leads found." },
        { status: 404 }
      );
    }

    if (action === "assign") {
      const emp = await EmployeeModel.findOne({ employeeId }).lean();
      if (!emp) {
        return NextResponse.json(
          { success: false, error: "Employee not found." },
          { status: 404 }
        );
      }
      for (const lead of leads) {
        await assignLeadToEmployee({
          lead,
          employee: emp,
          assignedBy: performedBy,
          strategy: "manual",
          remarks,
        });
      }
      return NextResponse.json({
        success: true,
        message: `${leads.length} lead(s) assigned to ${emp.name}.`,
      });
    }

    if (action === "auto_assign") {
      let count = 0;
      for (const lead of leads) {
        const emp = await selectEmployeeByStrategy(lead, strategy);
        if (!emp) continue;
        await assignLeadToEmployee({
          lead,
          employee: emp,
          assignedBy: performedBy,
          strategy,
          remarks: remarks || `Auto-assigned via ${strategy}`,
        });
        count++;
      }
      return NextResponse.json({
        success: true,
        message: `${count} lead(s) auto-assigned using ${strategy}.`,
      });
    }

    if (action === "status") {
      if (!status) {
        return NextResponse.json(
          { success: false, error: "Status is required." },
          { status: 400 }
        );
      }
      for (const lead of leads) {
        if (lead.status === status) continue;
        await LeadModel.findByIdAndUpdate(lead._id, { status });
        await logActivity({
          leadId: lead.leadId,
          type:
            status === "converted"
              ? "converted"
              : status === "lost"
              ? "lost"
              : "status_changed",
          title: `Bulk status update: ${lead.status} → ${status}`,
          description: remarks,
          previousStatus: lead.status,
          newStatus: status,
          performedBy,
        });
      }
      return NextResponse.json({
        success: true,
        message: `Updated status to "${status}" for ${leads.length} lead(s).`,
      });
    }

    return NextResponse.json(
      { success: false, error: "Unsupported bulk action." },
      { status: 400 }
    );
  } catch (error) {
    console.error("POST /api/leads/bulk error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Bulk operation failed." },
      { status: 500 }
    );
  }
}
