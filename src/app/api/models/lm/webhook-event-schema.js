import mongoose from "mongoose";

const WebhookEventSchema = new mongoose.Schema(
  {
    source: { type: String, required: true, index: true },
    eventId: { type: String, required: true },
    eventType: { type: String, default: "lead" },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    processed: { type: Boolean, default: false },
    createdLeadId: { type: String, default: "" },
    skippedReason: { type: String, default: "" },
  },
  { timestamps: true, collection: "webhookEvents" }
);

WebhookEventSchema.index({ source: 1, eventId: 1 }, { unique: true });

export const WebhookEventModel =
  mongoose.models.LMWebhookEvent ||
  mongoose.model("LMWebhookEvent", WebhookEventSchema);
