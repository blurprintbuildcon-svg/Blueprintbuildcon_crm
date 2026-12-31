import mongoose from "mongoose";

const AdminAuditLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true, index: true },
    targetEmployeeId: { type: String, default: "", index: true },
    targetEmployeeName: { type: String, default: "" },
    performedBy: { type: String, default: "Admin" },
    details: { type: String, default: "" },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: "adminAuditLogs" }
);

export const AdminAuditLogModel =
  mongoose.models.AdminAuditLog ||
  mongoose.model("AdminAuditLog", AdminAuditLogSchema);
