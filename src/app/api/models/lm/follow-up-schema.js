import mongoose from "mongoose";

const FollowUpSchema = new mongoose.Schema(
  {
    leadId: { type: String, required: true, index: true },
    customerName: { type: String, default: "" },
    assignedTo: { type: String, default: "", index: true },
    assignedEmployeeName: { type: String, default: "" },
    followUpDate: { type: String, required: true, index: true },
    followUpTime: { type: String, default: "10:00" },
    type: {
      type: String,
      enum: ["Phone Call", "WhatsApp", "Email", "Meeting", "Other"],
      default: "Phone Call",
    },
    remarks: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Pending", "Completed", "Rescheduled", "Missed"],
      default: "Pending",
      index: true,
    },
  },
  { timestamps: true, collection: "followUps" }
);

export const FollowUpModel =
  mongoose.models.LMFollowUp || mongoose.model("LMFollowUp", FollowUpSchema);
