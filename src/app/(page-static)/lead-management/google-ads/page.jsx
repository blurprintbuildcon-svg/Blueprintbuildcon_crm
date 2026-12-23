"use client";
import LeadsTable from "@/app/components/lm/LeadsTable";

export default function GoogleAdsLeadsPage() {
  return (
    <LeadsTable
      fixedSource="google_ads"
      title="Google Ads Leads"
      subtitle="Leads captured from Google Search & Display lead form extensions"
    />
  );
}
