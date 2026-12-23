"use client";
import Link from "next/link";

export default function McaNavbar() {
  return (
    <nav className="bg-[#1f2937]/80 backdrop-blur-md shadow-lg px-6 py-3 w-full z-50">
      <div className="flex justify-between items-center max-w-7xl mx-auto">
        <h1 className="text-xl font-bold text-gray-100 tracking-wide">
          📊 Platform Dashboard
        </h1>

        <div className="hidden lg:flex items-center w-[40%] justify-center">
          <Link
            href="/mca-data/mca-data-form"
            className="px-5 py-2 rounded-xl cursor-pointer 
                       bg-blue-500 hover:bg-blue-600 
                       text-white font-semibold shadow-md 
                       transition-all duration-200"
          >
            + Add New Data
          </Link>
        </div>
      </div>
    </nav>
  );
}
