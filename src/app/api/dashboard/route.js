import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { DataModels } from "@/app/api/models/data-schema";
import { BulkDataModel } from "@/app/api/models/bulk-data-schema";
import fileModel from "@/app/api/models/csv-schema";
import { LeadModel } from "@/app/api/models/lm/lead-schema";
import { FollowUpModel } from "@/app/api/models/lm/follow-up-schema";
import { CampaignModel } from "@/app/api/models/lm/campaign-schema";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import {
  LEAD_STAGES,
  computeDateBounds,
  todayISODate,
} from "@/app/lib/lm/constants";

export const dynamic = "force-dynamic";

function classifyTemperature(item) {
  const leadStatus = String(item?.leadStatus || "").trim().toLowerCase();
  const outcome = String(item?.finalOutcome || "").trim().toLowerCase();

  if (leadStatus === "hot") return "hot";
  if (leadStatus === "warm") return "warm";
  if (leadStatus === "cold") return "cold";
  if (leadStatus === "closed") return "closed";
  if (outcome === "won" || outcome === "lost" || outcome === "cancelled") {
    return "closed";
  }
  return "other";
}

function tallyTemperatures(rows) {
  const counts = { hot: 0, warm: 0, cold: 0, closed: 0, other: 0 };
  for (const r of rows) {
    const key = classifyTemperature(r);
    counts[key]++;
  }
  return counts;
}

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "all";
    const start = searchParams.get("start") || "";
    const end = searchParams.get("end") || "";

    const { from, to } = computeDateBounds(range, start, end);
    const dateMatch = {};
    if (from || to) {
      dateMatch.createdAt = {};
      if (from) dateMatch.createdAt.$gte = from;
      if (to) dateMatch.createdAt.$lte = to;
    }

    const todayStr = todayISODate();

    const [
      dataRows,
      bulkRows,
      csvCount,
      leads,
      recentLeads,
      allFollowUps,
      campaigns,
      employees,
    ] = await Promise.all([
      DataModels.find(dateMatch)
        .select("leadStatus finalOutcome createdAt")
        .lean(),
      BulkDataModel.find(dateMatch)
        .select("leadStatus finalOutcome createdAt")
        .lean(),
      fileModel.countDocuments(dateMatch),
      LeadModel.find(dateMatch)
        .select("source subSource status assignedTo campaignId createdAt")
        .lean(),
      LeadModel.find(dateMatch)
        .sort({ createdAt: -1 })
        .limit(8)
        .select("leadId customerName source subSource status createdAt")
        .lean(),
      FollowUpModel.find()
        .sort({ followUpDate: 1, followUpTime: 1 })
        .select("leadId customerName type remarks status followUpDate followUpTime")
        .lean(),
      CampaignModel.find()
        .sort({ createdAt: -1 })
        .select("campaignId campaignName leadSource spend")
        .lean(),
      EmployeeModel.find({ role: "employee" })
        .sort({ employeeId: 1 })
        .select("employeeId name department")
        .lean(),
    ]);

    const dataTemp = tallyTemperatures(dataRows);
    const bulkTemp = tallyTemperatures(bulkRows);
    const combinedTemp = {
      hot: dataTemp.hot + bulkTemp.hot,
      warm: dataTemp.warm + bulkTemp.warm,
      cold: dataTemp.cold + bulkTemp.cold,
      closed: dataTemp.closed + bulkTemp.closed,
    };

    const totalLeads = leads.length;
    const todaysLeads = leads.filter(
      (l) =>
        l.createdAt &&
        new Date(l.createdAt).toISOString().slice(0, 10) === todayStr
    ).length;
    const statusCount = (s) => leads.filter((l) => l.status === s).length;
    const convertedLeads = statusCount("converted");
    const conversionRate =
      totalLeads > 0
        ? Number(((convertedLeads / totalLeads) * 100).toFixed(1))
        : 0;

    // Follow-up metrics
    const todayPendingFollowUps = allFollowUps.filter(
      (f) => f.followUpDate === todayStr && f.status !== "Completed"
    );
    const overdueFollowUps = allFollowUps.filter(
      (f) => f.followUpDate < todayStr && f.status !== "Completed"
    );
    const upcomingFollowUps = allFollowUps.filter(
      (f) => f.followUpDate > todayStr && f.status !== "Completed"
    );
    const completedFollowUps = allFollowUps.filter(
      (f) => f.status === "Completed"
    );
    const urgentFollowUps = [...overdueFollowUps, ...todayPendingFollowUps].slice(
      0,
      6
    );

    // Source breakdown including RCS sub-sources
    const rcsLeads = leads.filter((l) => l.source === "rcs");
    const sourceBreakdown = {
      rcs: {
        total: rcsLeads.length,
        call: rcsLeads.filter((l) => l.subSource === "call").length,
        email: rcsLeads.filter((l) => l.subSource === "email").length,
        whatsapp: rcsLeads.filter((l) => l.subSource === "whatsapp").length,
      },
      website: leads.filter((l) => l.source === "website").length,
      meta_ads: leads.filter(
        (l) => l.source === "facebook_ads" || l.source === "instagram_ads"
      ).length,
      facebook_ads: leads.filter((l) => l.source === "facebook_ads").length,
      instagram_ads: leads.filter((l) => l.source === "instagram_ads").length,
      google_ads: leads.filter((l) => l.source === "google_ads").length,
      whatsapp: leads.filter((l) => l.source === "whatsapp").length,
      manual: leads.filter((l) => l.source === "manual").length,
      referral: leads.filter((l) => l.source === "referral").length,
    };

    const sourceChart = [
      { key: "rcs", label: "RCS" },
      { key: "website", label: "Website" },
      { key: "facebook_ads", label: "FB Ads" },
      { key: "instagram_ads", label: "IG Ads" },
      { key: "google_ads", label: "Google Ads" },
      { key: "whatsapp", label: "WhatsApp" },
      { key: "manual", label: "Manual" },
      { key: "referral", label: "Referral" },
    ].map((s) => {
      const matched = leads.filter((l) => l.source === s.key);
      return {
        label: s.label,
        total: matched.length,
        converted: matched.filter((l) => l.status === "converted").length,
      };
    });

    // Pipeline stage chart
    const pipelineChart = LEAD_STAGES.map((st) => ({
      stage: st.label,
      count: statusCount(st.key),
    }));

    // Monthly trend
    const monthMap = {};
    for (const l of leads) {
      const d = new Date(l.createdAt);
      const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-IN", {
        month: "short",
        year: "2-digit",
      });
      if (!monthMap[sortKey]) {
        monthMap[sortKey] = {
          sortKey,
          month: label,
          total: 0,
          converted: 0,
          lost: 0,
        };
      }
      monthMap[sortKey].total++;
      if (l.status === "converted") monthMap[sortKey].converted++;
      if (l.status === "lost" || l.status === "not_interested") {
        monthMap[sortKey].lost++;
      }
    }
    const monthlyTrend = Object.values(monthMap).sort((a, b) =>
      a.sortKey.localeCompare(b.sortKey)
    );

    // Campaign snapshot
    const campaignStats = campaigns.slice(0, 6).map((cmp) => {
      const matched = leads.filter((l) => l.campaignId === cmp.campaignId);
      const conv = matched.filter((l) => l.status === "converted").length;
      const spend = Number(cmp.spend || 0);
      return {
        campaignId: cmp.campaignId,
        campaignName: cmp.campaignName,
        leadSource: cmp.leadSource,
        spend,
        total: matched.length,
        converted: conv,
        conversionRate: matched.length
          ? Number(((conv / matched.length) * 100).toFixed(1))
          : 0,
        costPerLead: matched.length ? Math.round(spend / matched.length) : 0,
      };
    });

    // Employee workload
    const employeeWorkload = employees.map((emp) => {
      const mine = leads.filter((l) => l.assignedTo === emp.employeeId);
      return {
        employeeId: emp.employeeId,
        name: emp.name,
        department: emp.department,
        total: mine.length,
        contacted: mine.filter((l) => l.status === "contacted").length,
        interested: mine.filter((l) => l.status === "interested").length,
        converted: mine.filter((l) => l.status === "converted").length,
      };
    });

    return NextResponse.json(
      {
        success: true,
        kpis: {
          individualData: dataRows.length,
          bulkData: bulkRows.length,
          csvData: csvCount,
          totalLeads,
          todaysLeads,
          newLeads: statusCount("new"),
          assignedLeads: leads.filter((l) => Boolean(l.assignedTo)).length,
          contactedLeads: statusCount("contacted"),
          interestedLeads: statusCount("interested"),
          convertedLeads,
          lostLeads: statusCount("lost") + statusCount("not_interested"),
          conversionRate,
          pendingFollowUps:
            todayPendingFollowUps.length +
            overdueFollowUps.length +
            upcomingFollowUps.length,
          todayFollowUps: todayPendingFollowUps.length,
          overdueFollowUps: overdueFollowUps.length,
          completedFollowUps: completedFollowUps.length,
        },
        dataTemperature: {
          combined: combinedTemp,
          individual: dataTemp,
          bulk: bulkTemp,
        },
        sourceBreakdown,
        sourceChart,
        pipelineChart,
        monthlyTrend,
        urgentFollowUps,
        recentLeads,
        campaignStats,
        employeeWorkload,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load dashboard." },
      { status: 500 }
    );
  }
}
