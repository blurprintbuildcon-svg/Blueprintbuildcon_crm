"use client";
import DataNavbar from "@/app/components/DataNavbar";
import "../../globals.css";

export default function LeadsLayout({ children }) {
  return (
    <>
      <header className="fixed top-0 left-36 right-0 z-40">
        <DataNavbar />
      </header>
      <main>{children}</main>
    </>
  );
}


