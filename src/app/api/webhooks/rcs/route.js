import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { captureLeadFromWebhook } from "@/app/lib/lm/leadService";

export async function POST(req) {
  try {
    await connectDB();
    const secret = process.env.RCS_WEBHOOK_SECRET;
    if (secret && req.headers.get("x-rcs-secret") !== secret) {
      return NextResponse.json({ success: false, error: "Invalid RCS secret." }, { status: 401 });
    }

    const body = await req.json();
    const eventType = body.eventType || body.type || "enquiry";
    const eventId = body.eventId || body.messageId || "";

    const result = await captureLeadFromWebhook({
      integrationKey: "rcs",
      source: "rcs",
      eventId,
      eventType,
      payload: body,
      leadData: {
        customerName: body.customerName || body.name || "RCS Prospect",
        mobile: body.mobile || body.phoneNumber || body.msisdn || "",
        email: body.email || "",
        service: body.service || "Residential Construction",
        subSource: body.subSource || "",
        description: body.message || body.interaction || "RCS campaign response",
        campaignId: body.campaignId || "",
        campaignName: body.campaignName || "",
        utmSource: "rcs",
        utmMedium: "messaging",
        utmCampaign: body.campaignId || "",
        priority: "high",
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("RCS webhook error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
