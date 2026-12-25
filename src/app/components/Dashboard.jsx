"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import Papa from "papaparse";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import Loader from "./Loader";
import DateRangeFilter from "./lm/DateRangeFilter";
import { SourceBadge, StatusBadge } from "./lm/Badges";
import { formatDateShort } from "@/app/lib/lm/constants";

const TEMP_CARDS = [
  {
    key: "hot",
    label: "Hot",
    color: "#ef4444",
    cardCls: "border-red-500/40 hover:border-red-400",
    textCls: "text-red-400",
    barCls: "bg-red-500",
  },
  {
    key: "warm",
    label: "Warm",
    color: "#f59e0b",
    cardCls: "border-amber-500/40 hover:border-amber-400",
    textCls: "text-amber-300",
    barCls: "bg-amber-500",
  },
  {
    key: "cold",
    label: "Cold",
    color: "#0ea5e9",
    cardCls: "border-sky-500/40 hover:border-sky-400",
    textCls: "text-sky-400",
    barCls: "bg-sky-500",
  },
  {
    key: "closed",
    label: "Closed",
    color: "#10b981",
    cardCls: "border-emerald-500/40 hover:border-emerald-400",
    textCls: "text-emerald-400",
    barCls: "bg-emerald-500",
  },
];

const Dashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [range, setRange] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ range, _t: String(Date.now()) });
      if (range === "custom" && startDate) params.set("start", startDate);
      if (range === "custom" && endDate) params.set("end", endDate);
      const res = await axios.get(`/api/dashboard?${params.toString()}`, {
        headers: { "Cache-Control": "no-cache" },
      });
      if (res.data?.success) {
        setDashboard(res.data);
      } else {
        setError(res.data?.error || "Failed to load dashboard.");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [range, startDate, endDate]);

  const exportSummaryCSV = () => {
    if (!dashboard) return;
    const k = dashboard.kpis;
    const t = dashboard.dataTemperature.combined;
    const rows = [
      { Metric: "Individual Data (datas)", Count: k.individualData },
      { Metric: "Bulk Data (bulkdatas)", Count: k.bulkData },
      { Metric: "CSV Data (csvdatas)", Count: k.csvData },
      { Metric: "Data - Hot", Count: t.hot },
      { Metric: "Data - Warm", Count: t.warm },
      { Metric: "Data - Cold", Count: t.cold },
      { Metric: "Data - Closed", Count: t.closed },
      { Metric: "Total Leads", Count: k.totalLeads },
      { Metric: "Converted Leads", Count: k.convertedLeads },
      { Metric: "Conversion Rate (%)", Count: k.conversionRate },
      { Metric: "Pending Follow-ups", Count: k.pendingFollowUps },
      { Metric: "Overdue Follow-ups", Count: k.overdueFollowUps },
    ];
    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `crm-dashboard-summary-${range}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const kpis = dashboard?.kpis || {};
  const temp = dashboard?.dataTemperature?.combined || {
    hot: 0,
    warm: 0,
    cold: 0,
    closed: 0,
  };
  const tempTotal = temp.hot + temp.warm + temp.cold + temp.closed;
  const tempPieData = TEMP_CARDS.map((c) => ({
    name: c.label,
    value: temp[c.key] || 0,
    color: c.color,
  })).filter((d) => d.value > 0);

  const src = dashboard?.sourceBreakdown || {
    rcs: { total: 0, call: 0, email: 0, whatsapp: 0 },
    website: 0,
    meta_ads: 0,
    facebook_ads: 0,
    instagram_ads: 0,
    google_ads: 0,
    whatsapp: 0,
    manual: 0,
  };

  const hasLeadChartData = (dashboard?.sourceChart || []).some(
    (s) => s.total > 0
  );

  return (
    <section className="min-h-screen bg-[#0d0d0d] text-gray-100 p-5 sm:p-6 space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            CRM Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-0.5">
            Live overview for{" "}
            <span className="text-emerald-400 font-medium">Blueprint Buildcon</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DateRangeFilter
            range={range}
            onRangeChange={setRange}
            startDate={startDate}
            endDate={endDate}
            onStartChange={setStartDate}
            onEndChange={setEndDate}
          />
          <button
            type="button"
            onClick={fetchDashboard}
            className="cursor-pointer px-3 py-1.5 rounded-lg bg-[#1f2937] hover:bg-gray-700 border border-gray-600 text-xs font-medium text-gray-200 transition"
          >
            ↻ Refresh
          </button>
          <button
            type="button"
            onClick={exportSummaryCSV}
            disabled={!dashboard}
            className="cursor-pointer px-3 py-1.5 rounded-lg border border-emerald-500/70 text-emerald-300 hover:bg-emerald-500 hover:text-black text-xs font-medium transition disabled:opacity-40"
          >
            Export Summary
          </button>
          <Link
            href="/lead-management/add"
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
          >
            + Add Lead
          </Link>
          <Link
            href="/data/add-data"
            className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition"
          >
            + Add Data
          </Link>
          <Link
            href="/data/bulk-upload"
            className="px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold transition"
          >
            ⬆ Bulk Upload
          </Link>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-600/50 rounded-xl px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center py-24">
          <Loader />
        </div>
      ) : (
        <>
          {/* Row 1: 6 Executive KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
            {[
              {
                label: "Individual Data",
                value: kpis.individualData ?? 0,
                sub: "datas collection",
                href: "/data",
                color: "text-[#8275ff]",
              },
              {
                label: "Bulk Data",
                value: kpis.bulkData ?? 0,
                sub: "bulkdatas collection",
                href: "/data?tab=bulk",
                color: "text-teal-400",
              },
              {
                label: "CSV Data",
                value: kpis.csvData ?? 0,
                sub: "Uploaded CSV rows",
                href: "/upload-csv",
                color: "text-blue-400",
              },
              {
                label: "Total Leads",
                value: kpis.totalLeads ?? 0,
                sub: `${kpis.todaysLeads ?? 0} added today`,
                href: "/lead-management/all",
                color: "text-white",
              },
              {
                label: "Converted Leads",
                value: kpis.convertedLeads ?? 0,
                sub: `${kpis.conversionRate ?? 0}% conversion rate`,
                href: "/lead-management/pipeline",
                color: "text-emerald-400",
              },
              {
                label: "Pending Follow-ups",
                value: kpis.pendingFollowUps ?? 0,
                sub:
                  kpis.overdueFollowUps > 0
                    ? `${kpis.overdueFollowUps} overdue`
                    : `${kpis.todayFollowUps ?? 0} due today`,
                href: "/lead-management/follow-ups",
                color:
                  kpis.overdueFollowUps > 0
                    ? "text-red-400"
                    : "text-amber-300",
              },
            ].map((card) => (
              <Link
                key={card.label}
                href={card.href}
                className="bg-[#111827] border border-gray-800 hover:border-gray-600 rounded-xl p-4 transition flex flex-col justify-between"
              >
                <span className="text-xs text-gray-400 font-medium">
                  {card.label}
                </span>
                <span className={`text-3xl font-bold mt-2 ${card.color}`}>
                  {card.value}
                </span>
                <span className="text-[11px] text-gray-500 mt-1.5">
                  {card.sub}
                </span>
              </Link>
            ))}
          </div>

          {/* Row 2: Data Temperature Split (Hot / Warm / Cold / Closed) */}
          <div className="bg-[#111827] border border-gray-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Data Status Breakdown (Individual + Bulk Data)
                </h2>
                <p className="text-xs text-gray-400">
                  Categorized by Hot, Warm, Cold, and Closed
                </p>
              </div>
              <Link
                href="/data"
                className="text-xs text-emerald-400 hover:underline font-medium"
              >
                Open Data Section →
              </Link>
            </div>

            {tempTotal > 0 && (
              <div className="w-full h-2.5 rounded-full bg-gray-800 overflow-hidden flex">
                {TEMP_CARDS.map((c) => {
                  const pct = (temp[c.key] / tempTotal) * 100;
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={c.key}
                      style={{ width: `${pct}%` }}
                      className={`${c.barCls} h-full transition-all`}
                      title={`${c.label}: ${temp[c.key]} (${pct.toFixed(0)}%)`}
                    />
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {TEMP_CARDS.map((c) => {
                const indiv = dashboard?.dataTemperature?.individual?.[c.key] || 0;
                const bulk = dashboard?.dataTemperature?.bulk?.[c.key] || 0;
                return (
                  <Link
                    key={c.key}
                    href={`/data?status=${c.key}`}
                    className={`bg-[#0b1220] border ${c.cardCls} rounded-xl p-3.5 transition`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-300">
                        {c.label}
                      </span>
                      <span className={`text-xl font-bold ${c.textCls}`}>
                        {temp[c.key]}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">
                      Individual: {indiv} • Bulk: {bulk}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Row 3: Lead Source Cards */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-gray-200 uppercase tracking-wider">
                Lead Sources
              </h2>
              <Link
                href="/lead-management/all"
                className="text-xs text-emerald-400 hover:underline"
              >
                View All Leads →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
              {/* RCS with Call & Email sub-sources */}
              <div className="bg-[#111827] border border-blue-500/40 rounded-xl p-3.5 flex flex-col justify-between">
                <Link href="/lead-management/rcs" className="group">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-blue-300">
                      RCS Leads
                    </span>
                    <span className="text-2xl font-bold text-white group-hover:text-blue-300 transition">
                      {src.rcs.total}
                    </span>
                  </div>
                </Link>
                <div className="flex flex-wrap gap-1.5 mt-2.5 pt-2 border-t border-gray-800">
                  <Link
                    href="/lead-management/rcs/call"
                    className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30"
                  >
                    Call: {src.rcs.call}
                  </Link>
                  <Link
                    href="/lead-management/rcs/email"
                    className="text-[10px] px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 hover:bg-sky-500/30"
                  >
                    Email: {src.rcs.email}
                  </Link>
                  <Link
                    href="/lead-management/rcs/whatsapp"
                    className="text-[10px] px-2 py-0.5 rounded bg-green-500/15 text-green-300 border border-green-500/30 hover:bg-green-500/30"
                  >
                    WhatsApp: {src.rcs.whatsapp}
                  </Link>
                </div>
              </div>

              {[
                {
                  label: "Website Leads",
                  value: src.website,
                  href: "/lead-management/website",
                  border: "border-emerald-500/40",
                  text: "text-emerald-300",
                },
                {
                  label: "Meta Ads Leads",
                  value: src.meta_ads,
                  sub: `FB: ${src.facebook_ads} • IG: ${src.instagram_ads}`,
                  href: "/lead-management/meta-ads",
                  border: "border-purple-500/40",
                  text: "text-purple-300",
                },
                {
                  label: "Google Ads Leads",
                  value: src.google_ads,
                  href: "/lead-management/google-ads",
                  border: "border-orange-500/40",
                  text: "text-orange-300",
                },
                {
                  label: "WhatsApp Leads",
                  value: src.whatsapp,
                  href: "/lead-management/whatsapp",
                  border: "border-green-500/40",
                  text: "text-green-300",
                },
                {
                  label: "Manual Leads",
                  value: src.manual,
                  sub: `Referral: ${src.referral}`,
                  href: "/lead-management/manual",
                  border: "border-gray-600/60",
                  text: "text-gray-300",
                },
              ].map((s) => (
                <Link
                  key={s.label}
                  href={s.href}
                  className={`bg-[#111827] border ${s.border} hover:bg-[#1f2937] rounded-xl p-3.5 transition flex flex-col justify-between`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-medium ${s.text}`}>
                      {s.label}
                    </span>
                    <span className="text-2xl font-bold text-white">
                      {s.value}
                    </span>
                  </div>
                  {s.sub && (
                    <span className="text-[10px] text-gray-500 mt-2 pt-2 border-t border-gray-800">
                      {s.sub}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>

          {/* Row 4: Interactive Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Source-wise Lead Generation */}
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-white mb-3">
                Source-wise Lead Generation
              </h3>
              {hasLeadChartData ? (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashboard.sourceChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                      <XAxis dataKey="label" tick={{ fill: "#9ca3af", fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fill: "#9ca3af", fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151" }} />
                      <Legend />
                      <Bar dataKey="total" name="Total Leads" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="converted" name="Converted" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-60 flex items-center justify-center text-xs text-gray-500 border border-dashed border-gray-800 rounded-lg">
                  No leads yet — add a lead to populate source analytics.
                </div>
              )}
            </div>

            {/* Lead Pipeline Stages */}
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-white">
                  Lead Pipeline Stages
                </h3>
                <Link
                  href="/lead-management/pipeline"
                  className="text-xs text-emerald-400 hover:underline"
                >
                  Open Kanban →
                </Link>
              </div>
              {hasLeadChartData ? (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashboard.pipelineChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                      <XAxis dataKey="stage" tick={{ fill: "#9ca3af", fontSize: 9 }} />
                      <YAxis allowDecimals={false} tick={{ fill: "#9ca3af", fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151" }} />
                      <Bar dataKey="count" name="Leads" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-60 flex items-center justify-center text-xs text-gray-500 border border-dashed border-gray-800 rounded-lg">
                  No pipeline leads yet.
                </div>
              )}
            </div>

            {/* Monthly Trend */}
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-white mb-3">
                Monthly Lead Trend
              </h3>
              {(dashboard?.monthlyTrend || []).length > 0 ? (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dashboard.monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                      <XAxis dataKey="month" tick={{ fill: "#9ca3af", fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fill: "#9ca3af", fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151" }} />
                      <Legend />
                      <Line type="monotone" dataKey="total" name="Total" stroke="#3b82f6" strokeWidth={2} />
                      <Line type="monotone" dataKey="converted" name="Converted" stroke="#10b981" strokeWidth={2} />
                      <Line type="monotone" dataKey="lost" name="Lost" stroke="#ef4444" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-60 flex items-center justify-center text-xs text-gray-500 border border-dashed border-gray-800 rounded-lg">
                  Monthly trends appear once leads are recorded.
                </div>
              )}
            </div>

            {/* Data Status Distribution */}
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-white mb-3">
                Data Status Distribution
              </h3>
              {tempPieData.length > 0 ? (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={tempPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={80}
                        label={({ name, value }) => `${name}: ${value}`}
                      >
                        {tempPieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-60 flex items-center justify-center text-xs text-gray-500 border border-dashed border-gray-800 rounded-lg">
                  No Hot / Warm / Cold / Closed data categorized yet.
                </div>
              )}
            </div>
          </div>

          {/* Row 5: Operational Panels */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Recent Leads */}
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-white">
                  Recent Leads
                </h3>
                <Link
                  href="/lead-management/all"
                  className="text-xs text-emerald-400 hover:underline"
                >
                  See All →
                </Link>
              </div>
              {(dashboard?.recentLeads || []).length === 0 ? (
                <p className="text-xs text-gray-500 py-6 text-center">
                  No leads added yet. Click <b>+ Add Lead</b> to create your first lead.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#1f2937] text-gray-300">
                      <tr>
                        <th className="p-2">ID</th>
                        <th className="p-2">Customer</th>
                        <th className="p-2">Source</th>
                        <th className="p-2">Status</th>
                        <th className="p-2">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboard.recentLeads.map((l) => (
                        <tr key={l.leadId} className="border-t border-gray-800 hover:bg-[#1f2937]/60">
                          <td className="p-2 font-semibold text-emerald-400">
                            <Link href={`/lead-management/leads/${l.leadId}`} className="hover:underline">
                              {l.leadId}
                            </Link>
                          </td>
                          <td className="p-2 text-white">{l.customerName}</td>
                          <td className="p-2"><SourceBadge source={l.source} /></td>
                          <td className="p-2"><StatusBadge status={l.status} /></td>
                          <td className="p-2 text-gray-400">{formatDateShort(l.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Today's & Overdue Follow-ups */}
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-white">
                  Today&apos;s & Overdue Follow-ups
                </h3>
                <Link
                  href="/lead-management/follow-ups"
                  className="text-xs text-emerald-400 hover:underline"
                >
                  Manage Follow-ups →
                </Link>
              </div>
              {(dashboard?.urgentFollowUps || []).length === 0 ? (
                <p className="text-xs text-gray-500 py-6 text-center">
                  No urgent follow-ups scheduled right now.
                </p>
              ) : (
                <div className="space-y-2">
                  {dashboard.urgentFollowUps.map((f) => (
                    <div
                      key={f._id}
                      className="flex flex-wrap justify-between items-center bg-[#1f2937]/70 border border-gray-800 rounded-lg px-3 py-2 text-xs gap-2"
                    >
                      <div>
                        <Link
                          href={`/lead-management/leads/${f.leadId}`}
                          className="font-semibold text-emerald-400 hover:underline"
                        >
                          {f.leadId}
                        </Link>
                        <span className="text-white ml-2">{f.customerName}</span>
                        <p className="text-gray-400 mt-0.5">{f.type} • {f.remarks || "No remarks"}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-medium">
                        {f.followUpDate} {f.followUpTime}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Active Campaigns Snapshot */}
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-white">
                  Campaigns Snapshot
                </h3>
                <Link
                  href="/lead-management/campaigns"
                  className="text-xs text-emerald-400 hover:underline"
                >
                  Manage Campaigns →
                </Link>
              </div>
              {(dashboard?.campaignStats || []).length === 0 ? (
                <p className="text-xs text-gray-500 py-6 text-center">
                  No campaigns created yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#1f2937] text-gray-300">
                      <tr>
                        <th className="p-2">Campaign</th>
                        <th className="p-2">Source</th>
                        <th className="p-2">Leads</th>
                        <th className="p-2">Conv %</th>
                        <th className="p-2">CPL (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboard.campaignStats.map((c) => (
                        <tr key={c.campaignId} className="border-t border-gray-800">
                          <td className="p-2 text-white font-medium">{c.campaignName}</td>
                          <td className="p-2"><SourceBadge source={c.leadSource} /></td>
                          <td className="p-2 font-semibold text-white">{c.total}</td>
                          <td className="p-2 text-emerald-400">{c.conversionRate}%</td>
                          <td className="p-2 text-amber-300">₹{c.costPerLead}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Employee Workload */}
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-white">
                  Employee Workload
                </h3>
                <Link
                  href="/lead-management/assignment"
                  className="text-xs text-emerald-400 hover:underline"
                >
                  Lead Assignment →
                </Link>
              </div>
              {(dashboard?.employeeWorkload || []).length === 0 ? (
                <p className="text-xs text-gray-500 py-6 text-center">
                  No employees added yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#1f2937] text-gray-300">
                      <tr>
                        <th className="p-2">Employee</th>
                        <th className="p-2">Assigned</th>
                        <th className="p-2">Contacted</th>
                        <th className="p-2">Interested</th>
                        <th className="p-2">Converted</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboard.employeeWorkload.map((e) => (
                        <tr key={e.employeeId} className="border-t border-gray-800">
                          <td className="p-2 text-white font-medium">{e.name}</td>
                          <td className="p-2 text-gray-200">{e.total}</td>
                          <td className="p-2 text-cyan-300">{e.contacted}</td>
                          <td className="p-2 text-amber-300">{e.interested}</td>
                          <td className="p-2 text-emerald-400 font-semibold">{e.converted}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
};

export default Dashboard;
