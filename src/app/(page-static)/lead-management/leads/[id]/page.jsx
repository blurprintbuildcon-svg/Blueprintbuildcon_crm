"use client";
import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import toast from "react-hot-toast";
import { PriorityBadge, SourceBadge, StatusBadge } from "@/app/components/lm/Badges";
import Loader from "@/app/components/Loader";
import {
  FOLLOW_UP_TYPES,
  LEAD_STAGES,
  formatDateShort,
  formatSourceLabel,
  todayISODate,
} from "@/app/lib/lm/constants";

export default function LeadDetailsPage() {
  const params = useParams();
  const id = params?.id;
  const [lead, setLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [fu, setFu] = useState({
    followUpDate: todayISODate(),
    followUpTime: "10:00",
    type: "Phone Call",
    remarks: "",
  });

  const load = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [leadRes, empRes] = await Promise.all([
        axios.get(`/api/leads/${id}`),
        axios.get("/api/employees"),
      ]);
      setLead(leadRes.data.data);
      setActivities(leadRes.data.activities || []);
      setFollowUps(leadRes.data.followUps || []);
      setAssignments(leadRes.data.assignments || []);
      setEmployees((empRes.data?.data || []).filter((e) => e.role === "employee"));
    } catch {
      toast.error("Failed to load lead details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const updateStatus = async (status) => {
    const res = await axios.put(`/api/leads/${lead.leadId}`, { status, performedBy: "Admin" });
    if (res.data?.success) {
      toast.success(`Status updated to ${status}`);
      load();
    }
  };

  const assignTo = async (employeeId) => {
    if (!employeeId) return;
    const res = await axios.put(`/api/leads/${lead.leadId}`, {
      assignedTo: employeeId,
      performedBy: "Admin",
    });
    if (res.data?.success) {
      toast.success(res.data.message);
      load();
    }
  };

  const addNote = async (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    await axios.put(`/api/leads/${lead.leadId}`, { note, performedBy: "Admin" });
    toast.success("Note added");
    setNote("");
    load();
  };

  const scheduleFollowUp = async (e) => {
    e.preventDefault();
    await axios.post("/api/follow-ups", {
      leadId: lead.leadId,
      customerName: lead.customerName,
      assignedTo: lead.assignedTo,
      ...fu,
    });
    toast.success("Follow-up scheduled");
    setFu({ followUpDate: todayISODate(), followUpTime: "10:00", type: "Phone Call", remarks: "" });
    load();
  };

  if (loading) return <div className="flex justify-center py-20"><Loader /></div>;
  if (!lead) return <div className="p-8 text-center text-gray-300">Lead not found.</div>;

  return (
    <div className="p-5 space-y-5 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/lead-management/all" className="text-xs text-gray-400 hover:text-emerald-400">
            ← Back to All Leads
          </Link>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <h1 className="text-2xl font-bold text-white">{lead.customerName}</h1>
            <span className="text-sm font-mono text-emerald-400">{lead.leadId}</span>
            <SourceBadge source={lead.source} />
            <StatusBadge status={lead.status} />
            <PriorityBadge priority={lead.priority} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={lead.status}
            onChange={(e) => updateStatus(e.target.value)}
            className="bg-[#1f2937] border border-gray-600 rounded-lg px-3 py-1.5 text-sm text-white"
          >
            {LEAD_STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
          <select
            value={lead.assignedTo || ""}
            onChange={(e) => assignTo(e.target.value)}
            className="bg-[#1f2937] border border-gray-600 rounded-lg px-3 py-1.5 text-sm text-white"
          >
            <option value="">Assign Employee...</option>
            {employees.map((e) => <option key={e.employeeId} value={e.employeeId}>{e.name}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left Column */}
        <div className="space-y-4">
          <div className="bg-[#111827] border border-gray-800 rounded-xl p-4 space-y-1.5 text-sm">
            <h2 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-2">
              All Lead Details (25 Fields)
            </h2>
            <p><span className="text-gray-400">Lead ID:</span> {lead.leadId}</p>
            <p><span className="text-gray-400">Lead Source:</span> {formatSourceLabel(lead.leadSource || lead.source)}</p>
            {lead.subSource && <p><span className="text-gray-400">RCS Sub-Source:</span> {lead.subSource}</p>}
            <p><span className="text-gray-400">Call Status:</span> {lead.callStatus || "-"}</p>
            <p><span className="text-gray-400">Customer Name:</span> {lead.customerName}</p>
            <p><span className="text-gray-400">Mobile Number:</span> {lead.mobileNumber || lead.mobile}</p>
            <p><span className="text-gray-400">Call Follow Ups:</span> {lead.callFollowUps || "-"}</p>
            <p><span className="text-gray-400">Project Type:</span> {lead.projectType || lead.service || "-"}</p>
            <p><span className="text-gray-400">Construction Requirement:</span> {lead.constructionRequirement || "-"}</p>
            <p><span className="text-gray-400">City:</span> {lead.city || "-"}</p>
            <p><span className="text-gray-400">Number of Floors:</span> {lead.numberOfFloors || "-"}</p>
            <p><span className="text-gray-400">Map / Drawing Available:</span> {lead.mapDrawingAvailable || "-"}</p>
            <p><span className="text-gray-400">Expected Start Date:</span> {lead.expectedStartDate || "-"}</p>
            <p><span className="text-gray-400">Decision Maker:</span> {lead.decisionMaker || "-"}</p>
            <p><span className="text-gray-400">Previous Contractor Discussion:</span> {lead.previousContractorDiscussion || "-"}</p>
            <p><span className="text-gray-400">Customer Requirement / Notes:</span> {lead.customerRequirementNotes || lead.description || "-"}</p>
            <p><span className="text-gray-400">Lead Status:</span> {lead.leadStatus || lead.status || "-"}</p>
            <p><span className="text-gray-400">Site Visit Status:</span> {lead.siteVisitStatus || "-"}</p>
            <p><span className="text-gray-400">Site Visit Date:</span> {lead.siteVisitDate || "-"}</p>
            <p><span className="text-gray-400">Quotation Status:</span> {lead.quotationStatus || "-"}</p>
            <p><span className="text-gray-400">Quotation Amount (₹):</span> {lead.quotationAmount ? `₹${lead.quotationAmount}` : "-"}</p>
            <p><span className="text-gray-400">Last Follow-up Date:</span> {lead.lastFollowUpDate || "-"}</p>
            <p><span className="text-gray-400">Next Follow-up Date:</span> {lead.nextFollowUpDate || "-"}</p>
            <p><span className="text-gray-400">Follow-up Remarks:</span> {lead.followUpRemarks || "-"}</p>
            <p><span className="text-gray-400">Assigned To:</span> {lead.assignedEmployeeName || lead.assignedTo || "Unassigned"}</p>
            <p><span className="text-gray-400">Final Outcome:</span> {lead.finalOutcome || "-"}</p>
          </div>

          <div className="bg-[#111827] border border-gray-800 rounded-xl p-4 space-y-2 text-sm">
            <h2 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Source & Attribution</h2>
            <p><span className="text-gray-400">Original Source:</span> {formatSourceLabel(lead.firstSource)}</p>
            <p><span className="text-gray-400">Latest Source:</span> {formatSourceLabel(lead.latestSource)}</p>
            <p><span className="text-gray-400">Campaign:</span> {lead.campaignName || "-"} {lead.campaignId && `(${lead.campaignId})`}</p>
            {lead.adId && <p><span className="text-gray-400">Ad ID:</span> {lead.adId}</p>}
            {lead.formId && <p><span className="text-gray-400">Form ID:</span> {lead.formId}</p>}
            {lead.landingPageUrl && <p className="truncate"><span className="text-gray-400">Landing Page:</span> {lead.landingPageUrl}</p>}
            {lead.utmSource && <p><span className="text-gray-400">UTM:</span> {lead.utmSource} / {lead.utmMedium || "-"} / {lead.utmCampaign || "-"}</p>}
          </div>

          <div className="bg-[#111827] border border-gray-800 rounded-xl p-4 space-y-2 text-sm">
            <h2 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Assignment History</h2>
            <p><span className="text-gray-400">Current Owner:</span> {lead.assignedEmployeeName || "Unassigned"}</p>
            <div className="space-y-1.5 pt-2">
              {assignments.length === 0 ? (
                <p className="text-xs text-gray-500">No assignment history yet.</p>
              ) : (
                assignments.map((a) => (
                  <div key={a._id} className="text-xs bg-[#1f2937] rounded p-2">
                    <span className="text-white font-medium">{a.assignedEmployeeName}</span>
                    <span className="text-gray-400"> ({a.strategy})</span>
                    <div className="text-gray-500">{formatDateShort(a.assignedAt)}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Middle & Right */}
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form onSubmit={addNote} className="bg-[#111827] border border-gray-800 rounded-xl p-4 space-y-2">
              <h2 className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Add Internal Note</h2>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Log call summary or customer feedback..."
                className="w-full rounded-lg bg-[#1f2937] border border-gray-700 p-2 text-sm text-white"
              />
              <button className="cursor-pointer px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white">
                Save Note
              </button>
            </form>

            <form onSubmit={scheduleFollowUp} className="bg-[#111827] border border-gray-800 rounded-xl p-4 space-y-2">
              <h2 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Schedule Follow-up</h2>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={fu.followUpDate} onChange={(e) => setFu((p) => ({ ...p, followUpDate: e.target.value }))} className="rounded bg-[#1f2937] border border-gray-700 p-1.5 text-xs text-white" />
                <input type="time" value={fu.followUpTime} onChange={(e) => setFu((p) => ({ ...p, followUpTime: e.target.value }))} className="rounded bg-[#1f2937] border border-gray-700 p-1.5 text-xs text-white" />
              </div>
              <select value={fu.type} onChange={(e) => setFu((p) => ({ ...p, type: e.target.value }))} className="w-full rounded bg-[#1f2937] border border-gray-700 p-1.5 text-xs text-white">
                {FOLLOW_UP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <input value={fu.remarks} onChange={(e) => setFu((p) => ({ ...p, remarks: e.target.value }))} placeholder="Remarks..." className="w-full rounded bg-[#1f2937] border border-gray-700 p-1.5 text-xs text-white" />
              <button className="cursor-pointer px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white">
                Schedule
              </button>
            </form>
          </div>

          {/* Follow-up Records */}
          <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
            <h2 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-3">
              Follow-up Records ({followUps.length})
            </h2>
            {followUps.length === 0 ? (
              <p className="text-xs text-gray-500">No follow-ups recorded.</p>
            ) : (
              <div className="space-y-2">
                {followUps.map((f) => (
                  <div key={f._id} className="flex flex-wrap justify-between items-center bg-[#1f2937] rounded-lg p-2.5 text-xs gap-2">
                    <div>
                      <span className="font-semibold text-white">{f.type}</span>
                      <span className="text-gray-400"> • {f.followUpDate} {f.followUpTime}</span>
                      {f.remarks && <p className="text-gray-300 mt-0.5">{f.remarks}</p>}
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-gray-700 text-gray-200">{f.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Activity Timeline */}
          <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
            <h2 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-3">
              Lead Activity Timeline ({activities.length})
            </h2>
            <div className="space-y-3 border-l border-gray-700 pl-4">
              {activities.map((act) => (
                <div key={act._id} className="relative text-xs">
                  <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <p className="text-white font-semibold">{act.title}</p>
                  {act.description && <p className="text-gray-300 mt-0.5">{act.description}</p>}
                  <p className="text-gray-500 mt-0.5">
                    By {act.performedBy} • {new Date(act.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
