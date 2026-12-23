import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { LeadModel } from "@/app/api/models/lm/lead-schema";
import { FollowUpModel } from "@/app/api/models/lm/follow-up-schema";

export async function GET() {
  try {
    await connectDB();
    const [employees, leads, followUps] = await Promise.all([
      EmployeeModel.find().sort({ employeeId: 1 }).lean(),
      LeadModel.find().select("assignedTo status").lean(),
      FollowUpModel.find({ status: { $in: ["Pending", "Missed"] } })
        .select("assignedTo")
        .lean(),
    ]);

    const data = employees.map((emp) => {
      const assigned = leads.filter((l) => l.assignedTo === emp.employeeId);
      const pendingFollowUps = followUps.filter(
        (f) => f.assignedTo === emp.employeeId
      ).length;

      return {
        ...emp,
        totalAssigned: assigned.length,
        newLeads: assigned.filter(
          (l) => l.status === "new" || l.status === "assigned"
        ).length,
        contactedLeads: assigned.filter((l) => l.status === "contacted").length,
        interestedLeads: assigned.filter((l) => l.status === "interested").length,
        convertedLeads: assigned.filter((l) => l.status === "converted").length,
        lostLeads: assigned.filter(
          (l) => l.status === "lost" || l.status === "not_interested"
        ).length,
        pendingFollowUps,
      };
    });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    if (!body.name) {
      return NextResponse.json({ success: false, error: "Employee name is required." }, { status: 400 });
    }
    const count = await EmployeeModel.countDocuments();
    const employeeId = body.employeeId || `EMP-${String(count + 1).padStart(3, "0")}`;
    const created = await EmployeeModel.create({ ...body, employeeId });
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
    const updated = await EmployeeModel.findByIdAndUpdate(_id, updates, { new: true });
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
