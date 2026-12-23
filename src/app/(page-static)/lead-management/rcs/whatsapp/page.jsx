"use client";
import LeadsTable from "@/app/components/lm/LeadsTable";

export default function RCSWhatsAppLeadsPage() {
  return (
    <LeadsTable
      fixedSource="rcs"
      fixedSubSource="whatsapp"
      title="RCS Leads — WhatsApp"
      subtitle="RCS campaign leads handled or captured via WhatsApp"
    />
  );
}
