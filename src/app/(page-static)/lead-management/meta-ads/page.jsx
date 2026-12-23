"use client";
import LeadsTable from "@/app/components/lm/LeadsTable";

export default function MetaAdsLeadsPage() {
  return (
    <LeadsTable
      fixedSource="meta_ads"
      title="Meta Ads Leads (Facebook & Instagram)"
      subtitle="Facebook Ads & Instagram Ads leads with campaign, ad, and form attribution"
    />
  );
}
