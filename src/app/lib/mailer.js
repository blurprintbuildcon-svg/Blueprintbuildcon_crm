import nodemailer from "nodemailer";

function getTransporter() {
  const host = process.env.SMTP_HOST || "smtp.zoho.in";
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    throw new Error("SMTP_USER or SMTP_PASS is missing in environment variables.");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function getFromAddress() {
  const user = process.env.SMTP_USER || "project@blueprintbuildcon.homes";
  return `"Blueprint Buildcon CRM" <${user}>`;
}

export async function sendEmployeeCredentialsEmail({
  name,
  employeeId,
  email,
  password,
  department = "",
  designation = "",
  loginUrl = "http://localhost:3000/employee-login",
  isReset = false,
}) {
  if (!email) return { sent: false, reason: "No employee email provided" };

  const transporter = getTransporter();
  const subject = isReset
    ? `Blueprint Buildcon CRM — Password Reset (${employeeId})`
    : `Welcome to Blueprint Buildcon CRM — Your Login Credentials (${employeeId})`;

  const heading = isReset ? "Your Password Has Been Reset" : "Welcome to Blueprint Buildcon!";
  const intro = isReset
    ? "An administrator has reset your CRM account password. Please use the updated credentials below to sign in."
    : "Your employee account on Blueprint Buildcon CRM has been created. Use the credentials below to log in to your dashboard.";

  const html = `
  <!DOCTYPE html>
  <html>
    <body style="margin:0;padding:0;background:#0f172a;font-family:Arial,Helvetica,sans-serif;color:#e2e8f0;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
        <tr>
          <td align="center">
            <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#111827;border:1px solid #1f2937;border-radius:14px;overflow:hidden;">
              <tr>
                <td style="background:linear-gradient(90deg,#059669,#0d9488);padding:24px 28px;">
                  <div style="font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#d1fae5;font-weight:700;">Blueprint Buildcon CRM</div>
                  <h1 style="margin:6px 0 0;font-size:22px;color:#ffffff;">${heading}</h1>
                </td>
              </tr>
              <tr>
                <td style="padding:26px 28px;">
                  <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#cbd5e1;">Hi <strong style="color:#ffffff;">${name}</strong>,</p>
                  <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#cbd5e1;">${intro}</p>

                  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0b1220;border:1px solid #334155;border-radius:10px;padding:14px 18px;">
                    <tr>
                      <td style="padding:6px 0;font-size:13px;color:#94a3b8;width:40%;">Employee ID</td>
                      <td style="padding:6px 0;font-size:13px;color:#34d399;font-weight:700;font-family:monospace;">${employeeId}</td>
                    </tr>
                    <tr>
                      <td style="padding:6px 0;font-size:13px;color:#94a3b8;">Login Email</td>
                      <td style="padding:6px 0;font-size:13px;color:#f8fafc;font-weight:600;">${email}</td>
                    </tr>
                    <tr>
                      <td style="padding:6px 0;font-size:13px;color:#94a3b8;">Password</td>
                      <td style="padding:6px 0;font-size:13px;color:#fbbf24;font-weight:700;font-family:monospace;">${password}</td>
                    </tr>
                    ${
                      department
                        ? `<tr>
                      <td style="padding:6px 0;font-size:13px;color:#94a3b8;">Department</td>
                      <td style="padding:6px 0;font-size:13px;color:#e2e8f0;">${department}</td>
                    </tr>`
                        : ""
                    }
                    ${
                      designation
                        ? `<tr>
                      <td style="padding:6px 0;font-size:13px;color:#94a3b8;">Designation</td>
                      <td style="padding:6px 0;font-size:13px;color:#e2e8f0;">${designation}</td>
                    </tr>`
                        : ""
                    }
                  </table>

                  <div style="text-align:center;margin:24px 0 18px;">
                    <a href="${loginUrl}" style="display:inline-block;background:#10b981;color:#052e16;text-decoration:none;font-weight:700;font-size:14px;padding:12px 28px;border-radius:10px;">
                      Login to Employee Portal →
                    </a>
                  </div>

                  <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;">
                    For your security, please change your password after signing in via <strong>My Profile → Change Password</strong>. Do not share these credentials with anyone.
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding:14px 28px;background:#0b1220;border-top:1px solid #1f2937;font-size:11px;color:#64748b;text-align:center;">
                  © ${new Date().getFullYear()} Blueprint Buildcon • Automated CRM Notification
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>`;

  const text = `${heading}\n\nHi ${name},\n\n${intro}\n\nEmployee ID: ${employeeId}\nEmail: ${email}\nPassword: ${password}\nLogin URL: ${loginUrl}\n\nPlease change your password after logging in.`;

  await transporter.sendMail({
    from: getFromAddress(),
    to: email,
    subject,
    text,
    html,
  });

  return { sent: true };
}

export async function sendLoginActivityAlertEmail({
  employeeName,
  employeeId,
  email = "",
  loginDate,
  loginTime,
  ipAddress,
  browser,
  operatingSystem,
  device,
  loginStatus,
  failureReason = "",
}) {
  const alertTo =
    process.env.ADMIN_ALERT_EMAIL ||
    process.env.SMTP_USER ||
    "project@blueprintbuildcon.homes";

  const transporter = getTransporter();
  const isSuccess = loginStatus === "Success";
  const badgeBg = isSuccess ? "#065f46" : "#7f1d1d";
  const badgeColor = isSuccess ? "#6ee7b7" : "#fca5a5";
  const subject = `[CRM Login ${loginStatus}] ${employeeName || employeeId} (${employeeId}) — ${loginDate} ${loginTime}`;

  const html = `
  <!DOCTYPE html>
  <html>
    <body style="margin:0;padding:0;background:#0f172a;font-family:Arial,Helvetica,sans-serif;color:#e2e8f0;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:28px 16px;">
        <tr>
          <td align="center">
            <table width="540" cellpadding="0" cellspacing="0" style="max-width:540px;width:100%;background:#111827;border:1px solid #1f2937;border-radius:14px;overflow:hidden;">
              <tr>
                <td style="padding:20px 24px;background:#0b1220;border-bottom:1px solid #1f2937;">
                  <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#94a3b8;font-weight:700;">Blueprint Buildcon CRM • Activity Alert</div>
                  <h2 style="margin:6px 0 0;font-size:18px;color:#ffffff;">
                    Employee Login
                    <span style="display:inline-block;margin-left:8px;padding:2px 10px;border-radius:999px;font-size:11px;background:${badgeBg};color:${badgeColor};vertical-align:middle;">
                      ${loginStatus}
                    </span>
                  </h2>
                </td>
              </tr>
              <tr>
                <td style="padding:20px 24px;">
                  <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
                    <tr><td style="padding:6px 0;color:#94a3b8;width:38%;">Employee Name</td><td style="padding:6px 0;color:#ffffff;font-weight:600;">${employeeName || "-"}</td></tr>
                    <tr><td style="padding:6px 0;color:#94a3b8;">Employee ID</td><td style="padding:6px 0;color:#34d399;font-family:monospace;font-weight:700;">${employeeId}</td></tr>
                    ${email ? `<tr><td style="padding:6px 0;color:#94a3b8;">Email</td><td style="padding:6px 0;color:#e2e8f0;">${email}</td></tr>` : ""}
                    <tr><td style="padding:6px 0;color:#94a3b8;">Date & Time</td><td style="padding:6px 0;color:#fbbf24;font-weight:600;">${loginDate} ${loginTime}</td></tr>
                    <tr><td style="padding:6px 0;color:#94a3b8;">IP Address</td><td style="padding:6px 0;color:#e2e8f0;font-family:monospace;">${ipAddress}</td></tr>
                    <tr><td style="padding:6px 0;color:#94a3b8;">Browser / OS</td><td style="padding:6px 0;color:#e2e8f0;">${browser} / ${operatingSystem}</td></tr>
                    <tr><td style="padding:6px 0;color:#94a3b8;">Device</td><td style="padding:6px 0;color:#e2e8f0;">${device}</td></tr>
                    ${failureReason ? `<tr><td style="padding:6px 0;color:#94a3b8;">Reason</td><td style="padding:6px 0;color:#fca5a5;">${failureReason}</td></tr>` : ""}
                  </table>
                </td>
              </tr>
              <tr>
                <td style="padding:12px 24px;background:#0b1220;border-top:1px solid #1f2937;font-size:11px;color:#64748b;text-align:center;">
                  Blueprint Buildcon CRM • Automated Security Notification
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>`;

  const text = `Employee Login ${loginStatus}\nEmployee: ${employeeName} (${employeeId})\nEmail: ${email}\nDate & Time: ${loginDate} ${loginTime}\nIP: ${ipAddress}\nBrowser/OS: ${browser} / ${operatingSystem}\nDevice: ${device}${failureReason ? `\nReason: ${failureReason}` : ""}`;

  await transporter.sendMail({
    from: getFromAddress(),
    to: alertTo,
    subject,
    text,
    html,
  });

  return { sent: true };
}

export async function sendLogoutActivityAlertEmail({
  employeeName,
  employeeId,
  email = "",
  loginDate = "",
  loginTime = "",
  logoutDate,
  logoutTime,
  sessionDuration = "",
  ipAddress = "Unknown",
  browser = "Unknown",
  operatingSystem = "Unknown",
  device = "Desktop",
  sessionStatus = "Logged Out",
}) {
  const alertTo =
    process.env.ADMIN_ALERT_EMAIL ||
    process.env.SMTP_USER ||
    "project@blueprintbuildcon.homes";

  const transporter = getTransporter();
  const subject = `[CRM Logout] ${employeeName || employeeId} (${employeeId}) — ${logoutDate} ${logoutTime}${
    sessionDuration ? ` (${sessionDuration})` : ""
  }`;

  const html = `
  <!DOCTYPE html>
  <html>
    <body style="margin:0;padding:0;background:#0f172a;font-family:Arial,Helvetica,sans-serif;color:#e2e8f0;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:28px 16px;">
        <tr>
          <td align="center">
            <table width="540" cellpadding="0" cellspacing="0" style="max-width:540px;width:100%;background:#111827;border:1px solid #1f2937;border-radius:14px;overflow:hidden;">
              <tr>
                <td style="padding:20px 24px;background:#0b1220;border-bottom:1px solid #1f2937;">
                  <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#94a3b8;font-weight:700;">Blueprint Buildcon CRM • Activity Alert</div>
                  <h2 style="margin:6px 0 0;font-size:18px;color:#ffffff;">
                    Employee Logout
                    <span style="display:inline-block;margin-left:8px;padding:2px 10px;border-radius:999px;font-size:11px;background:#1e3a8a;color:#93c5fd;vertical-align:middle;">
                      ${sessionStatus}
                    </span>
                  </h2>
                </td>
              </tr>
              <tr>
                <td style="padding:20px 24px;">
                  <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
                    <tr><td style="padding:6px 0;color:#94a3b8;width:38%;">Employee Name</td><td style="padding:6px 0;color:#ffffff;font-weight:600;">${employeeName || "-"}</td></tr>
                    <tr><td style="padding:6px 0;color:#94a3b8;">Employee ID</td><td style="padding:6px 0;color:#34d399;font-family:monospace;font-weight:700;">${employeeId}</td></tr>
                    ${email ? `<tr><td style="padding:6px 0;color:#94a3b8;">Email</td><td style="padding:6px 0;color:#e2e8f0;">${email}</td></tr>` : ""}
                    ${loginDate || loginTime ? `<tr><td style="padding:6px 0;color:#94a3b8;">Login Date & Time</td><td style="padding:6px 0;color:#cbd5e1;">${loginDate} ${loginTime}</td></tr>` : ""}
                    <tr><td style="padding:6px 0;color:#94a3b8;">Logout Date & Time</td><td style="padding:6px 0;color:#fbbf24;font-weight:600;">${logoutDate} ${logoutTime}</td></tr>
                    <tr><td style="padding:6px 0;color:#94a3b8;">Session Duration</td><td style="padding:6px 0;color:#38bdf8;font-weight:700;">${sessionDuration || "0s"}</td></tr>
                    <tr><td style="padding:6px 0;color:#94a3b8;">IP Address</td><td style="padding:6px 0;color:#e2e8f0;font-family:monospace;">${ipAddress}</td></tr>
                    <tr><td style="padding:6px 0;color:#94a3b8;">Browser / OS</td><td style="padding:6px 0;color:#e2e8f0;">${browser} / ${operatingSystem}</td></tr>
                    <tr><td style="padding:6px 0;color:#94a3b8;">Device</td><td style="padding:6px 0;color:#e2e8f0;">${device}</td></tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td style="padding:12px 24px;background:#0b1220;border-top:1px solid #1f2937;font-size:11px;color:#64748b;text-align:center;">
                  Blueprint Buildcon CRM • Automated Security Notification
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>`;

  const text = `Employee Logout (${sessionStatus})\nEmployee: ${employeeName} (${employeeId})\nEmail: ${email}\nLogin: ${loginDate} ${loginTime}\nLogout: ${logoutDate} ${logoutTime}\nSession Duration: ${sessionDuration}\nIP: ${ipAddress}\nBrowser/OS: ${browser} / ${operatingSystem}\nDevice: ${device}`;

  await transporter.sendMail({
    from: getFromAddress(),
    to: alertTo,
    subject,
    text,
    html,
  });

  return { sent: true };
}
