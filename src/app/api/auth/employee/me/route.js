import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { getActiveSession } from "@/app/lib/auth";
import { EmployeeLoginLogModel } from "@/app/api/models/employee-login-log-schema";
import { LeadModel } from "@/app/api/models/lm/lead-schema";
import { FollowUpModel } from "@/app/api/models/lm/follow-up-schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getActiveSession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Not authenticated." },
        { status: 401 }
      );
    }

    if (session.role === "admin") {
      return NextResponse.json({
        success: true,
        user: session,
      });
    }

    await connectDB();
    const [loginHistory, assignedLeadsCount, convertedCount, pendingFollowUps] =
      await Promise.all([
        EmployeeLoginLogModel.find({ employeeId: session.employeeId })
          .sort({ createdAt: -1 })
          .limit(20)
          .lean(),
        LeadModel.countDocuments({ assignedTo: session.employeeId }),
        LeadModel.countDocuments({
          assignedTo: session.employeeId,
          status: "converted",
        }),
        FollowUpModel.countDocuments({
          assignedTo: session.employeeId,
          status: { $in: ["Pending", "Missed", "Rescheduled"] },
        }),
      ]);

    return NextResponse.json({
      success: true,
      user: session,
      stats: {
        assignedLeads: assignedLeadsCount,
        convertedLeads: convertedCount,
        pendingFollowUps,
      },
      loginHistory,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load profile." },
      { status: 500 }
    );
  }
}
