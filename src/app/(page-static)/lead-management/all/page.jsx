"use client";
import LeadsTable from "@/app/components/lm/LeadsTable";

export default function AllLeadsPage() {
  return (
    <LeadsTable
      includeAll={true}
      title="All Leads"
      subtitle="Combined view of all records across Leads, Individual Data, Bulk Data & CSV Uploads"
    />
  );
}
