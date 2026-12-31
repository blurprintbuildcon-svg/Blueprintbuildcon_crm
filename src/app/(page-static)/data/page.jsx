"use client";
import DataEditModal from "@/app/components/DataEditModal";
import Loader from "@/app/components/Loader";
import { LEAD_FIELDS } from "@/app/lib/leadFields";
import axios from "axios";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import Papa from "papaparse";

const STATUS_FILTERS = [
  { key: "all", label: "All", activeClass: "bg-gray-200 text-black", badgeClass: "bg-gray-700 text-gray-200" },
  { key: "hot", label: "Hot", activeClass: "bg-red-600 text-white", badgeClass: "bg-red-500/20 text-red-400 border border-red-500/30" },
  { key: "warm", label: "Warm", activeClass: "bg-amber-500 text-black", badgeClass: "bg-amber-500/20 text-amber-300 border border-amber-500/30" },
  { key: "cold", label: "Cold", activeClass: "bg-sky-500 text-white", badgeClass: "bg-sky-500/20 text-sky-300 border border-sky-500/30" },
  { key: "closed", label: "Closed", activeClass: "bg-emerald-600 text-white", badgeClass: "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" },
];

const matchesStatus = (lead, statusKey) => {
  if (statusKey === "all") return true;
  const leadStatus = String(lead.leadStatus || "").trim().toLowerCase();
  const outcome = String(lead.finalOutcome || "").trim().toLowerCase();

  if (statusKey === "closed") {
    if (leadStatus === "hot" || leadStatus === "warm" || leadStatus === "cold") {
      return false;
    }
    return (
      leadStatus === "closed" ||
      outcome === "won" ||
      outcome === "lost" ||
      outcome === "cancelled"
    );
  }
  return leadStatus === statusKey;
};

const getStatusBadgeClass = (value) => {
  const v = String(value || "").trim().toLowerCase();
  if (v === "hot") return "bg-red-500/20 text-red-400 border border-red-500/40";
  if (v === "warm") return "bg-amber-500/20 text-amber-300 border border-amber-500/40";
  if (v === "cold") return "bg-sky-500/20 text-sky-300 border border-sky-500/40";
  if (v === "closed") return "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40";
  return "";
};

