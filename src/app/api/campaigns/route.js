import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { CampaignModel } from "@/app/api/models/lm/campaign-schema";
import { LeadModel } from "@/app/api/models/lm/lead-schema";

export async function GET() {
  try {
    await connectDB();
    const [campaigns, leads] = await Promise.all([
      CampaignModel.find().sort({ createdAt: -1 }).lean(),
      LeadModel.find().select("campaignId status assignedTo").lean(),
    ]);

    const data = campaigns.map((cmp) => {
      const matched = leads.filter((l) => l.campaignId === cmp.campaignId);
      const totalLeads = matched.length;
      const assignedLeads = matched.filter((l) => Boolean(l.assignedTo)).length;
      const interestedLeads = matched.filter((l) => l.status === "interested").length;
      const convertedLeads = matched.filter((l) => l.status === "converted").length;
      const lostLeads = matched.filter(
        (l) => l.status === "lost" || l.status === "not_interested"
      ).length;
      const conversionRate = totalLeads
        ? Number(((convertedLeads / totalLeads) * 100).toFixed(1))
        : 0;
      const spend = Number(cmp.spend || 0);
      const costPerLead = totalLeads ? Math.round(spend / totalLeads) : 0;

      return {
        ...cmp,
        totalLeads,
        assignedLeads,
        interestedLeads,
        convertedLeads,
        lostLeads,
        conversionRate,
        costPerLead,
      };
    });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    if (!body.campaignName || !body.leadSource) {
      return NextResponse.json(
        { success: false, error: "Campaign Name and Lead Source are required." },
        { status: 400 }
      );
    }

    const existingCount = await CampaignModel.countDocuments();
    const campaignId =
      body.campaignId?.trim() || `CMP-${String(existingCount + 1).padStart(3, "0")}`;

    const created = await CampaignModel.create({
      ...body,
      campaignId,
      budget: Number(body.budget || 0),
      spend: Number(body.spend || 0),
    });

    return NextResponse.json({ success: true, data: created });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    await connectDB();
    const body = await req.json();
    const { _id, ...updates } = body;
    if (!_id) {
      return NextResponse.json({ success: false, error: "_id is required." }, { status: 400 });
    }
    const updated = await CampaignModel.findByIdAndUpdate(_id, updates, { new: true });
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "id is required." }, { status: 400 });
    }
    await CampaignModel.findByIdAndDelete(id);
    return NextResponse.json({ success: true, message: "Campaign deleted." });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
