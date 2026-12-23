import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { captureLeadFromWebhook } from "@/app/lib/lm/leadService";

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const result = await captureLeadFromWebhook({
      integrationKey: "website",
      source: "website",
      eventId: body.eventId || body.submissionId || "",
      eventType: "enquiry",
      payload: body,
      leadData: {
        customerName: body.name || body.customerName || "Website Enquiry",
        mobile: body.mobile || body.phone || "",
        email: body.email || "",
        companyName: body.company || body.companyName || "",
        state: body.state || "",
        city: body.city || "",
        service: body.service || body.interestedService || "Residential Construction",
        description: body.message || "Website form submission",
        landingPageUrl: body.landingPage || body.websiteUrl || "",
        campaignName: body.utmCampaign || body.campaignName || "",
        utmSource: body.utmSource || "website",
        utmMedium: body.utmMedium || "organic",
        utmCampaign: body.utmCampaign || "",
        utmContent: body.utmContent || "",
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Website webhook error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
