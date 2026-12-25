import mongoose from "mongoose";

const DataSchema = new mongoose.Schema(
  {
    leadId: { type: String, default: "" },
    bdeName: { type: String, default: "" },
    leadSource: { type: String, default: "" },
    callStatus: { type: String, default: "" },
    customerName: { type: String, default: "" },
    mobileNumber: { type: String, default: "" },
    callFollowUps: { type: String, default: "" },
    projectType: { type: String, default: "" },
    constructionRequirement: { type: String, default: "" },
    city: { type: String, default: "" },
    pincode: { type: String, default: "" },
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
    nextFollowUpDate: { type: String, default: "" },
    followUpRemarks: { type: String, default: "" },
    assignedTo: { type: String, default: "" },
    finalOutcome: { type: String, default: "" },
  },
  {
    timestamps: true,
  }
);

if (
  mongoose.models.Data &&
  (!mongoose.models.Data.schema.path("leadId") ||
    !mongoose.models.Data.schema.path("bdeName") ||
    !mongoose.models.Data.schema.path("pincode") ||
    mongoose.models.Data.schema.path("customerName")?.isRequired)
) {
  delete mongoose.models.Data;
}

export const DataModels =
  mongoose.models.Data || mongoose.model("Data", DataSchema);
