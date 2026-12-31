"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { CRM_MODULES } from "@/app/lib/permissions";
import { formatDuration } from "@/app/lib/parseUserAgent";
import Loader from "@/app/components/Loader";
import LocationTracker from "@/app/components/LocationTracker";

export default function EmployeeDashboardPage() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    assignedLeads: 0,
    convertedLeads: 0,
    pendingFollowUps: 0,
  });
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios
      .get("/api/auth/employee/me")
      .then((res) => {
        if (res.data?.success) {
          setUser(res.data.user);
          setStats(res.data.stats || {});
          setHistory(res.data.loginHistory || []);
        }
      })
      .catch(() => {
        window.location.href = "/employee-login";
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d0d0d] flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (!user) return null;

  const allowedModules = CRM_MODULES.filter(
    (m) => m.key !== "dashboard" && user.permissions?.[m.key]?.view
  );

  return (
    <section className="min-h-screen bg-[#0d0d0d] text-gray-100 p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#111827] border border-gray-800 rounded-2xl p-5">
        <div>
          <p className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
            Employee Portal
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-0.5">
            Welcome, {user.name}
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            {user.employeeId} • {user.designation || "Team Member"} •{" "}
            {user.department || "Sales"}
          </p>
        </div>
        <Link
          href="/employee/profile"
          className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 border border-gray-700 text-sm font-medium text-white transition"
        >
          My Profile & Password
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
          <p className="text-xs text-gray-400">My Assigned Leads</p>
          <p className="text-3xl font-bold text-white mt-1">
            {stats.assignedLeads ?? 0}
          </p>
        </div>
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
          <p className="text-xs text-gray-400">Converted Leads</p>
          <p className="text-3xl font-bold text-emerald-400 mt-1">
            {stats.convertedLeads ?? 0}
          </p>
        </div>
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
          <p className="text-xs text-gray-400">Pending Follow-ups</p>
          <p className="text-3xl font-bold text-amber-300 mt-1">
            {stats.pendingFollowUps ?? 0}
          </p>
        </div>
      </div>

      {/* Browser-based Location Sharing */}
      <LocationTracker sessionId={user.sessionId} />

      {/* Accessible CRM Modules */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-3">
        <h2 className="text-base font-semibold text-white">
          Accessible CRM Modules
        </h2>
        {allowedModules.length === 0 ? (
          <p className="text-sm text-gray-400">
            No extra CRM modules assigned yet. Contact Admin to update your permissions.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {allowedModules.map((mod) => (
              <Link
                key={mod.key}
                href={mod.href}
                className="bg-[#0b1220] border border-gray-700 hover:border-emerald-500 rounded-xl p-4 transition"
              >
                <p className="text-sm font-semibold text-white">{mod.label}</p>
                <p className="text-[11px] text-emerald-400 mt-1">Open module →</p>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Recent Login Activity */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-3">
        <h2 className="text-base font-semibold text-white">
          My Recent Login Activity
        </h2>
        {history.length === 0 ? (
          <p className="text-xs text-gray-500">No login records found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left min-w-max">
              <thead className="bg-[#1f2937] text-gray-300">
                <tr>
                  <th className="p-2.5">Date</th>
                  <th className="p-2.5">Login Time</th>
                  <th className="p-2.5">Logout Time</th>
                  <th className="p-2.5">Duration</th>
                  <th className="p-2.5">IP Address</th>
                  <th className="p-2.5">Browser / OS</th>
                  <th className="p-2.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 10).map((h) => (
                  <tr key={h._id} className="border-t border-gray-800">
                    <td className="p-2.5 text-gray-200">{h.loginDate}</td>
                    <td className="p-2.5 text-gray-300">{h.loginTime}</td>
                    <td className="p-2.5 text-gray-300">{h.logoutTime || "-"}</td>
                    <td className="p-2.5 text-amber-300">{formatDuration(h.sessionDuration)}</td>
                    <td className="p-2.5 font-mono text-gray-400">{h.ipAddress}</td>
                    <td className="p-2.5 text-gray-300">{h.browser} / {h.operatingSystem}</td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                        {h.sessionStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
