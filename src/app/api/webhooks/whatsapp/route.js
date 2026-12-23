import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { captureLeadFromWebhook } from "@/app/lib/lm/leadService";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const result = await captureLeadFromWebhook({
      integrationKey: "whatsapp",
      source: "whatsapp",
      eventId: body.eventId || body.messageId || body.conversationId || "",
      eventType: body.eventType || "message",
      payload: body,
      leadData: {
        customerName: body.customerName || body.profileName || "WhatsApp Prospect",
        mobile: body.mobile || body.from || "",
        email: body.email || "",
        service: body.service || "Residential Construction",
        description: body.message || "Incoming WhatsApp enquiry",
        utmSource: "whatsapp",
        utmMedium: "chat",
        priority: "medium",
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("WhatsApp webhook error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
