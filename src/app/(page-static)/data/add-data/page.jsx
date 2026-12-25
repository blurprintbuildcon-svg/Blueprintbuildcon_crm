"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import {
  FiCheckCircle,
  FiXCircle,
  FiArrowLeft,
  FiDownload,
  FiRotateCcw,
  FiUser,
  FiLayers,
  FiTrendingUp,
  FiCalendar,
  FiSave,
} from "react-icons/fi";
import axios from "axios";
import Papa from "papaparse";
import { EMPTY_LEAD, LEAD_FIELDS } from "@/app/lib/leadFields";

const FIELD_MAP = LEAD_FIELDS.reduce((acc, f) => {
  acc[f.key] = f;
  return acc;
}, {});

const FORM_SECTIONS = [
  {
    id: "customer",
    title: "Lead & Customer Details",
    subtitle: "Basic identification, BDE owner, source and contact information",
    icon: FiUser,
    accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
    keys: [
      "leadId",
      "bdeName",
      "leadSource",
      "customerName",
      "mobileNumber",
      "city",
      "pincode",
      "decisionMaker",
    ],
  },
  {
    id: "project",
    title: "Project & Construction Requirements",
    subtitle: "Scope, floors, drawing readiness and timeline details",
    icon: FiLayers,
    accent: "text-sky-400 bg-sky-500/10 border-sky-500/30",
    keys: [
      "projectType",
      "constructionRequirement",
      "numberOfFloors",
      "mapDrawingAvailable",
      "expectedStartDate",
      "previousContractorDiscussion",
      "customerRequirementNotes",
    ],
  },
  {
    id: "pipeline",
    title: "Call, Site Visit & Quotation",
    subtitle: "Track call progress, site visits, pricing and final outcome",
    icon: FiTrendingUp,
    accent: "text-amber-400 bg-amber-500/10 border-amber-500/30",
    keys: [
      "callStatus",
      "callFollowUps",
      "leadStatus",
      "siteVisitStatus",
      "siteVisitDate",
      "quotationStatus",
      "quotationAmount",
      "finalOutcome",
    ],
  },
  {
    id: "followup",
    title: "Follow-up & Assignment",
    subtitle: "Schedule next touchpoints, assign owner and log remarks",
    icon: FiCalendar,
    accent: "text-purple-400 bg-purple-500/10 border-purple-500/30",
    keys: [
      "lastFollowUpDate",
      "nextFollowUpDate",
      "assignedTo",
      "followUpRemarks",
    ],
  },
];

