import mongoose from "mongoose";

const BulkDataSchema = new mongoose.Schema(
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
    sourceFile: { type: String, default: "" },
    batchId: { type: String, default: "" },
  },
  {
    timestamps: true,
  }
);

if (
  mongoose.models.BulkData &&
  (!mongoose.models.BulkData.schema.path("batchId") ||
    !mongoose.models.BulkData.schema.path("bdeName") ||
    !mongoose.models.BulkData.schema.path("pincode"))
) {
  delete mongoose.models.BulkData;
}

export const BulkDataModel =
  mongoose.models.BulkData || mongoose.model("BulkData", BulkDataSchema);
