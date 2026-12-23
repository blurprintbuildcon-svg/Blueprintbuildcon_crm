"use client";
import LeadsTable from "@/app/components/lm/LeadsTable";

export default function WebsiteLeadsPage() {
  return (
    <LeadsTable
      fixedSource="website"
      title="Website Leads"
      subtitle="Enquiries submitted via Website forms and landing pages"
    />
  );
}
