"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import toast from "react-hot-toast";
import { LEAD_STAGES } from "@/app/lib/lm/constants";
import { PriorityBadge, SourceBadge } from "@/app/components/lm/Badges";
import Loader from "@/app/components/Loader";

export default function LeadPipelinePage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draggingId, setDraggingId] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/api/leads?limit=200");
      setLeads(res.data?.data || []);
    } catch {
      toast.error("Failed to load pipeline");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDrop = async (targetStage) => {
    if (!draggingId) return;
    const lead = leads.find((l) => l.leadId === draggingId);
    setDraggingId(null);
    if (!lead || lead.status === targetStage) return;

    // Optimistic update
    setLeads((prev) =>
      prev.map((l) => (l.leadId === lead.leadId ? { ...l, status: targetStage } : l))
    );

    try {
      const res = await axios.put(`/api/leads/${lead.leadId}`, {
        status: targetStage,
        performedBy: "Admin",
      });
      if (res.data?.success) {
        toast.success(`${lead.leadId} moved to ${targetStage}`);
      }
    } catch {
      toast.error("Failed to move lead");
      load();
    }
  };

  return (
    <div className="p-5 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Lead Pipeline (Kanban)</h1>
        <p className="text-sm text-gray-400">
          Drag and drop leads between stages — every move saves to MongoDB and logs an activity entry.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader /></div>
      ) : (
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-3 min-w-max">
            {LEAD_STAGES.map((stage) => {
              const stageLeads = leads.filter((l) => l.status === stage.key);
              return (
                <div
                  key={stage.key}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDrop(stage.key)}
                  className="w-64 bg-[#111827] border border-gray-800 rounded-xl flex flex-col max-h-[74vh]"
                >
                  <div className="p-3 border-b border-gray-800 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white uppercase tracking-wide">
                      {stage.label}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-800 text-gray-300 font-semibold">
                      {stageLeads.length}
                    </span>
                  </div>

                  <div className="p-2 space-y-2 overflow-y-auto flex-1">
                    {stageLeads.map((lead) => (
                      <div
                        key={lead.leadId}
                        draggable
                        onDragStart={() => setDraggingId(lead.leadId)}
                        className="bg-[#1f2937] border border-gray-700 hover:border-emerald-500/60 rounded-lg p-3 cursor-grab active:cursor-grabbing space-y-1.5 transition"
                      >
                        <div className="flex justify-between items-start gap-1">
                          <Link
                            href={`/lead-management/leads/${lead.leadId}`}
                            className="text-xs font-semibold text-emerald-400 hover:underline"
                          >
                            {lead.leadId}
                          </Link>
                          <PriorityBadge priority={lead.priority} />
                        </div>
                        <p className="text-sm font-medium text-white truncate">
                          {lead.customerName}
                        </p>
                        <p className="text-[11px] text-gray-400 truncate">
                          {lead.service}
                        </p>
                        <div className="flex justify-between items-center pt-1">
                          <SourceBadge source={lead.source} />
                          <span className="text-[10px] text-gray-400 truncate max-w-[90px]">
                            {lead.assignedEmployeeName || "Unassigned"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
