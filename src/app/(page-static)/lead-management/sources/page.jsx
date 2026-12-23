"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { SOURCE_BADGE_CLASSES } from "@/app/lib/lm/constants";
import Loader from "@/app/components/Loader";

export default function LeadSourcesPage() {
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "",
    type: "Marketing",
    category: "General",
    badgeColor: "blue",
  });

  const load = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/api/lead-sources");
      setSources(res.data?.data || []);
    } catch {
      toast.error("Failed to load sources");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addSource = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("/api/lead-sources", form);
      if (res.data?.success) {
        toast.success("Source added");
        setShowAdd(false);
        setForm({ name: "", type: "Marketing", category: "General", badgeColor: "blue" });
        load();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to add source");
    }
  };

  const toggleActive = async (src) => {
    await axios.put("/api/lead-sources", { _id: src._id, isActive: !src.isActive });
    toast.success(`${src.name} ${src.isActive ? "deactivated" : "activated"}`);
    load();
  };

  const remove = async (src) => {
    if (!confirm(`Delete source "${src.name}"?`)) return;
    try {
      const res = await axios.delete(`/api/lead-sources?id=${src._id}`);
      if (res.data?.success) {
        toast.success("Source deleted");
        load();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Cannot delete source");
    }
  };

  return (
    <div className="p-5 space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Lead Sources Management</h1>
          <p className="text-sm text-gray-400">Configure source categories, badges, active states, and view lead counts</p>
        </div>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="cursor-pointer px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white"
        >
          + Add Source
        </button>
      </div>

      {showAdd && (
        <form onSubmit={addSource} className="bg-[#111827] border border-emerald-700/50 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
          <input required placeholder="Source Name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
            {["Marketing", "Organic/Paid", "Paid", "Communication", "Direct", "Referral", "Manual", "Other"].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input placeholder="Category" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          <select value={form.badgeColor} onChange={(e) => setForm((f) => ({ ...f, badgeColor: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
            {Object.keys(SOURCE_BADGE_CLASSES).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button type="submit" className="cursor-pointer rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white">
            Save Source
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader /></div>
      ) : (
        <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#1f2937] text-gray-300">
              <tr>
                <th className="p-3">Source</th>
                <th className="p-3">Key</th>
                <th className="p-3">Type</th>
                <th className="p-3">Category</th>
                <th className="p-3">Lead Count</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s._id} className="border-t border-gray-800 hover:bg-[#1f2937]/60">
                  <td className="p-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${SOURCE_BADGE_CLASSES[s.badgeColor] || SOURCE_BADGE_CLASSES.gray}`}>
                      {s.name}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-gray-400">{s.key}</td>
                  <td className="p-3 text-gray-200">{s.type}</td>
                  <td className="p-3 text-gray-300">{s.category}</td>
                  <td className="p-3 font-bold text-white">{s.leadCount}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full ${s.isActive ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-400"}`}>
                      {s.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex justify-center gap-2">
                      <button onClick={() => toggleActive(s)} className="cursor-pointer px-2.5 py-1 rounded bg-gray-700 hover:bg-gray-600 text-white">
                        {s.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button onClick={() => remove(s)} className="cursor-pointer px-2.5 py-1 rounded bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white">
                        Delete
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
