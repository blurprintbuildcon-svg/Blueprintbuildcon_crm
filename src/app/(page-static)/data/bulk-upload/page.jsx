"use client";
import React, { useState } from "react";
import Link from "next/link";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import axios from "axios";
import {
  FiUploadCloud,
  FiCheckCircle,
  FiXCircle,
  FiDownload,
  FiArrowLeft,
} from "react-icons/fi";
import { LEAD_FIELDS } from "@/app/lib/leadFields";

export default function BulkUploadPage() {
  const [selectFile, setSelectFile] = useState(null);
  const [parsedRows, setParsedRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleDownloadTemplate = () => {
    const headerRow = LEAD_FIELDS.reduce((acc, field) => {
      acc[field.label] = "";
      return acc;
    }, {});
    const csv = Papa.unparse([headerRow]);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "bulk-leads-template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setSuccessMsg("");
    setErrorMsg("");
    setParsedRows([]);

    if (!file) {
      setSelectFile(null);
      return;
    }

    const fileExt = file.name.split(".").pop().toLowerCase();
    if (!["csv", "xlsx", "xls"].includes(fileExt)) {
      setErrorMsg("Unsupported file format! Please upload .csv, .xlsx, or .xls");
      setSelectFile(null);
      return;
    }

    setSelectFile(file);

    if (fileExt === "csv") {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          setParsedRows(Array.isArray(results.data) ? results.data : []);
        },
        error: (err) => {
          setErrorMsg(`Failed to parse CSV: ${err.message}`);
        },
      });
    } else {
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = new Uint8Array(ev.target.result);
          const workbook = XLSX.read(data, { type: "array" });
          const sheetName = workbook.SheetNames[0];
          const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
            defval: "",
          });
          setParsedRows(Array.isArray(rows) ? rows : []);
        } catch (err) {
          setErrorMsg(`Failed to parse Excel file: ${err.message}`);
        }
      };
      reader.readAsArrayBuffer(file);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectFile) {
      setErrorMsg("Please select a CSV or Excel file first.");
      return;
    }
    if (!parsedRows.length) {
      setErrorMsg("The selected file has no data rows.");
      return;
    }

    try {
      setLoading(true);
      setSuccessMsg("");
      setErrorMsg("");

      const res = await axios.post("/api/bulk-data", {
        data: parsedRows,
        sourceFile: selectFile.name,
      });

      if (res.data?.success) {
        setSuccessMsg(res.data.message || "Bulk data uploaded successfully!");
        setSelectFile(null);
        setParsedRows([]);
        const inputEl = document.getElementById("bulkUploadFile");
        if (inputEl) inputEl.value = "";
      } else {
        setErrorMsg(
          res.data?.message || res.data?.error || "Bulk upload failed."
        );
      }
    } catch (err) {
      console.error("Bulk upload error:", err);
      setErrorMsg(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Server error while uploading bulk data."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="pt-20 min-h-screen bg-[#0d0d0d] text-gray-200">
      <div className="p-6 w-full">
        <div className="w-[95%] max-w-4xl py-8 px-8 rounded-xl bg-gray-900 shadow-lg mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div>
              <Link
                href="/data"
                className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-emerald-400 mb-2 transition"
              >
                <FiArrowLeft size={16} /> Back to Data
              </Link>
              <h1 className="text-3xl font-bold text-white">
                Bulk Data Upload
              </h1>
              <p className="text-gray-400 text-sm mt-1">
                Upload multiple leads at once into the{" "}
                <span className="text-emerald-400 font-medium">BulkData</span>{" "}
                collection (supports <span className="text-emerald-400">.csv, .xlsx, .xls</span>).
              </p>
            </div>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-emerald-500 text-emerald-400 hover:bg-emerald-500 hover:text-black font-semibold text-sm transition cursor-pointer whitespace-nowrap"
            >
              <FiDownload size={16} />
              Sample CSV Template
            </button>
          </div>

          <form onSubmit={handleUpload} className="flex flex-col items-center gap-6">
            <label
              htmlFor="bulkUploadFile"
              className="cursor-pointer flex flex-col items-center justify-center w-full border-2 border-dashed border-gray-600 rounded-xl py-12 hover:border-emerald-400 bg-gray-800/40 transition"
            >
              <FiUploadCloud size={52} className="text-emerald-500 mb-3" />
              <span className="text-lg font-semibold text-gray-200">
                Click to select CSV or Excel file
              </span>
              <span className="text-sm text-gray-400 mt-1">
                Columns match the 25 lead fields automatically
              </span>
              <input
                type="file"
                id="bulkUploadFile"
                accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>

            {selectFile && (
              <div className="w-full bg-gray-800/80 border border-gray-700 rounded-lg p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <p className="text-gray-200 font-medium">
                    File:{" "}
                    <span className="text-emerald-400">{selectFile.name}</span>
                  </p>
                  <p className="text-sm text-gray-400">
                    Detected rows:{" "}
                    <span className="text-white font-semibold">
                      {parsedRows.length}
                    </span>
                  </p>
                </div>
                <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  Ready to upload
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !selectFile || parsedRows.length === 0}
              className="px-8 py-3 bg-[#4c74f7] text-white text-lg font-semibold rounded-lg shadow-md hover:bg-[#375be0] disabled:opacity-50 cursor-pointer transition"
            >
              {loading ? "Uploading..." : "Upload Bulk Data"}
            </button>
          </form>

          {successMsg && (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-green-400 bg-green-900/40 p-4 mt-6 rounded-md border border-green-600">
              <div className="flex items-center gap-2">
                <FiCheckCircle size={22} />
                <span>{successMsg}</span>
              </div>
              <Link
                href="/data"
                className="text-sm font-semibold underline text-emerald-300 hover:text-white whitespace-nowrap"
              >
                View in Data →
              </Link>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-2 text-red-400 bg-red-900/40 p-4 mt-6 rounded-md border border-red-600">
              <FiXCircle size={22} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-gray-800">
            <h2 className="text-sm font-semibold text-gray-300 mb-2">
              Supported Column Headers ({LEAD_FIELDS.length}):
            </h2>
            <div className="flex flex-wrap gap-2">
              {LEAD_FIELDS.map((field) => (
                <span
                  key={field.key}
                  className="text-xs px-2.5 py-1 rounded-md bg-gray-800 border border-gray-700 text-gray-300"
                >
                  {field.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
