import { LeadModel } from "@/app/api/models/lm/lead-schema";
import { LeadActivityModel } from "@/app/api/models/lm/lead-activity-schema";
import { LeadAssignmentModel } from "@/app/api/models/lm/lead-assignment-schema";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { WebhookEventModel } from "@/app/api/models/lm/webhook-event-schema";
import { IntegrationModel } from "@/app/api/models/lm/integration-schema";

export function normalizePhone(raw) {
  if (!raw) return "";
  const digits = String(raw).replace(/\D/g, "");
  if (!digits) return "";
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export async function generateLeadId() {
  const latest = await LeadModel.findOne({ leadId: /^LD-\d+$/ })
    .sort({ leadId: -1 })
    .select("leadId")
    .lean();

  if (!latest?.leadId) return "LD-1001";
  const allIds = await LeadModel.find({ leadId: /^LD-\d+$/ })
    .select("leadId")
    .lean();
  let maxNum = 1000;
  for (const row of allIds) {
    const n = parseInt(String(row.leadId).replace("LD-", ""), 10);
    if (!Number.isNaN(n) && n > maxNum) maxNum = n;
  }
  return `LD-${maxNum + 1}`;
}

export async function findDuplicateLead(mobile, email) {
  const phone = normalizePhone(mobile);
  const clauses = [];
  if (phone) {
    clauses.push({ mobile: new RegExp(`${phone}$`) });
  }
  if (email && String(email).trim()) {
    clauses.push({ email: String(email).trim().toLowerCase() });
  }
  if (!clauses.length) return null;
  return LeadModel.findOne({ $or: clauses }).sort({ createdAt: 1 }).lean();
}

export async function logActivity({
  leadId,
  type,
  title,
  description = "",
  previousStatus = "",
  newStatus = "",
  performedBy = "System",
  metadata = {},
}) {
  return LeadActivityModel.create({
    leadId,
    type,
    title,
    description,
    previousStatus,
    newStatus,
    performedBy,
    metadata,
  });
}

export async function selectEmployeeByStrategy(lead, strategy = "round_robin") {
  const employees = await EmployeeModel.find({ role: "employee" })
    .sort({ employeeId: 1 })
    .lean();

  if (!employees.length) return null;

  const activeCountsAgg = await LeadModel.aggregate([
    {
      $match: {
        assignedTo: { $ne: "" },
        status: { $nin: ["converted", "lost", "not_interested"] },
      },
    },
    { $group: { _id: "$assignedTo", count: { $sum: 1 } } },
  ]);
  const loadMap = {};
  for (const row of activeCountsAgg) loadMap[row._id] = row.count;

  let candidates = employees.filter((e) => e.isAvailable !== false);
  if (!candidates.length) candidates = employees;

  if (strategy === "state_wise" && lead.state) {
    const stateMatch = candidates.filter((e) =>
      (e.states || []).some(
        (s) => s.toLowerCase() === String(lead.state).toLowerCase()
      )
    );
    if (stateMatch.length) candidates = stateMatch;
  }

  if (strategy === "service_wise" && lead.service) {
    const svcMatch = candidates.filter((e) =>
      (e.services || []).some(
        (s) => s.toLowerCase() === String(lead.service).toLowerCase()
      )
    );
    if (svcMatch.length) candidates = svcMatch;
  }

  // Pick lowest active lead load (also acts as fair round-robin + availability)
  candidates.sort((a, b) => (loadMap[a.employeeId] || 0) - (loadMap[b.employeeId] || 0));
  return candidates[0] || null;
}

export async function assignLeadToEmployee({
  lead,
  employee,
  assignedBy = "Admin",
  strategy = "manual",
  remarks = "",
}) {
  const previousOwner = lead.assignedTo || "";
  const updated = await LeadModel.findOneAndUpdate(
    { leadId: lead.leadId },
    {
      assignedTo: employee.employeeId,
      assignedEmployeeName: employee.name,
      assignedDepartment: employee.department || "Sales",
      assignmentDate: new Date(),
      status: lead.status === "new" ? "assigned" : lead.status,
    },
    { new: true }
  );

  await LeadAssignmentModel.create({
    leadId: lead.leadId,
    assignedTo: employee.employeeId,
    assignedEmployeeName: employee.name,
    assignedBy,
    previousOwner,
    strategy,
    remarks,
  });

  await logActivity({
    leadId: lead.leadId,
    type: previousOwner ? "reassigned" : "assigned",
    title: previousOwner
      ? `Reassigned to ${employee.name}`
      : `Assigned to ${employee.name}`,
    description: remarks || `Strategy: ${strategy}`,
    previousStatus: lead.status,
    newStatus: updated.status,
    performedBy: assignedBy,
  });

  return updated;
}

/**
 * Unified idempotent webhook ingestion used by RCS, Website, Meta Ads, Google Ads, WhatsApp.
 */
export async function captureLeadFromWebhook({
  integrationKey,
  source,
  eventId,
  eventType = "lead",
  payload = {},
  leadData = {},
}) {
  const uniqueEventId =
    eventId || `${integrationKey}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  // 1. Prevent duplicate webhook processing
  const existingEvent = await WebhookEventModel.findOne({
    source: integrationKey,
    eventId: uniqueEventId,
  }).lean();

  if (existingEvent) {
    return {
      success: true,
      duplicateEvent: true,
      message: "Duplicate webhook event ignored.",
      leadId: existingEvent.createdLeadId || "",
    };
  }

  // 2. Skip non-qualifying events (e.g., RCS delivery/read receipts)
  const ignoredTypes = ["delivery_receipt", "read_receipt", "delivered", "read", "status"];
  if (ignoredTypes.includes(String(eventType || "").toLowerCase())) {
    await WebhookEventModel.create({
      source: integrationKey,
      eventId: uniqueEventId,
      eventType,
      payload,
      processed: true,
      skippedReason: `Non-lead event type: ${eventType}`,
    });
    return {
      success: true,
      skipped: true,
      message: `Skipped non-lead event (${eventType}).`,
    };
  }

  const normalizedPhone = normalizePhone(leadData.mobile);

  // 3. Check existing customer by phone/email; preserve original firstSource
  const existingLead = await findDuplicateLead(normalizedPhone, leadData.email);
  if (existingLead) {
    await LeadModel.findByIdAndUpdate(existingLead._id, {
      latestSource: source,
      ...(leadData.campaignName ? { campaignName: leadData.campaignName } : {}),
      ...(leadData.campaignId ? { campaignId: leadData.campaignId } : {}),
    });

    await logActivity({
      leadId: existingLead.leadId,
      type: "source_updated",
      title: `Re-engaged via ${source}`,
      description:
        leadData.description ||
        `Original source preserved as ${existingLead.firstSource}. Latest source updated to ${source}.`,
      performedBy: "Webhook",
      metadata: { eventId: uniqueEventId, integrationKey },
    });

    await WebhookEventModel.create({
      source: integrationKey,
      eventId: uniqueEventId,
      eventType,
      payload,
      processed: true,
      createdLeadId: existingLead.leadId,
      skippedReason: "Matched existing lead; preserved firstSource.",
    });

    await IntegrationModel.findOneAndUpdate(
      { key: integrationKey },
      { lastSuccessfulSync: new Date(), lastError: "" }
    );

    return {
      success: true,
      duplicateLead: true,
      leadId: existingLead.leadId,
      message: `Existing lead ${existingLead.leadId} updated (firstSource preserved as ${existingLead.firstSource}).`,
    };
  }

  // 4. Create new lead
  const leadId = await generateLeadId();
  const newLead = await LeadModel.create({
    leadId,
    customerName: leadData.customerName || "Unknown Prospect",
    mobile: normalizedPhone || leadData.mobile || "0000000000",
    email: leadData.email || "",
    companyName: leadData.companyName || "",
    state: leadData.state || "",
    city: leadData.city || "",
    source,
    firstSource: source,
    latestSource: source,
    sourceCategory: leadData.sourceCategory || "",
    service: leadData.service || "Residential Construction",
    description: leadData.description || "",
    priority: leadData.priority || "medium",
    status: "new",
    campaignName: leadData.campaignName || "",
    campaignId: leadData.campaignId || "",
    adId: leadData.adId || "",
    adSetId: leadData.adSetId || "",
    formId: leadData.formId || "",
    pageId: leadData.pageId || "",
    landingPageUrl: leadData.landingPageUrl || "",
    utmSource: leadData.utmSource || "",
    utmMedium: leadData.utmMedium || "",
    utmCampaign: leadData.utmCampaign || "",
    utmContent: leadData.utmContent || "",
    meta: { eventId: uniqueEventId, rawEventType: eventType },
  });

  await logActivity({
    leadId,
    type: "created",
    title: `Lead captured from ${source}`,
    description: leadData.description || `Auto-captured via ${integrationKey} webhook.`,
    newStatus: "new",
    performedBy: "Webhook",
    metadata: { eventId: uniqueEventId, integrationKey },
  });

  await WebhookEventModel.create({
    source: integrationKey,
    eventId: uniqueEventId,
    eventType,
    payload,
    processed: true,
    createdLeadId: leadId,
  });

  await IntegrationModel.findOneAndUpdate(
    { key: integrationKey },
    {
      $inc: { totalCaptured: 1 },
      lastSuccessfulSync: new Date(),
      lastError: "",
    }
  );

  return {
    success: true,
    created: true,
    lead: newLead,
    leadId,
    message: `New lead ${leadId} created from ${source}.`,
  };
}
