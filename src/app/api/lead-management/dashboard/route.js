import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { LeadModel } from "@/app/api/models/lm/lead-schema";
import { FollowUpModel } from "@/app/api/models/lm/follow-up-schema";
import { CampaignModel } from "@/app/api/models/lm/campaign-schema";
import { EmployeeModel } from "@/app/api/models/lm/employee-schema";
import { computeDateBounds, todayISODate } from "@/app/lib/lm/constants";

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "all";
    const start = searchParams.get("start") || "";
    const end = searchParams.get("end") || "";
    const sourceFilter = searchParams.get("source") || "";
    const employeeFilter = searchParams.get("employee") || "";

    const { from, to } = computeDateBounds(range, start, end);
    const match = {};
    if (from || to) {
      match.createdAt = {};
      if (from) match.createdAt.$gte = from;
      if (to) match.createdAt.$lte = to;
    }
    if (sourceFilter) {
      if (sourceFilter === "meta_ads") {
        match.source = { $in: ["facebook_ads", "instagram_ads"] };
      } else {
        match.source = sourceFilter;
      }
    }
    if (employeeFilter) {
      match.assignedTo = employeeFilter;
    }

    const [leads, campaigns, employees, pendingFollowUpsCount] =
      await Promise.all([
        LeadModel.find(match).lean(),
        CampaignModel.find().lean(),
        EmployeeModel.find({ role: "employee" }).lean(),
        FollowUpModel.countDocuments({
          status: { $in: ["Pending", "Missed"] },
          ...(employeeFilter ? { assignedTo: employeeFilter } : {}),
        }),
      ]);

    const todayStr = todayISODate();
    const todaysLeads = leads.filter(
      (l) => l.createdAt && new Date(l.createdAt).toISOString().slice(0, 10) === todayStr
    ).length;

    const statusCount = (s) => leads.filter((l) => l.status === s).length;
    const totalLeads = leads.length;
    const convertedLeads = statusCount("converted");
    const conversionRate =
      totalLeads > 0 ? Number(((convertedLeads / totalLeads) * 100).toFixed(1)) : 0;

    const kpis = {
      totalLeads,
      todaysLeads,
      newLeads: statusCount("new"),
      assignedLeads: leads.filter((l) => Boolean(l.assignedTo)).length,
      contactedLeads: statusCount("contacted"),
      interestedLeads: statusCount("interested"),
      followUpsPending: pendingFollowUpsCount,
      convertedLeads,
      lostLeads: statusCount("lost") + statusCount("not_interested"),
      conversionRate,
    };

    // Source-wise stats
    const sourceMap = {};
    for (const l of leads) {
      const key = l.source || "other";
      if (!sourceMap[key]) {
        sourceMap[key] = { source: key, total: 0, converted: 0, interested: 0, lost: 0 };
      }
      sourceMap[key].total++;
      if (l.status === "converted") sourceMap[key].converted++;
      if (l.status === "interested") sourceMap[key].interested++;
      if (l.status === "lost" || l.status === "not_interested") sourceMap[key].lost++;
    }
    const sourceStats = Object.values(sourceMap)
      .map((s) => ({
        ...s,
        conversionRate: s.total ? Number(((s.converted / s.total) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.total - a.total);

    // Monthly trend
    const monthMap = {};
    for (const l of leads) {
      const d = new Date(l.createdAt);
      const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
      const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!monthMap[sortKey]) {
        monthMap[sortKey] = { sortKey, month: label, total: 0, converted: 0, lost: 0 };
      }
      monthMap[sortKey].total++;
      if (l.status === "converted") monthMap[sortKey].converted++;
      if (l.status === "lost") monthMap[sortKey].lost++;
    }
    const monthlyTrend = Object.values(monthMap).sort((a, b) =>
      a.sortKey.localeCompare(b.sortKey)
    );

    // Employee performance
    const empPerf = employees.map((emp) => {
      const mine = leads.filter((l) => l.assignedTo === emp.employeeId);
      const converted = mine.filter((l) => l.status === "converted").length;
      return {
        employeeId: emp.employeeId,
        name: emp.name,
        department: emp.department,
        total: mine.length,
        newLeads: mine.filter((l) => l.status === "assigned" || l.status === "new").length,
        contacted: mine.filter((l) => l.status === "contacted").length,
        interested: mine.filter((l) => l.status === "interested").length,
        converted,
        lost: mine.filter((l) => l.status === "lost" || l.status === "not_interested").length,
        conversionRate: mine.length ? Number(((converted / mine.length) * 100).toFixed(1)) : 0,
      };
    });

    // Campaign performance
    const campaignStats = campaigns.map((cmp) => {
      const cLeads = leads.filter((l) => l.campaignId === cmp.campaignId);
      const converted = cLeads.filter((l) => l.status === "converted").length;
      return {
        campaignId: cmp.campaignId,
        campaignName: cmp.campaignName,
        source: cmp.leadSource,
        spend: cmp.spend || 0,
        total: cLeads.length,
        converted,
        conversionRate: cLeads.length
          ? Number(((converted / cLeads.length) * 100).toFixed(1))
          : 0,
        costPerLead: cLeads.length ? Math.round((cmp.spend || 0) / cLeads.length) : 0,
      };
    });

    // State distribution
    const stateMap = {};
    for (const l of leads) {
      const st = l.state || "Unknown";
      stateMap[st] = (stateMap[st] || 0) + 1;
    }
    const stateStats = Object.entries(stateMap)
      .map(([state, count]) => ({ state, count }))
      .sort((a, b) => b.count - a.count);

    // Service distribution
    const serviceMap = {};
    for (const l of leads) {
      const sv = l.service || "Other";
      if (!serviceMap[sv]) serviceMap[sv] = { service: sv, total: 0, converted: 0 };
      serviceMap[sv].total++;
      if (l.status === "converted") serviceMap[sv].converted++;
    }
    const serviceStats = Object.values(serviceMap).sort((a, b) => b.total - a.total);

    return NextResponse.json({
      success: true,
      kpis,
      sourceStats,
      monthlyTrend,
      employeePerformance: empPerf,
      campaignStats,
      stateStats,
      serviceStats,
    });
  } catch (error) {
    console.error("Dashboard API error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load dashboard." },
      { status: 500 }
    );
  }
}
