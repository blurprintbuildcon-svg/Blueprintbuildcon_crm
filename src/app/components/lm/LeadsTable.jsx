"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import toast from "react-hot-toast";
import Papa from "papaparse";
import {
  DEFAULT_SOURCES,
  FOLLOW_UP_TYPES,
  INDIAN_STATES,
  LEAD_PRIORITIES,
  LEAD_STAGES,
  SERVICES_LIST,
  formatDateShort,
  formatSourceLabel,
  todayISODate,
} from "@/app/lib/lm/constants";
import { PriorityBadge, SourceBadge, StatusBadge } from "./Badges";
import DateRangeFilter from "./DateRangeFilter";
import Loader from "../Loader";

export default function LeadsTable({
  fixedSource = "",
  fixedSubSource = "",
  title = "All Leads",
  subtitle = "",
  showSourceColumn = true,
  employeeScope = "",
}) {
  const [leads, setLeads] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [source, setSource] = useState(fixedSource);
  const [campaign, setCampaign] = useState("");
  const [employee, setEmployee] = useState(employeeScope);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [state, setState] = useState("");
  const [service, setService] = useState("");
  const [range, setRange] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);

  // Bulk selection & modals
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkEmployee, setBulkEmployee] = useState("");
  const [bulkStatus, setBulkStatus] = useState("");
  const [assignModalLead, setAssignModalLead] = useState(null);
  const [followUpModalLead, setFollowUpModalLead] = useState(null);
  const [noteModalLead, setNoteModalLead] = useState(null);
  const [noteText, setNoteText] = useState("");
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
    setEmployee(employeeScope);
  }, [employeeScope]);

  useEffect(() => {
    Promise.all([axios.get("/api/employees"), axios.get("/api/campaigns")])
      .then(([eRes, cRes]) => {
        setEmployees((eRes.data?.data || []).filter((e) => e.role === "employee"));
        setCampaigns(cRes.data?.data || []);
      })
      .catch(() => {});
  }, []);

  const fetchLeads = async (targetPage = page) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: "20",
        sortBy,
        sortOrder,
        range,
      });
      if (search.trim()) params.set("search", search.trim());
      if (fixedSource || source) params.set("source", fixedSource || source);
      if (fixedSubSource) params.set("subSource", fixedSubSource);
      if (campaign) params.set("campaign", campaign);
      if (employeeScope || employee) params.set("employee", employeeScope || employee);
      if (status) params.set("status", status);
      if (priority) params.set("priority", priority);
      if (state) params.set("state", state);
      if (service) params.set("service", service);
      if (range === "custom" && startDate) params.set("start", startDate);
      if (range === "custom" && endDate) params.set("end", endDate);

      const res = await axios.get(`/api/leads?${params.toString()}`);
      setLeads(res.data?.data || []);
      setPagination(res.data?.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 });
      setSelectedIds([]);
    } catch (err) {
      toast.error("Failed to fetch leads");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads(page);
  }, [fixedSource, fixedSubSource, source, campaign, employeeScope, employee, status, priority, state, service, range, startDate, endDate, sortBy, sortOrder, page]);

  const toggleSelectAll = () => {
    if (selectedIds.length === leads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(leads.map((l) => l.leadId));
    }
  };

  const toggleSelect = (leadId) => {
    setSelectedIds((prev) =>
      prev.includes(leadId) ? prev.filter((id) => id !== leadId) : [...prev, leadId]
    );
  };

  const handleSort = (col) => {
    if (sortBy === col) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortOrder("desc");
    }
  };

  const handleStatusChange = async (leadId, newStatus) => {
    try {
      const res = await axios.put(`/api/leads/${leadId}`, {
        status: newStatus,
        performedBy: employeeScope ? "Employee" : "Admin",
      });
      if (res.data?.success) {
        toast.success(`Status updated to ${newStatus}`);
        fetchLeads(page);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update status");
    }
  };

  const handleAssignSubmit = async (employeeId, remarks = "") => {
    if (!assignModalLead || !employeeId) return;
    try {
      const res = await axios.put(`/api/leads/${assignModalLead.leadId}`, {
        assignedTo: employeeId,
        assignmentRemarks: remarks,
        performedBy: "Admin",
      });
      if (res.data?.success) {
        toast.success(res.data.message || "Lead assigned");
        setAssignModalLead(null);
        fetchLeads(page);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Assignment failed");
    }
  };

  const handleNoteSubmit = async (e) => {
    e.preventDefault();
    if (!noteModalLead || !noteText.trim()) return;
    try {
      const res = await axios.put(`/api/leads/${noteModalLead.leadId}`, {
        note: noteText.trim(),
        performedBy: employeeScope ? "Employee" : "Admin",
      });
      if (res.data?.success) {
        toast.success("Note added");
        setNoteModalLead(null);
        setNoteText("");
      }
    } catch {
      toast.error("Failed to save note");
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
        performedBy: employeeScope ? "Employee" : "Admin",
      });
      if (res.data?.success) {
        toast.success("Follow-up scheduled");
        setFollowUpModalLead(null);
        setFuForm({
          followUpDate: todayISODate(),
          followUpTime: "10:00",
          type: "Phone Call",
          remarks: "",
        });
        fetchLeads(page);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to schedule follow-up");
    }
  };

  const handleDelete = async (leadId) => {
    if (!confirm(`Delete lead ${leadId}?`)) return;
    try {
      const res = await axios.delete(`/api/leads/${leadId}`);
      if (res.data?.success) {
        toast.success(`Deleted ${leadId}`);
        fetchLeads(page);
      }
    } catch {
      toast.error("Delete failed");
    }
  };

  const handleBulkAction = async (action) => {
    if (!selectedIds.length) return toast.error("Select leads first");
    try {
      const payload = { action, leadIds: selectedIds };
      if (action === "assign") {
        if (!bulkEmployee) return toast.error("Choose an employee");
        payload.employeeId = bulkEmployee;
      } else if (action === "status") {
        if (!bulkStatus) return toast.error("Choose a status");
        payload.status = bulkStatus;
      }
      const res = await axios.post("/api/leads/bulk", payload);
      if (res.data?.success) {
        toast.success(res.data.message);
        setBulkEmployee("");
        setBulkStatus("");
        fetchLeads(page);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Bulk action failed");
    }
  };

  const handleExportCSV = async () => {
    try {
      const params = new URLSearchParams({ page: "1", limit: "500", range });
      if (search.trim()) params.set("search", search.trim());
      if (fixedSource || source) params.set("source", fixedSource || source);
      if (fixedSubSource) params.set("subSource", fixedSubSource);
      if (campaign) params.set("campaign", campaign);
      if (employeeScope || employee) params.set("employee", employeeScope || employee);
      if (status) params.set("status", status);
      if (priority) params.set("priority", priority);
      if (state) params.set("state", state);
      if (service) params.set("service", service);

      const res = await axios.get(`/api/leads?${params.toString()}`);
      const rows = (res.data?.data || []).map((l) => ({
        "Lead ID": l.leadId,
        "Customer Name": l.customerName,
        Mobile: l.mobile,
        Email: l.email,
        "Lead Source": formatSourceLabel(l.source),
        "First Source": formatSourceLabel(l.firstSource),
        "Latest Source": formatSourceLabel(l.latestSource),
        Campaign: l.campaignName,
        Service: l.service,
        State: l.state,
        City: l.city,
        "Assigned Employee": l.assignedEmployeeName || "Unassigned",
        Priority: l.priority,
        Status: l.status,
        "Created Date": formatDateShort(l.createdAt),
        "Follow-up Date": l.nextFollowUpDate || "",
      }));

      if (!rows.length) return toast.error("No data to export");
      const csv = Papa.unparse(rows);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${fixedSource || "all"}-leads-report.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Exported ${rows.length} leads to CSV`);
    } catch {
      toast.error("Export failed");
    }
  };

  return (
    <div className="p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">{title}</h1>
          <p className="text-sm text-gray-400">
            {subtitle || `Showing ${pagination.total} lead(s) from centralized database`}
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
            className="cursor-pointer px-3.5 py-1.5 rounded-lg border border-emerald-500 text-emerald-400 hover:bg-emerald-500 hover:text-black text-sm font-medium transition"
          >
            Export CSV
          </button>
          <Link
            href="/lead-management/add"
            className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition"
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
          placeholder="Search ID, name, phone, email, campaign..."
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
            onChange={(e) => { setSource(e.target.value); setPage(1); }}
            className="bg-[#1f2937] text-gray-200 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs"
          >
            <option value="">All Sources</option>
            <option value="meta_ads">Meta Ads (FB + IG)</option>
            {DEFAULT_SOURCES.map((s) => (
              <option key={s.key} value={s.key}>{s.name}</option>
            ))}
          </select>
        )}

        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="bg-[#1f2937] text-gray-200 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs"
        >
          <option value="">All Statuses</option>
          {LEAD_STAGES.map((s) => (
            <option key={s.key} value={s.key}>{s.label}</option>
          ))}
        </select>

        <select
          value={priority}
          onChange={(e) => { setPriority(e.target.value); setPage(1); }}
          className="bg-[#1f2937] text-gray-200 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs"
        >
          <option value="">All Priorities</option>
          {LEAD_PRIORITIES.map((p) => (
            <option key={p.key} value={p.key}>{p.label}</option>
          ))}
        </select>

        {!employeeScope && (
          <select
            value={employee}
            onChange={(e) => { setEmployee(e.target.value); setPage(1); }}
            className="bg-[#1f2937] text-gray-200 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs"
          >
            <option value="">All Employees</option>
            <option value="unassigned">Unassigned</option>
            {employees.map((e) => (
              <option key={e.employeeId} value={e.employeeId}>{e.name}</option>
            ))}
          </select>
        )}

        <select
          value={campaign}
          onChange={(e) => { setCampaign(e.target.value); setPage(1); }}
          className="bg-[#1f2937] text-gray-200 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs"
        >
          <option value="">All Campaigns</option>
          {campaigns.map((c) => (
            <option key={c.campaignId} value={c.campaignId}>{c.campaignName}</option>
          ))}
        </select>

        <select
          value={state}
          onChange={(e) => { setState(e.target.value); setPage(1); }}
          className="bg-[#1f2937] text-gray-200 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs"
        >
          <option value="">All States</option>
          {INDIAN_STATES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>

        <select
          value={service}
          onChange={(e) => { setService(e.target.value); setPage(1); }}
          className="bg-[#1f2937] text-gray-200 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs"
        >
          <option value="">All Services</option>
          {SERVICES_LIST.map((sv) => (
            <option key={sv} value={sv}>{sv}</option>
          ))}
        </select>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && !employeeScope && (
        <div className="bg-emerald-900/30 border border-emerald-600/50 rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-3 text-sm">
          <span className="font-semibold text-emerald-300">
            {selectedIds.length} selected
          </span>
          <div className="flex items-center gap-1.5">
            <select
              value={bulkEmployee}
              onChange={(e) => setBulkEmployee(e.target.value)}
              className="bg-[#1f2937] border border-gray-600 rounded px-2 py-1 text-xs text-white"
            >
              <option value="">Assign Employee...</option>
              {employees.map((e) => (
                <option key={e.employeeId} value={e.employeeId}>{e.name}</option>
              ))}
            </select>
            <button
              onClick={() => handleBulkAction("assign")}
              className="cursor-pointer px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
            >
              Assign
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="bg-[#1f2937] border border-gray-600 rounded px-2 py-1 text-xs text-white"
            >
              <option value="">Update Status...</option>
              {LEAD_STAGES.map((s) => (
                <option key={s.key} value={s.key}>{s.label}</option>
              ))}
            </select>
            <button
              onClick={() => handleBulkAction("status")}
              className="cursor-pointer px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white"
            >
              Apply
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-14">
          <Loader />
        </div>
      ) : leads.length === 0 ? (
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-10 text-center">
          <p className="text-lg font-semibold text-gray-200 mb-1">No leads found</p>
          <p className="text-sm text-gray-400">
            Adjust your filters or add a new lead.
          </p>
        </div>
      ) : (
        <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto max-h-[68vh]">
            <table className="w-full text-xs text-left border-collapse min-w-max">
              <thead className="bg-[#1f2937] text-gray-300 sticky top-0 z-10">
                <tr>
                  <th className="p-3 border-b border-gray-700">
                    <input
                      type="checkbox"
                      checked={leads.length > 0 && selectedIds.length === leads.length}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th className="p-3 border-b border-gray-700 cursor-pointer" onClick={() => handleSort("leadId")}>Lead ID</th>
                  <th className="p-3 border-b border-gray-700 cursor-pointer" onClick={() => handleSort("customerName")}>Customer</th>
                  <th className="p-3 border-b border-gray-700">Mobile</th>
                  <th className="p-3 border-b border-gray-700">Email</th>
                  {showSourceColumn && <th className="p-3 border-b border-gray-700">Source</th>}
                  <th className="p-3 border-b border-gray-700">Campaign</th>
                  <th className="p-3 border-b border-gray-700">Service</th>
                  <th className="p-3 border-b border-gray-700">Location</th>
                  <th className="p-3 border-b border-gray-700">Assigned To</th>
                  <th className="p-3 border-b border-gray-700">Priority</th>
                  <th className="p-3 border-b border-gray-700">Status</th>
                  <th className="p-3 border-b border-gray-700 cursor-pointer" onClick={() => handleSort("createdAt")}>Created</th>
                  <th className="p-3 border-b border-gray-700">Follow-up</th>
                  <th className="p-3 border-b border-gray-700 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr
                    key={lead.leadId}
                    className="border-b border-gray-800 hover:bg-[#1f2937]/60 transition"
                  >
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(lead.leadId)}
                        onChange={() => toggleSelect(lead.leadId)}
                      />
                    </td>
                    <td className="p-3 font-semibold text-emerald-400 whitespace-nowrap">
                      <Link href={`/lead-management/leads/${lead.leadId}`} className="hover:underline">
                        {lead.leadId}
                      </Link>
                    </td>
                    <td className="p-3 text-white font-medium whitespace-nowrap">
                      <Link href={`/lead-management/leads/${lead.leadId}`} className="hover:text-emerald-300">
                        {lead.customerName}
                      </Link>
                    </td>
                    <td className="p-3 text-gray-300 whitespace-nowrap">{lead.mobile}</td>
                    <td className="p-3 text-gray-400 max-w-[160px] truncate">{lead.email || "-"}</td>
                    {showSourceColumn && (
                      <td className="p-3"><SourceBadge source={lead.source} /></td>
                    )}
                    <td className="p-3 text-gray-300 whitespace-nowrap">{lead.campaignName || "-"}</td>
                    <td className="p-3 text-gray-300 whitespace-nowrap">{lead.service}</td>
                    <td className="p-3 text-gray-300 whitespace-nowrap">
                      {[lead.city, lead.state].filter(Boolean).join(", ") || "-"}
                    </td>
                    <td className="p-3 text-gray-200 whitespace-nowrap">
                      {lead.assignedEmployeeName || <span className="text-gray-500">Unassigned</span>}
                    </td>
                    <td className="p-3"><PriorityBadge priority={lead.priority} /></td>
                    <td className="p-3">
                      <select
                        value={lead.status}
                        onChange={(e) => handleStatusChange(lead.leadId, e.target.value)}
                        className="bg-[#1f2937] text-gray-100 border border-gray-600 rounded px-1.5 py-1 text-xs"
                      >
                        {LEAD_STAGES.map((s) => (
                          <option key={s.key} value={s.key}>{s.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3 text-gray-400 whitespace-nowrap">{formatDateShort(lead.createdAt)}</td>
                    <td className="p-3 text-amber-300 whitespace-nowrap">{lead.nextFollowUpDate || "-"}</td>
                    <td className="p-3 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1">
                        <Link
                          href={`/lead-management/leads/${lead.leadId}`}
                          className="px-2 py-1 rounded bg-gray-700 hover:bg-gray-600 text-white"
                          title="View Details"
                        >
                          View
                        </Link>
                        {!employeeScope && (
                          <button
                            onClick={() => setAssignModalLead(lead)}
                            className="cursor-pointer px-2 py-1 rounded bg-blue-600/30 hover:bg-blue-600 text-blue-300 hover:text-white"
                          >
                            Assign
                          </button>
                        )}
                        <button
                          onClick={() => setNoteModalLead(lead)}
                          className="cursor-pointer px-2 py-1 rounded bg-amber-600/30 hover:bg-amber-600 text-amber-300 hover:text-white"
                        >
                          Note
                        </button>
                        <button
                          onClick={() => setFollowUpModalLead(lead)}
                          className="cursor-pointer px-2 py-1 rounded bg-emerald-600/30 hover:bg-emerald-600 text-emerald-300 hover:text-white"
                        >
                          F/U
                        </button>
                        {!employeeScope && (
                          <button
                            onClick={() => handleDelete(lead.leadId)}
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

          {/* Pagination */}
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

      {/* Assign Modal */}
      {assignModalLead && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-5 w-full max-w-md space-y-4">
            <h3 className="text-lg font-semibold text-white">
              Assign {assignModalLead.leadId} ({assignModalLead.customerName})
            </h3>
            <div className="space-y-2">
              {employees.map((emp) => (
                <button
                  key={emp.employeeId}
                  onClick={() => handleAssignSubmit(emp.employeeId, "Assigned from Leads table")}
                  className="cursor-pointer w-full flex justify-between items-center px-3 py-2 rounded-lg bg-gray-800 hover:bg-emerald-700/40 border border-gray-700 text-left text-sm"
                >
                  <div>
                    <p className="text-white font-medium">{emp.name}</p>
                    <p className="text-xs text-gray-400">{emp.department}</p>
                  </div>
                  <span className="text-xs text-emerald-300">
                    {emp.totalAssigned || 0} leads
                  </span>
                </button>
              ))}
            </div>
            <button
              onClick={() => setAssignModalLead(null)}
              className="cursor-pointer w-full py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-sm text-white"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Note Modal */}
      {noteModalLead && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleNoteSubmit}
            className="bg-gray-900 border border-gray-700 rounded-xl p-5 w-full max-w-md space-y-3"
          >
            <h3 className="text-lg font-semibold text-white">
              Add Note — {noteModalLead.leadId}
            </h3>
            <textarea
              rows={4}
              required
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Write internal call/meeting notes..."
              className="w-full rounded-lg bg-gray-800 border border-gray-700 p-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoteModalLead(null)}
                className="cursor-pointer px-4 py-1.5 rounded-lg bg-gray-700 text-sm text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cursor-pointer px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm text-white font-medium"
              >
                Save Note
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Follow-up Modal */}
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
                  onChange={(e) => setFuForm((f) => ({ ...f, followUpDate: e.target.value }))}
                  className="w-full rounded-lg bg-gray-800 border border-gray-700 p-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-gray-400">Time</label>
                <input
                  type="time"
                  value={fuForm.followUpTime}
                  onChange={(e) => setFuForm((f) => ({ ...f, followUpTime: e.target.value }))}
                  className="w-full rounded-lg bg-gray-800 border border-gray-700 p-2 text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-gray-400">Type</label>
              <select
                value={fuForm.type}
                onChange={(e) => setFuForm((f) => ({ ...f, type: e.target.value }))}
                className="w-full rounded-lg bg-gray-800 border border-gray-700 p-2 text-sm text-white"
              >
                {FOLLOW_UP_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-400">Remarks</label>
              <textarea
                rows={3}
                value={fuForm.remarks}
                onChange={(e) => setFuForm((f) => ({ ...f, remarks: e.target.value }))}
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
