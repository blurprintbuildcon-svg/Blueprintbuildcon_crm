"use client";
import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="bg-[#1f2937]/90 backdrop-blur-md shadow-lg border-b border-gray-700/60 px-6 py-3 w-full">
      <div className="flex justify-between items-center gap-4 w-full">
        <Link
          href="/data"
          className="text-base sm:text-lg font-semibold text-gray-100 tracking-wide hover:text-emerald-400 transition whitespace-nowrap"
        >
          📊 Data Dashboard
        </Link>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/data/add-data"
            className="px-4 py-1.5 rounded-lg cursor-pointer text-sm
                       bg-blue-600 hover:bg-blue-500 
                       text-white font-medium shadow-sm 
                       transition-all duration-200 whitespace-nowrap"
          >
            + Add New Data
          </Link>

          <Link
            href="/data/bulk-upload"
            className="px-4 py-1.5 rounded-lg cursor-pointer text-sm
                       bg-emerald-600 hover:bg-emerald-500 
                       text-white font-medium shadow-sm 
                       transition-all duration-200 whitespace-nowrap"
          >
            ⬆ Bulk Upload
          </Link>
        </div>
      </div>
    </nav>
  );
}
