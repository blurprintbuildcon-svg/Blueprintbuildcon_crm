import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { IntegrationModel } from "@/app/api/models/lm/integration-schema";
import { WebhookEventModel } from "@/app/api/models/lm/webhook-event-schema";

const ENV_STATUS = {
  rcs: () => Boolean(process.env.RCS_WEBHOOK_SECRET),
  website: () => true, // Reusable public enquiry API (always ready)
  meta_ads: () => Boolean(process.env.META_APP_SECRET && process.env.META_VERIFY_TOKEN),
  google_ads: () => Boolean(process.env.GOOGLE_ADS_WEBHOOK_KEY),
  whatsapp: () => Boolean(process.env.WHATSAPP_VERIFY_TOKEN),
};

export async function GET() {
  try {
    await connectDB();
    const [integrations, recentEvents] = await Promise.all([
      IntegrationModel.find().sort({ key: 1 }).lean(),
      WebhookEventModel.find().sort({ createdAt: -1 }).limit(20).lean(),
    ]);

    const data = integrations.map((item) => {
      const envConfigured = ENV_STATUS[item.key] ? ENV_STATUS[item.key]() : false;
      return {
        ...item,
        apiConfigured: item.apiConfigured || (item.key !== "website" && envConfigured),
      };
    });

    return NextResponse.json({ success: true, data, recentEvents });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    await connectDB();
    const body = await req.json();
    const { key, enabled, status, notes } = body;
    if (!key) {
      return NextResponse.json({ success: false, error: "key is required." }, { status: 400 });
    }
    const update = {};
    if (typeof enabled === "boolean") update.enabled = enabled;
    if (typeof notes === "string") update.notes = notes;
    if (status === "demo" || status === "disconnected") update.status = status;

    const updated = await IntegrationModel.findOneAndUpdate({ key }, update, { new: true });
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
