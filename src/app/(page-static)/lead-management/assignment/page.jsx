"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { SourceBadge, StatusBadge } from "@/app/components/lm/Badges";
import Loader from "@/app/components/Loader";

export default function LeadAssignmentPage() {
  const [employees, setEmployees] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [targetEmployee, setTargetEmployee] = useState("");
  const [strategy, setStrategy] = useState("round_robin");
  const [remarks, setRemarks] = useState("");
  const [showUnassignedOnly, setShowUnassignedOnly] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const [eRes, lRes] = await Promise.all([
        axios.get("/api/employees"),
        axios.get(`/api/leads?limit=200${showUnassignedOnly ? "&employee=unassigned" : ""}`),
      ]);
      setEmployees((eRes.data?.data || []).filter((e) => e.role === "employee"));
      setLeads(lRes.data?.data || []);
      setSelectedIds([]);
    } catch {
      toast.error("Failed to load assignment data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [showUnassignedOnly]);

  const toggle = (id) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const assignManual = async () => {
    if (!selectedIds.length) return toast.error("Select at least one lead");
    if (!targetEmployee) return toast.error("Select an employee");
    const res = await axios.post("/api/leads/bulk", {
      action: "assign",
      leadIds: selectedIds,
      employeeId: targetEmployee,
      remarks,
    });
    if (res.data?.success) {
      toast.success(res.data.message);
      setRemarks("");
      load();
    }
  };

  const assignAuto = async () => {
    if (!selectedIds.length) return toast.error("Select at least one lead");
    const res = await axios.post("/api/leads/bulk", {
      action: "auto_assign",
      leadIds: selectedIds,
      strategy,
      remarks,
    });
    if (res.data?.success) {
      toast.success(res.data.message);
      setRemarks("");
      load();
    }
  };

  return (
    <div className="p-5 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Lead Assignment Management</h1>
        <p className="text-sm text-gray-400">
          Manual routing, automatic Round-Robin / State / Service assignment, and employee workload tracking
        </p>
      </div>

      {/* Employee Workload Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {employees.map((emp) => (
          <div key={emp.employeeId} className="bg-[#111827] border border-gray-800 rounded-xl p-4 space-y-1.5">
            <div className="flex justify-between items-start">
              <div>
                <p className="font-semibold text-white text-sm">{emp.name}</p>
                <p className="text-[11px] text-gray-400">{emp.department}</p>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                {emp.employeeId}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 text-xs pt-2 border-t border-gray-800">
              <span className="text-gray-400">Assigned: <b className="text-white">{emp.totalAssigned}</b></span>
              <span className="text-gray-400">New: <b className="text-blue-300">{emp.newLeads}</b></span>
              <span className="text-gray-400">Contacted: <b className="text-cyan-300">{emp.contactedLeads}</b></span>
              <span className="text-gray-400">Interested: <b className="text-amber-300">{emp.interestedLeads}</b></span>
              <span className="text-gray-400">Converted: <b className="text-emerald-400">{emp.convertedLeads}</b></span>
              <span className="text-gray-400">Pending F/U: <b className="text-orange-300">{emp.pendingFollowUps}</b></span>
            </div>
          </div>
        ))}
      </div>

      {/* Assignment Controls */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-4 flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold text-emerald-400">
          {selectedIds.length} lead(s) selected
        </span>

        <input
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Assignment remarks..."
          className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-white"
        />

        <div className="flex items-center gap-1.5">
          <select
            value={targetEmployee}
            onChange={(e) => setTargetEmployee(e.target.value)}
            className="bg-[#1f2937] border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
          >
            <option value="">Select Employee...</option>
            {employees.map((e) => (
              <option key={e.employeeId} value={e.employeeId}>{e.name}</option>
            ))}
          </select>
          <button
            onClick={assignManual}
            className="cursor-pointer px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
          >
            Manual Assign
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={strategy}
            onChange={(e) => setStrategy(e.target.value)}
            className="bg-[#1f2937] border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
          >
            <option value="round_robin">Round-Robin</option>
            <option value="state_wise">State-Wise</option>
            <option value="service_wise">Service-Wise</option>
            <option value="availability">Availability-Based</option>
          </select>
          <button
            onClick={assignAuto}
            className="cursor-pointer px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
          >
            Auto Assign
          </button>
        </div>

        <label className="ml-auto flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showUnassignedOnly}
            onChange={(e) => setShowUnassignedOnly(e.target.checked)}
          />
          Unassigned only
        </label>
      </div>

      {/* Leads Selection Table */}
      {loading ? (
        <div className="flex justify-center py-12"><Loader /></div>
      ) : (
        <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-x-auto max-h-[58vh]">
          <table className="w-full text-xs text-left min-w-max">
            <thead className="bg-[#1f2937] text-gray-300 sticky top-0">
              <tr>
                <th className="p-3">
                  <input
                    type="checkbox"
                    checked={leads.length > 0 && selectedIds.length === leads.length}
                    onChange={() =>
                      setSelectedIds(selectedIds.length === leads.length ? [] : leads.map((l) => l.leadId))
                    }
                  />
                </th>
                <th className="p-3">Lead ID</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Source</th>
                <th className="p-3">State</th>
                <th className="p-3">Service</th>
                <th className="p-3">Status</th>
                <th className="p-3">Current Owner</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.leadId} className="border-t border-gray-800 hover:bg-[#1f2937]/60">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(l.leadId)}
                      onChange={() => toggle(l.leadId)}
                    />
                  </td>
                  <td className="p-3 text-emerald-400 font-semibold">{l.leadId}</td>
                  <td className="p-3 text-white">{l.customerName}</td>
                  <td className="p-3"><SourceBadge source={l.source} /></td>
                  <td className="p-3 text-gray-300">{l.state || "-"}</td>
                  <td className="p-3 text-gray-300">{l.service}</td>
                  <td className="p-3"><StatusBadge status={l.status} /></td>
                  <td className="p-3 text-gray-200">{l.assignedEmployeeName || <span className="text-amber-400">Unassigned</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
