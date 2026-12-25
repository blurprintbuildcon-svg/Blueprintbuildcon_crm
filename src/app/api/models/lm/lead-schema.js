import mongoose from "mongoose";

const LeadSchema = new mongoose.Schema(
  {
    leadId: { type: String, required: true, unique: true, index: true },
    customerName: { type: String, default: "", trim: true },
    mobile: { type: String, default: "", index: true, trim: true },
    alternateMobile: { type: String, default: "", trim: true },
    email: { type: String, default: "", trim: true, lowercase: true },
    companyName: { type: String, default: "", trim: true },
    state: { type: String, default: "", index: true },
    city: { type: String, default: "" },
    address: { type: String, default: "" },

    // Source tracking
    source: { type: String, default: "manual", index: true },
    subSource: { type: String, default: "", index: true },
    firstSource: { type: String, default: "manual" },
    latestSource: { type: String, default: "manual" },
    sourceCategory: { type: String, default: "" },

    // Lead details
    service: { type: String, default: "", index: true },
    serviceDescription: { type: String, default: "" },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },
    status: {
      type: String,
      enum: [
        "new",
        "assigned",
        "contacted",
        "interested",
        "follow_up",
        "negotiation",
        "converted",
        "not_interested",
        "lost",
      ],
      default: "new",
      index: true,
    },
    description: { type: String, default: "" },

    // Marketing / Campaign / UTM
    campaignName: { type: String, default: "" },
    campaignId: { type: String, default: "", index: true },
    adId: { type: String, default: "" },
    adSetId: { type: String, default: "" },
    formId: { type: String, default: "" },
    pageId: { type: String, default: "" },
    landingPageUrl: { type: String, default: "" },
    utmSource: { type: String, default: "" },
    utmMedium: { type: String, default: "" },
    utmCampaign: { type: String, default: "" },
    utmContent: { type: String, default: "" },

    // Assignment
    assignedTo: { type: String, default: "", index: true },
    assignedEmployeeName: { type: String, default: "" },
    assignedDepartment: { type: String, default: "" },
    assignmentDate: { type: Date, default: null },

    // 25 Standard CRM Fields
    bdeName: { type: String, default: "" },
    pincode: { type: String, default: "" },
    leadSource: { type: String, default: "" },
    callStatus: { type: String, default: "" },
    mobileNumber: { type: String, default: "" },
    callFollowUps: { type: String, default: "" },
    projectType: { type: String, default: "" },
    constructionRequirement: { type: String, default: "" },
    numberOfFloors: { type: String, default: "" },
    mapDrawingAvailable: { type: String, default: "" },
    expectedStartDate: { type: String, default: "" },
    decisionMaker: { type: String, default: "" },
    previousContractorDiscussion: { type: String, default: "" },
    customerRequirementNotes: { type: String, default: "" },
    leadStatus: { type: String, default: "" },
    siteVisitStatus: { type: String, default: "" },
    siteVisitDate: { type: String, default: "" },
    quotationStatus: { type: String, default: "" },
    quotationAmount: { type: String, default: "" },
    lastFollowUpDate: { type: String, default: "" },
    followUpRemarks: { type: String, default: "" },
    finalOutcome: { type: String, default: "" },

    // Follow-up summary
    nextFollowUpDate: { type: String, default: "" },
    nextFollowUpTime: { type: String, default: "" },

    // Duplicate flags
    isDuplicate: { type: Boolean, default: false },
    duplicateOf: { type: String, default: "" },

    // Extra metadata for source events
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true, collection: "leads" }
);

LeadSchema.index({ createdAt: -1, source: 1 });
LeadSchema.index({ assignedTo: 1, status: 1 });

if (
  mongoose.models.LMLead &&
  (!mongoose.models.LMLead.schema.path("subSource") ||
    !mongoose.models.LMLead.schema.path("quotationAmount") ||
    !mongoose.models.LMLead.schema.path("bdeName") ||
    !mongoose.models.LMLead.schema.path("pincode") ||
    mongoose.models.LMLead.schema.path("customerName")?.isRequired)
) {
  delete mongoose.models.LMLead;
}

export const LeadModel =
  mongoose.models.LMLead || mongoose.model("LMLead", LeadSchema);