const DataPage = () => {
  const [activeTab, setActiveTab] = useState("leads"); // "leads" | "bulk"
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "hot" | "warm" | "cold" | "closed"
  const [loading, setLoading] = useState(false);
  const [leads, setLeads] = useState([]);
  const [bulkLeads, setBulkLeads] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredLeads, setFilterLeads] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);

  const currentList = activeTab === "bulk" ? bulkLeads : leads;

  const statusCounts = STATUS_FILTERS.reduce((acc, s) => {
    acc[s.key] = currentList.filter((item) => matchesStatus(item, s.key)).length;
    return acc;
  }, {});

  const getAllData = async () => {
    try {
      setLoading(true);
      const [leadsRes, bulkRes] = await Promise.all([
        axios.get("/api/data/all"),
        axios.get("/api/bulk-data"),
      ]);
      const leadsData = leadsRes.data?.data || [];
      const bulkData = bulkRes.data?.data || [];
      setLeads(leadsData);
      setBulkLeads(bulkData);
      setFilterLeads(activeTab === "bulk" ? bulkData : leadsData);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  const navigateRoute = (nextTab, nextStatus) => {
    setActiveTab(nextTab);
    setStatusFilter(nextStatus);
    const params = new URLSearchParams();
    params.set("tab", nextTab);
    params.set("status", nextStatus);
    const nextUrl = `/data?${params.toString()}`;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState({}, "", nextUrl);
    }
  };

  useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      const statusParam = params.get("status");
      if (tabParam === "bulk" || tabParam === "leads") {
        setActiveTab(tabParam);
      } else {
        setActiveTab("leads");
      }
      if (
        statusParam &&
        ["all", "hot", "warm", "cold", "closed"].includes(statusParam.toLowerCase())
      ) {
        setStatusFilter(statusParam.toLowerCase());
      } else {
        setStatusFilter("all");
      }
    };

    syncFromUrl();
    getAllData();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  useEffect(() => {
    const source = activeTab === "bulk" ? bulkLeads : leads;
    const q = searchTerm.trim().toLowerCase();
    const byStatus = source.filter((item) => matchesStatus(item, statusFilter));
    if (!q) {
      setFilterLeads(byStatus);
    } else {
      setFilterLeads(
        byStatus.filter((val) =>
          LEAD_FIELDS.some((field) =>
            String(val[field.key] ?? "")
              .toLowerCase()
              .includes(q)
          )
        )
      );
    }
  }, [activeTab, statusFilter, leads, bulkLeads, searchTerm]);

  const handleSave = async (updatedLead) => {
    try {
      const res =
        activeTab === "bulk"
          ? await axios.put("/api/bulk-data", updatedLead)
          : await axios.put(`/api/data/${updatedLead._id}`, updatedLead);

      if (res.data.success) {
        const saved = res.data.data || updatedLead;
        if (activeTab === "bulk") {
          setBulkLeads((prev) =>
            prev.map((l) => (l._id === saved._id ? saved : l))
          );
        } else {
          setLeads((prev) =>
            prev.map((l) => (l._id === saved._id ? saved : l))
          );
        }
        setIsModalOpen(false);
      }
    } catch (err) {
      console.error("Update failed:", err);
    }
  };

  const handleSearch = () => {
    const q = searchTerm.trim().toLowerCase();
    const byStatus = currentList.filter((item) =>
      matchesStatus(item, statusFilter)
    );
    if (!q) {
      setFilterLeads(byStatus);
      return;
    }
    setFilterLeads(
      byStatus.filter((val) =>
        LEAD_FIELDS.some((field) =>
          String(val[field.key] ?? "")
            .toLowerCase()
            .includes(q)
        )
      )
    );
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this record?")) return;
    try {
      const res =
        activeTab === "bulk"
          ? await axios.delete(`/api/bulk-data?id=${id}`)
          : await axios.delete(`/api/data/${id}`);

      if (res.data.success) {
        if (activeTab === "bulk") {
          setBulkLeads((prev) => prev.filter((l) => l._id !== id));
        } else {
          setLeads((prev) => prev.filter((l) => l._id !== id));
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const exportCSV = (data) => {
    if (!data || data.length === 0) return;

    const rows = data.map((row) =>
      LEAD_FIELDS.reduce((acc, field) => {
        acc[field.label] = row[field.key] ?? "";
        return acc;
      }, {})
    );

    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const suffix = statusFilter === "all" ? "" : `-${statusFilter}`;
    link.setAttribute(
      "download",
      activeTab === "bulk"
        ? `bulk-leads-data${suffix}.csv`
        : `leads-data${suffix}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="pt-20 bg-[#0d0d0d] min-h-screen w-full px-6">
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-5 gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h4 className="text-xl sm:text-2xl text-white font-semibold tracking-wide whitespace-nowrap">
            {activeTab === "bulk" ? "Bulk Uploaded Data" : "Leads Data"}
          </h4>

          <div className="flex items-center bg-[#1f2937] rounded-lg p-1 border border-gray-700">
            <Link
              href={`/data?tab=leads&status=${statusFilter}`}
              onClick={(e) => {
                e.preventDefault();
                navigateRoute("leads", statusFilter);
              }}
              className={`cursor-pointer px-3 py-1 rounded-md text-xs sm:text-sm font-medium transition whitespace-nowrap ${
                activeTab === "leads"
                  ? "bg-blue-600 text-white"
                  : "text-gray-300 hover:text-white"
              }`}
            >
              Individual ({leads.length})
            </Link>
            <Link
              href={`/data?tab=bulk&status=${statusFilter}`}
              onClick={(e) => {
                e.preventDefault();
                navigateRoute("bulk", statusFilter);
              }}
              className={`cursor-pointer px-3 py-1 rounded-md text-xs sm:text-sm font-medium transition whitespace-nowrap ${
                activeTab === "bulk"
                  ? "bg-emerald-600 text-white"
                  : "text-gray-300 hover:text-white"
              }`}
            >
              Bulk Data ({bulkLeads.length})
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto">
          <input
            type="text"
            placeholder="Search leads..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="flex-1 min-w-[180px] px-3.5 py-1.5 text-sm rounded-lg border border-gray-600 
                     bg-[#111827]/70 text-gray-200 placeholder-gray-400 
                     focus:outline-none focus:ring-2 focus:ring-[#8ee71a]"
          />
          <button
            onClick={handleSearch}
            className="cursor-pointer px-4 py-1.5 text-sm rounded-lg 
                     bg-[#8ee71a] hover:bg-[#91ff01] 
                     text-black font-semibold shadow-sm transition whitespace-nowrap"
          >
            Search
          </button>
          <button
            onClick={() => exportCSV(filteredLeads)}
            disabled={filteredLeads.length === 0}
            className="cursor-pointer px-3.5 py-1.5 text-sm rounded-lg border border-green-400 text-green-300 hover:bg-green-500 hover:text-black disabled:opacity-50 font-medium transition whitespace-nowrap"
          >
            Export CSV
          </button>
          <Link
            href="/data/bulk-upload"
            className="px-3.5 py-1.5 text-sm rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition whitespace-nowrap"
          >
            ⬆ Bulk Upload
          </Link>
        </div>
      </div>

      {/* Hot / Warm / Cold / Closed Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        {STATUS_FILTERS.map((s) => {
          const isActive = statusFilter === s.key;
          return (
            <Link
              key={s.key}
              href={`/data?tab=${activeTab}&status=${s.key}`}
              onClick={(e) => {
                e.preventDefault();
                navigateRoute(activeTab, s.key);
              }}
              className={`cursor-pointer flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition border ${
                isActive
                  ? `${s.activeClass} border-transparent shadow-sm`
                  : "bg-[#1f2937]/70 text-gray-300 border-gray-700 hover:bg-[#2a3546]"
              }`}
            >
              <span>{s.label}</span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                  isActive ? "bg-black/20 text-inherit" : s.badgeClass
                }`}
              >
                {statusCounts[s.key] ?? 0}
              </span>
            </Link>
          );
        })}
      </div>

      {loading ? (
        <div className="flex justify-center items-center p-10">
          <Loader />
        </div>
      ) : filteredLeads.length !== 0 ? (
        <div className="w-full pb-8 overflow-x-auto max-h-[75vh] rounded-2xl">
          <div className="min-w-max rounded-2xl backdrop-blur-md shadow-lg">
            <table className="border-separate border-spacing-0 rounded-2xl w-full text-sm">
              <thead className="bg-[#374151]/90 text-gray-200 font-medium sticky top-0 z-10">
                <tr>
                  {LEAD_FIELDS.map((field, i) => (
                    <th
                      key={field.key}
                      className={`border border-gray-600 px-4 py-3 text-left whitespace-nowrap ${
                        i === 0 ? "rounded-tl-2xl" : ""
                      }`}
                    >
                      {field.label}
                    </th>
                  ))}
                  {activeTab === "bulk" && (
                    <th className="border border-gray-600 px-4 py-3 text-left whitespace-nowrap">
                      Source File
                    </th>
                  )}
                  <th className="border border-gray-600 px-4 py-3 text-center whitespace-nowrap rounded-tr-2xl">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.map((lead, idx) => (
                  <tr
                    key={lead._id || idx}
                    className={`transition hover:bg-[#2a3546]/70 ${
                      idx % 2 === 0 ? "bg-[#1f2937]/60" : "bg-[#111827]/60"
                    }`}
                  >
                    {LEAD_FIELDS.map((field) => (
                      <td
                        key={field.key}
                        className={`px-4 py-3 text-gray-200 border border-gray-600 ${
                          field.type === "textarea"
                            ? "max-w-xs truncate"
                            : "whitespace-nowrap"
                        }`}
                        title={
                          field.type === "textarea"
                            ? lead[field.key] || ""
                            : undefined
                        }
                      >
                        {field.key === "quotationAmount" && lead[field.key] ? (
                          `₹${lead[field.key]}`
                        ) : field.key === "leadStatus" &&
                          getStatusBadgeClass(lead[field.key]) ? (
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusBadgeClass(
                              lead[field.key]
                            )}`}
                          >
                            {lead[field.key]}
                          </span>
                        ) : (
                          lead[field.key] || "-"
                        )}
                      </td>
                    ))}

                    {activeTab === "bulk" && (
                      <td className="px-4 py-3 text-gray-300 border border-gray-600 whitespace-nowrap">
                        {lead.sourceFile || "-"}
                      </td>
                    )}

                    <td className="px-4 py-3 border border-gray-600 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          className="cursor-pointer flex items-center gap-1 px-3 py-1.5 
                 rounded-lg bg-blue-500/20 text-blue-400 
                 hover:bg-blue-500/70 hover:text-white 
                 transition text-sm"
                          onClick={() => {
                            setSelectedLead(lead);
                            setIsModalOpen(true);
                          }}
                        >
                          ✏️ Edit
                        </button>

                        <button
                          className="cursor-pointer flex items-center gap-1 px-3 py-1.5 
                 rounded-lg bg-red-500/20 text-red-400 
                 hover:bg-red-500/70 hover:text-white 
                 transition text-sm"
                          onClick={() => handleDelete(lead._id)}
                        >
                          🗑 Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="flex justify-center items-center mt-20">
          <div className="flex flex-col items-center bg-gray-800/70 backdrop-blur-lg border border-gray-700 rounded-2xl p-8 shadow-lg max-w-md w-full">
            <h2 className="text-2xl font-semibold text-emerald-400 mb-3">
              OOOPS! No Data Found
            </h2>
            <p className="text-white text-center">
              {activeTab === "bulk"
                ? "Looks like you haven't uploaded any bulk data yet."
                : "Looks like you haven't added any leads yet."}
            </p>
            <Link
              href={
                activeTab === "bulk" ? "/data/bulk-upload" : "/data/add-data"
              }
              className="mt-6 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition"
            >
              {activeTab === "bulk" ? "⬆ Upload Bulk Data" : "+ Add New Lead"}
            </Link>
          </div>
        </div>
      )}

      {selectedLead && (
        <DataEditModal
          lead={selectedLead}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSave}
        />
      )}
    </section>
  );
};

export default DataPage;
