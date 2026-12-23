"use client";
import LeadsTable from "@/app/components/lm/LeadsTable";

export default function ManualLeadsPage() {
  return (
    <LeadsTable
      fixedSource="manual"
      title="Manual Leads"
      subtitle="Leads entered manually by the sales & admin team"
    />
  );
}
