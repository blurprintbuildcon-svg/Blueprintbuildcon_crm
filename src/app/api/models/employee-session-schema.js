import mongoose from "mongoose";

const EmployeeSessionSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, index: true },
    sessionId: { type: String, required: true, unique: true, index: true },
    loginAt: { type: Date, default: Date.now },
    lastActivityAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true, index: true },
    logoutAt: { type: Date, default: null },
    sessionStatus: {
      type: String,
      enum: ["Active", "Logged Out", "Expired", "Revoked"],
      default: "Active",
      index: true,
    },
  },
  { timestamps: true, collection: "employeeSessions" }
);

export const EmployeeSessionModel =
  mongoose.models.EmployeeSession ||
  mongoose.model("EmployeeSession", EmployeeSessionSchema);
