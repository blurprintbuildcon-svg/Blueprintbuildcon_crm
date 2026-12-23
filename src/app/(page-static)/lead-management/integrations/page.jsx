"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import Loader from "@/app/components/Loader";

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/api/integrations");
      setIntegrations(res.data?.data || []);
      setEvents(res.data?.recentEvents || []);
    } catch {
      toast.error("Failed to load integrations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleEnabled = async (item) => {
    await axios.put("/api/integrations", { key: item.key, enabled: !item.enabled });
    toast.success(`${item.name} ${item.enabled ? "disabled" : "enabled"}`);
    load();
  };

  const copyWebhook = (path) => {
    const url = `${window.location.origin}${path}`;
    navigator.clipboard?.writeText(url);
    toast.success("Webhook URL copied");
  };

  return (
    <div className="p-5 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Integration Settings</h1>
        <p className="text-sm text-gray-400">
          Connected directly to MongoDB. Configure API keys in backend <code>.env</code> to activate live webhook capture.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader /></div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {integrations.map((item) => (
              <div key={item.key} className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-white">{item.name}</h2>
                    <p className="text-xs text-gray-400 mt-0.5">{item.notes}</p>
                  </div>
                  <span
                    className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold uppercase ${
                      item.apiConfigured
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                        : "bg-red-500/20 text-red-400 border border-red-500/40"
                    }`}
                  >
                    {item.apiConfigured ? "Connected" : "Disconnected"}
                  </span>
                </div>

                <div className="flex items-center justify-between bg-[#1f2937] rounded-lg px-3 py-2 text-xs">
                  <code className="text-emerald-300 truncate">{item.webhookUrl}</code>
                  <button
                    onClick={() => copyWebhook(item.webhookUrl)}
                    className="cursor-pointer ml-2 px-2 py-0.5 rounded bg-gray-700 hover:bg-gray-600 text-white"
                  >
                    Copy
                  </button>
                </div>

                <div className="flex flex-wrap justify-between text-xs text-gray-400 gap-2">
                  <span>API Config: <b className={item.apiConfigured ? "text-emerald-400" : "text-amber-300"}>{item.apiConfigured ? "Configured" : "Pending Env Keys"}</b></span>
                  <span>Captured: <b className="text-white">{item.totalCaptured || 0}</b></span>
                  <span>Last Sync: <b className="text-gray-200">{item.lastSuccessfulSync ? new Date(item.lastSuccessfulSync).toLocaleString("en-IN") : "Never"}</b></span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-800">
                  <button
                    onClick={() => toggleEnabled(item)}
                    className={`cursor-pointer px-3 py-1 rounded-lg text-xs font-medium ${
                      item.enabled
                        ? "bg-emerald-600/20 text-emerald-300 border border-emerald-600/40"
                        : "bg-gray-700 text-gray-300"
                    }`}
                  >
                    {item.enabled ? "Enabled" : "Disabled"}
                  </button>
                  {item.lastError && (
                    <span className="text-xs text-red-400 truncate max-w-xs">{item.lastError}</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Recent Webhook Events */}
          <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
            <h2 className="text-sm font-semibold text-white mb-3">
              Recent Webhook Events ({events.length})
            </h2>
            {events.length === 0 ? (
              <p className="text-xs text-gray-500">
                No webhook events received yet. Real events sent to the webhook URLs above will appear here automatically.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#1f2937] text-gray-300">
                    <tr>
                      <th className="p-2.5">Source</th>
                      <th className="p-2.5">Event ID</th>
                      <th className="p-2.5">Type</th>
                      <th className="p-2.5">Lead ID</th>
                      <th className="p-2.5">Notes</th>
                      <th className="p-2.5">Received</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.map((ev) => (
                      <tr key={ev._id} className="border-t border-gray-800">
                        <td className="p-2.5 text-white font-medium">{ev.source}</td>
                        <td className="p-2.5 font-mono text-gray-400">{ev.eventId}</td>
                        <td className="p-2.5 text-gray-300">{ev.eventType}</td>
                        <td className="p-2.5 text-emerald-400 font-semibold">{ev.createdLeadId || "-"}</td>
                        <td className="p-2.5 text-amber-300">{ev.skippedReason || "Created lead"}</td>
                        <td className="p-2.5 text-gray-500">{new Date(ev.createdAt).toLocaleString("en-IN")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
