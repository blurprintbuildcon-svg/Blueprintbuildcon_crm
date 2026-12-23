import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { captureLeadFromWebhook } from "@/app/lib/lm/leadService";

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    const expectedKey = process.env.GOOGLE_ADS_WEBHOOK_KEY;
    if (expectedKey && body.google_key !== expectedKey) {
      return NextResponse.json({ success: false, error: "Invalid Google key." }, { status: 401 });
    }

    const result = await captureLeadFromWebhook({
      integrationKey: "google_ads",
      source: "google_ads",
      eventId: body.eventId || body.lead_id || "",
      eventType: "lead_form",
      payload: body,
      leadData: {
        customerName: body.customerName || body.name || "Google Ads Lead",
        mobile: body.mobile || body.phone || "",
        email: body.email || "",
        state: body.state || "",
        city: body.city || "",
        service: body.service || "Commercial Construction",
        description: body.description || "Google Ads lead form submission",
        campaignId: body.campaignId || body.campaign_id || "",
        campaignName: body.campaignName || body.campaign_name || "",
        utmSource: "google_ads",
        utmMedium: "cpc",
        utmCampaign: body.campaignId || "",
        priority: "high",
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Google Ads webhook error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
