"use client";
import LeadsTable from "@/app/components/lm/LeadsTable";

export default function RCSEmailLeadsPage() {
  return (
    <LeadsTable
      fixedSource="rcs"
      fixedSubSource="email"
      title="RCS Leads — Email"
      subtitle="RCS campaign leads handled or captured via Email"
    />
  );
}
