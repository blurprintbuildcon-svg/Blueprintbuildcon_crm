"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import toast from "react-hot-toast";
import { FOLLOW_UP_TYPES, todayISODate } from "@/app/lib/lm/constants";
import Loader from "@/app/components/Loader";

export default function FollowUpsPage() {
  const [followUps, setFollowUps] = useState([]);
  const [summary, setSummary] = useState({ total: 0, today: 0, overdue: 0, completed: 0 });
  const [employees, setEmployees] = useState([]);
  const [filter, setFilter] = useState("all");
  const [employee, setEmployee] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    leadId: "",
    customerName: "",
    assignedTo: "",
    followUpDate: todayISODate(),
    followUpTime: "11:00",
    type: "Phone Call",
    remarks: "",
  });

  const load = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ filter });
      if (employee) params.set("employee", employee);
      const [fuRes, empRes] = await Promise.all([
        axios.get(`/api/follow-ups?${params.toString()}`),
        axios.get("/api/employees"),
      ]);
      setFollowUps(fuRes.data?.data || []);
      setSummary(fuRes.data?.summary || { total: 0, today: 0, overdue: 0, completed: 0 });
      setEmployees((empRes.data?.data || []).filter((e) => e.role === "employee"));
    } catch {
      toast.error("Failed to load follow-ups");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filter, employee]);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("/api/follow-ups", form);
      if (res.data?.success) {
        toast.success("Follow-up scheduled");
        setShowAdd(false);
        setForm({
          leadId: "",
          customerName: "",
          assignedTo: "",
          followUpDate: todayISODate(),
          followUpTime: "11:00",
          type: "Phone Call",
          remarks: "",
        });
        load();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to add follow-up");
    }
  };

  const markStatus = async (_id, status) => {
    await axios.put("/api/follow-ups", { _id, status });
    toast.success(`Marked ${status}`);
    load();
  };

  const reschedule = async (_id) => {
    const newDate = prompt("Enter new follow-up date (YYYY-MM-DD):", todayISODate());
    if (!newDate) return;
    await axios.put("/api/follow-ups", {
      _id,
      followUpDate: newDate,
      status: "Rescheduled",
    });
    toast.success("Rescheduled");
    load();
  };

  return (
    <div className="p-5 space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Follow-up Management</h1>
          <p className="text-sm text-gray-400">Reminders, overdue calls, scheduling & employee tracking</p>
        </div>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="cursor-pointer px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white"
        >
          + Add Follow-up
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Follow-ups", val: summary.total, cls: "text-white" },
          { label: "Today's Pending", val: summary.today, cls: "text-amber-400" },
          { label: "Overdue", val: summary.overdue, cls: "text-red-400" },
          { label: "Completed", val: summary.completed, cls: "text-emerald-400" },
        ].map((c) => (
          <div key={c.label} className="bg-[#111827] border border-gray-800 rounded-xl p-4">
            <p className="text-xs text-gray-400">{c.label}</p>
            <p className={`text-2xl font-bold ${c.cls}`}>{c.val}</p>
          </div>
        ))}
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="bg-[#111827] border border-emerald-700/50 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <input required placeholder="Lead ID (e.g. LD-1001)" value={form.leadId} onChange={(e) => setForm((f) => ({ ...f, leadId: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          <input type="date" required value={form.followUpDate} onChange={(e) => setForm((f) => ({ ...f, followUpDate: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          <input type="time" value={form.followUpTime} onChange={(e) => setForm((f) => ({ ...f, followUpTime: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
            {FOLLOW_UP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={form.assignedTo} onChange={(e) => setForm((f) => ({ ...f, assignedTo: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
            <option value="">Auto from Lead</option>
            {employees.map((e) => <option key={e.employeeId} value={e.employeeId}>{e.name}</option>)}
          </select>
          <input placeholder="Remarks..." value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} className="md:col-span-2 bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          <button type="submit" className="cursor-pointer rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white">
            Save Follow-up
          </button>
        </form>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: "all", label: "All" },
            { key: "today", label: "Today" },
            { key: "overdue", label: "Overdue" },
            { key: "upcoming", label: "Upcoming" },
            { key: "completed", label: "Completed" },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setFilter(t.key)}
              className={`cursor-pointer px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
                filter === t.key ? "bg-emerald-600 text-white" : "bg-[#1f2937] text-gray-300 hover:bg-gray-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <select
          value={employee}
          onChange={(e) => setEmployee(e.target.value)}
          className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-white"
        >
          <option value="">All Employees</option>
          {employees.map((e) => <option key={e.employeeId} value={e.employeeId}>{e.name}</option>)}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-12"><Loader /></div>
      ) : (
        <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left min-w-max">
            <thead className="bg-[#1f2937] text-gray-300">
              <tr>
                <th className="p-3">Lead ID</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Employee</th>
                <th className="p-3">Date & Time</th>
                <th className="p-3">Type</th>
                <th className="p-3">Remarks</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {followUps.map((f) => (
                <tr key={f._id} className="border-t border-gray-800 hover:bg-[#1f2937]/60">
                  <td className="p-3 font-semibold text-emerald-400">
                    <Link href={`/lead-management/leads/${f.leadId}`} className="hover:underline">
                      {f.leadId}
                    </Link>
                  </td>
                  <td className="p-3 text-white">{f.customerName || "-"}</td>
                  <td className="p-3 text-gray-300">{f.assignedEmployeeName || f.assignedTo || "-"}</td>
                  <td className="p-3 text-amber-300">{f.followUpDate} {f.followUpTime}</td>
                  <td className="p-3 text-gray-300">{f.type}</td>
                  <td className="p-3 text-gray-400 max-w-xs truncate">{f.remarks || "-"}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      f.status === "Completed"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : f.status === "Missed"
                        ? "bg-red-500/20 text-red-400"
                        : "bg-amber-500/20 text-amber-300"
                    }`}>
                      {f.status}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex justify-center gap-1.5">
                      {f.status !== "Completed" && (
                        <button
                          onClick={() => markStatus(f._id, "Completed")}
                          className="cursor-pointer px-2 py-1 rounded bg-emerald-600/30 hover:bg-emerald-600 text-emerald-300 hover:text-white"
                        >
                          Complete
                        </button>
                      )}
                      <button
                        onClick={() => reschedule(f._id)}
                        className="cursor-pointer px-2 py-1 rounded bg-blue-600/30 hover:bg-blue-600 text-blue-300 hover:text-white"
                      >
                        Reschedule
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
