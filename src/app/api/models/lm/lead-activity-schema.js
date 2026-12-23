import mongoose from "mongoose";

const LeadActivitySchema = new mongoose.Schema(
  {
    leadId: { type: String, required: true, index: true },
    type: {
      type: String,
      enum: [
        "created",
        "assigned",
        "reassigned",
        "contacted",
        "status_changed",
        "note_added",
        "follow_up_scheduled",
        "follow_up_completed",
        "source_updated",
        "converted",
        "lost",
        "webhook_received",
      ],
      required: true,
    },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    previousStatus: { type: String, default: "" },
    newStatus: { type: String, default: "" },
    performedBy: { type: String, default: "System" },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true, collection: "leadActivities" }
);

export const LeadActivityModel =
  mongoose.models.LMLeadActivity ||
  mongoose.model("LMLeadActivity", LeadActivitySchema);
