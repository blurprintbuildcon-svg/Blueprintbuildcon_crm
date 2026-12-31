import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { getActiveSession } from "@/app/lib/auth";
import { EmployeeLocationModel } from "@/app/api/models/employee-location-schema";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const session = await getActiveSession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Authentication required." },
        { status: 401 }
      );
    }

    if (session.role !== "employee" || !session.employeeId) {
      return NextResponse.json(
        { success: false, error: "Employee authentication required." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);
    const accuracy = Number(body.accuracy || 0);
    const captureType = ["login", "watch", "manual"].includes(body.captureType)
      ? body.captureType
      : "login";
    const capturedAt = body.capturedAt ? new Date(body.capturedAt) : new Date();

    if (
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      return NextResponse.json(
        { success: false, error: "Valid latitude and longitude are required." },
        { status: 400 }
      );
    }

    await connectDB();

    // Always derive employeeId, employeeName, and sessionId from verified JWT session
    const saved = await EmployeeLocationModel.create({
      employeeId: session.employeeId,
      employeeName: session.name || "",
      sessionId: session.sessionId || "",
      latitude,
      longitude,
      accuracy: Number.isFinite(accuracy) && accuracy >= 0 ? accuracy : 0,
      capturedAt: Number.isNaN(capturedAt.getTime()) ? new Date() : capturedAt,
      captureType,
      isSharing: Boolean(body.isSharing),
    });

    return NextResponse.json({
      success: true,
      data: saved,
      message: "Location saved.",
    });
  } catch (error) {
    console.error("POST /api/employees/location error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to save location." },
      { status: 500 }
    );
  }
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
    const query = {};

    if (session.role === "admin") {
      const empId = searchParams.get("employeeId");
      if (empId) query.employeeId = empId.toUpperCase();
    } else {
      query.employeeId = session.employeeId;
    }

    const records = await EmployeeLocationModel.find(query)
      .sort({ capturedAt: -1 })
      .limit(25)
      .lean();

    return NextResponse.json({
      success: true,
      latest: records[0] || null,
      data: records,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch locations." },
      { status: 500 }
    );
  }
}

export async function PATCH() {
  try {
    const session = await getActiveSession();
    if (!session || session.role !== "employee") {
      return NextResponse.json(
        { success: false, error: "Employee authentication required." },
        { status: 401 }
      );
    }

    await connectDB();
    await EmployeeLocationModel.updateMany(
      {
        employeeId: session.employeeId,
        sessionId: session.sessionId || "",
        isSharing: true,
      },
      { isSharing: false }
    );

    return NextResponse.json({
      success: true,
      message: "Location sharing stopped.",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to stop sharing." },
      { status: 500 }
    );
  }
}
