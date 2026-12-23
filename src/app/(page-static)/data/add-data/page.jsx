"use client";
import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { FiCheckCircle, FiXCircle } from "react-icons/fi";
import { FaFileDownload } from "react-icons/fa";
import axios from "axios";
import Papa from "papaparse";
import { EMPTY_LEAD, LEAD_FIELDS } from "@/app/lib/leadFields";

const Page = () => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onChange",
    defaultValues: EMPTY_LEAD,
  });

  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [allData, setAllData] = useState([]);

  const getData = async () => {
    try {
      const response = await axios.get("/api/data/all");
      setAllData(response.data?.data || []);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    getData();
  }, []);

  const handleLeadsForm = async (data) => {
    try {
      const response = await axios.post("/api/data/all", data);

      if (response.data?.success === true) {
        setSuccessMsg("Lead has been added successfully");
        reset(EMPTY_LEAD);
        getData();
        setTimeout(() => setSuccessMsg(""), 3000);
      } else {
        setErrorMsg(response.data?.error || "Data submission failed");
        setTimeout(() => setErrorMsg(""), 5000);
      }
    } catch (error) {
      console.error(error);
      setErrorMsg(
        error.response?.data?.error || "Server error. Please try again."
      );
      setTimeout(() => setErrorMsg(""), 5000);
    }
  };

  const checkDuplicate = async (field, value) => {
    if (!value) return true;
    try {
      const res = await axios.post("/api/check-duplicate", { field, value });
      if (res.data.exists) {
        if (field === "mobileNumber") return "Mobile number already exists.";
        if (field === "leadId") return "Lead ID already exists.";
        return `${field} already exists. Please enter a different one.`;
      }
      return true;
    } catch (err) {
      console.error("Duplicate check error:", err);
      return "Server error. Please try again.";
    }
  };

  const exportCSV = (data) => {
    if (!data || data.length === 0) return;

    const rows = data.map((row) =>
      LEAD_FIELDS.reduce((acc, field) => {
        acc[field.label] = row[field.key] ?? "";
        return acc;
      }, {})
    );

    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "leads-data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getRegisterOptions = (field) => {
    const opts = {};
    if (field.required) {
      opts.required = `${field.label} is required.`;
    }
    if (field.key === "mobileNumber") {
      opts.pattern = {
        value: /^[0-9+\-\s()]{7,15}$/,
        message: "Enter a valid mobile number.",
      };
      opts.validate = async (value) =>
        await checkDuplicate("mobileNumber", value);
    }
    if (field.key === "leadId") {
      opts.validate = async (value) =>
        value ? await checkDuplicate("leadId", value) : true;
    }
    return opts;
  };

  return (
    <section className="pt-20 min-h-screen bg-[#0d0d0d] text-gray-200">
      <div className="p-6 w-full">
        <form
          onSubmit={handleSubmit(handleLeadsForm)}
          className="w-[95%] max-w-6xl py-6 px-8 rounded-xl bg-gray-900 shadow-lg mx-auto"
        >
          <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-white">Add New Lead</h1>
              <p className="text-gray-400 text-sm mt-1">
                Fields marked with <span className="text-red-400">*</span> are
                required.
              </p>
            </div>
            <button
              type="button"
              onClick={() => exportCSV(allData)}
              disabled={allData.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-500 disabled:opacity-50 cursor-pointer transition"
            >
              <FaFileDownload size={16} />
              Download CSV
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {LEAD_FIELDS.map((field) => (
              <div
                key={field.key}
                className={`flex flex-col ${
                  field.fullWidth ? "md:col-span-2 lg:col-span-3" : ""
                }`}
              >
                <label
                  htmlFor={field.key}
                  className="text-emerald-400 font-semibold text-sm mb-1"
                >
                  {field.label}
                  {field.required && (
                    <span className="text-red-400 ml-1">*</span>
                  )}
                </label>

                {field.type === "select" ? (
                  <select
                    id={field.key}
                    {...register(field.key, getRegisterOptions(field))}
                    className="bg-gray-100 border border-gray-400 rounded-lg px-3 py-2.5 text-black focus:outline-none focus:border-emerald-400"
                  >
                    <option value="">-- Select {field.label} --</option>
                    {field.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === "textarea" ? (
                  <textarea
                    id={field.key}
                    rows={3}
                    {...register(field.key, getRegisterOptions(field))}
                    className="bg-gray-100 border border-gray-400 rounded-lg px-3 py-2.5 text-black focus:outline-none focus:border-emerald-400"
                  />
                ) : (
                  <input
                    id={field.key}
                    type={field.type}
                    {...register(field.key, getRegisterOptions(field))}
                    className="bg-gray-100 border border-gray-400 rounded-lg px-3 py-2.5 text-black focus:outline-none focus:border-emerald-400"
                  />
                )}

                {errors[field.key] && (
                  <p className="text-red-400 text-xs mt-1">
                    {errors[field.key].message}
                  </p>
                )}
              </div>
            ))}
          </div>

          {successMsg && (
            <div className="flex items-center gap-2 text-green-400 bg-green-900/40 p-3 my-4 rounded-md border border-green-600">
              <FiCheckCircle size={22} />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="flex items-center gap-2 text-red-400 bg-red-900/40 p-3 my-4 rounded-md border border-red-600">
              <FiXCircle size={22} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex w-full mt-6 mb-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-3 text-white text-lg font-semibold w-full md:w-[40%] cursor-pointer rounded-lg mx-auto bg-[#4c74f7] hover:bg-[#375be0] disabled:opacity-60 transition"
            >
              {isSubmitting ? "Submitting..." : "Add New Lead"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default Page;
