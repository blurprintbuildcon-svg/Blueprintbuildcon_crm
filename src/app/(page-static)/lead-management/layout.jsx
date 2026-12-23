"use client";
import LMNavbar from "@/app/components/lm/LMNavbar";
import { Toaster } from "react-hot-toast";

export default function LeadManagementLayout({ children }) {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#1f2937",
            color: "#f3f4f6",
            border: "1px solid #374151",
          },
        }}
      />
      <header className="fixed top-0 left-36 right-0 z-20">
        <LMNavbar />
      </header>
      <main className="pt-14 min-h-screen bg-[#0d0d0d] text-gray-100">
        {children}
      </main>
    </>
  );
}
