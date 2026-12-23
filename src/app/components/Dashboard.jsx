"use client";
import axios from "axios";
import React, { useEffect, useState } from "react";
import Loader from "./Loader";
import Link from "next/link";
import Papa from "papaparse";

const Dashboard = () => {
  const [data, setData] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mcaData, setMcaData] = useState([]);
  const [csvData, setCsvData] = useState([]);

  const getData = async () => {
    try {
      const response = await axios.get("/api/data/[id]");
      const mcaResponse = await axios.get("/api/mca-data");
      const csvResponse = await axios.get("/api/file-upload");
      setData(response.data?.data);
      setMcaData(mcaResponse.data?.data);
      setCsvData(csvResponse.data?.leads);
      //   console.log(response.data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getData();
  }, []);

  useEffect(() => {
    const tCount = data.length;
    setTotalCount(tCount);
  }, [getData]);

  const leadsStatus = [
    {
      status: "Total Data (Online & Offline)",
      count: totalCount,
      color: "text-[#8275ff]",
      msg: "View all data.",
      download: {
        src: data, filename: "total-data"
      },
    },
    {
      status: "MCA Data",
      count: mcaData.length,
      color: "text-white",
      msg: "View MCA all data.",
       download: {
        src: mcaData, filename: "mca-data"
      },
    },
    {
      status: "Total CSV Data",
      count: csvData.length,
      color: "text-blue-400",
      msg: "View CSV all data.",
       download: {
        src: csvData, filename: "csv-data"
      },
    },
  ];

  const exportCSV = (leadsdata, filename) => {
    if (!leadsdata || leadsdata.length === 0) return;

    const csv = Papa.unparse(leadsdata);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <section className="ml-10 p-6">
      <h1 className="text-5xl text-white my-10">
        Welcome to Corporate Software Solutions
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {loading ? (
          <div className="flex md:w-[70vw] lg:w-[80vw] justify-center">
            <Loader />
          </div>
        ) : (
          leadsStatus.map(({ status, count, color, msg, download }, idx) => (
            <div
              key={idx}
              className="bg-[#001e2d] text-white rounded-xl p-4 shadow-lg"
            >
              <h2 className="text-lg text-gray-300 font-medium mb-1">
                {status}
              </h2>
              <p className={`text-5xl font-bold ${color}`}>{count}</p>
              <hr className="my-2 border-gray-600" />
              <div className="flex justify-around">
                <Link
                  href="/data"
                  className="inline-block mt-3 px-3 py-2 
             rounded-lg border border-[#8275ff] 
             text-[#8275ff] font-medium 
             hover:bg-[#8275ff] hover:text-white 
             transition duration-300 ease-in-out"
                >
                  {msg}
                </Link>

                <button
                  onClick={() => exportCSV(download.src, download.filename)}
                   className="inline-block mt-3 px-3 py-2 
             rounded-lg border border-green-300
             text-green-300 font-medium 
             hover:bg-green-500 hover:text-white 
             transition duration-300 ease-in-out cursor-pointer"
                >
                  Download CSV
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
};

export default Dashboard;
