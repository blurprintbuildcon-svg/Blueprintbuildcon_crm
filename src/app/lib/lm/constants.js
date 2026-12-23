export const LEAD_STAGES = [
  { key: "new", label: "New", color: "bg-slate-500/20 text-slate-300 border-slate-500/40" },
  { key: "assigned", label: "Assigned", color: "bg-indigo-500/20 text-indigo-300 border-indigo-500/40" },
  { key: "contacted", label: "Contacted", color: "bg-blue-500/20 text-blue-300 border-blue-500/40" },
  { key: "interested", label: "Interested", color: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40" },
  { key: "follow_up", label: "Follow-up", color: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
  { key: "negotiation", label: "Negotiation", color: "bg-purple-500/20 text-purple-300 border-purple-500/40" },
  { key: "converted", label: "Converted", color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
  { key: "not_interested", label: "Not Interested", color: "bg-zinc-500/20 text-zinc-300 border-zinc-500/40" },
  { key: "lost", label: "Lost", color: "bg-red-500/20 text-red-400 border-red-500/40" },
];

export const STAGE_MAP = LEAD_STAGES.reduce((acc, s) => {
  acc[s.key] = s;
  return acc;
}, {});

export const LEAD_PRIORITIES = [
  { key: "low", label: "Low", color: "bg-slate-500/20 text-slate-300 border-slate-500/40" },
  { key: "medium", label: "Medium", color: "bg-blue-500/20 text-blue-300 border-blue-500/40" },
  { key: "high", label: "High", color: "bg-orange-500/20 text-orange-300 border-orange-500/40" },
  { key: "urgent", label: "Urgent", color: "bg-red-500/20 text-red-400 border-red-500/40" },
];

export const PRIORITY_MAP = LEAD_PRIORITIES.reduce((acc, p) => {
  acc[p.key] = p;
  return acc;
}, {});

export const DEFAULT_SOURCES = [
  { key: "rcs", name: "RCS", type: "Marketing", category: "Messaging Campaign", badgeColor: "blue", isActive: true, isSystem: true },
  { key: "website", name: "Website", type: "Organic/Paid", category: "Inbound Web", badgeColor: "green", isActive: true, isSystem: true },
  { key: "facebook_ads", name: "Facebook Ads", type: "Paid", category: "Meta Ads", badgeColor: "blue", isActive: true, isSystem: true },
  { key: "instagram_ads", name: "Instagram Ads", type: "Paid", category: "Meta Ads", badgeColor: "purple", isActive: true, isSystem: true },
  { key: "google_ads", name: "Google Ads", type: "Paid", category: "Search Ads", badgeColor: "orange", isActive: true, isSystem: true },
  { key: "whatsapp", name: "WhatsApp", type: "Communication", category: "Direct Chat", badgeColor: "green", isActive: true, isSystem: true },
  { key: "phone_call", name: "Phone Call", type: "Direct", category: "Inbound Call", badgeColor: "cyan", isActive: true, isSystem: true },
  { key: "email", name: "Email", type: "Direct", category: "Inbound Email", badgeColor: "indigo", isActive: true, isSystem: true },
  { key: "referral", name: "Referral", type: "Referral", category: "Partner / Client", badgeColor: "yellow", isActive: true, isSystem: true },
  { key: "manual", name: "Manual", type: "Manual", category: "Offline Entry", badgeColor: "gray", isActive: true, isSystem: true },
];

export const SOURCE_BADGE_CLASSES = {
  blue: "bg-blue-500/20 text-blue-300 border border-blue-500/40",
  green: "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40",
  purple: "bg-purple-500/20 text-purple-300 border border-purple-500/40",
  orange: "bg-orange-500/20 text-orange-300 border border-orange-500/40",
  yellow: "bg-amber-500/20 text-amber-300 border border-amber-500/40",
  gray: "bg-gray-500/20 text-gray-300 border border-gray-500/40",
  cyan: "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40",
  indigo: "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40",
  red: "bg-red-500/20 text-red-300 border border-red-500/40",
};

export const SOURCE_COLOR_BY_KEY = DEFAULT_SOURCES.reduce((acc, s) => {
  acc[s.key] = SOURCE_BADGE_CLASSES[s.badgeColor] || SOURCE_BADGE_CLASSES.gray;
  return acc;
}, {});

export const SOURCE_LABEL_BY_KEY = {
  ...DEFAULT_SOURCES.reduce((acc, s) => {
    acc[s.key] = s.name;
    return acc;
  }, {}),
  meta_ads: "Meta Ads",
  other: "Other",
};

export const FOLLOW_UP_TYPES = ["Phone Call", "WhatsApp", "Email", "Meeting", "Other"];
export const FOLLOW_UP_STATUSES = ["Pending", "Completed", "Rescheduled", "Missed"];

export const INDIAN_STATES = [
  "Maharashtra",
  "Gujarat",
  "Karnataka",
  "Delhi",
  "Tamil Nadu",
  "Telangana",
  "Rajasthan",
  "Uttar Pradesh",
  "Madhya Pradesh",
  "West Bengal",
  "Kerala",
  "Punjab",
];

export const SERVICES_LIST = [
  "Residential Construction",
  "Commercial Construction",
  "Villa / Bungalow Project",
  "Industrial Construction",
  "Renovation & Remodeling",
  "Interior Design",
  "Architectural Planning",
  "Turnkey Project",
];

export const DATE_RANGE_OPTIONS = [
  { key: "all", label: "All Time" },
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "last_7", label: "Last 7 Days" },
  { key: "last_30", label: "Last 30 Days" },
  { key: "this_month", label: "This Month" },
  { key: "prev_month", label: "Previous Month" },
  { key: "custom", label: "Custom Range" },
];

export function computeDateBounds(range, startStr, endStr) {
  const now = new Date();
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

  if (!range || range === "all") return { from: null, to: null };
  if (range === "today") return { from: startOfDay(now), to: endOfDay(now) };
  if (range === "yesterday") {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    return { from: startOfDay(y), to: endOfDay(y) };
  }
  if (range === "last_7") {
    const d = new Date(now);
    d.setDate(d.getDate() - 6);
    return { from: startOfDay(d), to: endOfDay(now) };
  }
  if (range === "last_30") {
    const d = new Date(now);
    d.setDate(d.getDate() - 29);
    return { from: startOfDay(d), to: endOfDay(now) };
  }
  if (range === "this_month") {
    return {
      from: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
      to: endOfDay(now),
    };
  }
  if (range === "prev_month") {
    return {
      from: new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0),
      to: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999),
    };
  }
  if (range === "custom") {
    return {
      from: startStr ? startOfDay(new Date(startStr)) : null,
      to: endStr ? endOfDay(new Date(endStr)) : null,
    };
  }
  return { from: null, to: null };
}

export function formatSourceLabel(key) {
  if (!key) return "Other";
  if (SOURCE_LABEL_BY_KEY[key]) return SOURCE_LABEL_BY_KEY[key];
  return String(key)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatStageLabel(key) {
  return STAGE_MAP[key]?.label || String(key || "New").replace(/_/g, " ");
}

export function formatDateShort(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function todayISODate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
