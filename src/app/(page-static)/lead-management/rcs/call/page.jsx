"use client";
import LeadsTable from "@/app/components/lm/LeadsTable";

export default function RCSCallLeadsPage() {
  return (
    <LeadsTable
      fixedSource="rcs"
      fixedSubSource="call"
      title="RCS Leads — Call"
      subtitle="RCS campaign leads handled or captured via Call"
    />
  );
}
