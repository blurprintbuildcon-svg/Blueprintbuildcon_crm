"use client";
import React from "react";
import { SiDatabricks } from "react-icons/si";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { AiOutlineDashboard } from "react-icons/ai";
import { FaCloudUploadAlt } from "react-icons/fa";
import { IoMdLogOut } from "react-icons/io";
// import { cookies } from "next/headers";
import axios from "axios";

const handleLogout = async () => {
  try {
    await axios.post("/api/logout"); // server clears cookie
    window.location.href = "/login"; // redirect after logout
  } catch (err) {
    console.error("Logout failed", err);
  }
};

const Sidebar = () => {
  const pathname = usePathname();
  return (
    <section className="fixed top-0 left-0 z-20 h-screen w-36 py-10 bg-[#111827] text-white shadow-lg flex flex-col pb-10 overflow-y-auto mx-auto gap-6">

      {/* Dashboard */}
        <div
          className={`w-[90%] mx-auto group border-y border-gray-400 ${
            pathname === "/" ? "bg-gray-700" : ""
          } hover:bg-gray-700 rounded-lg transition`}
        >
          <Link href="/" className="flex flex-col items-center py-3">
            <AiOutlineDashboard
              size={35}
              className="mb-1 group-hover:text-emerald-400"
            />
            <span className="text-xs font-medium">Dashboard</span>
          </Link>
        </div>
      

       <div
          className={`w-[90%] mx-auto group border-y border-gray-400 ${
            pathname === "/data" ? "bg-gray-700" : ""
          } hover:bg-gray-700 rounded-lg transition`}
        >
          <Link href="/data" className="flex flex-col items-center py-3">
            <SiDatabricks
              size={35}
              className="mb-1 group-hover:text-emerald-400"
            />
            <span className="text-xs font-medium">Data</span>
          </Link>
        </div>
{/* MCA Data */}
        <div
          className={`w-[90%] mx-auto group border-y border-gray-400 ${
            pathname === "/mca-data" ? "bg-gray-700" : ""
          } hover:bg-gray-700 rounded-lg transition`}
        >
          <Link href="/mca-data" className="flex flex-col items-center py-3">
            <SiDatabricks
              size={35}
              className="mb-1 group-hover:text-emerald-400"
            />
            <span className="text-xs font-medium">MCA Data</span>
          </Link>
        </div>

         <div
          className={`w-[90%] mx-auto group border-y border-gray-400 ${
            pathname === "/upload-csv" ? "bg-gray-700" : ""
          } hover:bg-gray-700 rounded-lg transition`}
        >
          <Link href="/upload-csv" className="flex flex-col items-center py-3">
            <FaCloudUploadAlt
              size={35}
              className="mb-1 group-hover:text-emerald-400"
            />
            <span className="text-xs font-medium">Upload CSV</span>
          </Link>
        </div>

      <div
          className={`w-[90%] mx-auto group border-y border-gray-400   hover:bg-gray-700 rounded-lg transition`}
        >
          <button
            onClick={handleLogout}
            className="flex flex-col w-full  text-white text-sm items-center mt-2 rounded-md py-2 shadow-x-md cursor-pointer hover:bg-[#334155]"
          >
            <IoMdLogOut
              size={35}
              className="mb-1 group-hover:text-emerald-400"
            />
            Logout
          </button>
        </div>
    </section>
  );
};

export default Sidebar;
