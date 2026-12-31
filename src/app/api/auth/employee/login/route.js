import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { connectDB } from "@/app/api/libs/db";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { EmployeeLoginLogModel } from "@/app/api/models/employee-login-log-schema";
import { EmployeeSessionModel } from "@/app/api/models/employee-session-schema";
import {
  ADMIN_COOKIE,
  AUTH_COOKIE,
  SESSION_MAX_AGE_SEC,
  signAuthToken,
} from "@/app/lib/auth";
import {
  extractClientIp,
  formatDateParts,
  parseUserAgent,
} from "@/app/lib/parseUserAgent";
import { sendLoginActivityAlertEmail } from "@/app/lib/mailer";

export async function POST(request) {
  try {
    await connectDB();
    const { identifier, email, password } = await request.json();
    const loginInput = String(identifier || email || "").trim();

    if (!loginInput || !password) {
      return NextResponse.json(
        { success: false, error: "Email / Employee ID and password are required." },
        { status: 400 }
      );
    }

    const ipAddress = extractClientIp(request);
    const { browser, operatingSystem, device } = parseUserAgent(
      request.headers.get("user-agent") || ""
    );
    const now = new Date();
    const { dateStr, timeStr } = formatDateParts(now);

    const emp = await EmployeeModel.findOne({
      $or: [
        { email: loginInput.toLowerCase() },
        { employeeId: loginInput.toUpperCase() },
      ],
    }).select("+password");

    if (!emp) {
      await EmployeeLoginLogModel.create({
        employeeId: loginInput.toUpperCase().slice(0, 32),
        employeeName: "Unknown",
        email: loginInput.includes("@") ? loginInput.toLowerCase() : "",
        loginDate: dateStr,
        loginTime: timeStr,
        ipAddress,
        browser,
        operatingSystem,
        device,
        loginStatus: "Failed",
        sessionStatus: "Failed",
        failureReason: "Account not found",
      });
      try {
        await sendLoginActivityAlertEmail({
          employeeName: "Unknown",
          employeeId: loginInput.toUpperCase().slice(0, 32),
          email: loginInput.includes("@") ? loginInput.toLowerCase() : "",
          loginDate: dateStr,
          loginTime: timeStr,
          ipAddress,
          browser,
          operatingSystem,
          device,
          loginStatus: "Failed",
          failureReason: "Account not found",
        });
      } catch (e) {
        console.error("Alert mail error:", e.message);
      }
      return NextResponse.json(
        { success: false, error: "Invalid credentials." },
        { status: 401 }
      );
    }

    if (emp.accountStatus !== "active") {
      await EmployeeLoginLogModel.create({
        employeeId: emp.employeeId,
        employeeName: emp.name,
        email: emp.email,
        loginDate: dateStr,
        loginTime: timeStr,
        ipAddress,
        browser,
        operatingSystem,
        device,
        loginStatus: "Failed",
        sessionStatus: "Failed",
        failureReason: "Account inactive",
      });
      return NextResponse.json(
        { success: false, error: "Your account is inactive. Contact Admin." },
        { status: 403 }
      );
    }

    if (!emp.password) {
      return NextResponse.json(
        { success: false, error: "Password not set. Contact Admin." },
        { status: 403 }
      );
    }

    const valid = await bcrypt.compare(password, emp.password);
    if (!valid) {
      await EmployeeLoginLogModel.create({
        employeeId: emp.employeeId,
        employeeName: emp.name,
        email: emp.email,
        loginDate: dateStr,
        loginTime: timeStr,
        ipAddress,
        browser,
        operatingSystem,
        device,
        loginStatus: "Failed",
        sessionStatus: "Failed",
        failureReason: "Invalid password",
      });
      try {
        await sendLoginActivityAlertEmail({
          employeeName: emp.name,
          employeeId: emp.employeeId,
          email: emp.email,
          loginDate: dateStr,
          loginTime: timeStr,
          ipAddress,
          browser,
          operatingSystem,
          device,
          loginStatus: "Failed",
          failureReason: "Invalid password",
        });
      } catch (e) {
        console.error("Alert mail error:", e.message);
      }
      return NextResponse.json(
        { success: false, error: "Invalid credentials." },
        { status: 401 }
      );
    }

    const sessionId = crypto.randomUUID();
    const expiresAt = new Date(now.getTime() + SESSION_MAX_AGE_SEC * 1000);

    await Promise.all([
      EmployeeSessionModel.create({
        employeeId: emp.employeeId,
        sessionId,
        loginAt: now,
        lastActivityAt: now,
        expiresAt,
        sessionStatus: "Active",
      }),
      EmployeeLoginLogModel.create({
        employeeId: emp.employeeId,
        employeeName: emp.name,
        email: emp.email,
        sessionId,
        loginDate: dateStr,
        loginTime: timeStr,
        ipAddress,
        browser,
        operatingSystem,
        device,
        loginStatus: "Success",
        sessionStatus: "Active",
      }),
      EmployeeModel.findByIdAndUpdate(emp._id, { lastLoginAt: now }),
    ]);

    // Await safely so Vercel serverless always finishes sending the email
    try {
      await sendLoginActivityAlertEmail({
        employeeName: emp.name,
        employeeId: emp.employeeId,
        email: emp.email,
        loginDate: dateStr,
        loginTime: timeStr,
        ipAddress,
        browser,
        operatingSystem,
        device,
        loginStatus: "Success",
      });
    } catch (e) {
      console.error("Alert mail error:", e.message);
    }

    const token = await signAuthToken({
      role: "employee",
      employeeId: emp.employeeId,
      name: emp.name,
      email: emp.email,
      sessionId,
    });

    const isProd = process.env.NODE_ENV === "production";
    const response = NextResponse.json({
      success: true,
      role: "employee",
      employee: {
        employeeId: emp.employeeId,
        name: emp.name,
        email: emp.email,
        department: emp.department,
        designation: emp.designation,
        permissions: emp.permissions,
      },
      message: "Login successful!",
    });

    // Ensure admin cookie is cleared if switching in same browser
    response.cookies.set(ADMIN_COOKIE, "", {
      httpOnly: true,
      path: "/",
      expires: new Date(0),
    });

    response.cookies.set(AUTH_COOKIE, token, {
      httpOnly: true,
      secure: isProd,
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_MAX_AGE_SEC,
    });

    return response;
  } catch (error) {
    console.error("Employee login error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
