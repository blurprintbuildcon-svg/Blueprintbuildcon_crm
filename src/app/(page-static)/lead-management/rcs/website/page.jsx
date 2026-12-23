"use client";
import LeadsTable from "@/app/components/lm/LeadsTable";

export default function RCSWebsiteLeadsPage() {
  return (
    <LeadsTable
      fixedSource="rcs"
      fixedSubSource="website"
      title="RCS Leads — Website Lead"
      subtitle="RCS campaign leads directed to or captured via Website"
    />
  );
}
