import { NextResponse } from "next/server";
import crypto from "crypto";
import { connectDB } from "@/app/api/libs/db";
import { captureLeadFromWebhook } from "@/app/lib/lm/leadService";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.META_VERIFY_TOKEN) {
    return new Response(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

export async function POST(req) {
  try {
    await connectDB();
    const rawBody = await req.text();
    const appSecret = process.env.META_APP_SECRET;

    if (appSecret) {
      const signature = req.headers.get("x-hub-signature-256") || "";
      const expected =
        "sha256=" +
        crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex");
      if (signature !== expected) {
        return NextResponse.json({ success: false, error: "Invalid Meta signature." }, { status: 401 });
      }
    }

    const body = JSON.parse(rawBody || "{}");
    const platform =
      body.platform === "instagram" || body.source === "instagram_ads"
        ? "instagram_ads"
        : "facebook_ads";

    const result = await captureLeadFromWebhook({
      integrationKey: "meta_ads",
      source: platform,
      eventId: body.eventId || body.leadgen_id || "",
      eventType: "leadgen",
      payload: body,
      leadData: {
        customerName: body.customerName || body.full_name || "Meta Ads Lead",
        mobile: body.mobile || body.phone_number || "",
        email: body.email || "",
        state: body.state || "",
        city: body.city || "",
        service: body.service || "Villa / Bungalow Project",
        description: body.description || "Captured via Meta Lead Ads form",
        pageId: body.pageId || body.page_id || "",
        campaignId: body.campaignId || body.campaign_id || "",
        campaignName: body.campaignName || body.campaign_name || "",
        adId: body.adId || body.ad_id || "",
        adSetId: body.adSetId || body.adset_id || "",
        formId: body.formId || body.form_id || "",
        utmSource: platform,
        utmMedium: "paid_social",
        utmCampaign: body.campaignId || "",
        priority: "high",
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Meta Ads webhook error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
