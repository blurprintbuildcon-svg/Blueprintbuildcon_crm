"use client";
import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { CgProfile } from "react-icons/cg";
import { AiOutlineShop } from "react-icons/ai";
import { BsBuildings } from "react-icons/bs";
import { FiCheckCircle, FiXCircle } from "react-icons/fi";
import {  FaFileDownload } from "react-icons/fa";
import { MdEmail } from "react-icons/md";
import axios from "axios";
import Papa from "papaparse";

const Page = () => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ mode: "onChange" });

  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [allData, setAllData] = useState([]);

  const getData = async () => {
    try {
      const response = await axios.get("/api/mca-data");
      console.log(response.data?.data);

      setAllData(response.data.data);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    getData();
  }, []);

  const handleLeadsForm = async (data) => {
    try {
      const response = await axios.post("/api/mca-data", data);
      console.log(response)

      if (response.data?.success === true) {
        setSuccessMsg("Data has been added successfully");
        reset();
        setTimeout(() => setSuccessMsg(""), 3000);
      } else {
        setErrorMsg("Data submission failed");
        setTimeout(() => setErrorMsg(""), 3000);
      }
    } catch (error) {
      console.error(error);
      setErrorMsg("Server error. Please try again.");
      setTimeout(() => setErrorMsg(""), 3000);
    }
  };

  const checkDuplicate = async (field, value) => {
    if (!value) return true;
    try {
      const res = await axios.post("/api/check-mca-duplicate", { field, value });
      if (res.data.exists) {
        if (field === "email") return "Email already exists.";
        if (field === "companyName")
          return "Business Name already exists.";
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

    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "leads-data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <section className="pt-20 min-h-screen bg-[#0d0d0d] text-gray-200">
      <div className="p-6 w-full">
        <form
          onSubmit={handleSubmit(handleLeadsForm)}
          className="w-[90%] py-6 px-8 rounded-xl bg-gray-900 shadow-lg mx-auto"
        >
          <h1 className="text-4xl font-bold text-center mb-5 mt-2 text-white">
            Add A New Data (Online & Offline)
          </h1>
          <p className="text-red-400 my-3 text-center">
            (Please Note: All fields are mandatory)
          </p>

          <div className="grid grid-cols-2 gap-6">
            {/* BDE Name */}
            <div className="flex flex-col">
              <label className="flex items-center gap-2 text-emerald-400 font-bold text-lg">
                <CgProfile size={20} /> CIN
              </label>
              <input
                required
                type="text"
                {...register("cin")}
                className="bg-gray-100 border border-gray-400 rounded-lg px-3 py-3 text-black focus:outline-none focus:border-emerald-400"
              />
            </div>

            {/* Registration Number */}
            {/* <div className="flex flex-col">
              <label className="flex items-center gap-2 text-emerald-400 font-bold text-lg">
                <CgProfile size={20} /> Registration Number
              </label>
              <input
                required
                type="text"
                {...register("registrationNumber")}
                className="bg-gray-100 border border-gray-400 rounded-lg px-3 py-3 text-black focus:outline-none focus:border-emerald-400"
              />
            </div> */}

            {/* ROC Name */}
            <div className="flex flex-col">
              <label className="flex items-center gap-2 text-emerald-400 font-bold text-lg">
                <CgProfile size={20} /> ROC Name
              </label>
              <input
                required
                type="text"
                {...register("rocName")}
                className="bg-gray-100 border border-gray-400 rounded-lg px-3 py-3 text-black focus:outline-none focus:border-emerald-400"
              />
            </div>

            {/* Email */}
            <div>
              <label className="flex items-center gap-2 mb-1 text-emerald-400 font-bold text-lg">
                <MdEmail size={20} /> Email Id
              </label>
              <input
                type="email"
                className="w-full bg-gray-100 border border-gray-400 p-3 rounded text-black focus:outline-none focus:border-emerald-400"
                {...register("email", {
                  required: "Email is required.",
                  validate: async (value) =>
                    await checkDuplicate("email", value),
                })}
              />
              {errors.email && (
                <p className="text-red-400 text-sm">{errors.email.message}</p>
              )}
            </div>

            {/* Address */}
            <div className="flex flex-col">
              <label className="flex items-center gap-2 text-emerald-400 font-bold text-lg">
                <AiOutlineShop size={20} /> Company Registered Address
              </label>
              <input
                required
                type="text"
                {...register("address")}
                className="bg-gray-100 border border-gray-400 rounded-lg px-3 py-3 text-black focus:outline-none focus:border-emerald-400"
              />
            </div>

            {/* Date Of Incorporation */}
            <div className="flex flex-col">
              <label className="flex items-center gap-2 text-emerald-400 font-bold text-lg">
                <AiOutlineShop size={20} /> Date Of Incorporation
              </label>
              <input
                required
                type="date"
                {...register("date")}
                className="bg-gray-100 border border-gray-400 rounded-lg px-3 py-3 text-black focus:outline-none focus:border-emerald-400"
              />
            </div>

            {/* Company Name*/}
            <div className="flex flex-col">
              <label className="flex items-center gap-2 text-emerald-400 font-bold text-lg">
                <BsBuildings size={20} /> Company Name
              </label>
              <input
                required
                type="text"
                {...register("companyName", {
                  validate: async (value) =>
                    await checkDuplicate("companyName", value),
                })}
                className="bg-gray-100 border border-gray-400 rounded-lg px-3 py-3 text-black focus:outline-none focus:border-emerald-400"
              />
              {errors.companyName && (
                <p className="text-red-400 text-sm">
                  {errors.companyName.message}
                </p>
              )}
            </div>

            <div className="flex flex-col">
              <label className="flex items-center gap-2 text-emerald-400 font-bold text-lg">
                <FaFileDownload size={20} /> Download Data File
              </label>
              <div className="flex gap-4 rounded-lg py-1 text-black focus:outline-none focus:border-emerald-400">
                <button
                  onClick={() => exportCSV(allData)}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-500 cursor-pointer"
                >
                  Download CSV
                </button>
              </div>
            </div>
          </div>

          {/* Messages */}
          {successMsg && (
            <div className="flex items-center gap-2 text-green-400 bg-green-900/40 p-3 my-3 rounded-md border border-green-600">
              <FiCheckCircle size={24} />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="flex items-center gap-2 text-red-400 bg-red-900/40 p-3 my-3 rounded-md border border-red-600">
              <FiXCircle size={24} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Submit button */}
          <div className="flex w-full mt-4 mb-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-3 py-3 text-white text-lg font-semibold w-[40%] cursor-pointer rounded-lg mx-auto bg-[#4c74f7] hover:bg-[#375be0] transition"
            >
              {isSubmitting ? "Submitting..." : "Add New Data"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default Page;
