"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import toast from "react-hot-toast";
import Papa from "papaparse";
import { LEAD_FIELDS } from "@/app/lib/leadFields";
import {
  DEFAULT_SOURCES,
  FOLLOW_UP_TYPES,
  formatSourceLabel,
  todayISODate,
} from "@/app/lib/lm/constants";
import { SourceBadge } from "./Badges";
import DateRangeFilter from "./DateRangeFilter";
import DataEditModal from "../DataEditModal";
import Loader from "../Loader";

const getLeadStatusBadgeClass = (value) => {
  const v = String(value || "").trim().toLowerCase();
  if (v === "hot") return "bg-red-500/20 text-red-400 border border-red-500/40";
  if (v === "warm") return "bg-amber-500/20 text-amber-300 border border-amber-500/40";
  if (v === "cold") return "bg-sky-500/20 text-sky-300 border border-sky-500/40";
  if (v === "closed") return "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40";
  return "";
};

function getCellValue(lead, field) {
  if (field.key === "leadSource") return lead.leadSource || lead.source || "";
  if (field.key === "mobileNumber") return lead.mobileNumber || lead.mobile || "";
  if (field.key === "projectType") return lead.projectType || lead.service || "";
  if (field.key === "leadStatus") return lead.leadStatus || lead.status || "";
  if (field.key === "customerRequirementNotes") {
    return lead.customerRequirementNotes || lead.description || "";
  }
  if (field.key === "assignedTo") {
    return lead.assignedEmployeeName || lead.assignedTo || "";
  }
  return lead[field.key] ?? "";
}

