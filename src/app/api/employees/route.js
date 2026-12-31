import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { connectDB } from "@/app/api/libs/db";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { EmployeeSessionModel } from "@/app/api/models/employee-session-schema";
import { LeadModel } from "@/app/api/models/lm/lead-schema";
import { FollowUpModel } from "@/app/api/models/lm/follow-up-schema";
import { AdminAuditLogModel } from "@/app/api/models/admin-audit-log-schema";
import { getActiveSession, requireAdmin } from "@/app/lib/auth";
import { emptyPermissions, PERMISSION_TEMPLATES } from "@/app/lib/permissions";
import { sendEmployeeCredentialsEmail } from "@/app/lib/mailer";

export const dynamic = "force-dynamic";

async function generateEmployeeId() {
  const rows = await EmployeeModel.find({ employeeId: /^EMP-\d+$/ })
    .select("employeeId")
    .lean();
  let maxNum = 0;
  for (const r of rows) {
    const n = parseInt(String(r.employeeId).replace("EMP-", ""), 10);
    if (!Number.isNaN(n) && n > maxNum) maxNum = n;
  }
  return `EMP-${String(maxNum + 1).padStart(3, "0")}`;
}

export async function GET(req) {
  try {
    const session = await getActiveSession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Authentication required." },
        { status: 401 }
      );
    }

    await connectDB();
    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") || "").trim();
    const department = searchParams.get("department") || "";
    const status = searchParams.get("status") || "";

    const query = {};
    if (department) query.department = department;
    if (status) query.accountStatus = status;
    if (search) {
      const rx = new RegExp(search, "i");
      query.$or = [
        { name: rx },
        { employeeId: rx },
        { email: rx },
        { department: rx },
        { designation: rx },
      ];
    }

    const [employees, leads, followUps, activeSessions] = await Promise.all([
      EmployeeModel.find(query).sort({ employeeId: 1 }).lean(),
      LeadModel.find().select("assignedTo status").lean(),
      FollowUpModel.find({ status: { $in: ["Pending", "Missed"] } })
        .select("assignedTo")
        .lean(),
      EmployeeSessionModel.find({
        sessionStatus: "Active",
        expiresAt: { $gt: new Date() },
      })
        .select("employeeId")
        .lean(),
    ]);

    const onlineSet = new Set(activeSessions.map((s) => s.employeeId));

    const data = employees.map((emp) => {
      const assigned = leads.filter((l) => l.assignedTo === emp.employeeId);
      const pendingFollowUps = followUps.filter(
        (f) => f.assignedTo === emp.employeeId
      ).length;

      return {
        ...emp,
        isOnline: onlineSet.has(emp.employeeId),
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
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await connectDB();
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();

    if (!name) {
      return NextResponse.json(
        { success: false, error: "Employee name is required." },
        { status: 400 }
      );
    }
    if (!email) {
      return NextResponse.json(
        { success: false, error: "Employee email is required." },
        { status: 400 }
      );
    }

    const exists = await EmployeeModel.findOne({ email }).lean();
    if (exists) {
      return NextResponse.json(
        { success: false, error: "An employee with this email already exists." },
        { status: 409 }
      );
    }

    const rawPassword = String(body.password || "").trim();
    if (rawPassword.length < 6) {
      return NextResponse.json(
        { success: false, error: "Initial password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(rawPassword, 10);
    const employeeId = body.employeeId?.trim() || (await generateEmployeeId());

    const templateKey = body.permissionTemplate || "custom";
    const resolvedPermissions =
      body.permissions ||
      PERMISSION_TEMPLATES[templateKey]?.permissions ||
      emptyPermissions();

    const created = await EmployeeModel.create({
      employeeId,
      name,
      email,
      phone: body.phone || "",
      password: hashedPassword,
      designation: body.designation || "",
      department: body.department || "Sales",
      joiningDate: body.joiningDate || "",
      role: "employee",
      accountStatus: body.accountStatus || "active",
      permissionTemplate: templateKey,
      permissions: resolvedPermissions,
      states: Array.isArray(body.states) ? body.states : [],
      services: Array.isArray(body.services) ? body.services : [],
      isAvailable: body.isAvailable !== false,
      createdBy: auth.session.email || "Admin",
    });

    await AdminAuditLogModel.create({
      action: "employee_created",
      targetEmployeeId: employeeId,
      targetEmployeeName: name,
      performedBy: auth.session.email || "Admin",
      details: `Created employee ${name} (${employeeId}) with template "${templateKey}".`,
    });

    const origin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000";
    let emailSent = false;
    try {
      await sendEmployeeCredentialsEmail({
        name,
        employeeId,
        email,
        password: rawPassword,
        department: created.department,
        designation: created.designation,
        loginUrl: `${origin}/employee-login`,
        isReset: false,
      });
      emailSent = true;
    } catch (mailErr) {
      console.error("Failed to send employee welcome email:", mailErr.message);
    }

    const safeDoc = created.toObject();
    delete safeDoc.password;

    return NextResponse.json({
      success: true,
      data: safeDoc,
      emailSent,
      message: emailSent
        ? `Employee ${name} (${employeeId}) created & credentials emailed.`
        : `Employee ${name} (${employeeId}) created (email failed — check SMTP).`,
    });
  } catch (error) {
    console.error("POST /api/employees error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create employee." },
      { status: 500 }
    );
  }
}

export async function PUT(req) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await connectDB();
    const body = await req.json();
    const { _id, password, ...updates } = body;
    if (!_id) {
      return NextResponse.json(
        { success: false, error: "_id is required." },
        { status: 400 }
      );
    }
    const updated = await EmployeeModel.findByIdAndUpdate(_id, updates, {
      new: true,
    });
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
