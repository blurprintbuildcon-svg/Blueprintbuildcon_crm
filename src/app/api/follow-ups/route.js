import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { FollowUpModel } from "@/app/api/models/lm/follow-up-schema";
import { LeadModel } from "@/app/api/models/lm/lead-schema";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { todayISODate } from "@/app/lib/lm/constants";
import { logActivity } from "@/app/lib/lm/leadService";

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const filter = searchParams.get("filter") || "all";
    const employee = searchParams.get("employee") || "";
    const status = searchParams.get("status") || "";

    const today = todayISODate();
    const query = {};
    if (employee) query.assignedTo = employee;
    if (status) query.status = status;

    if (filter === "today") {
      query.followUpDate = today;
    } else if (filter === "overdue") {
      query.followUpDate = { $lt: today };
      query.status = { $in: ["Pending", "Missed", "Rescheduled"] };
    } else if (filter === "upcoming") {
      query.followUpDate = { $gt: today };
      query.status = { $in: ["Pending", "Rescheduled"] };
    } else if (filter === "completed") {
      query.status = "Completed";
    }

    const data = await FollowUpModel.find(query)
      .sort({ followUpDate: 1, followUpTime: 1 })
      .lean();

    const all = await FollowUpModel.find(employee ? { assignedTo: employee } : {}).lean();
    const summary = {
      total: all.length,
      today: all.filter((f) => f.followUpDate === today && f.status !== "Completed").length,
      overdue: all.filter(
        (f) => f.followUpDate < today && f.status !== "Completed"
      ).length,
      completed: all.filter((f) => f.status === "Completed").length,
    };

    return NextResponse.json({ success: true, data, summary });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    const { leadId, followUpDate, followUpTime = "10:00", type = "Phone Call", remarks = "" } = body;

    if (!leadId || !followUpDate) {
      return NextResponse.json(
        { success: false, error: "Lead ID and Follow-up Date are required." },
        { status: 400 }
      );
    }

    const lead = await LeadModel.findOne({ leadId }).lean();
    let assignedTo = body.assignedTo || lead?.assignedTo || "";
    let assignedEmployeeName = lead?.assignedEmployeeName || "";

    if (assignedTo && !assignedEmployeeName) {
      const emp = await EmployeeModel.findOne({ employeeId: assignedTo }).lean();
      assignedEmployeeName = emp?.name || "";
    }

    const created = await FollowUpModel.create({
      leadId,
      customerName: body.customerName || lead?.customerName || "",
      assignedTo,
      assignedEmployeeName,
      followUpDate,
      followUpTime,
      type,
      remarks,
      status: body.status || "Pending",
    });

    if (lead) {
      await LeadModel.findByIdAndUpdate(lead._id, {
        nextFollowUpDate: followUpDate,
        nextFollowUpTime: followUpTime,
      });
      await logActivity({
        leadId,
        type: "follow_up_scheduled",
        title: `Follow-up scheduled (${type})`,
        description: `${followUpDate} at ${followUpTime}${remarks ? ` — ${remarks}` : ""}`,
        performedBy: body.performedBy || assignedEmployeeName || "Admin",
      });
    }

    return NextResponse.json({ success: true, data: created });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    await connectDB();
    const body = await req.json();
    const { _id, ...updates } = body;
    if (!_id) {
      return NextResponse.json({ success: false, error: "_id is required." }, { status: 400 });
    }
    const updated = await FollowUpModel.findByIdAndUpdate(_id, updates, { new: true });
    if (!updated) {
      return NextResponse.json({ success: false, error: "Follow-up not found." }, { status: 404 });
    }

    if (updates.status === "Completed") {
      await logActivity({
        leadId: updated.leadId,
        type: "follow_up_completed",
        title: `Follow-up completed (${updated.type})`,
        description: updated.remarks || "",
        performedBy: updated.assignedEmployeeName || "Admin",
      });
    }

    if (updates.followUpDate) {
      await LeadModel.findOneAndUpdate(
        { leadId: updated.leadId },
        {
          nextFollowUpDate: updates.followUpDate,
          nextFollowUpTime: updates.followUpTime || updated.followUpTime,
        }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    await FollowUpModel.findByIdAndDelete(id);
    return NextResponse.json({ success: true, message: "Follow-up deleted." });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
