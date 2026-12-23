import mongoose from "mongoose";

const IntegrationSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      enum: ["rcs", "website", "meta_ads", "google_ads", "whatsapp"],
    },
    name: { type: String, required: true },
    status: {
      type: String,
      enum: ["demo", "connected", "disconnected"],
      default: "demo",
    },
    apiConfigured: { type: Boolean, default: false },
    webhookUrl: { type: String, default: "" },
    lastSuccessfulSync: { type: Date, default: null },
    lastError: { type: String, default: "" },
    enabled: { type: Boolean, default: true },
    totalCaptured: { type: Number, default: 0 },
    notes: { type: String, default: "" },
  },
  { timestamps: true, collection: "integrations" }
);

export const IntegrationModel =
  mongoose.models.LMIntegration ||
  mongoose.model("LMIntegration", IntegrationSchema);
