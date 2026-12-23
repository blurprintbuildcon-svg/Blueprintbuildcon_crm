"use client";
import CsvNavbar from "@/app/components/CsvNavbar";
import "../../globals.css";

export default function LeadsLayout({ children }) {
  return (
    <>
      <header className="fixed w-full">
        <CsvNavbar />
      </header>
      <main>{children}</main>
    </>
  );
}


