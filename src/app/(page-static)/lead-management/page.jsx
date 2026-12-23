"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import toast from "react-hot-toast";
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
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import DateRangeFilter from "@/app/components/lm/DateRangeFilter";
import Loader from "@/app/components/Loader";
import { formatSourceLabel } from "@/app/lib/lm/constants";

const PIE_COLORS = [
  "#3b82f6",
  "#10b981",
  "#a855f7",
  "#f97316",
  "#eab308",
  "#06b6d4",
  "#64748b",
  "#ec4899",
];

export default function LeadDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ range });
      if (range === "custom" && startDate) params.set("start", startDate);
      if (range === "custom" && endDate) params.set("end", endDate);
      const res = await axios.get(`/api/lead-management/dashboard?${params.toString()}`);
      setData(res.data);
    } catch {
      toast.error("Failed to load Lead Dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [range, startDate, endDate]);

  const kpis = data?.kpis || {};
  const kpiCards = [
    { label: "Total Leads", value: kpis.totalLeads ?? 0, color: "text-white" },
    { label: "Today's Leads", value: kpis.todaysLeads ?? 0, color: "text-emerald-400" },
    { label: "New Leads", value: kpis.newLeads ?? 0, color: "text-slate-300" },
    { label: "Assigned Leads", value: kpis.assignedLeads ?? 0, color: "text-indigo-400" },
    { label: "Contacted Leads", value: kpis.contactedLeads ?? 0, color: "text-blue-400" },
    { label: "Interested Leads", value: kpis.interestedLeads ?? 0, color: "text-cyan-400" },
    { label: "Follow-ups Pending", value: kpis.followUpsPending ?? 0, color: "text-amber-400" },
    { label: "Converted Leads", value: kpis.convertedLeads ?? 0, color: "text-green-400" },
    { label: "Lost Leads", value: kpis.lostLeads ?? 0, color: "text-red-400" },
  ];

  const sourceChartData = (data?.sourceStats || []).map((s) => ({
    ...s,
    label: formatSourceLabel(s.source),
  }));

  const sourceBreakdownKeys = [
    { key: "rcs", label: "RCS", href: "/lead-management/rcs", border: "border-blue-500/40" },
    { key: "website", label: "Website", href: "/lead-management/website", border: "border-emerald-500/40" },
    { key: "facebook_ads", label: "Facebook Ads", href: "/lead-management/meta-ads", border: "border-blue-400/40" },
    { key: "instagram_ads", label: "Instagram Ads", href: "/lead-management/meta-ads", border: "border-purple-500/40" },
    { key: "google_ads", label: "Google Ads", href: "/lead-management/google-ads", border: "border-orange-500/40" },
    { key: "whatsapp", label: "WhatsApp", href: "/lead-management/whatsapp", border: "border-green-500/40" },
    { key: "manual", label: "Manual", href: "/lead-management/manual", border: "border-gray-500/40" },
    { key: "referral", label: "Referral", href: "/lead-management/all?source=referral", border: "border-amber-500/40" },
  ];

  return (
    <div className="p-5 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Lead Management Dashboard</h1>
          <p className="text-sm text-gray-400">
            Centralized source tracking, conversion analytics & team performance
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
          <Link
            href="/lead-management/integrations"
            className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-600 text-xs text-gray-200 font-medium"
          >
            Integrations
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader />
        </div>
      ) : kpis.totalLeads === 0 && range === "all" ? (
        <div className="bg-[#111827] border border-gray-800 rounded-2xl p-10 text-center max-w-lg mx-auto mt-10">
          <h2 className="text-xl font-bold text-emerald-400 mb-2">
            No Leads Yet
          </h2>
          <p className="text-sm text-gray-400 mb-5">
            Connected to MongoDB (<code className="text-emerald-300">buleprint_crm</code>). Start adding real leads manually or connect your webhook channels.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/lead-management/add"
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition"
            >
              + Add New Lead
            </Link>
            <Link
              href="/lead-management/integrations"
              className="px-6 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 border border-gray-600 text-gray-200 font-medium transition"
            >
              Configure Integrations
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* 9 KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-3">
            {kpiCards.map((card) => (
              <div
                key={card.label}
                className="bg-[#111827] border border-gray-800 rounded-xl p-3.5 hover:border-gray-600 transition"
              >
                <p className="text-[11px] text-gray-400 leading-tight mb-1">
                  {card.label}
                </p>
                <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
              </div>
            ))}
          </div>

          {/* Source-wise Statistics Cards */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
                Source-wise Statistics
              </h2>
              <span className="text-xs text-emerald-400 font-semibold">
                Overall Conversion Rate: {kpis.conversionRate}%
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {sourceBreakdownKeys.map((src) => {
                const stat = (data?.sourceStats || []).find((s) => s.source === src.key);
                return (
                  <Link
                    key={src.key}
                    href={src.href}
                    className={`bg-[#111827] border ${src.border} rounded-xl p-3 hover:bg-[#1f2937] transition`}
                  >
                    <p className="text-xs text-gray-400 truncate">{src.label}</p>
                    <p className="text-xl font-bold text-white mt-0.5">
                      {stat?.total || 0}
                    </p>
                    <p className="text-[10px] text-emerald-400">
                      {stat?.conversionRate || 0}% conv.
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* 6 Interactive Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* 1. Source-wise Lead Generation */}
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-white mb-3">
                Source-wise Lead Generation
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sourceChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                    <XAxis dataKey="label" tick={{ fill: "#9ca3af", fontSize: 10 }} />
                    <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151" }} />
                    <Bar dataKey="total" name="Total Leads" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="converted" name="Converted" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 2. Monthly Lead Generation */}
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-white mb-3">
                Monthly Lead Generation Trend
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data?.monthlyTrend || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                    <XAxis dataKey="month" tick={{ fill: "#9ca3af", fontSize: 11 }} />
                    <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151" }} />
                    <Legend />
                    <Line type="monotone" dataKey="total" name="Total" stroke="#3b82f6" strokeWidth={2} />
                    <Line type="monotone" dataKey="converted" name="Converted" stroke="#10b981" strokeWidth={2} />
                    <Line type="monotone" dataKey="lost" name="Lost" stroke="#ef4444" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 3. Employee-wise Lead Performance */}
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-white mb-3">
                Employee-wise Lead Performance
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.employeePerformance || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                    <XAxis dataKey="name" tick={{ fill: "#9ca3af", fontSize: 10 }} />
                    <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151" }} />
                    <Legend />
                    <Bar dataKey="total" name="Assigned" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="interested" name="Interested" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="converted" name="Converted" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 4. Campaign-wise Lead Generation */}
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-white mb-3">
                Campaign-wise Lead Generation
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={(data?.campaignStats || []).slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                    <XAxis dataKey="campaignId" tick={{ fill: "#9ca3af", fontSize: 10 }} />
                    <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151" }} />
                    <Bar dataKey="total" name="Leads" fill="#f97316" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 5. Lead Conversion Rate by Source */}
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-white mb-3">
                Lead Conversion Rate (%) by Source
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sourceChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                    <XAxis dataKey="label" tick={{ fill: "#9ca3af", fontSize: 10 }} />
                    <YAxis unit="%" tick={{ fill: "#9ca3af", fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151" }} />
                    <Bar dataKey="conversionRate" name="Conversion %" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 6. State-wise Lead Distribution */}
            <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-white mb-3">
                State-wise Lead Distribution
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={(data?.stateStats || []).slice(0, 8)}
                      dataKey="count"
                      nameKey="state"
                      cx="50%"
                      cy="50%"
                      outerRadius={85}
                      label={({ state, count }) => `${state}: ${count}`}
                    >
                      {(data?.stateStats || []).slice(0, 8).map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
