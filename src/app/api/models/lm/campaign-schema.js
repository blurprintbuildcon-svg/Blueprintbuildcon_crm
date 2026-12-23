import mongoose from "mongoose";

const CampaignSchema = new mongoose.Schema(
  {
    campaignId: { type: String, required: true, unique: true, index: true },
    campaignName: { type: String, required: true, trim: true },
    leadSource: { type: String, required: true, index: true },
    campaignType: { type: String, default: "Lead Generation" },
    startDate: { type: String, default: "" },
    endDate: { type: String, default: "" },
    budget: { type: Number, default: 0 },
    spend: { type: Number, default: 0 },
    targetAudience: { type: String, default: "" },
    description: { type: String, default: "" },
    status: {
      type: String,
      enum: ["active", "paused", "completed", "draft"],
      default: "active",
    },
  },
  { timestamps: true, collection: "campaigns" }
);

export const CampaignModel =
  mongoose.models.LMCampaign || mongoose.model("LMCampaign", CampaignSchema);
