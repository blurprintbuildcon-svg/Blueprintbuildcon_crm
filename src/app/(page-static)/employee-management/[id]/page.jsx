"use client";
import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import {
  CRM_MODULES,
  PERMISSION_ACTIONS,
  PERMISSION_TEMPLATES,
  emptyPermissions,
} from "@/app/lib/permissions";
import { formatDuration } from "@/app/lib/parseUserAgent";
import Loader from "@/app/components/Loader";

export default function EmployeeDetailPage() {
  const { id } = useParams();
  const [emp, setEmp] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/employees/${id}`);
      const data = res.data.data;
      setEmp({
        ...data,
        permissions: { ...emptyPermissions(), ...(data.permissions || {}) },
      });
      setHistory(res.data.loginHistory || []);
    } catch {
      toast.error("Failed to load employee");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) load();
  }, [id]);

  const togglePerm = (moduleKey, actionKey) => {
    setEmp((prev) => ({
      ...prev,
      permissionTemplate: "custom",
      permissions: {
        ...prev.permissions,
        [moduleKey]: {
          ...(prev.permissions?.[moduleKey] || {}),
          [actionKey]: !prev.permissions?.[moduleKey]?.[actionKey],
        },
      },
    }));
  };

  const applyTemplate = (tplKey) => {
    const tpl = PERMISSION_TEMPLATES[tplKey];
    if (!tpl) return;
    setEmp((prev) => ({
      ...prev,
      permissionTemplate: tplKey,
      permissions: JSON.parse(JSON.stringify(tpl.permissions)),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await axios.put(`/api/employees/${emp.employeeId}`, {
        name: emp.name,
        email: emp.email,
        phone: emp.phone,
        designation: emp.designation,
        department: emp.department,
        joiningDate: emp.joiningDate,
        permissionTemplate: emp.permissionTemplate,
        permissions: emp.permissions,
      });
      if (res.data?.success) {
        toast.success("Employee & permissions updated");
        load();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center py-24"><Loader /></div>;
  if (!emp) return <div className="p-8 text-center text-gray-300">Employee not found.</div>;

  return (
    <section className="min-h-screen bg-[#0d0d0d] text-gray-100 p-6 max-w-6xl mx-auto space-y-6">
      <Toaster position="top-right" />
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <Link href="/employee-management" className="text-xs text-gray-400 hover:text-emerald-400">
            ← Back to Employees
          </Link>
          <h1 className="text-2xl font-bold text-white mt-1">
            {emp.name} <span className="text-sm font-mono text-emerald-400">{emp.employeeId}</span>
          </h1>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${emp.accountStatus === "active" ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-400"}`}>
          {emp.accountStatus}
        </span>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Profile */}
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { key: "name", label: "Name", type: "text" },
            { key: "email", label: "Email", type: "email" },
            { key: "phone", label: "Phone", type: "text" },
            { key: "designation", label: "Designation", type: "text" },
            { key: "department", label: "Department", type: "text" },
            { key: "joiningDate", label: "Joining Date", type: "date" },
          ].map((f) => (
            <div key={f.key}>
              <label className="text-xs text-gray-400">{f.label}</label>
              <input
                type={f.type}
                value={emp[f.key] || ""}
                onChange={(e) => setEmp((p) => ({ ...p, [f.key]: e.target.value }))}
                className="w-full mt-1 rounded-lg bg-[#0b1220] border border-gray-700 px-3 py-2 text-sm text-white [color-scheme:dark]"
              />
            </div>
          ))}
        </div>

        {/* Permissions Matrix */}
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">Module-wise Permissions</h2>
              <p className="text-xs text-gray-400">Apply a template or customize individual actions</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(PERMISSION_TEMPLATES).map(([key, tpl]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyTemplate(key)}
                  className={`cursor-pointer px-3 py-1 rounded-lg text-xs font-medium border transition ${
                    emp.permissionTemplate === key
                      ? "bg-emerald-600 border-emerald-500 text-white"
                      : "bg-[#0b1220] border-gray-700 text-gray-300 hover:bg-gray-800"
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#1f2937] text-gray-300">
                <tr>
                  <th className="p-3">Module</th>
                  {PERMISSION_ACTIONS.map((a) => (
                    <th key={a.key} className="p-3 text-center">
                      {a.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CRM_MODULES.map((mod) => (
                  <tr key={mod.key} className="border-t border-gray-800">
                    <td className="p-3 text-white font-medium">{mod.label}</td>
                    {PERMISSION_ACTIONS.map((a) => (
                      <td key={a.key} className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={Boolean(emp.permissions?.[mod.key]?.[a.key])}
                          onChange={() => togglePerm(mod.key, a.key)}
                          className="w-4 h-4 accent-emerald-500 cursor-pointer"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </form>

      {/* Individual Login History */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-3">
        <h2 className="text-base font-semibold text-white">
          Login History ({history.length})
        </h2>
        {history.length === 0 ? (
          <p className="text-xs text-gray-500">No login records yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left min-w-max">
              <thead className="bg-[#1f2937] text-gray-300">
                <tr>
                  <th className="p-2.5">Date</th>
                  <th className="p-2.5">Login Time</th>
                  <th className="p-2.5">Logout Time</th>
                  <th className="p-2.5">Duration</th>
                  <th className="p-2.5">IP</th>
                  <th className="p-2.5">Browser / OS</th>
                  <th className="p-2.5">Device</th>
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
                    <td className="p-2.5 text-gray-300">{h.device}</td>
                    <td className="p-2.5">
                      <span className={`px-2 py-0.5 rounded-full ${h.loginStatus === "Success" ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-400"}`}>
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
