import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { LeadModel } from "@/app/api/models/lm/lead-schema";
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

    const { from, to } = computeDateBounds(range, start, end);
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
    const source = String(
      body.source || body.leadSource || ""
    )
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "_");
    const service = String(body.service || body.projectType || "Residential Construction").trim();
    const email = String(body.email || "").trim().toLowerCase();

    if (!customerName) {
      return NextResponse.json(
        { success: false, error: "Customer Name is required." },
        { status: 400 }
      );
    }
    if (!mobile || mobile.length < 7) {
      return NextResponse.json(
        { success: false, error: "A valid Mobile Number is required." },
        { status: 400 }
      );
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid Email address." },
        { status: 400 }
      );
    }
    if (!source) {
      return NextResponse.json(
        { success: false, error: "Lead Source is required." },
        { status: 400 }
      );
    }
    if (!service) {
      return NextResponse.json(
        { success: false, error: "Interested Service is required." },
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
      customerName,
      mobile,
      mobileNumber: mobile,
      alternateMobile: normalizePhone(body.alternateMobile),
      email,
      companyName: body.companyName || "",
      state: body.state || "",
      city: body.city || "",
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
