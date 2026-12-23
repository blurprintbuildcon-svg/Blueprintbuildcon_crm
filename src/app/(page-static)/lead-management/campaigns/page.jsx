"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { SourceBadge } from "@/app/components/lm/Badges";
import Loader from "@/app/components/Loader";

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    campaignName: "",
    leadSource: "rcs",
    campaignType: "Lead Generation",
    startDate: "",
    endDate: "",
    budget: "",
    spend: "",
    targetAudience: "",
    description: "",
    status: "active",
  });

  const load = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/api/campaigns");
      setCampaigns(res.data?.data || []);
    } catch {
      toast.error("Failed to load campaigns");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("/api/campaigns", form);
      if (res.data?.success) {
        toast.success("Campaign created");
        setShowForm(false);
        setForm({
          campaignName: "",
          leadSource: "rcs",
          campaignType: "Lead Generation",
          startDate: "",
          endDate: "",
          budget: "",
          spend: "",
          targetAudience: "",
          description: "",
          status: "active",
        });
        load();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to create campaign");
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this campaign?")) return;
    await axios.delete(`/api/campaigns?id=${id}`);
    toast.success("Campaign deleted");
    load();
  };

  return (
    <div className="p-5 space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Campaign Management</h1>
          <p className="text-sm text-gray-400">
            Track campaign spend, attributed leads, conversion rate & Cost Per Lead (CPL = Spend / Attributed Leads)
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="cursor-pointer px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white"
        >
          + Create Campaign
        </button>
      </div>

      {showForm && (
        <form onSubmit={create} className="bg-[#111827] border border-emerald-700/50 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <input required placeholder="Campaign Name" value={form.campaignName} onChange={(e) => setForm((f) => ({ ...f, campaignName: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          <select value={form.leadSource} onChange={(e) => setForm((f) => ({ ...f, leadSource: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
            <option value="rcs">RCS</option>
            <option value="website">Website</option>
            <option value="facebook_ads">Facebook Ads</option>
            <option value="instagram_ads">Instagram Ads</option>
            <option value="google_ads">Google Ads</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="referral">Referral</option>
          </select>
          <input placeholder="Campaign Type" value={form.campaignType} onChange={(e) => setForm((f) => ({ ...f, campaignType: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          <input type="number" placeholder="Budget (₹)" value={form.budget} onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          <input type="number" placeholder="Spend (₹)" value={form.spend} onChange={(e) => setForm((f) => ({ ...f, spend: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          <input placeholder="Target Audience" value={form.targetAudience} onChange={(e) => setForm((f) => ({ ...f, targetAudience: e.target.value }))} className="bg-[#1f2937] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
          <button type="submit" className="md:col-span-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white cursor-pointer">
            Save Campaign
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader /></div>
      ) : (
        <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left min-w-max">
            <thead className="bg-[#1f2937] text-gray-300">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Campaign Name</th>
                <th className="p-3">Source</th>
                <th className="p-3">Budget</th>
                <th className="p-3">Spend</th>
                <th className="p-3">Leads</th>
                <th className="p-3">Assigned</th>
                <th className="p-3">Interested</th>
                <th className="p-3">Converted</th>
                <th className="p-3">Lost</th>
                <th className="p-3">Conv %</th>
                <th className="p-3">CPL (₹)</th>
                <th className="p-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c._id} className="border-t border-gray-800 hover:bg-[#1f2937]/60">
                  <td className="p-3 font-mono text-emerald-400">{c.campaignId}</td>
                  <td className="p-3 text-white font-medium">{c.campaignName}</td>
                  <td className="p-3"><SourceBadge source={c.leadSource} /></td>
                  <td className="p-3 text-gray-300">₹{Number(c.budget || 0).toLocaleString("en-IN")}</td>
                  <td className="p-3 text-gray-300">₹{Number(c.spend || 0).toLocaleString("en-IN")}</td>
                  <td className="p-3 font-bold text-white">{c.totalLeads}</td>
                  <td className="p-3 text-indigo-300">{c.assignedLeads}</td>
                  <td className="p-3 text-cyan-300">{c.interestedLeads}</td>
                  <td className="p-3 text-emerald-400 font-semibold">{c.convertedLeads}</td>
                  <td className="p-3 text-red-400">{c.lostLeads}</td>
                  <td className="p-3 text-emerald-300 font-semibold">{c.conversionRate}%</td>
                  <td className="p-3 text-amber-300 font-semibold">₹{Number(c.costPerLead || 0).toLocaleString("en-IN")}</td>
                  <td className="p-3 text-center">
                    <button onClick={() => remove(c._id)} className="cursor-pointer px-2 py-1 rounded bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white">
                      Del
                    </button>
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
