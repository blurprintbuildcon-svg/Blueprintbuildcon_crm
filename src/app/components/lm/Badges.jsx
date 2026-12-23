"use client";
import {
  PRIORITY_MAP,
  SOURCE_COLOR_BY_KEY,
  STAGE_MAP,
  formatSourceLabel,
} from "@/app/lib/lm/constants";

export function SourceBadge({ source }) {
  const cls =
    SOURCE_COLOR_BY_KEY[source] ||
    "bg-gray-500/20 text-gray-300 border border-gray-500/40";
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${cls}`}>
      {formatSourceLabel(source)}
    </span>
  );
}

export function StatusBadge({ status }) {
  const item = STAGE_MAP[status] || {
    label: status || "New",
    color: "bg-slate-500/20 text-slate-300 border-slate-500/40",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${item.color}`}
    >
      {item.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const item = PRIORITY_MAP[priority] || PRIORITY_MAP.medium;
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${item.color}`}
    >
      {item.label}
    </span>
  );
}
