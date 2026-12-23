"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import LeadsTable from "@/app/components/lm/LeadsTable";

export default function EmployeeDashboardPage() {
  const [employees, setEmployees] = useState([]);
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", department: "Sales" });

  const loadEmployees = async () => {
    try {
      const res = await axios.get("/api/employees");
      const list = (res.data?.data || []).filter((e) => e.role === "employee");
      setEmployees(list);
      if (list.length && !selectedEmpId) {
        setSelectedEmpId(list[0].employeeId);
      }
    } catch {}
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  useEffect(() => {
    setSelectedEmp(employees.find((e) => e.employeeId === selectedEmpId) || null);
  }, [selectedEmpId, employees]);

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      const res = await axios.post("/api/employees", { ...form, role: "employee" });
      if (res.data?.success) {
        toast.success(`Added ${res.data.data.name}`);
        setForm({ name: "", email: "", phone: "", department: "Sales" });
        setShowAdd(false);
        await loadEmployees();
        setSelectedEmpId(res.data.data.employeeId);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to add employee");
    }
  };

  const convRate = selectedEmp?.totalAssigned
    ? ((selectedEmp.convertedLeads / selectedEmp.totalAssigned) * 100).toFixed(1)
    : "0.0";

  return (
    <div className="space-y-4">
      <div className="px-5 pt-5 space-y-4">
        <div className="bg-[#111827] border border-gray-800 rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-xl font-bold text-white">Employee Dashboard</h1>
            <p className="text-xs text-gray-400">
              View leads assigned to a specific employee stored in MongoDB.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {employees.length > 0 && (
              <select
                value={selectedEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                className="bg-[#1f2937] border border-emerald-600/60 rounded-lg px-3 py-2 text-sm text-white"
              >
                {employees.map((e) => (
                  <option key={e.employeeId} value={e.employeeId}>
                    {e.name} ({e.employeeId}) — {e.department}
                  </option>
                ))}
              </select>
            )}
            <button
              onClick={() => setShowAdd((v) => !v)}
              className="cursor-pointer px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-medium text-white"
            >
              + Add Employee
            </button>
          </div>
        </div>

        {showAdd && (
          <form onSubmit={handleAddEmployee} className="bg-[#111827] border border-emerald-700/50 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
            <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
            <input placeholder="Email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
            <input placeholder="Phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
            <input placeholder="Department" value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
            <button type="submit" className="cursor-pointer rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white">
              Save Employee
            </button>
          </form>
        )}

        {employees.length === 0 ? (
          <div className="bg-[#111827] border border-gray-800 rounded-xl p-10 text-center">
            <p className="text-lg font-semibold text-white mb-1">No Employees Added Yet</p>
            <p className="text-sm text-gray-400">
              Click <b>+ Add Employee</b> above to create real employee profiles in MongoDB and assign leads to them.
            </p>
          </div>
        ) : (
          selectedEmp && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: "Assigned Leads", val: selectedEmp.totalAssigned, cls: "text-white" },
                { label: "New / Open", val: selectedEmp.newLeads, cls: "text-blue-400" },
                { label: "Contacted", val: selectedEmp.contactedLeads, cls: "text-cyan-400" },
                { label: "Interested", val: selectedEmp.interestedLeads, cls: "text-amber-400" },
                { label: "Converted", val: selectedEmp.convertedLeads, cls: "text-emerald-400" },
                { label: "Conversion Rate", val: `${convRate}%`, cls: "text-emerald-300" },
              ].map((c) => (
                <div key={c.label} className="bg-[#111827] border border-gray-800 rounded-xl p-3">
                  <p className="text-[11px] text-gray-400">{c.label}</p>
                  <p className={`text-2xl font-bold ${c.cls}`}>{c.val}</p>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {selectedEmpId && (
        <LeadsTable
          key={selectedEmpId}
          employeeScope={selectedEmpId}
          title={`Assigned Leads — ${selectedEmp?.name || selectedEmpId}`}
          subtitle="Update statuses, log internal notes, and schedule follow-ups"
        />
      )}
    </div>
  );
}
