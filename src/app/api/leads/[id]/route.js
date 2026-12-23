import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { LeadModel } from "@/app/api/models/lm/lead-schema";
import { LeadActivityModel } from "@/app/api/models/lm/lead-activity-schema";
import { FollowUpModel } from "@/app/api/models/lm/follow-up-schema";
import { LeadAssignmentModel } from "@/app/api/models/lm/lead-assignment-schema";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { assignLeadToEmployee, logActivity } from "@/app/lib/lm/leadService";

async function findLeadByParam(idParam) {
  if (/^LD-\d+/i.test(idParam)) {
    return LeadModel.findOne({ leadId: idParam }).lean();
  }
  return LeadModel.findById(idParam).lean();
}

export async function GET(req, context) {
  try {
    await connectDB();
    const { id } = await context.params;
    const lead = await findLeadByParam(id);
    if (!lead) {
      return NextResponse.json(
        { success: false, error: "Lead not found." },
        { status: 404 }
      );
    }

    const [activities, followUps, assignments] = await Promise.all([
      LeadActivityModel.find({ leadId: lead.leadId })
        .sort({ createdAt: -1 })
        .lean(),
      FollowUpModel.find({ leadId: lead.leadId })
        .sort({ followUpDate: -1 })
        .lean(),
      LeadAssignmentModel.find({ leadId: lead.leadId })
        .sort({ assignedAt: -1 })
        .lean(),
    ]);

    return NextResponse.json({
      success: true,
      data: lead,
      activities,
      followUps,
      assignments,
    });
  } catch (error) {
    console.error("GET /api/leads/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load lead." },
      { status: 500 }
    );
  }
}

export async function PUT(req, context) {
  try {
    await connectDB();
    const { id } = await context.params;
    const body = await req.json();

    const existing = await findLeadByParam(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Lead not found." },
        { status: 404 }
      );
    }

    const performedBy = body.performedBy || "Admin";

    // Handle internal note shortcut
    if (body.note && String(body.note).trim()) {
      await logActivity({
        leadId: existing.leadId,
        type: "note_added",
        title: "Internal note added",
        description: String(body.note).trim(),
        performedBy,
      });
      return NextResponse.json({
        success: true,
        message: "Note added.",
        data: existing,
      });
    }

    // Handle assignment change
    if (
      body.assignedTo !== undefined &&
      body.assignedTo !== existing.assignedTo &&
      body.assignedTo
    ) {
      const emp = await EmployeeModel.findOne({ employeeId: body.assignedTo }).lean();
      if (emp) {
        const updated = await assignLeadToEmployee({
          lead: existing,
          employee: emp,
          assignedBy: performedBy,
          strategy: body.strategy || "manual",
          remarks: body.assignmentRemarks || "",
        });
        return NextResponse.json({
          success: true,
          data: updated,
          message: `Lead assigned to ${emp.name}.`,
        });
      }
    }

    // Preserve firstSource always
    const updatePayload = { ...body };
    delete updatePayload._id;
    delete updatePayload.leadId;
    delete updatePayload.firstSource;
    delete updatePayload.performedBy;
    delete updatePayload.note;
    delete updatePayload.assignmentRemarks;
    delete updatePayload.strategy;

    const updated = await LeadModel.findByIdAndUpdate(
      existing._id,
      updatePayload,
      { new: true }
    );

    if (body.status && body.status !== existing.status) {
      const actType =
        body.status === "converted"
          ? "converted"
          : body.status === "lost"
          ? "lost"
          : "status_changed";
      await logActivity({
        leadId: existing.leadId,
        type: actType,
        title: `Status updated: ${existing.status} → ${body.status}`,
        description: body.statusRemarks || "",
        previousStatus: existing.status,
        newStatus: body.status,
        performedBy,
      });
    }

    return NextResponse.json({
      success: true,
      data: updated,
      message: "Lead updated successfully.",
    });
  } catch (error) {
    console.error("PUT /api/leads/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Update failed." },
      { status: 500 }
    );
  }
}

export async function DELETE(req, context) {
  try {
    await connectDB();
    const { id } = await context.params;
    const existing = await findLeadByParam(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Lead not found." },
        { status: 404 }
      );
    }

    await Promise.all([
      LeadModel.findByIdAndDelete(existing._id),
      LeadActivityModel.deleteMany({ leadId: existing.leadId }),
      FollowUpModel.deleteMany({ leadId: existing.leadId }),
      LeadAssignmentModel.deleteMany({ leadId: existing.leadId }),
    ]);

    return NextResponse.json({
      success: true,
      message: `Lead ${existing.leadId} deleted.`,
    });
  } catch (error) {
    console.error("DELETE /api/leads/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Delete failed." },
      { status: 500 }
    );
  }
}
