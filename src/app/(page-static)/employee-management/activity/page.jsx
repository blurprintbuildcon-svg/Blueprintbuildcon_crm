"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import { formatDuration } from "@/app/lib/parseUserAgent";
import Loader from "@/app/components/Loader";

export default function EmployeeActivityPage() {
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState({});
  const [employees, setEmployees] = useState([]);
  const [employeeId, setEmployeeId] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get("/api/employees").then((res) => setEmployees(res.data?.data || [])).catch(() => {});
  }, []);

  const load = async (targetPage = page) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page: String(targetPage), limit: "25" });
      if (employeeId) params.set("employeeId", employeeId);
      if (status) params.set("status", status);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const res = await axios.get(`/api/employees/activity?${params.toString()}`);
      setLogs(res.data?.data || []);
      setSummary(res.data?.summary || {});
      setPagination(res.data?.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to load activity");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page);
  }, [employeeId, status, from, to, page]);

  const exportFile = (format) => {
    const params = new URLSearchParams({ format });
    if (employeeId) params.set("employeeId", employeeId);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    window.open(`/api/employees/activity/export?${params.toString()}`, "_blank");
  };

  return (
    <section className="min-h-screen bg-[#0d0d0d] text-gray-100 p-6 space-y-5">
      <Toaster position="top-right" />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <Link href="/employee-management" className="text-xs text-gray-400 hover:text-emerald-400">
            ← Back to Employees
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Employee Activity Monitor
          </h1>
          <p className="text-sm text-gray-400">
            Login/logout timestamps, session duration, IP address, browser & device logs
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => exportFile("csv")}
            className="cursor-pointer px-4 py-2 rounded-xl border border-emerald-500 text-emerald-300 hover:bg-emerald-500 hover:text-black text-sm font-medium transition"
          >
            Export CSV
          </button>
          <button
            onClick={() => exportFile("xlsx")}
            className="cursor-pointer px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition"
          >
            Export Excel
          </button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Total Employees", value: summary.totalEmployees ?? 0, cls: "text-white" },
          { label: "Active Employees", value: summary.activeEmployees ?? 0, cls: "text-emerald-400" },
          { label: "Inactive Employees", value: summary.inactiveEmployees ?? 0, cls: "text-red-400" },
          { label: "Currently Logged In", value: summary.currentlyLoggedIn ?? 0, cls: "text-sky-400" },
          { label: "Logged Out", value: summary.loggedOutCount ?? 0, cls: "text-gray-300" },
          { label: "Today's Logins", value: summary.todayLoginCount ?? 0, cls: "text-amber-300" },
        ].map((c) => (
          <div key={c.label} className="bg-[#111827] border border-gray-800 rounded-xl p-4">
            <p className="text-xs text-gray-400">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.cls}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-3 flex flex-wrap items-center gap-2">
        <select
          value={employeeId}
          onChange={(e) => { setEmployeeId(e.target.value); setPage(1); }}
          className="bg-[#0b1220] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
        >
          <option value="">All Employees</option>
          {employees.map((e) => (
            <option key={e.employeeId} value={e.employeeId}>
              {e.name} ({e.employeeId})
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="bg-[#0b1220] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
        >
          <option value="">All Statuses</option>
          <option value="Active">Active Session</option>
          <option value="Logged Out">Logged Out</option>
          <option value="Expired">Expired</option>
          <option value="Revoked">Revoked</option>
          <option value="Failed">Failed Login</option>
        </select>

        <input
          type="date"
          value={from}
          onChange={(e) => { setFrom(e.target.value); setPage(1); }}
          className="bg-[#0b1220] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white [color-scheme:dark]"
        />
        <span className="text-xs text-gray-500">to</span>
        <input
          type="date"
          value={to}
          onChange={(e) => { setTo(e.target.value); setPage(1); }}
          className="bg-[#0b1220] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white [color-scheme:dark]"
        />
        <button
          onClick={() => load(page)}
          className="cursor-pointer ml-auto px-3 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-gray-200"
        >
          ↻ Refresh
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-14"><Loader /></div>
      ) : logs.length === 0 ? (
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-10 text-center text-gray-400 text-sm">
          No login activity logs found.
        </div>
      ) : (
        <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left min-w-max">
              <thead className="bg-[#1f2937] text-gray-300">
                <tr>
                  <th className="p-3">Employee Name</th>
                  <th className="p-3">Employee ID</th>
                  <th className="p-3">Login Date</th>
                  <th className="p-3">Login Time</th>
                  <th className="p-3">Logout Time</th>
                  <th className="p-3">Session Duration</th>
                  <th className="p-3">IP Address</th>
                  <th className="p-3">Browser / OS</th>
                  <th className="p-3">Device</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l._id} className="border-t border-gray-800 hover:bg-[#1f2937]/60">
                    <td className="p-3 text-white font-medium">{l.employeeName}</td>
                    <td className="p-3 font-mono text-emerald-400">{l.employeeId}</td>
                    <td className="p-3 text-gray-300">{l.loginDate}</td>
                    <td className="p-3 text-gray-300">{l.loginTime}</td>
                    <td className="p-3 text-gray-300">{l.logoutTime || "-"}</td>
                    <td className="p-3 text-amber-300">{formatDuration(l.sessionDuration)}</td>
                    <td className="p-3 font-mono text-gray-400">{l.ipAddress}</td>
                    <td className="p-3 text-gray-300">{l.browser} / {l.operatingSystem}</td>
                    <td className="p-3 text-gray-300">{l.device}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-medium ${
                          l.sessionStatus === "Active"
                            ? "bg-sky-500/20 text-sky-300"
                            : l.sessionStatus === "Logged Out"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : l.sessionStatus === "Failed"
                            ? "bg-red-500/20 text-red-400"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {l.sessionStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800 text-xs text-gray-400">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} logs)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="cursor-pointer px-3 py-1 rounded bg-gray-800 disabled:opacity-40 text-white"
              >
                Prev
              </button>
              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="cursor-pointer px-3 py-1 rounded bg-gray-800 disabled:opacity-40 text-white"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
