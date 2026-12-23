"use client";
import LeadsTable from "@/app/components/lm/LeadsTable";

export default function WhatsAppLeadsPage() {
  return (
    <LeadsTable
      fixedSource="whatsapp"
      title="WhatsApp Leads"
      subtitle="Direct enquiries captured from WhatsApp Business API"
    />
  );
}
