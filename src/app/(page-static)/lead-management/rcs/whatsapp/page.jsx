"use client";
import LeadsTable from "@/app/components/lm/LeadsTable";

export default function RCSWhatsAppLeadsPage() {
  return (
    <LeadsTable
      fixedSource="rcs"
      fixedSubSource="whatsapp"
      title="RCS Leads — WhatsApp Lead"
      subtitle="RCS campaign leads directed to or captured via WhatsApp"
    />
  );
}
