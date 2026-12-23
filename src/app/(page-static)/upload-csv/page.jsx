"use client";
import React, { useEffect, useState } from "react";
import Papa from "papaparse";
import axios from "axios";
import Link from "next/link";
import Loader from "@/app/components/Loader";
import { LEAD_FIELDS } from "@/app/lib/leadFields";

export default function CRMPage() {
  const [loading, setLoading] = useState(false);
  const [csvData, setCsvData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredData, setFilteredData] = useState([]);

  const fetchdatas = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/api/file-upload");
      const leads = res.data.leads || [];
      setCsvData(leads);
      setFilteredData(leads);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching Csv Data:", err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchdatas();
  }, []);

  const getFieldValue = (row, field) =>
    row[field.key] ?? row[field.label] ?? "";

  const handleSearch = () => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) {
      setFilteredData(csvData);
      return;
    }
    const result = csvData.filter((val) =>
      LEAD_FIELDS.some((field) =>
        String(getFieldValue(val, field)).toLowerCase().includes(q)
      )
    );
    setFilteredData(result);
  };

  const exportCSV = (data) => {
    if (!data || data.length === 0) return;
    const rows = data.map((row) =>
      LEAD_FIELDS.reduce((acc, field) => {
        acc[field.label] = getFieldValue(row, field);
        return acc;
      }, {})
    );
    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "crm-data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="pt-24 bg-[#0d0d0d] min-h-screen w-full px-6">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <h4 className="text-3xl text-white font-bold tracking-wide">
          CSV Data Management
        </h4>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <input
            type="text"
            placeholder="Search CSV data..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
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
          <button
            onClick={() => exportCSV(filteredData)}
            disabled={filteredData.length === 0}
            className="cursor-pointer px-4 py-2 rounded-xl border border-green-400 text-green-300 hover:bg-green-500 hover:text-black disabled:opacity-50 font-semibold transition whitespace-nowrap"
          >
            Export CSV
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center p-10">
          <Loader />
        </div>
      ) : filteredData.length !== 0 ? (
        <div className="w-full pb-8 overflow-x-auto max-h-[75vh] rounded-2xl">
          <div className="min-w-max rounded-2xl backdrop-blur-md shadow-lg">
            <table className="border-separate border-spacing-0 rounded-2xl w-full text-sm">
              <thead className="bg-[#374151]/90 text-gray-200 font-medium sticky top-0 z-10">
                <tr>
                  {LEAD_FIELDS.map((field, i) => (
                    <th
                      key={field.key}
                      className={`border border-gray-600 px-4 py-3 text-left whitespace-nowrap ${
                        i === 0 ? "rounded-tl-2xl" : ""
                      } ${
                        i === LEAD_FIELDS.length - 1 ? "rounded-tr-2xl" : ""
                      }`}
                    >
                      {field.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredData.map((data, idx) => (
                  <tr
                    key={data.id || idx}
                    className={`transition hover:bg-[#2a3546]/70 ${
                      idx % 2 === 0 ? "bg-[#1f2937]/60" : "bg-[#111827]/60"
                    }`}
                  >
                    {LEAD_FIELDS.map((field) => {
                      const val = getFieldValue(data, field);
                      return (
                        <td
                          key={field.key}
                          className={`px-4 py-3 text-gray-200 border border-gray-600 ${
                            field.type === "textarea"
                              ? "max-w-xs truncate"
                              : "whitespace-nowrap"
                          }`}
                          title={field.type === "textarea" ? val : undefined}
                        >
                          {field.key === "quotationAmount" && val
                            ? `₹${val}`
                            : val || "-"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="flex justify-center items-center mt-20">
          <div className="flex flex-col items-center bg-gray-800/70 backdrop-blur-lg border border-gray-700 rounded-2xl p-8 shadow-lg max-w-md w-full">
            <h2 className="text-2xl font-semibold text-emerald-400 mb-3">
              OOOPS! No Data Found
            </h2>
            <p className="text-white">
              Looks like you haven&apos;t uploaded any data.
            </p>
            <Link
              href="/upload-csv/add-csv"
              className="mt-6 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition"
            >
              + Upload CSV
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
