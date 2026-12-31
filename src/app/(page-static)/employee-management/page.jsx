"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import { PERMISSION_TEMPLATES } from "@/app/lib/permissions";
import Loader from "@/app/components/Loader";

function randomPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#";
  let out = "";
  for (let i = 0; i < 10; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

const INITIAL_FORM = {
  name: "",
  email: "",
  phone: "",
  designation: "",
  department: "Sales",
  joiningDate: "",
  password: "",
  permissionTemplate: "sales",
};

export default function EmployeeManagementPage() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [resetModalEmp, setResetModalEmp] = useState(null);
  const [newPassword, setNewPassword] = useState("");

  const load = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (department) params.set("department", department);
      if (status) params.set("status", status);
      const res = await axios.get(`/api/employees?${params.toString()}`);
      setEmployees(res.data?.data || []);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to load employees");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [department, status]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await axios.post("/api/employees", form);
      if (res.data?.success) {
        toast.success(res.data.message);
        setShowCreate(false);
        setForm(INITIAL_FORM);
        load();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to create employee");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (emp) => {
    const next = emp.accountStatus === "active" ? "inactive" : "active";
    try {
      const res = await axios.patch(`/api/employees/${emp.employeeId}/status`, {
        accountStatus: next,
      });
      if (res.data?.success) {
        toast.success(res.data.message);
        load();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Status update failed");
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetModalEmp) return;
    try {
      const res = await axios.patch(
        `/api/employees/${resetModalEmp.employeeId}/reset-password`,
        { newPassword }
      );
      if (res.data?.success) {
        toast.success(res.data.message);
        setResetModalEmp(null);
        setNewPassword("");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Password reset failed");
    }
  };

  const handleDelete = async (emp) => {
    if (
      !confirm(
        `Delete ${emp.name} (${emp.employeeId})? All active sessions will be revoked.`
      )
    ) {
      return;
    }
    try {
      const res = await axios.delete(`/api/employees/${emp.employeeId}`);
      if (res.data?.success) {
        toast.success(res.data.message);
        load();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Delete failed");
    }
  };

  const activeCount = employees.filter((e) => e.accountStatus === "active").length;
  const inactiveCount = employees.filter((e) => e.accountStatus === "inactive").length;
  const onlineCount = employees.filter((e) => e.isOnline).length;
  const departments = [...new Set(employees.map((e) => e.department).filter(Boolean))];

  return (
    <section className="min-h-screen bg-[#0d0d0d] text-gray-100 p-6 space-y-5">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Employee Management
          </h1>
          <p className="text-sm text-gray-400">
            Create employee accounts, assign permissions & manage login access
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/employee-management/activity"
            className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 border border-gray-700 text-sm font-medium text-gray-200 transition"
          >
            Activity Monitor
          </Link>
          <button
            onClick={() => {
              setForm({ ...INITIAL_FORM, password: randomPassword() });
              setShowCreate(true);
            }}
            className="cursor-pointer px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition"
          >
            + Add Employee
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: "Total Employees", value: employees.length, color: "text-white" },
          { label: "Active Accounts", value: activeCount, color: "text-emerald-400" },
          { label: "Inactive Accounts", value: inactiveCount, color: "text-red-400" },
          { label: "Currently Online", value: onlineCount, color: "text-sky-400" },
        ].map((c) => (
          <div key={c.label} className="bg-[#111827] border border-gray-800 rounded-xl p-4">
            <p className="text-xs text-gray-400">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-3 flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load()}
          placeholder="Search name, EMP ID, email..."
          className="flex-1 min-w-[200px] bg-[#0b1220] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
        />
        <button
          onClick={load}
          className="cursor-pointer px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-medium text-white"
        >
          Search
        </button>
        <select
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className="bg-[#0b1220] border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-[#0b1220] border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-14">
          <Loader />
        </div>
      ) : employees.length === 0 ? (
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-10 text-center">
          <p className="text-lg font-semibold text-white mb-1">No employees yet</p>
          <p className="text-sm text-gray-400">
            Click <b>+ Add Employee</b> to create your first employee account.
          </p>
        </div>
      ) : (
        <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left min-w-max">
            <thead className="bg-[#1f2937] text-gray-300">
              <tr>
                <th className="p-3">Employee ID</th>
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Department</th>
                <th className="p-3">Template</th>
                <th className="p-3">Leads</th>
                <th className="p-3">Status</th>
                <th className="p-3">Online</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp._id} className="border-t border-gray-800 hover:bg-[#1f2937]/60">
                  <td className="p-3 font-mono font-semibold text-emerald-400">
                    {emp.employeeId}
                  </td>
                  <td className="p-3 text-white font-medium">{emp.name}</td>
                  <td className="p-3 text-gray-300">{emp.email || "-"}</td>
                  <td className="p-3 text-gray-300">{emp.phone || "-"}</td>
                  <td className="p-3 text-gray-300">{emp.department || "-"}</td>
                  <td className="p-3 capitalize text-sky-300">
                    {emp.permissionTemplate || "custom"}
                  </td>
                  <td className="p-3 font-semibold text-white">
                    {emp.totalAssigned || 0}
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full font-medium capitalize ${
                        emp.accountStatus === "active"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-red-500/20 text-red-400"
                      }`}
                    >
                      {emp.accountStatus || "active"}
                    </span>
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full ${
                        emp.isOnline
                          ? "bg-sky-500/20 text-sky-300"
                          : "bg-gray-700 text-gray-400"
                      }`}
                    >
                      {emp.isOnline ? "Online" : "Offline"}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex justify-center gap-1.5">
                      <Link
                        href={`/employee-management/${emp.employeeId}`}
                        className="px-2 py-1 rounded bg-blue-600/30 hover:bg-blue-600 text-blue-300 hover:text-white"
                      >
                        Manage
                      </Link>
                      <button
                        onClick={() => {
                          setResetModalEmp(emp);
                          setNewPassword(randomPassword());
                        }}
                        className="cursor-pointer px-2 py-1 rounded bg-amber-600/30 hover:bg-amber-600 text-amber-300 hover:text-white"
                      >
                        Reset PW
                      </button>
                      <button
                        onClick={() => toggleStatus(emp)}
                        className="cursor-pointer px-2 py-1 rounded bg-gray-700 hover:bg-gray-600 text-white"
                      >
                        {emp.accountStatus === "active" ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        onClick={() => handleDelete(emp)}
                        className="cursor-pointer px-2 py-1 rounded bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white"
                      >
                        Del
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Employee Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreate}
            className="bg-[#111827] border border-gray-700 rounded-2xl p-6 w-full max-w-2xl space-y-4"
          >
            <h2 className="text-xl font-bold text-white">Create Employee Account</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs text-gray-300">Full Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full mt-1 rounded-lg bg-[#0b1220] border border-gray-700 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-gray-300">Email *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full mt-1 rounded-lg bg-[#0b1220] border border-gray-700 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-gray-300">Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full mt-1 rounded-lg bg-[#0b1220] border border-gray-700 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-gray-300">Designation</label>
                <input
                  value={form.designation}
                  onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))}
                  className="w-full mt-1 rounded-lg bg-[#0b1220] border border-gray-700 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-gray-300">Department</label>
                <input
                  value={form.department}
                  onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                  className="w-full mt-1 rounded-lg bg-[#0b1220] border border-gray-700 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-gray-300">Joining Date</label>
                <input
                  type="date"
                  value={form.joiningDate}
                  onChange={(e) => setForm((f) => ({ ...f, joiningDate: e.target.value }))}
                  className="w-full mt-1 rounded-lg bg-[#0b1220] border border-gray-700 px-3 py-2 text-sm text-white [color-scheme:dark]"
                />
              </div>
              <div>
                <label className="text-xs text-gray-300">Initial Password *</label>
                <div className="flex gap-1.5 mt-1">
                  <input
                    required
                    minLength={6}
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    className="flex-1 rounded-lg bg-[#0b1220] border border-gray-700 px-3 py-2 text-sm text-white font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, password: randomPassword() }))}
                    className="cursor-pointer px-3 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-emerald-300"
                  >
                    Generate
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-300">Permission Template</label>
                <select
                  value={form.permissionTemplate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, permissionTemplate: e.target.value }))
                  }
                  className="w-full mt-1 rounded-lg bg-[#0b1220] border border-gray-700 px-3 py-2 text-sm text-white"
                >
                  {Object.entries(PERMISSION_TEMPLATES).map(([key, tpl]) => (
                    <option key={key} value={key}>
                      {tpl.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-gray-800">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="cursor-pointer px-4 py-2 rounded-lg bg-gray-700 text-sm text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="cursor-pointer px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white disabled:opacity-50"
              >
                {submitting ? "Creating..." : "Create Employee"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetModalEmp && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleResetPassword}
            className="bg-[#111827] border border-gray-700 rounded-2xl p-6 w-full max-w-md space-y-4"
          >
            <h3 className="text-lg font-bold text-white">
              Reset Password — {resetModalEmp.employeeId}
            </h3>
            <p className="text-xs text-gray-400">
              All active sessions for {resetModalEmp.name} will be revoked immediately.
            </p>
            <div className="flex gap-2">
              <input
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="flex-1 rounded-lg bg-[#0b1220] border border-gray-700 px-3 py-2 text-sm text-white font-mono"
              />
              <button
                type="button"
                onClick={() => setNewPassword(randomPassword())}
                className="cursor-pointer px-3 py-2 rounded-lg bg-gray-800 text-xs text-emerald-300"
              >
                Generate
              </button>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetModalEmp(null)}
                className="cursor-pointer px-4 py-2 rounded-lg bg-gray-700 text-sm text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cursor-pointer px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-sm font-semibold text-white"
              >
                Reset Password
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
