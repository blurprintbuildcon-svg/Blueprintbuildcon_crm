"use client";
import LeadsTable from "@/app/components/lm/LeadsTable";

export default function RCSLeadsPage() {
  return (
    <LeadsTable
      fixedSource="rcs"
      title="RCS Leads"
      subtitle="Leads captured exclusively from RCS Business Messaging campaigns"
    />
  );
}
