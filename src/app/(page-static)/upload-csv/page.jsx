"use client";
import React, { useEffect, useRef, useState } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import axios from "axios";
import Link from "next/link";
import Loader from "@/app/components/Loader";
import { LEAD_FIELDS } from "@/app/lib/leadFields";

export default function CRMPage() {
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState({ type: "", text: "" });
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

  const uploadRows = async (rows, fileName) => {
    if (!rows || rows.length === 0) {
      setUploadMsg({ type: "error", text: "The selected file is empty." });
      return;
    }
    try {
      setUploading(true);
      setUploadMsg({ type: "", text: "" });
      const res = await axios.post("/api/file-upload", {
        data: rows,
        sourceFile: fileName,
      });
      if (res.data?.success) {
        setUploadMsg({
          type: "success",
          text: res.data.message || `${rows.length} row(s) uploaded successfully.`,
        });
        await fetchdatas();
      } else {
        setUploadMsg({
          type: "error",
          text: res.data?.message || res.data?.error || "Upload failed.",
        });
      }
    } catch (err) {
      console.error("Upload error:", err);
      setUploadMsg({
        type: "error",
        text: err.response?.data?.message || err.response?.data?.error || "Failed to upload file.",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop().toLowerCase();
    if (ext === "csv") {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => uploadRows(results.data, file.name),
        error: (err) => {
          setUploadMsg({ type: "error", text: `CSV parse error: ${err.message}` });
          if (fileInputRef.current) fileInputRef.current.value = "";
        },
      });
    } else if (ext === "xlsx" || ext === "xls") {
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = new Uint8Array(ev.target.result);
          const workbook = XLSX.read(data, { type: "array" });
          const sheetName = workbook.SheetNames[0];
          const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
            defval: "",
          });
          uploadRows(rows, file.name);
        } catch (err) {
          setUploadMsg({ type: "error", text: `Excel parse error: ${err.message}` });
          if (fileInputRef.current) fileInputRef.current.value = "";
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      setUploadMsg({
        type: "error",
        text: "Unsupported file format! Please upload .csv, .xlsx, or .xls.",
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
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

  const exportExcel = (data) => {
    if (!data || data.length === 0) return;
    const rows = data.map((row) =>
      LEAD_FIELDS.reduce((acc, field) => {
        acc[field.label] = getFieldValue(row, field);
        return acc;
      }, {})
    );
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "CRM Data");
    XLSX.writeFile(workbook, "crm-data.xlsx");
  };

  return (
    <section className="pt-24 bg-[#0d0d0d] min-h-screen w-full px-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-5 gap-4">
        <h4 className="text-2xl sm:text-3xl text-white font-bold tracking-wide">
          CSV Data Management
        </h4>
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <input
            type="text"
            placeholder="Search CSV data..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="flex-1 min-w-[180px] px-4 py-2 text-sm rounded-xl border border-gray-600 
                     bg-[#111827]/70 text-gray-200 placeholder-gray-500 
                     focus:outline-none focus:ring-2 focus:ring-[#8ee71a]"
          />
          <button
            onClick={handleSearch}
            className="cursor-pointer px-4 py-2 text-sm rounded-xl 
                     bg-[#8ee71a] hover:bg-[#91ff01] 
                     text-black font-semibold shadow-md transition whitespace-nowrap"
          >
            Search
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv, .xlsx, .xls, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer px-4 py-2 text-sm rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold shadow-md transition whitespace-nowrap"
          >
            {uploading ? "Uploading..." : "⬆ Upload CSV / Excel"}
          </button>

          <button
            onClick={() => exportCSV(filteredData)}
            disabled={filteredData.length === 0}
            className="cursor-pointer px-4 py-2 text-sm rounded-xl border border-green-400 text-green-300 hover:bg-green-500 hover:text-black disabled:opacity-50 font-semibold transition whitespace-nowrap"
          >
            Export CSV
          </button>
          <button
            onClick={() => exportExcel(filteredData)}
            disabled={filteredData.length === 0}
            className="cursor-pointer px-4 py-2 text-sm rounded-xl border border-emerald-400 text-emerald-300 hover:bg-emerald-500 hover:text-black disabled:opacity-50 font-semibold transition whitespace-nowrap"
          >
            Export Excel
          </button>
        </div>
      </div>

      {uploadMsg.text && (
        <div
          className={`mb-4 px-4 py-2.5 rounded-xl text-sm border flex items-center justify-between ${
            uploadMsg.type === "success"
              ? "bg-emerald-900/40 border-emerald-600 text-emerald-300"
              : "bg-red-900/40 border-red-600 text-red-300"
          }`}
        >
          <span>{uploadMsg.text}</span>
          <button
            type="button"
            onClick={() => setUploadMsg({ type: "", text: "" })}
            className="cursor-pointer text-xs opacity-80 hover:opacity-100 ml-3"
          >
            ✕
          </button>
        </div>
      )}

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
              + Upload CSV / Excel
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
