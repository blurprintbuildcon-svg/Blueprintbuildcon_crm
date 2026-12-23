"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import toast from "react-hot-toast";
import {
  DEFAULT_SOURCES,
  INDIAN_STATES,
  LEAD_PRIORITIES,
  LEAD_STAGES,
  SERVICES_LIST,
  todayISODate,
} from "@/app/lib/lm/constants";

const INITIAL = {
  customerName: "",
  mobile: "",
  alternateMobile: "",
  email: "",
  companyName: "",
  state: "Maharashtra",
  city: "",
  address: "",
  source: "manual",
  subSource: "",
  sourceCategory: "",
  service: "Residential Construction",
  serviceDescription: "",
  priority: "medium",
  status: "new",
  description: "",
  createdAt: todayISODate(),
  campaignName: "",
  campaignId: "",
  adId: "",
  adSetId: "",
  formId: "",
  landingPageUrl: "",
  utmSource: "",
  utmMedium: "",
  utmCampaign: "",
  utmContent: "",
  assignedTo: "",
  assignedDepartment: "",
  assignmentDate: "",
  nextFollowUpDate: "",
  nextFollowUpTime: "",
};

export default function LeadForm() {
  const router = useRouter();
  const [form, setForm] = useState(INITIAL);
  const [sources, setSources] = useState(DEFAULT_SOURCES);
  const [employees, setEmployees] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([
      axios.get("/api/employees"),
      axios.get("/api/campaigns"),
    ])
      .then(([eRes, cRes]) => {
        setEmployees((eRes.data?.data || []).filter((e) => e.role === "employee"));
        setCampaigns(cRes.data?.data || []);
      })
      .catch(() => {});
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (addAnother = false) => {
    if (!form.customerName.trim()) return toast.error("Customer Name is required.");
    if (!/^[0-9+\-\s()]{7,15}$/.test(form.mobile.trim())) {
      return toast.error("Enter a valid Mobile Number.");
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return toast.error("Enter a valid Email address.");
    }
    if (!form.source) return toast.error("Lead Source is required.");
    if (!form.service) return toast.error("Interested Service is required.");

    try {
      setSubmitting(true);
      const res = await axios.post("/api/leads", form);
      if (res.data?.success) {
        toast.success(res.data.message || "Lead saved!");
        if (addAnother) {
          setForm({ ...INITIAL, createdAt: todayISODate() });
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
              ...form,
              allowDuplicate: true,
            });
            if (res2.data?.success) {
              toast.success(res2.data.message || "Lead saved (flagged duplicate).");
              if (addAnother) setForm({ ...INITIAL, createdAt: todayISODate() });
              else router.push("/lead-management/all");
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
  const labelCls = "block text-xs font-medium text-gray-300 mb-1";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      className="max-w-5xl mx-auto p-5 space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-white">Add New Lead</h1>
        <p className="text-sm text-gray-400">
          Unique Lead ID, duplicate detection, and activity log are created automatically.
        </p>
      </div>

      {/* Section 1: Customer Information */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider mb-4">
          1. Customer Information
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Customer Name *</label>
            <input required className={inputCls} value={form.customerName} onChange={(e) => set("customerName", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Mobile Number *</label>
            <input required className={inputCls} value={form.mobile} onChange={(e) => set("mobile", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Alternate Mobile</label>
            <input className={inputCls} value={form.alternateMobile} onChange={(e) => set("alternateMobile", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Email Address</label>
            <input type="email" className={inputCls} value={form.email} onChange={(e) => set("email", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Company Name</label>
            <input className={inputCls} value={form.companyName} onChange={(e) => set("companyName", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>State</label>
            <select className={inputCls} value={form.state} onChange={(e) => set("state", e.target.value)}>
              {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>City</label>
            <input className={inputCls} value={form.city} onChange={(e) => set("city", e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Address</label>
            <input className={inputCls} value={form.address} onChange={(e) => set("address", e.target.value)} />
          </div>
        </div>
      </div>

      {/* Section 2: Lead Information */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider mb-4">
          2. Lead Information
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Lead Source *</label>
            <select
              required
              className={inputCls}
              value={form.source}
              onChange={(e) => {
                const next = e.target.value;
                setForm((f) => ({
                  ...f,
                  source: next,
                  subSource: next === "rcs" ? f.subSource : "",
                }));
              }}
            >
              {sources.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}
            </select>
          </div>
          {form.source === "rcs" && (
            <div>
              <label className={labelCls}>RCS Sub-Source</label>
              <select
                className={inputCls}
                value={form.subSource}
                onChange={(e) => set("subSource", e.target.value)}
              >
                <option value="">-- Select RCS Sub-Source --</option>
                <option value="whatsapp">WhatsApp Lead</option>
                <option value="website">Website Lead</option>
              </select>
            </div>
          )}
          <div>
            <label className={labelCls}>Source Category</label>
            <input className={inputCls} value={form.sourceCategory} onChange={(e) => set("sourceCategory", e.target.value)} placeholder="e.g. Paid Social" />
          </div>
          <div>
            <label className={labelCls}>Interested Service *</label>
            <select required className={inputCls} value={form.service} onChange={(e) => set("service", e.target.value)}>
              {SERVICES_LIST.map((sv) => <option key={sv} value={sv}>{sv}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Lead Priority</label>
            <select className={inputCls} value={form.priority} onChange={(e) => set("priority", e.target.value)}>
              {LEAD_PRIORITIES.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Lead Status</label>
            <select className={inputCls} value={form.status} onChange={(e) => set("status", e.target.value)}>
              {LEAD_STAGES.map((st) => <option key={st.key} value={st.key}>{st.label}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Creation Date</label>
            <input type="date" className={inputCls} value={form.createdAt} onChange={(e) => set("createdAt", e.target.value)} />
          </div>
          <div className="md:col-span-3">
            <label className={labelCls}>Lead / Service Description</label>
            <textarea rows={2} className={inputCls} value={form.description} onChange={(e) => set("description", e.target.value)} />
          </div>
        </div>
      </div>

      {/* Section 3: Marketing / UTM */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider mb-4">
          3. Marketing Information
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Campaign</label>
            <select
              className={inputCls}
              value={form.campaignId}
              onChange={(e) => {
                const cmp = campaigns.find((c) => c.campaignId === e.target.value);
                setForm((f) => ({
                  ...f,
                  campaignId: e.target.value,
                  campaignName: cmp?.campaignName || "",
                }));
              }}
            >
              <option value="">-- Select Campaign --</option>
              {campaigns.map((c) => (
                <option key={c.campaignId} value={c.campaignId}>
                  {c.campaignName} ({c.campaignId})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Ad ID</label>
            <input className={inputCls} value={form.adId} onChange={(e) => set("adId", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Ad Set ID</label>
            <input className={inputCls} value={form.adSetId} onChange={(e) => set("adSetId", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Form ID</label>
            <input className={inputCls} value={form.formId} onChange={(e) => set("formId", e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Landing Page URL</label>
            <input className={inputCls} value={form.landingPageUrl} onChange={(e) => set("landingPageUrl", e.target.value)} placeholder="https://..." />
          </div>
          <div>
            <label className={labelCls}>UTM Source</label>
            <input className={inputCls} value={form.utmSource} onChange={(e) => set("utmSource", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>UTM Medium</label>
            <input className={inputCls} value={form.utmMedium} onChange={(e) => set("utmMedium", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>UTM Campaign / Content</label>
            <input className={inputCls} value={form.utmCampaign} onChange={(e) => set("utmCampaign", e.target.value)} />
          </div>
        </div>
      </div>

      {/* Section 4: Assignment */}
      <div className="bg-[#111827] border border-gray-800 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider mb-4">
          4. Assignment & Follow-up
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className={labelCls}>Assigned Employee</label>
            <select
              className={inputCls}
              value={form.assignedTo}
              onChange={(e) => {
                const emp = employees.find((x) => x.employeeId === e.target.value);
                setForm((f) => ({
                  ...f,
                  assignedTo: e.target.value,
                  assignedDepartment: emp?.department || "",
                }));
              }}
            >
              <option value="">Unassigned</option>
              {employees.map((e) => (
                <option key={e.employeeId} value={e.employeeId}>{e.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Department</label>
            <input className={inputCls} value={form.assignedDepartment} onChange={(e) => set("assignedDepartment", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Next Follow-up Date</label>
            <input type="date" className={inputCls} value={form.nextFollowUpDate} onChange={(e) => set("nextFollowUpDate", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Follow-up Time</label>
            <input type="time" className={inputCls} value={form.nextFollowUpTime} onChange={(e) => set("nextFollowUpTime", e.target.value)} />
          </div>
        </div>
      </div>

      {/* Actions */}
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
