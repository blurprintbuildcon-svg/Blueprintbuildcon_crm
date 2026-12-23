"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import Papa from "papaparse";
import DateRangeFilter from "@/app/components/lm/DateRangeFilter";
import Loader from "@/app/components/Loader";
import { formatSourceLabel } from "@/app/lib/lm/constants";

export default function LeadAnalyticsPage() {
  const [data, setData] = useState(null);
  const [report, setReport] = useState("source");
  const [range, setRange] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams({ range });
        if (range === "custom" && startDate) params.set("start", startDate);
        if (range === "custom" && endDate) params.set("end", endDate);
        const res = await axios.get(`/api/lead-management/dashboard?${params.toString()}`);
        setData(res.data);
      } catch {
        toast.error("Failed to load analytics");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [range, startDate, endDate]);

  const getActiveRows = () => {
    if (!data) return [];
    if (report === "source") {
      return (data.sourceStats || []).map((r) => ({
        Source: formatSourceLabel(r.source),
        Total: r.total,
        Interested: r.interested,
        Converted: r.converted,
        Lost: r.lost,
        "Conversion Rate (%)": r.conversionRate,
      }));
    }
    if (report === "campaign") {
      return (data.campaignStats || []).map((r) => ({
        "Campaign ID": r.campaignId,
        Campaign: r.campaignName,
        Source: formatSourceLabel(r.source),
        Spend: r.spend,
        Leads: r.total,
        Converted: r.converted,
        "Conversion Rate (%)": r.conversionRate,
        "Cost Per Lead (₹)": r.costPerLead,
      }));
    }
    if (report === "employee") {
      return (data.employeePerformance || []).map((r) => ({
        "Employee ID": r.employeeId,
        Employee: r.name,
        Department: r.department,
        Assigned: r.total,
        Contacted: r.contacted,
        Interested: r.interested,
        Converted: r.converted,
        Lost: r.lost,
        "Conversion Rate (%)": r.conversionRate,
      }));
    }
    if (report === "state") {
      return (data.stateStats || []).map((r) => ({ State: r.state, Leads: r.count }));
    }
    if (report === "service") {
      return (data.serviceStats || []).map((r) => ({
        Service: r.service,
        Total: r.total,
        Converted: r.converted,
        "Conversion Rate (%)": r.total ? ((r.converted / r.total) * 100).toFixed(1) : "0.0",
      }));
    }
    return (data.monthlyTrend || []).map((r) => ({
      Month: r.month,
      Total: r.total,
      Converted: r.converted,
      Lost: r.lost,
    }));
  };

  const rows = getActiveRows();
  const cols = rows.length ? Object.keys(rows[0]) : [];

  const exportCSV = () => {
    if (!rows.length) return toast.error("No rows to export");
    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report}-lead-report.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("CSV report downloaded");
  };

  return (
    <div className="p-5 space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Lead Analytics & Reports</h1>
          <p className="text-sm text-gray-400">
            Conversion Rate = (Converted / Total) × 100 • CPL = Campaign Spend / Attributed Leads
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
            onClick={exportCSV}
            className="cursor-pointer px-4 py-1.5 rounded-lg border border-emerald-500 text-emerald-400 hover:bg-emerald-500 hover:text-black text-sm font-medium transition"
          >
            Export Report CSV
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "source", label: "Source-Wise" },
          { key: "campaign", label: "Campaign-Wise" },
          { key: "employee", label: "Employee-Wise" },
          { key: "state", label: "State-Wise" },
          { key: "service", label: "Service-Wise" },
          { key: "monthly", label: "Monthly Trend" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setReport(t.key)}
            className={`cursor-pointer px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
              report === t.key ? "bg-emerald-600 text-white" : "bg-[#1f2937] text-gray-300 hover:bg-gray-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader /></div>
      ) : (
        <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#1f2937] text-gray-300">
              <tr>
                {cols.map((c) => <th key={c} className="p-3">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-gray-800 hover:bg-[#1f2937]/60">
                  {cols.map((c) => (
                    <td key={c} className="p-3 text-gray-200 whitespace-nowrap">
                      {r[c]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
