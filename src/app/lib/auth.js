import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { EmployeeSessionModel } from "@/app/api/models/employee-session-schema";
import { EmployeeLoginLogModel } from "@/app/api/models/employee-login-log-schema";
import { formatDateParts } from "@/app/lib/parseUserAgent";

export const AUTH_COOKIE = "crm-token";
export const ADMIN_COOKIE = "admin-auth";
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24; // 24 hours

function getSecretKey() {
  const secret =
    process.env.JWT_SECRET ||
    "blueprint-buildcon-fallback-secret-change-in-env";
  return new TextEncoder().encode(secret);
}

export async function signAuthToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecretKey());
}

export async function verifyAuthToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload;
  } catch {
    return null;
  }
}

export async function getCookieSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  if (token) {
    const payload = await verifyAuthToken(token);
    if (payload) return payload;
  }
  // Backward compatibility with existing Admin login cookie
  if (cookieStore.get(ADMIN_COOKIE)?.value === "true") {
    return {
      role: "admin",
      name: "Admin",
      email: process.env.ADMIN_EMAIL || "",
    };
  }
  return null;
}

/**
 * Validates current request session against DB for employees (handles revocation & expiry).
 */
export async function getActiveSession() {
  const payload = await getCookieSession();
  if (!payload) return null;

  if (payload.role === "admin") {
    return payload;
  }

  if (payload.role === "employee" && payload.employeeId && payload.sessionId) {
    await connectDB();
    const session = await EmployeeSessionModel.findOne({
      sessionId: payload.sessionId,
      employeeId: payload.employeeId,
    }).lean();

    if (!session || session.sessionStatus !== "Active") {
      return null;
    }

    if (new Date(session.expiresAt).getTime() < Date.now()) {
      const { dateStr, timeStr } = formatDateParts(new Date());
      const duration = Math.max(
        0,
        Math.floor((Date.now() - new Date(session.loginAt).getTime()) / 1000)
      );
      await Promise.all([
        EmployeeSessionModel.findByIdAndUpdate(session._id, {
          sessionStatus: "Expired",
          logoutAt: new Date(),
        }),
        EmployeeLoginLogModel.findOneAndUpdate(
          { sessionId: payload.sessionId },
          {
            sessionStatus: "Expired",
            logoutDate: dateStr,
            logoutTime: timeStr,
            sessionDuration: duration,
          }
        ),
      ]);
      return null;
    }

    const emp = await EmployeeModel.findOne({
      employeeId: payload.employeeId,
    })
      .select("employeeId name email phone designation department joiningDate accountStatus role permissionTemplate permissions lastLoginAt")
      .lean();

    if (!emp || emp.accountStatus !== "active") {
      return null;
    }

    // Update lastActivityAt asynchronously (non-blocking)
    EmployeeSessionModel.findByIdAndUpdate(session._id, {
      lastActivityAt: new Date(),
    }).catch(() => {});

    return {
      role: "employee",
      employeeId: emp.employeeId,
      name: emp.name,
      email: emp.email,
      phone: emp.phone,
      designation: emp.designation,
      department: emp.department,
      joiningDate: emp.joiningDate,
      accountStatus: emp.accountStatus,
      permissionTemplate: emp.permissionTemplate,
      permissions: emp.permissions || {},
      lastLoginAt: emp.lastLoginAt,
      sessionId: payload.sessionId,
    };
  }

  return null;
}

export async function requireAdmin() {
  const session = await getActiveSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { success: false, error: "Authentication required." },
        { status: 401 }
      ),
    };
  }
  if (session.role !== "admin") {
    return {
      error: NextResponse.json(
        { success: false, error: "Admin access required." },
        { status: 403 }
      ),
    };
  }
  return { session };
}

export async function requirePermission(moduleKey, action = "view") {
  const session = await getActiveSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { success: false, error: "Authentication required." },
        { status: 401 }
      ),
    };
  }
  if (session.role === "admin") {
    return { session };
  }
  if (!session.permissions?.[moduleKey]?.[action]) {
    return {
      error: NextResponse.json(
        { success: false, error: `Permission denied: ${moduleKey}.${action}` },
        { status: 403 }
      ),
    };
  }
  return { session };
}

export async function revokeEmployeeSessions(employeeId, reason = "Revoked") {
  const activeSessions = await EmployeeSessionModel.find({
    employeeId,
    sessionStatus: "Active",
  }).lean();

  if (!activeSessions.length) return;

  const now = new Date();
  const { dateStr, timeStr } = formatDateParts(now);

  await EmployeeSessionModel.updateMany(
    { employeeId, sessionStatus: "Active" },
    { sessionStatus: reason, logoutAt: now }
  );

  for (const sess of activeSessions) {
    const duration = Math.max(
      0,
      Math.floor((now.getTime() - new Date(sess.loginAt).getTime()) / 1000)
    );
    await EmployeeLoginLogModel.findOneAndUpdate(
      { sessionId: sess.sessionId },
      {
        sessionStatus: reason,
        logoutDate: dateStr,
        logoutTime: timeStr,
        sessionDuration: duration,
      }
    );
  }
}
