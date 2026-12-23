"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function LMNavbar() {
  const pathname = usePathname();

  return (
    <nav className="bg-[#1f2937]/95 backdrop-blur-md shadow-lg border-b border-gray-700/70 px-5 py-2.5 w-full">
      <div className="flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/lead-management"
            className="text-base sm:text-lg font-semibold text-white whitespace-nowrap hover:text-emerald-400 transition"
          >
            🎯 Lead Management
          </Link>
          <div className="hidden md:flex items-center gap-1">
            {[
              { label: "Dashboard", href: "/lead-management" },
              { label: "All Leads", href: "/lead-management/all" },
              { label: "Pipeline", href: "/lead-management/pipeline" },
              { label: "Follow-ups", href: "/lead-management/follow-ups" },
              { label: "Analytics", href: "/lead-management/analytics" },
            ].map((item) => {
              const active =
                item.href === "/lead-management"
                  ? pathname === item.href
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition whitespace-nowrap ${
                    active
                      ? "bg-emerald-600/30 text-emerald-300 border border-emerald-500/40"
                      : "text-gray-300 hover:text-white hover:bg-gray-700/60"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/lead-management/add"
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition shadow-sm"
          >
            + Add New Lead
          </Link>
        </div>
      </div>
    </nav>
  );
}
