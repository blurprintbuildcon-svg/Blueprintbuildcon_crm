import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { LeadModel } from "@/app/api/models/lm/lead-schema";
import { DataModels } from "@/app/api/models/data-schema";
import { BulkDataModel } from "@/app/api/models/bulk-data-schema";
import fileModel from "@/app/api/models/csv-schema";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { computeDateBounds } from "@/app/lib/lm/constants";
import {
  findDuplicateLead,
  generateLeadId,
  logActivity,
  normalizePhone,
} from "@/app/lib/lm/leadService";

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);

    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get("limit") || "25", 10)));
    const search = (searchParams.get("search") || "").trim();
    const source = searchParams.get("source") || "";
    const subSource = searchParams.get("subSource") || "";
    const campaign = searchParams.get("campaign") || "";
    const employee = searchParams.get("employee") || "";
    const status = searchParams.get("status") || "";
    const priority = searchParams.get("priority") || "";
    const state = searchParams.get("state") || "";
    const city = searchParams.get("city") || "";
    const service = searchParams.get("service") || "";
    const range = searchParams.get("range") || "all";
    const start = searchParams.get("start") || "";
    const end = searchParams.get("end") || "";
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? 1 : -1;
    const includeAll = searchParams.get("includeAll") === "true";

    const { from, to } = computeDateBounds(range, start, end);
    const dateFilter = {};
    if (from || to) {
      dateFilter.createdAt = {};
      if (from) dateFilter.createdAt.$gte = from;
      if (to) dateFilter.createdAt.$lte = to;
    }

    if (includeAll && !campaign && !employee && !status && !priority && !state && !city && !service) {
      const [lmLeads, dataRows, bulkRows, csvDocs] = await Promise.all([
        LeadModel.find(dateFilter).sort({ createdAt: -1 }).lean(),
        DataModels.find(dateFilter).sort({ createdAt: -1 }).lean(),
        BulkDataModel.find(dateFilter).sort({ createdAt: -1 }).lean(),
        fileModel.find(dateFilter).sort({ createdAt: -1 }).lean(),
      ]);

      const normalizeRow = (row, origin, idx) => ({
        ...row,
        _id: String(row._id),
        _origin: origin,
        leadId: row.leadId || `${origin.toUpperCase()}-${idx + 1}`,
        leadSource: row.leadSource || row.source || (origin === "bulk" ? "Bulk Upload" : origin === "csv" ? "CSV Upload" : origin === "data" ? "Data Entry" : ""),
        source: row.source || (origin === "bulk" ? "bulk" : origin === "csv" ? "csv" : origin === "data" ? "manual" : "manual"),
        customerName: row.customerName || "",
        mobileNumber: row.mobileNumber || row.mobile || "",
        mobile: row.mobile || row.mobileNumber || "",
        leadStatus: row.leadStatus || row.status || "",
        createdAt: row.createdAt || new Date(),
      });

      const csvRows = csvDocs.map((d, i) => {
        const raw = d.csvData && typeof d.csvData === "object" ? d.csvData : {};
        return normalizeRow(
          {
            _id: d._id,
            leadId: raw.leadId ?? raw["Lead ID"] ?? "",
            bdeName: raw.bdeName ?? raw["BDE Name"] ?? "",
            leadSource: raw.leadSource ?? raw["Lead Source"] ?? "CSV Upload",
            callStatus: raw.callStatus ?? raw["Call Status"] ?? "",
            customerName: raw.customerName ?? raw["Customer Name"] ?? "",
            mobileNumber: raw.mobileNumber ?? raw["Mobile Number"] ?? "",
            callFollowUps: raw.callFollowUps ?? raw["Call Follow Ups"] ?? "",
            projectType: raw.projectType ?? raw["Project Type"] ?? "",
            constructionRequirement: raw.constructionRequirement ?? raw["Construction Requirement"] ?? "",
            city: raw.city ?? raw["City"] ?? "",
            pincode: raw.pincode ?? raw["Pincode"] ?? "",
            numberOfFloors: raw.numberOfFloors ?? raw["Number of Floors"] ?? "",
            mapDrawingAvailable: raw.mapDrawingAvailable ?? raw["Map / Drawing Available"] ?? "",
            expectedStartDate: raw.expectedStartDate ?? raw["Expected Start Date"] ?? "",
            decisionMaker: raw.decisionMaker ?? raw["Decision Maker"] ?? "",
            previousContractorDiscussion: raw.previousContractorDiscussion ?? raw["Previous Contractor Discussion"] ?? "",
            customerRequirementNotes: raw.customerRequirementNotes ?? raw["Customer Requirement / Notes"] ?? "",
            leadStatus: raw.leadStatus ?? raw["Lead Status"] ?? "",
            siteVisitStatus: raw.siteVisitStatus ?? raw["Site Visit Status"] ?? "",
            siteVisitDate: raw.siteVisitDate ?? raw["Site Visit Date"] ?? "",
            quotationStatus: raw.quotationStatus ?? raw["Quotation Status"] ?? "",
            quotationAmount: raw.quotationAmount ?? raw["Quotation Amount (₹)"] ?? "",
            lastFollowUpDate: raw.lastFollowUpDate ?? raw["Last Follow-up Date"] ?? "",
            nextFollowUpDate: raw.nextFollowUpDate ?? raw["Next Follow-up Date"] ?? "",
            followUpRemarks: raw.followUpRemarks ?? raw["Follow-up Remarks"] ?? "",
            assignedTo: raw.assignedTo ?? raw["Assigned To"] ?? "",
            finalOutcome: raw.finalOutcome ?? raw["Final Outcome"] ?? "",
            createdAt: d.createdAt,
          },
          "csv",
          i
        );
      });

      let combined = [
        ...lmLeads.map((r, i) => normalizeRow(r, "lead", i)),
        ...dataRows.map((r, i) => normalizeRow(r, "data", i)),
        ...bulkRows.map((r, i) => normalizeRow(r, "bulk", i)),
        ...csvRows,
      ];

      if (source) {
        if (source === "meta_ads") {
          combined = combined.filter(
            (r) => r.source === "facebook_ads" || r.source === "instagram_ads"
          );
        } else {
          combined = combined.filter(
            (r) =>
              r.source === source ||
              String(r.leadSource || "").toLowerCase().includes(source.replace(/_/g, " "))
          );
        }
      }

      if (search) {
        const q = search.toLowerCase();
        combined = combined.filter((r) =>
          [
            r.leadId,
            r.bdeName,
            r.customerName,
            r.mobileNumber,
            r.city,
            r.pincode,
            r.leadSource,
            r.leadStatus,
            r.projectType,
          ].some((v) => String(v || "").toLowerCase().includes(q))
        );
      }

      combined.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      const total = combined.length;
      const sliced = combined.slice((page - 1) * limit, page * limit);

      return NextResponse.json({
        success: true,
        data: sliced,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      });
    }

    const query = {};

    if (source) {
      if (source === "meta_ads") {
        query.source = { $in: ["facebook_ads", "instagram_ads"] };
      } else {
        query.source = source;
      }
    }
    if (subSource) query.subSource = subSource;
    if (campaign) query.campaignId = campaign;
    if (employee === "unassigned") query.assignedTo = "";
    else if (employee) query.assignedTo = employee;
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (state) query.state = state;
    if (city) query.city = new RegExp(city, "i");
    if (service) query.service = service;

    if (from || to) {
      query.createdAt = {};
      if (from) query.createdAt.$gte = from;
      if (to) query.createdAt.$lte = to;
    }

    if (search) {
      const rx = new RegExp(search, "i");
      query.$or = [
        { leadId: rx },
        { customerName: rx },
        { mobile: rx },
        { email: rx },
        { companyName: rx },
        { campaignName: rx },
        { city: rx },
        { state: rx },
        { service: rx },
      ];
    }

    const [total, leads] = await Promise.all([
      LeadModel.countDocuments(query),
      LeadModel.find(query)
        .sort({ [sortBy]: sortOrder })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    return NextResponse.json({
      success: true,
      data: leads,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("GET /api/leads error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch leads." },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const customerName = String(body.customerName || "").trim();
    const rawMobile = body.mobile || body.mobileNumber || "";
    const mobile = normalizePhone(rawMobile);
    const source =
      String(body.source || body.leadSource || "manual")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "_") || "manual";
    const service = String(body.service || body.projectType || "").trim();
    const email = String(body.email || "").trim().toLowerCase();

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid Email address." },
        { status: 400 }
      );
    }

    // Duplicate check (allow explicit override when force=true)
    const duplicate = await findDuplicateLead(mobile, email);
    if (duplicate && !body.allowDuplicate) {
      return NextResponse.json(
        {
          success: false,
          duplicate: true,
          existingLeadId: duplicate.leadId,
          error: `Duplicate lead found (${duplicate.leadId} - ${duplicate.customerName}, original source: ${duplicate.firstSource}).`,
        },
        { status: 409 }
      );
    }

    let assignedEmployeeName = "";
    let assignedDepartment = body.assignedDepartment || "";
    let assignmentDate = null;
    let status = body.status || "new";

    if (body.assignedTo) {
      const emp = await EmployeeModel.findOne({ employeeId: body.assignedTo }).lean();
      if (emp) {
        assignedEmployeeName = emp.name;
        assignedDepartment = assignedDepartment || emp.department;
        assignmentDate = body.assignmentDate ? new Date(body.assignmentDate) : new Date();
        if (status === "new") status = "assigned";
      }
    }

    const leadId = await generateLeadId();
    const newLead = await LeadModel.create({
      leadId: body.leadId?.trim() || leadId,
      bdeName: body.bdeName || "",
      customerName,
      mobile,
      mobileNumber: mobile,
      alternateMobile: normalizePhone(body.alternateMobile),
      email,
      companyName: body.companyName || "",
      state: body.state || "",
      city: body.city || "",
      pincode: body.pincode || "",
      address: body.address || "",
      source,
      leadSource: body.leadSource || source,
      subSource: String(body.subSource || "").trim().toLowerCase(),
      firstSource: duplicate ? duplicate.firstSource : source,
      latestSource: source,
      sourceCategory: body.sourceCategory || "",
      service,
      serviceDescription: body.serviceDescription || body.constructionRequirement || "",
      priority: body.priority || "medium",
      status,
      leadStatus: body.leadStatus || "",
      callStatus: body.callStatus || "",
      callFollowUps: body.callFollowUps || "",
      projectType: body.projectType || service,
      constructionRequirement: body.constructionRequirement || "",
      numberOfFloors: body.numberOfFloors || "",
      mapDrawingAvailable: body.mapDrawingAvailable || "",
      expectedStartDate: body.expectedStartDate || "",
      decisionMaker: body.decisionMaker || "",
      previousContractorDiscussion: body.previousContractorDiscussion || "",
      customerRequirementNotes: body.customerRequirementNotes || body.description || "",
      siteVisitStatus: body.siteVisitStatus || "",
      siteVisitDate: body.siteVisitDate || "",
      quotationStatus: body.quotationStatus || "",
      quotationAmount: body.quotationAmount ? String(body.quotationAmount) : "",
      lastFollowUpDate: body.lastFollowUpDate || "",
      followUpRemarks: body.followUpRemarks || "",
      finalOutcome: body.finalOutcome || "",
      description: body.description || body.customerRequirementNotes || "",
      campaignName: body.campaignName || "",
      campaignId: body.campaignId || "",
      adId: body.adId || "",
      adSetId: body.adSetId || "",
      formId: body.formId || "",
      pageId: body.pageId || "",
      landingPageUrl: body.landingPageUrl || "",
      utmSource: body.utmSource || "",
      utmMedium: body.utmMedium || "",
      utmCampaign: body.utmCampaign || "",
      utmContent: body.utmContent || "",
      assignedTo: body.assignedTo || "",
      assignedEmployeeName,
      assignedDepartment,
      assignmentDate,
      nextFollowUpDate: body.nextFollowUpDate || "",
      nextFollowUpTime: body.nextFollowUpTime || "",
      isDuplicate: Boolean(duplicate),
      duplicateOf: duplicate?.leadId || "",
      createdAt: body.createdAt ? new Date(body.createdAt) : new Date(),
    });

    await logActivity({
      leadId,
      type: "created",
      title: `Lead created manually (${source})`,
      description: `Interested in ${service}.`,
      newStatus: status,
      performedBy: body.performedBy || "Admin",
    });

    if (body.assignedTo && assignedEmployeeName) {
      await logActivity({
        leadId,
        type: "assigned",
        title: `Assigned to ${assignedEmployeeName}`,
        description: assignedDepartment ? `Department: ${assignedDepartment}` : "",
        newStatus: status,
        performedBy: body.performedBy || "Admin",
      });
    }

    return NextResponse.json({
      success: true,
      data: newLead,
      message: `Lead ${leadId} created successfully.`,
    });
  } catch (error) {
    console.error("POST /api/leads error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create lead." },
      { status: 500 }
    );
  }
}