export default function LeadsTable({
  fixedSource = "",
  fixedSubSource = "",
  includeAll = false,
  title = "All Leads",
  subtitle = "",
  employeeScope = "",
}) {
  const [leads, setLeads] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [source, setSource] = useState(fixedSource);
  const [leadStatusFilter, setLeadStatusFilter] = useState("all");
  const [range, setRange] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);

  // Selection & modals
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkEmployee, setBulkEmployee] = useState("");
  const [editLead, setEditLead] = useState(null);
  const [followUpModalLead, setFollowUpModalLead] = useState(null);
  const [fuForm, setFuForm] = useState({
    followUpDate: todayISODate(),
    followUpTime: "10:00",
    type: "Phone Call",
    remarks: "",
  });

  useEffect(() => {
    setSource(fixedSource);
  }, [fixedSource]);

  useEffect(() => {
    axios
      .get("/api/employees")
      .then((res) => {
        setEmployees((res.data?.data || []).filter((e) => e.role === "employee"));
      })
      .catch(() => {});
  }, []);

  const fetchLeads = async (targetPage = page) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: "20",
        range,
      });
      if (search.trim()) params.set("search", search.trim());
      if (fixedSource || source) params.set("source", fixedSource || source);
      if (fixedSubSource) params.set("subSource", fixedSubSource);
      if (includeAll) params.set("includeAll", "true");
      if (employeeScope) params.set("employee", employeeScope);
      if (range === "custom" && startDate) params.set("start", startDate);
      if (range === "custom" && endDate) params.set("end", endDate);

      const res = await axios.get(`/api/leads?${params.toString()}`);
      setLeads(res.data?.data || []);
      setPagination(
        res.data?.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 }
      );
      setSelectedIds([]);
    } catch {
      toast.error("Failed to fetch leads");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads(page);
  }, [fixedSource, fixedSubSource, includeAll, source, employeeScope, range, startDate, endDate, page]);

  // Client-side Hot / Warm / Cold / Closed filter
  const visibleLeads = leads.filter((lead) => {
    if (leadStatusFilter === "all") return true;
    const ls = String(lead.leadStatus || lead.status || "").trim().toLowerCase();
    const out = String(lead.finalOutcome || "").trim().toLowerCase();
    if (leadStatusFilter === "closed") {
      return ls === "closed" || out === "won" || out === "lost" || out === "cancelled";
    }
    return ls === leadStatusFilter;
  });

  const toggleSelectAll = () => {
    if (selectedIds.length === visibleLeads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleLeads.map((l) => l.leadId));
    }
  };

  const toggleSelect = (leadId) => {
    setSelectedIds((prev) =>
      prev.includes(leadId) ? prev.filter((id) => id !== leadId) : [...prev, leadId]
    );
  };

  const handleEditSave = async (updated) => {
    try {
      if (updated._origin === "data") {
        const res = await axios.put(`/api/data/${updated._id}`, updated);
        if (res.data?.success) {
          toast.success("Data record updated");
          setEditLead(null);
          fetchLeads(page);
        }
        return;
      }
      if (updated._origin === "bulk") {
        const res = await axios.put("/api/bulk-data", updated);
        if (res.data?.success) {
          toast.success("Bulk record updated");
          setEditLead(null);
          fetchLeads(page);
        }
        return;
      }
      if (updated._origin === "csv") {
        toast("CSV rows are read-only here. Manage them in Upload CSV.");
        setEditLead(null);
        return;
      }
      const labelMap = {
        "RCS - Call": { source: "rcs", subSource: "call" },
        "RCS - Email": { source: "rcs", subSource: "email" },
        "RCS - WhatsApp": { source: "rcs", subSource: "whatsapp" },
        "Website Leads": { source: "website", subSource: "" },
        "Meta Ads Leads": { source: "facebook_ads", subSource: "" },
        "Google Ads Leads": { source: "google_ads", subSource: "" },
        "WhatsApp Leads": { source: "whatsapp", subSource: "" },
        "Manual Leads": { source: "manual", subSource: "" },
        Referral: { source: "referral", subSource: "" },
        Other: { source: "other", subSource: "" },
      };
      const mapped = labelMap[updated.leadSource];
      const payload = {
        ...updated,
        mobile: updated.mobileNumber || updated.mobile,
        source: mapped ? mapped.source : updated.source || updated.leadSource,
        subSource: mapped ? mapped.subSource : updated.subSource || "",
        service: updated.projectType || updated.service,
        performedBy: employeeScope ? "Employee" : "Admin",
      };
      const res = await axios.put(`/api/leads/${updated.leadId}`, payload);
      if (res.data?.success) {
        toast.success("Lead updated");
        setEditLead(null);
        fetchLeads(page);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Update failed");
    }
  };

  const handleDelete = async (lead) => {
    const label = lead.leadId || lead.customerName || "this record";
    if (!confirm(`Delete ${label}?`)) return;
    try {
      const res =
        lead._origin === "data"
          ? await axios.delete(`/api/data/${lead._id}`)
          : lead._origin === "bulk"
          ? await axios.delete(`/api/bulk-data?id=${lead._id}`)
          : await axios.delete(`/api/leads/${lead.leadId}`);
      if (res.data?.success) {
        toast.success(`Deleted ${label}`);
        fetchLeads(page);
      }
    } catch {
      toast.error("Delete failed");
    }
  };

  const handleBulkAssign = async () => {
    if (!selectedIds.length) return toast.error("Select leads first");
    if (!bulkEmployee) return toast.error("Choose an employee");
    try {
      const res = await axios.post("/api/leads/bulk", {
        action: "assign",
        leadIds: selectedIds,
        employeeId: bulkEmployee,
      });
      if (res.data?.success) {
        toast.success(res.data.message);
        setBulkEmployee("");
        fetchLeads(page);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Bulk assign failed");
    }
  };

  const handleFollowUpSubmit = async (e) => {
    e.preventDefault();
    if (!followUpModalLead) return;
    try {
      const res = await axios.post("/api/follow-ups", {
        leadId: followUpModalLead.leadId,
        customerName: followUpModalLead.customerName,
        assignedTo: followUpModalLead.assignedTo || employeeScope || "",
        ...fuForm,
      });
      if (res.data?.success) {
        toast.success("Follow-up scheduled");
        setFollowUpModalLead(null);
        fetchLeads(page);
      }
    } catch {
      toast.error("Failed to schedule follow-up");
    }
  };

  const handleExportCSV = async () => {
    try {
      const params = new URLSearchParams({ page: "1", limit: "500", range });
      if (search.trim()) params.set("search", search.trim());
      if (fixedSource || source) params.set("source", fixedSource || source);
      if (fixedSubSource) params.set("subSource", fixedSubSource);
      if (includeAll) params.set("includeAll", "true");
      if (employeeScope) params.set("employee", employeeScope);

      const res = await axios.get(`/api/leads?${params.toString()}`);
      const rows = (res.data?.data || []).map((lead) =>
        LEAD_FIELDS.reduce((acc, field) => {
          acc[field.label] =
            field.key === "leadSource"
              ? formatSourceLabel(getCellValue(lead, field))
              : getCellValue(lead, field);
          return acc;
        }, {})
      );

      if (!rows.length) return toast.error("No data to export");
      const csv = Papa.unparse(rows);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${fixedSource || "all"}${fixedSubSource ? `-${fixedSubSource}` : ""}-leads.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Exported ${rows.length} leads`);
    } catch {
      toast.error("Export failed");
    }
  };

  return (
    <div className="p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">{title}</h1>
          <p className="text-xs sm:text-sm text-gray-400">
            {subtitle || `Showing ${visibleLeads.length} of ${pagination.total} lead(s)`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DateRangeFilter
            range={range}
            onRangeChange={(r) => {
              setRange(r);
              setPage(1);
            }}
            startDate={startDate}
            endDate={endDate}
            onStartChange={setStartDate}
            onEndChange={setEndDate}
          />
          <button
            onClick={handleExportCSV}
            className="cursor-pointer px-3.5 py-1.5 rounded-lg border border-emerald-500 text-emerald-400 hover:bg-emerald-500 hover:text-black text-xs sm:text-sm font-medium transition"
          >
            Export CSV
          </button>
          <Link
            href="/lead-management/add"
            className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-medium transition"
          >
            + Add Lead
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-3 flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && fetchLeads(1)}
          placeholder="Search Lead ID, name, mobile, city..."
          className="flex-1 min-w-[200px] bg-[#1f2937] text-gray-100 border border-gray-700 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <button
          onClick={() => {
            setPage(1);
            fetchLeads(1);
          }}
          className="cursor-pointer px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium"
        >
          Search
        </button>

        {!fixedSource && (
          <select
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setPage(1);
            }}
            className="bg-[#1f2937] text-gray-200 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs"
          >
            <option value="">All Sources</option>
            <option value="meta_ads">Meta Ads (FB + IG)</option>
            {DEFAULT_SOURCES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.name}
              </option>
            ))}
          </select>
        )}

        <div className="flex items-center gap-1 ml-auto">
          {["all", "hot", "warm", "cold", "closed"].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setLeadStatusFilter(key)}
              className={`cursor-pointer px-2.5 py-1 rounded-md text-xs font-medium capitalize transition ${
                leadStatusFilter === key
                  ? "bg-emerald-600 text-white"
                  : "bg-[#1f2937] text-gray-300 hover:bg-gray-700"
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk Assign */}
      {selectedIds.length > 0 && !employeeScope && (
        <div className="bg-emerald-900/30 border border-emerald-600/50 rounded-xl px-4 py-2 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-emerald-300">
            {selectedIds.length} selected
          </span>
          <select
            value={bulkEmployee}
            onChange={(e) => setBulkEmployee(e.target.value)}
            className="bg-[#1f2937] border border-gray-600 rounded px-2 py-1 text-white"
          >
            <option value="">Assign Employee...</option>
            {employees.map((e) => (
              <option key={e.employeeId} value={e.employeeId}>
                {e.name}
              </option>
            ))}
          </select>
          <button
            onClick={handleBulkAssign}
            className="cursor-pointer px-3 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium"
          >
            Assign Selected
          </button>
        </div>
      )}

      {/* 25-Column Table */}
      {loading ? (
        <div className="flex justify-center py-14">
          <Loader />
        </div>
      ) : visibleLeads.length === 0 ? (
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-10 text-center">
          <p className="text-lg font-semibold text-gray-200 mb-1">
            No leads found
          </p>
          <p className="text-sm text-gray-400">
            Adjust your filters or add a new lead.
          </p>
        </div>
      ) : (
        <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto max-h-[68vh]">
            <table className="w-full text-xs text-left border-collapse min-w-max">
              <thead className="bg-[#1f2937] text-gray-200 sticky top-0 z-10">
                <tr>
                  <th className="p-3 border border-gray-700">
                    <input
                      type="checkbox"
                      checked={
                        visibleLeads.length > 0 &&
                        selectedIds.length === visibleLeads.length
                      }
                      onChange={toggleSelectAll}
                    />
                  </th>
                  {LEAD_FIELDS.map((field) => (
                    <th
                      key={field.key}
                      className="p-3 border border-gray-700 whitespace-nowrap font-semibold"
                    >
                      {field.label}
                    </th>
                  ))}
                  <th className="p-3 border border-gray-700 text-center whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleLeads.map((lead, idx) => (
                  <tr
                    key={`${lead._origin || "lead"}-${lead._id || lead.leadId}-${idx}`}
                    className="hover:bg-[#1f2937]/60 transition"
                  >
                    <td className="p-3 border border-gray-800">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(lead.leadId)}
                        onChange={() => toggleSelect(lead.leadId)}
                      />
                    </td>
                    {LEAD_FIELDS.map((field) => {
                      const val = getCellValue(lead, field);
                      return (
                        <td
                          key={field.key}
                          className={`p-3 border border-gray-800 text-gray-200 ${
                            field.type === "textarea"
                              ? "max-w-[220px] truncate"
                              : "whitespace-nowrap"
                          }`}
                          title={field.type === "textarea" ? String(val) : undefined}
                        >
                          {field.key === "leadId" ? (
                            <Link
                              href={`/lead-management/leads/${lead.leadId}`}
                              className="text-emerald-400 font-semibold hover:underline"
                            >
                              {val || "-"}
                            </Link>
                          ) : field.key === "leadSource" ? (
                            <SourceBadge source={val} />
                          ) : field.key === "leadStatus" &&
                            getLeadStatusBadgeClass(val) ? (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${getLeadStatusBadgeClass(
                                val
                              )}`}
                            >
                              {val}
                            </span>
                          ) : field.key === "quotationAmount" && val ? (
                            `₹${val}`
                          ) : (
                            val || "-"
                          )}
                        </td>
                      );
                    })}
                    <td className="p-3 border border-gray-800 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1">
                        <Link
                          href={`/lead-management/leads/${lead.leadId}`}
                          className="px-2 py-1 rounded bg-gray-700 hover:bg-gray-600 text-white"
                        >
                          View
                        </Link>
                        <button
                          onClick={() =>
                            setEditLead({
                              ...lead,
                              mobileNumber: lead.mobileNumber || lead.mobile || "",
                              leadSource: lead.leadSource || lead.source || "",
                              projectType: lead.projectType || lead.service || "",
                              leadStatus: lead.leadStatus || lead.status || "",
                              customerRequirementNotes:
                                lead.customerRequirementNotes ||
                                lead.description ||
                                "",
                            })
                          }
                          className="cursor-pointer px-2 py-1 rounded bg-blue-600/30 hover:bg-blue-600 text-blue-300 hover:text-white"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setFollowUpModalLead(lead)}
                          className="cursor-pointer px-2 py-1 rounded bg-emerald-600/30 hover:bg-emerald-600 text-emerald-300 hover:text-white"
                        >
                          F/U
                        </button>
                        {!employeeScope && lead._origin !== "csv" && (
                          <button
                            onClick={() => handleDelete(lead)}
                            className="cursor-pointer px-2 py-1 rounded bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white"
                          >
                            Del
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800 text-xs text-gray-400">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="cursor-pointer px-3 py-1 rounded bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-white"
              >
                Prev
              </button>
              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="cursor-pointer px-3 py-1 rounded bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-white"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {editLead && (
        <DataEditModal
          lead={editLead}
          isOpen={Boolean(editLead)}
          onClose={() => setEditLead(null)}
          onSave={handleEditSave}
        />
      )}

      {followUpModalLead && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleFollowUpSubmit}
            className="bg-gray-900 border border-gray-700 rounded-xl p-5 w-full max-w-md space-y-3"
          >
            <h3 className="text-lg font-semibold text-white">
              Schedule Follow-up — {followUpModalLead.leadId}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-400">Date</label>
                <input
                  type="date"
                  required
                  value={fuForm.followUpDate}
                  onChange={(e) =>
                    setFuForm((f) => ({ ...f, followUpDate: e.target.value }))
                  }
                  className="w-full rounded-lg bg-gray-800 border border-gray-700 p-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-gray-400">Time</label>
                <input
                  type="time"
                  value={fuForm.followUpTime}
                  onChange={(e) =>
                    setFuForm((f) => ({ ...f, followUpTime: e.target.value }))
                  }
                  className="w-full rounded-lg bg-gray-800 border border-gray-700 p-2 text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-gray-400">Type</label>
              <select
                value={fuForm.type}
                onChange={(e) =>
                  setFuForm((f) => ({ ...f, type: e.target.value }))
                }
                className="w-full rounded-lg bg-gray-800 border border-gray-700 p-2 text-sm text-white"
              >
                {FOLLOW_UP_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-400">Remarks</label>
              <textarea
                rows={3}
                value={fuForm.remarks}
                onChange={(e) =>
                  setFuForm((f) => ({ ...f, remarks: e.target.value }))
                }
                className="w-full rounded-lg bg-gray-800 border border-gray-700 p-2 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFollowUpModalLead(null)}
                className="cursor-pointer px-4 py-1.5 rounded-lg bg-gray-700 text-sm text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cursor-pointer px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm text-white font-medium"
              >
                Schedule
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
