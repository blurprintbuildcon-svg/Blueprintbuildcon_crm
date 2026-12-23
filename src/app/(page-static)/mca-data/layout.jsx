"use client";
import McaNavbar from "@/app/components/McaNavbar";
import "../../globals.css";

export default function LeadsLayout({ children }) {
  return (
    <>
      <header className="fixed w-full">
        <McaNavbar />
      </header>
      <main>{children}</main>
    </>
  );
}


