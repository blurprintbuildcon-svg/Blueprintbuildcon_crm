import mongoose from "mongoose";

const EmployeeLoginLogSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, index: true },
    employeeName: { type: String, default: "" },
    email: { type: String, default: "" },
    sessionId: { type: String, default: "", index: true },
    loginDate: { type: String, required: true, index: true }, // YYYY-MM-DD
    loginTime: { type: String, required: true }, // HH:mm:ss
    logoutDate: { type: String, default: "" },
    logoutTime: { type: String, default: "" },
    ipAddress: { type: String, default: "Unknown" },
    browser: { type: String, default: "Unknown" },
    operatingSystem: { type: String, default: "Unknown" },
    device: { type: String, default: "Desktop" },
    loginStatus: {
      type: String,
      enum: ["Success", "Failed"],
      default: "Success",
      index: true,
    },
    sessionDuration: { type: Number, default: 0 }, // seconds
    sessionStatus: {
      type: String,
      enum: ["Active", "Logged Out", "Expired", "Revoked", "Failed"],
      default: "Active",
      index: true,
    },
    failureReason: { type: String, default: "" },
  },
  { timestamps: true, collection: "employeeLoginLogs" }
);

EmployeeLoginLogSchema.index({ createdAt: -1 });

export const EmployeeLoginLogModel =
  mongoose.models.EmployeeLoginLog ||
  mongoose.model("EmployeeLoginLog", EmployeeLoginLogSchema);
