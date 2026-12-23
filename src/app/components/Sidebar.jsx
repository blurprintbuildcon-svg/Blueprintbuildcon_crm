"use client";
import React, { useState } from "react";
import { SiDatabricks } from "react-icons/si";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { AiOutlineDashboard } from "react-icons/ai";
import {
  FaCloudUploadAlt,
  FaChevronDown,
  FaChevronUp,
  FaUsersCog,
} from "react-icons/fa";
import { IoMdLogOut } from "react-icons/io";
import axios from "axios";

const LEAD_MENU_ITEMS = [
  { label: "Lead Dashboard", href: "/lead-management" },
  { label: "All Leads", href: "/lead-management/all" },
  { label: "Add New Lead", href: "/lead-management/add" },
  { label: "RCS Leads", href: "/lead-management/rcs" },
  { label: "Website Leads", href: "/lead-management/website" },
  { label: "Meta Ads Leads", href: "/lead-management/meta-ads" },
  { label: "Google Ads Leads", href: "/lead-management/google-ads" },
  { label: "WhatsApp Leads", href: "/lead-management/whatsapp" },
  { label: "Manual Leads", href: "/lead-management/manual" },
  { label: "Lead Pipeline", href: "/lead-management/pipeline" },
  { label: "Lead Assignment", href: "/lead-management/assignment" },
  { label: "Follow-up Mgmt", href: "/lead-management/follow-ups" },
  { label: "Campaign Mgmt", href: "/lead-management/campaigns" },
  { label: "Lead Sources", href: "/lead-management/sources" },
  { label: "Lead Analytics", href: "/lead-management/analytics" },
  { label: "Integrations", href: "/lead-management/integrations" },
  { label: "Employee View", href: "/lead-management/employee-dashboard" },
];

const handleLogout = async () => {
  try {
    await axios.post("/api/logout");
    window.location.href = "/login";
  } catch (err) {
    console.error("Logout failed", err);
  }
};

const Sidebar = () => {
  const pathname = usePathname();
  const isLeadSection = pathname?.startsWith("/lead-management");
  const [leadOpen, setLeadOpen] = useState(isLeadSection || true);

  return (
    <section className="fixed top-0 left-0 z-30 h-screen w-36 py-5 bg-[#111827] text-white shadow-lg flex flex-col overflow-y-auto gap-3 border-r border-gray-800">
      {/* Dashboard */}
      <div
        className={`w-[90%] mx-auto group border-y border-gray-700 ${
          pathname === "/" ? "bg-gray-700" : ""
        } hover:bg-gray-700 rounded-lg transition`}
      >
        <Link href="/" className="flex flex-col items-center py-2.5">
          <AiOutlineDashboard
            size={28}
            className="mb-1 group-hover:text-emerald-400"
          />
          <span className="text-xs font-medium">Dashboard</span>
        </Link>
      </div>

      {/* Data */}
      <div
        className={`w-[90%] mx-auto group border-y border-gray-700 ${
          pathname?.startsWith("/data") ? "bg-gray-700" : ""
        } hover:bg-gray-700 rounded-lg transition`}
      >
        <Link href="/data" className="flex flex-col items-center py-2.5">
          <SiDatabricks
            size={26}
            className="mb-1 group-hover:text-emerald-400"
          />
          <span className="text-xs font-medium">Data</span>
        </Link>
      </div>

      {/* Platform (renamed from MCA Data) */}
      <div
        className={`w-[90%] mx-auto group border-y border-gray-700 ${
          pathname?.startsWith("/mca-data") ? "bg-gray-700" : ""
        } hover:bg-gray-700 rounded-lg transition`}
      >
        <Link href="/mca-data" className="flex flex-col items-center py-2.5">
          <SiDatabricks
            size={26}
            className="mb-1 group-hover:text-emerald-400"
          />
          <span className="text-xs font-medium">Platform</span>
        </Link>
      </div>

      {/* Upload CSV */}
      <div
        className={`w-[90%] mx-auto group border-y border-gray-700 ${
          pathname?.startsWith("/upload-csv") ? "bg-gray-700" : ""
        } hover:bg-gray-700 rounded-lg transition`}
      >
        <Link href="/upload-csv" className="flex flex-col items-center py-2.5">
          <FaCloudUploadAlt
            size={28}
            className="mb-1 group-hover:text-emerald-400"
          />
          <span className="text-xs font-medium">Upload CSV</span>
        </Link>
      </div>

      {/* LEAD MANAGEMENT */}
      <div className="w-[92%] mx-auto border-y border-emerald-700/60 rounded-lg bg-[#0b1220]">
        <button
          type="button"
          onClick={() => setLeadOpen((v) => !v)}
          className={`w-full flex flex-col items-center py-2.5 px-1 cursor-pointer rounded-t-lg transition ${
            isLeadSection
              ? "bg-emerald-700/30 text-emerald-300"
              : "hover:bg-gray-800 text-gray-200"
          }`}
        >
          <FaUsersCog size={24} className="mb-1 text-emerald-400" />
          <span className="text-[10px] font-bold tracking-wider text-center leading-tight">
            LEAD MANAGEMENT
          </span>
          {leadOpen ? (
            <FaChevronUp size={10} className="mt-1 text-gray-400" />
          ) : (
            <FaChevronDown size={10} className="mt-1 text-gray-400" />
          )}
        </button>

        {leadOpen && (
          <nav className="flex flex-col py-1 px-1 gap-0.5">
            {LEAD_MENU_ITEMS.map((item) => {
              const active =
                item.href === "/lead-management"
                  ? pathname === item.href
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-[11px] px-2 py-1.5 rounded-md transition truncate ${
                    active
                      ? "bg-emerald-600 text-white font-semibold"
                      : "text-gray-300 hover:bg-gray-800 hover:text-emerald-300"
                  }`}
                  title={item.label}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      {/* Logout */}
      <div className="w-[90%] mx-auto mt-auto group border-y border-gray-700 hover:bg-gray-700 rounded-lg transition">
        <button
          onClick={handleLogout}
          className="flex flex-col w-full text-white text-xs items-center rounded-md py-2.5 cursor-pointer hover:bg-[#334155]"
        >
          <IoMdLogOut size={26} className="mb-1 group-hover:text-emerald-400" />
          Logout
        </button>
      </div>
    </section>
  );
};

export default Sidebar;
