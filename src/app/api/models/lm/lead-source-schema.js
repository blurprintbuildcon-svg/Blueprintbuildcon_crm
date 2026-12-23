import mongoose from "mongoose";

const LeadSourceSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["Marketing", "Organic/Paid", "Paid", "Communication", "Direct", "Referral", "Manual", "Other"],
      default: "Other",
    },
    category: { type: String, default: "General" },
    badgeColor: { type: String, default: "gray" },
    description: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    isSystem: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "leadSources" }
);

export const LeadSourceModel =
  mongoose.models.LMLeadSource ||
  mongoose.model("LMLeadSource", LeadSourceSchema);
