import mongoose from "mongoose";

const LeadAssignmentSchema = new mongoose.Schema(
  {
    leadId: { type: String, required: true, index: true },
    assignedTo: { type: String, required: true, index: true },
    assignedEmployeeName: { type: String, default: "" },
    assignedBy: { type: String, default: "Admin" },
    previousOwner: { type: String, default: "" },
    strategy: {
      type: String,
      enum: ["manual", "round_robin", "state_wise", "service_wise", "availability"],
      default: "manual",
    },
    remarks: { type: String, default: "" },
    assignedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: "leadAssignments" }
);

export const LeadAssignmentModel =
  mongoose.models.LMLeadAssignment ||
  mongoose.model("LMLeadAssignment", LeadAssignmentSchema);
