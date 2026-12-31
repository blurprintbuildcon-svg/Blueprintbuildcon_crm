"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import { CRM_MODULES, PERMISSION_ACTIONS } from "@/app/lib/permissions";
import { formatDuration } from "@/app/lib/parseUserAgent";
import Loader from "@/app/components/Loader";

export default function EmployeeProfilePage() {
  const [user, setUser] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    axios
      .get("/api/auth/employee/me")
      .then((res) => {
        if (res.data?.success) {
          setUser(res.data.user);
          setHistory(res.data.loginHistory || []);
        }
      })
      .catch(() => {
        window.location.href = "/employee-login";
      })
      .finally(() => setLoading(false));
  }, []);

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await axios.post("/api/auth/employee/change-password", pw);
      if (res.data?.success) {
        toast.success(res.data.message);
        setPw({ currentPassword: "", newPassword: "" });
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update password");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="min-h-screen bg-[#0d0d0d] flex items-center justify-center"><Loader /></div>;
  if (!user) return null;

  return (
    <section className="min-h-screen bg-[#0d0d0d] text-gray-100 p-6 max-w-5xl mx-auto space-y-6">
      <Toaster position="top-right" />
      <div>
        <Link href="/employee/dashboard" className="text-xs text-gray-400 hover:text-emerald-400">
          ← Back to Employee Dashboard
        </Link>
        <h1 className="text-2xl font-bold text-white mt-1">My Profile</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-2 text-sm">
          <h2 className="text-base font-semibold text-emerald-400 mb-2">Account Information</h2>
          <p><span className="text-gray-400">Employee ID:</span> <b className="font-mono">{user.employeeId}</b></p>
          <p><span className="text-gray-400">Name:</span> <b>{user.name}</b></p>
          <p><span className="text-gray-400">Email:</span> {user.email}</p>
          <p><span className="text-gray-400">Phone:</span> {user.phone || "-"}</p>
          <p><span className="text-gray-400">Designation:</span> {user.designation || "-"}</p>
          <p><span className="text-gray-400">Department:</span> {user.department || "-"}</p>
          <p><span className="text-gray-400">Joining Date:</span> {user.joiningDate || "-"}</p>
        </div>

        <form onSubmit={changePassword} className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-3">
          <h2 className="text-base font-semibold text-emerald-400">Change Password</h2>
          <div>
            <label className="text-xs text-gray-400">Current Password</label>
            <input
              type="password"
              required
              value={pw.currentPassword}
              onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))}
              className="w-full mt-1 rounded-lg bg-[#0b1220] border border-gray-700 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-gray-400">New Password (min 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={pw.newPassword}
              onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))}
              className="w-full mt-1 rounded-lg bg-[#0b1220] border border-gray-700 px-3 py-2 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="cursor-pointer px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>

      {/* Assigned Permissions */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-3">
        <h2 className="text-base font-semibold text-white">Assigned Permissions (Read-Only)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#1f2937] text-gray-300">
              <tr>
                <th className="p-2.5">Module</th>
                {PERMISSION_ACTIONS.map((a) => (
                  <th key={a.key} className="p-2.5 text-center">{a.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CRM_MODULES.map((m) => (
                <tr key={m.key} className="border-t border-gray-800">
                  <td className="p-2.5 text-white font-medium">{m.label}</td>
                  {PERMISSION_ACTIONS.map((a) => (
                    <td key={a.key} className="p-2.5 text-center">
                      {user.permissions?.[m.key]?.[a.key] ? (
                        <span className="text-emerald-400 font-bold">✓</span>
                      ) : (
                        <span className="text-gray-600">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Login History */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-3">
        <h2 className="text-base font-semibold text-white">My Login History</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left min-w-max">
            <thead className="bg-[#1f2937] text-gray-300">
              <tr>
                <th className="p-2.5">Date</th>
                <th className="p-2.5">Login</th>
                <th className="p-2.5">Logout</th>
                <th className="p-2.5">Duration</th>
                <th className="p-2.5">IP</th>
                <th className="p-2.5">Browser / OS</th>
                <th className="p-2.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h._id} className="border-t border-gray-800">
                  <td className="p-2.5 text-gray-200">{h.loginDate}</td>
                  <td className="p-2.5 text-gray-300">{h.loginTime}</td>
                  <td className="p-2.5 text-gray-300">{h.logoutTime || "-"}</td>
                  <td className="p-2.5 text-amber-300">{formatDuration(h.sessionDuration)}</td>
                  <td className="p-2.5 font-mono text-gray-400">{h.ipAddress}</td>
                  <td className="p-2.5 text-gray-300">{h.browser} / {h.operatingSystem}</td>
                  <td className="p-2.5 text-emerald-300">{h.sessionStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
