"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import toast from "react-hot-toast";
import { EMPTY_LEAD, LEAD_FIELDS } from "@/app/lib/leadFields";

const SOURCE_OPTIONS = [
  { key: "rcs_call", label: "RCS - Call", source: "rcs", subSource: "call" },
  { key: "rcs_email", label: "RCS - Email", source: "rcs", subSource: "email" },
  { key: "rcs_whatsapp", label: "RCS - WhatsApp", source: "rcs", subSource: "whatsapp" },
  { key: "website", label: "Website Leads", source: "website", subSource: "" },
  { key: "meta_ads", label: "Meta Ads Leads", source: "facebook_ads", subSource: "" },
  { key: "google_ads", label: "Google Ads Leads", source: "google_ads", subSource: "" },
  { key: "whatsapp", label: "WhatsApp Leads", source: "whatsapp", subSource: "" },
  { key: "manual", label: "Manual Leads", source: "manual", subSource: "" },
  { key: "referral", label: "Referral", source: "referral", subSource: "" },
  { key: "other", label: "Other", source: "other", subSource: "" },
];

export default function LeadForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    ...EMPTY_LEAD,
    leadSource: "manual",
    subSource: "",
  });
  const [employees, setEmployees] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    axios
      .get("/api/employees")
      .then((res) => {
        setEmployees((res.data?.data || []).filter((e) => e.role === "employee"));
      })
      .catch(() => {});
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (addAnother = false) => {
    const selectedSource = SOURCE_OPTIONS.find((o) => o.key === form.leadSource);
    const payload = {
      ...form,
      mobile: form.mobileNumber,
      source: selectedSource?.source || form.leadSource || "manual",
      subSource: selectedSource?.subSource ?? form.subSource ?? "",
      leadSource: selectedSource?.label || form.leadSource || "",
      service: form.projectType || "",
    };

    try {
      setSubmitting(true);
      const res = await axios.post("/api/leads", payload);
      if (res.data?.success) {
        toast.success(res.data.message || "Lead saved!");
        if (addAnother) {
          setForm({ ...EMPTY_LEAD, leadSource: "manual", subSource: "" });
        } else {
          router.push("/lead-management/all");
        }
      }
    } catch (err) {
      if (err.response?.status === 409) {
        const proceed = confirm(
          `${err.response.data.error}\n\nDo you still want to save this as a duplicate lead?`
        );
        if (proceed) {
          try {
            const res2 = await axios.post("/api/leads", {
              ...payload,
              allowDuplicate: true,
            });
            if (res2.data?.success) {
              toast.success(res2.data.message || "Lead saved (flagged duplicate).");
              if (addAnother) {
                setForm({ ...EMPTY_LEAD, leadSource: "manual", subSource: "" });
              } else {
                router.push("/lead-management/all");
              }
            }
          } catch (e2) {
            toast.error(e2.response?.data?.error || "Failed to save lead.");
          }
        }
      } else {
        toast.error(err.response?.data?.error || "Failed to save lead.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    "w-full bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500";
  const labelCls = "block text-xs font-semibold text-emerald-400 mb-1";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      className="max-w-6xl mx-auto p-5 space-y-5"
    >
      <div>
        <h1 className="text-2xl font-bold text-white">Add New Lead</h1>
        <p className="text-sm text-gray-400">
          All 25 standard CRM fields. Leave Lead ID blank to auto-generate.
        </p>
      </div>

      <div className="bg-[#111827] border border-gray-800 rounded-xl p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {LEAD_FIELDS.map((field) => {
            if (field.key === "leadSource") {
              return (
                <div key={field.key}>
                  <label className={labelCls}>{field.label}</label>
                  <select
                    className={inputCls}
                    value={form.leadSource}
                    onChange={(e) => {
                      const val = e.target.value;
                      const match = SOURCE_OPTIONS.find((o) => o.key === val);
                      setForm((f) => ({
                        ...f,
                        leadSource: val,
                        subSource: match?.subSource || "",
                      }));
                    }}
                  >
                    <option value="">-- Select Lead Source --</option>
                    {SOURCE_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              );
            }

            if (field.key === "assignedTo" && employees.length > 0) {
              return (
                <div key={field.key}>
                  <label className={labelCls}>{field.label}</label>
                  <select
                    className={inputCls}
                    value={form.assignedTo}
                    onChange={(e) => set("assignedTo", e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {employees.map((e) => (
                      <option key={e.employeeId} value={e.employeeId}>
                        {e.name} ({e.employeeId})
                      </option>
                    ))}
                  </select>
                </div>
              );
            }

            return (
              <div
                key={field.key}
                className={field.fullWidth ? "md:col-span-2 lg:col-span-3" : ""}
              >
                <label className={labelCls}>{field.label}</label>

                {field.type === "select" ? (
                  <select
                    className={inputCls}
                    value={form[field.key]}
                    onChange={(e) => set(field.key, e.target.value)}
                  >
                    <option value="">-- Select {field.label} --</option>
                    {field.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === "textarea" ? (
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={form[field.key]}
                    onChange={(e) => set(field.key, e.target.value)}
                  />
                ) : (
                  <input
                    type={field.type}
                    required={field.required}
                    className={inputCls}
                    value={form[field.key]}
                    onChange={(e) => set(field.key, e.target.value)}
                    placeholder={
                      field.key === "leadId" ? "Auto-generated if empty" : undefined
                    }
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pb-8">
        <button
          type="button"
          onClick={() => router.back()}
          className="cursor-pointer px-5 py-2.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-sm text-white"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={() => submit(true)}
          className="cursor-pointer px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white disabled:opacity-50"
        >
          Save & Add Another
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="cursor-pointer px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white disabled:opacity-50"
        >
          {submitting ? "Saving..." : "Save Lead"}
        </button>
      </div>
    </form>
  );
}
