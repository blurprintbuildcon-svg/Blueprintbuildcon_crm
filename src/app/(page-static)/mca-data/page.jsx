"use client";
import DataEditModal from "@/app/components/DataEditModal";
import Loader from "@/app/components/Loader";
import axios from "axios";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import Papa from "papaparse";

const DataPage = () => {
  const [loading, setLoading] = useState(false);
  const [leads, setLeads] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredLeads, setFilterLeads] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);

  const handleSave = async (updatedLead) => {
    try {
      const res = await axios.put(`/api/data/${updatedLead._id}`, updatedLead);

      if (res.data.success) {
        console.log("Data updated successfully");

        setLeads((prev) =>
          prev.map((l) => (l._id === updatedLead._id ? updatedLead : l))
        );
        setFilterLeads((prev) =>
          prev.map((l) => (l._id === updatedLead._id ? updatedLead : l))
        );

        setIsModalOpen(false);
        window.location.href = "/data";
      }
    } catch (err) {
      console.error("Update failed:", err);
    }
  };

  // 🔹 Fetch all leads
  const getLeads = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/api/mca-data");
      setLeads(res.data.data);
      setFilterLeads(res.data?.data || []);
      setLoading(false);
    } catch (error) {
      console.log(error);
      setLoading(false);
    }
  };

  useEffect(() => {
    getLeads();
  }, []);

  // 🔹 Search filter
  const handleSearch = () => {
    if (searchTerm.trim() === "") {
      setFilterLeads(leads);
    } else {
      const result = leads.filter((val) =>
        val.typeOfSector?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilterLeads(result);
    }
  };

  // 🔹 Delete a lead
  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this record?")) return;
    try {
      const res = await axios.delete(`/api/data/${id}`);
      if (res.data.success) {
        setLeads((prev) => prev.filter((l) => l._id !== id));
        setFilterLeads((prev) => prev.filter((l) => l._id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const exportCSV = (data) => {
    if (!data || data.length === 0) return;

    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "sector-data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <section className="pt-24 bg-[#0d0d0d] min-h-screen w-full px-6">
      {/* Header + Search */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <h4 className="text-3xl text-white font-bold tracking-wide">
          Welcome to Corporate Software Solutions
        </h4>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <input
            type="text"
            placeholder="Search Sector..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2 rounded-xl border border-gray-600 
                     bg-[#111827]/70 text-gray-200 placeholder-gray-500 
                     focus:outline-none focus:ring-2 focus:ring-[#8ee71a]"
          />
          <button
            onClick={handleSearch}
            className="cursor-pointer px-5 py-2 rounded-xl 
                     bg-[#8ee71a] hover:bg-[#91ff01] 
                     text-black font-semibold shadow-md transition"
          >
            Search
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center items-center p-10">
          <Loader />
        </div>
      ) : filteredLeads.length !== 0 ? (
        <div className="w-[98%] pb-8 overflow-x-auto max-h-[75vh] rounded-2xl ">
          <div
            className="min-w-[1200px] rounded-2xl 
                        backdrop-blur-md shadow-lg"
          >
            <table className=" border-separate border-spacing-0 rounded-2xl w-full">
              {/* Table Head */}
              <thead className="bg-[#374151]/80 text-gray-200 font-medium text-sm sticky top-0 z-10">
                <tr>
                  {[
                    "CIN",
                    "ROC_Name",
                    "Email_Id",
                    "Company_Address",
                    "Date_Of_Incorporation",
                    "Company_Name",
                    // "Registration_Number"
                  ].map((heading, i) => (
                    <th
                      key={i}
                      className={`border border-gray-600 px-5 py-3 text-left 
                               ${i === 0 ? "rounded-tl-2xl" : ""} 
                               ${i === 6 ? "rounded-tr-2xl" : ""}`}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              {/* Table Body */}
              <tbody className="rounded-br-2xl rounded-bl-2xl border border-gray-600">
                {filteredLeads.map((lead, idx) => (
                  <tr
                    key={idx}
                    className={`transition hover:bg-[#2a3546]/70 ${
                      idx % 2 === 0 ? "bg-[#1f2937]/60" : "bg-[#111827]/60"
                    }`}
                  >
                    <td className="px-5 py-3 text-gray-200 border border-gray-600">
                      {lead.cin}
                    </td>
                    <td className="px-5 py-3 text-gray-200 border border-gray-600">
                      {lead.rocName}
                    </td>
                    <td className="px-5 py-3 text-gray-200 border border-gray-600">
                      {lead.email}
                    </td>
                    <td className="px-5 py-3 text-gray-200 border border-gray-600">
                      {lead.address}
                    </td>
                    <td className="px-5 py-3 text-gray-200 border border-gray-600">
                      {lead.date}
                    </td>
                    <td className="px-5 py-3 text-gray-200 border border-gray-600">
                      {lead.companyName}
                    </td>
                    {/* <td className="px-5 py-3 text-gray-300 truncate max-w-xs border border-gray-600">
                      {lead.registrationNumber}
                    </td>         */}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {searchTerm && filteredLeads.length !== 0 && 
          <div className="flex justify-center items-center">
            <button onClick={() => exportCSV(filteredLeads)} className="rounded-xl text-white border border-green-300 hover:bg-green-300 hover:text-black transition-all duration-500 py-2 px-3 mt-10 cursor-pointer">
              Download CSV File
            </button>
          </div>}
        </div>
      ) : (
        <div className="flex justify-center items-center mt-20">
          <div className="flex flex-col items-center bg-gray-800/70 backdrop-blur-lg border border-gray-700 rounded-2xl p-8 shadow-lg max-w-md w-full">
            <h2 className="text-2xl font-semibold text-emerald-400 mb-3">
              OOOPS! No Data Found
            </h2>
            <p className="text-white">
              Looks like you haven't uploaded any data.
            </p>
            <Link
              href={"/data/add-data"}
              className="mt-6 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition"
            >
              + Add New Data
            </Link>
          </div>
        </div>
      )}

      {/* 🔹 Edit Modal */}
      {selectedLead && (
        <DataEditModal
          lead={selectedLead}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSave}
        />
      )}
    </section>
  );
};

export default DataPage;