const Page = () => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onChange",
    defaultValues: EMPTY_LEAD,
  });

  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [allData, setAllData] = useState([]);

  const getData = async () => {
    try {
      const response = await axios.get("/api/data/all");
      setAllData(response.data?.data || []);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    getData();
  }, []);

  const handleLeadsForm = async (data) => {
    try {
      setSuccessMsg("");
      setErrorMsg("");
      const response = await axios.post("/api/data/all", data);

      if (response.data?.success === true) {
        setSuccessMsg("Record saved successfully.");
        reset(EMPTY_LEAD);
        getData();
        setTimeout(() => setSuccessMsg(""), 3500);
      } else {
        setErrorMsg(response.data?.error || "Data submission failed");
        setTimeout(() => setErrorMsg(""), 5000);
      }
    } catch (error) {
      console.error(error);
      setErrorMsg(
        error.response?.data?.error || "Server error. Please try again."
      );
      setTimeout(() => setErrorMsg(""), 5000);
    }
  };

  const checkDuplicate = async (field, value) => {
    if (!value) return true;
    try {
      const res = await axios.post("/api/check-duplicate", { field, value });
      if (res.data.exists) {
        if (field === "mobileNumber") return "Mobile number already exists.";
        if (field === "leadId") return "Lead ID already exists.";
        return `${field} already exists.`;
      }
      return true;
    } catch (err) {
      console.error("Duplicate check error:", err);
      return "Server error. Please try again.";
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
    link.setAttribute("download", "leads-data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getRegisterOptions = (field) => {
    const opts = {};
    if (field.key === "mobileNumber") {
      opts.pattern = {
        value: /^[0-9+\-\s()]{7,15}$/,
        message: "Enter a valid mobile number.",
      };
      opts.validate = async (value) =>
        value ? await checkDuplicate("mobileNumber", value) : true;
    }
    if (field.key === "leadId") {
      opts.validate = async (value) =>
        value ? await checkDuplicate("leadId", value) : true;
    }
    return opts;
  };

  const inputBase =
    "w-full rounded-xl bg-[#0b1220] border border-gray-700/80 px-3.5 py-2.5 text-sm text-gray-100 placeholder-gray-500 transition-all duration-150 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 hover:border-gray-600";

  return (
    <section className="pt-20 pb-14 min-h-screen bg-[#0a0a0f] text-gray-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-[#111827] via-[#0f172a] to-[#111827] border border-gray-800/90 rounded-2xl p-5 shadow-xl">
          <div className="space-y-1">
            <Link
              href="/data"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-emerald-400 transition"
            >
              <FiArrowLeft size={14} />
              Back to Data
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Add New Data
            </h1>
            <p className="text-xs sm:text-sm text-gray-400">
              Blueprint Buildcon — Capture lead, project & follow-up details
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                reset(EMPTY_LEAD);
                setSuccessMsg("");
                setErrorMsg("");
              }}
              className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 border border-gray-700 text-xs sm:text-sm font-medium text-gray-200 transition"
            >
              <FiRotateCcw size={15} />
              Clear Form
            </button>

            <button
              type="button"
              onClick={() => exportCSV(allData)}
              disabled={allData.length === 0}
              className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500 border border-emerald-500/40 text-xs sm:text-sm font-medium text-emerald-300 hover:text-black disabled:opacity-40 transition"
            >
              <FiDownload size={15} />
              Export CSV ({allData.length})
            </button>
          </div>
        </div>

        {/* Alerts */}
        {successMsg && (
          <div className="flex items-center gap-2.5 text-emerald-300 bg-emerald-950/60 px-4 py-3 rounded-xl border border-emerald-500/40 shadow-md text-sm">
            <FiCheckCircle size={18} className="shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-center gap-2.5 text-red-300 bg-red-950/60 px-4 py-3 rounded-xl border border-red-500/40 shadow-md text-sm">
            <FiXCircle size={18} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form Sections */}
        <form onSubmit={handleSubmit(handleLeadsForm)} className="space-y-5">
          {FORM_SECTIONS.map((section) => {
            const Icon = section.icon;
            const fields = section.keys
              .map((k) => FIELD_MAP[k])
              .filter(Boolean);

            return (
              <div
                key={section.id}
                className="bg-[#111827]/90 backdrop-blur-md border border-gray-800/90 rounded-2xl p-5 sm:p-6 shadow-lg"
              >
                <div className="flex items-center gap-3 pb-4 mb-5 border-b border-gray-800">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${section.accent}`}
                  >
                    <Icon size={18} />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      {section.title}
                    </h2>
                    <p className="text-xs text-gray-400">{section.subtitle}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {fields.map((field) => (
                    <div
                      key={field.key}
                      className={`flex flex-col ${
                        field.fullWidth ? "md:col-span-2 lg:col-span-3" : ""
                      }`}
                    >
                      <label
                        htmlFor={field.key}
                        className="text-xs font-medium text-gray-300 mb-1.5 tracking-wide"
                      >
                        {field.label}
                      </label>

                      {field.type === "select" ? (
                        <select
                          id={field.key}
                          {...register(field.key, getRegisterOptions(field))}
                          className={`${inputBase} cursor-pointer`}
                        >
                          <option value="" className="bg-[#0b1220] text-gray-400">
                            Select {field.label}
                          </option>
                          {field.options.map((opt) => (
                            <option
                              key={opt}
                              value={opt}
                              className="bg-[#0b1220] text-gray-100"
                            >
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : field.type === "textarea" ? (
                        <textarea
                          id={field.key}
                          rows={3}
                          placeholder={`Enter ${field.label.toLowerCase()}...`}
                          {...register(field.key, getRegisterOptions(field))}
                          className={`${inputBase} resize-y`}
                        />
                      ) : (
                        <input
                          id={field.key}
                          type={field.type}
                          placeholder={
                            field.type === "date"
                              ? undefined
                              : `Enter ${field.label.toLowerCase()}`
                          }
                          {...register(field.key, getRegisterOptions(field))}
                          className={`${inputBase} ${
                            field.type === "date" ? "[color-scheme:dark]" : ""
                          }`}
                        />
                      )}

                      {errors[field.key] && (
                        <p className="text-red-400 text-xs mt-1.5">
                          {errors[field.key].message}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {/* Sticky-style Action Footer */}
          <div className="bg-[#111827]/95 border border-gray-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl">
            <p className="text-xs text-gray-400">
              All records save directly to the Blueprint Buildcon database.
            </p>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  reset(EMPTY_LEAD);
                  setSuccessMsg("");
                  setErrorMsg("");
                }}
                className="cursor-pointer flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 border border-gray-700 text-sm font-medium text-gray-200 transition"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="cursor-pointer flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white text-sm font-semibold shadow-lg shadow-emerald-900/30 disabled:opacity-60 transition"
              >
                <FiSave size={16} />
                {isSubmitting ? "Saving..." : "Save Data"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
};

export default Page;
