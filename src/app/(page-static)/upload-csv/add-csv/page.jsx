
"use client";
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import axios from "axios";
import { FiUploadCloud, FiCheckCircle, FiXCircle } from "react-icons/fi";

export default function CRMPage() {
  const { handleSubmit } = useForm();
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [selectFile, setSelectFile] = useState("");

  // Handle CSV/Excel upload
  const onSubmit = () => {
    if (!selectFile) {
      setErrorMsg("Please select a CSV or Excel file first!");
      setTimeout(() => setErrorMsg(""), 3000);
      return;
    }

    setLoading(true);

    const fileExt = selectFile.name.split(".").pop().toLowerCase();

    if (fileExt === "csv") {
      // Parse CSV
      Papa.parse(selectFile, {
        header: true,
        skipEmptyLines: true,
        complete: async (results) => {
          try {
            await axios.post("/api/file-upload", {
              data: results.data,
              sourceFile: selectFile.name,
            });
            setSuccessMsg("CSV uploaded successfully!");
            setTimeout(() => setSuccessMsg(""), 3000);
          } catch (err) {
            console.error("Upload error:", err);
            setErrorMsg("Failed to upload CSV file. Please try again.");
            setTimeout(() => setErrorMsg(""), 3000);
          } finally {
            setLoading(false);
          }
        },
      });
    } else if (fileExt === "xlsx" || fileExt === "xls") {
      // Parse Excel
      const reader = new FileReader();
      reader.onload = async (e) => {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

        try {
          await axios.post("/api/file-upload", {
            data: worksheet,
            sourceFile: selectFile.name,
          });
          setSuccessMsg("Excel file uploaded successfully!");
          setTimeout(() => setSuccessMsg(""), 3000);
        } catch (err) {
          console.error("Upload error:", err);
          setErrorMsg("Failed to upload Excel file. Please try again.");
          setTimeout(() => setErrorMsg(""), 3000);
        } finally {
          setLoading(false);
        }
      };
      reader.readAsArrayBuffer(selectFile);
    } else {
      setErrorMsg("Unsupported file format! Please upload .csv or .xlsx");
      setLoading(false);
      setTimeout(() => setErrorMsg(""), 3000);
    }
  };

  return (
    <section className="pt-20 min-h-screen bg-[#0d0d0d] text-gray-200">
      <div className="p-6 w-full">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="w-[90%] py-8 px-10 rounded-xl bg-gray-900 shadow-lg mx-auto"
        >
          <h1 className="text-4xl font-bold text-center mb-5 mt-2 text-white">
            Upload Your File
          </h1>
          <p className="text-red-400 my-3 text-center">
            (Supported: <span className="text-emerald-400">.csv, .xlsx, .xls</span>)
          </p>

          <div className="flex flex-col items-center gap-6">
            {/* File input */}
            <label
              htmlFor="uploadFile"
              className="cursor-pointer flex flex-col items-center justify-center w-full border-2 border-dashed border-gray-500 rounded-xl py-10 hover:border-emerald-400 transition"
            >
              <FiUploadCloud size={50} className="text-emerald-500 mb-3" />
              <span className="text-lg font-semibold text-gray-200">
                Click or Drop File Here
              </span>
              <span className="text-sm text-gray-400 mt-1">
                Supports .csv, .xlsx, .xls
              </span>
              <input
                type="file"
                id="uploadFile"
                accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files.length > 0) {
                    setSelectFile(e.target.files[0]);
                  }
                }}
              />
            </label>

            {/* Show selected file name */}
            {selectFile && (
              <p className="text-gray-300 font-medium">
                Selected file:{" "}
                <span className="text-emerald-400">{selectFile.name}</span>
              </p>
            )}

            {/* Upload Button */}
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-[#4c74f7] text-white text-lg font-semibold rounded-lg shadow-md hover:bg-[#375be0] cursor-pointer transition"
            >
              {loading ? "Uploading..." : "Upload File"}
            </button>
          </div>

          {/* Success/Error Messages */}
          {successMsg && (
            <div className="flex items-center gap-2 text-green-400 bg-green-900/40 p-3 mt-6 rounded-md border border-green-600">
              <FiCheckCircle size={24} />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="flex items-center gap-2 text-red-400 bg-red-900/40 p-3 mt-6 rounded-md border border-red-600">
              <FiXCircle size={24} />
              <span>{errorMsg}</span>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}

