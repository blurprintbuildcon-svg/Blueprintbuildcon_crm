import { NextResponse } from "next/server";
import { connectDB } from "@/app/api/libs/db";
import { LeadSourceModel } from "@/app/api/models/lm/lead-source-schema";
import { LeadModel } from "@/app/api/models/lm/lead-schema";

export async function GET() {
  try {
    await connectDB();
    const [sources, countAgg] = await Promise.all([
      LeadSourceModel.find().sort({ isSystem: -1, name: 1 }).lean(),
      LeadModel.aggregate([{ $group: { _id: "$source", count: { $sum: 1 } } }]),
    ]);
    const counts = {};
    for (const row of countAgg) counts[row._id] = row.count;

    const data = sources.map((s) => ({
      ...s,
      leadCount: counts[s.key] || 0,
    }));

    return NextResponse.json({ success: true, data });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json({ success: false, error: "Source name is required." }, { status: 400 });
    }
    const key = String(body.key || name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_");

    const exists = await LeadSourceModel.findOne({ key });
    if (exists) {
      return NextResponse.json({ success: false, error: "A source with this key already exists." }, { status: 409 });
    }

    const created = await LeadSourceModel.create({
      key,
      name,
      type: body.type || "Other",
      category: body.category || "General",
      badgeColor: body.badgeColor || "gray",
      description: body.description || "",
      isActive: body.isActive !== false,
      isSystem: false,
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
    const updated = await LeadSourceModel.findByIdAndUpdate(_id, updates, { new: true });
    if (!updated) {
      return NextResponse.json({ success: false, error: "Source not found." }, { status: 404 });
    }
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
    const source = await LeadSourceModel.findById(id).lean();
    if (!source) {
      return NextResponse.json({ success: false, error: "Source not found." }, { status: 404 });
    }
    const usedCount = await LeadModel.countDocuments({
      $or: [{ source: source.key }, { firstSource: source.key }],
    });
    if (usedCount > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Cannot delete "${source.name}" because ${usedCount} lead(s) use it. Deactivate it instead.`,
        },
        { status: 400 }
      );
    }
    await LeadSourceModel.findByIdAndDelete(id);
    return NextResponse.json({ success: true, message: "Source deleted." });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
