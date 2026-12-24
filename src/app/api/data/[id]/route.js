import { NextResponse } from "next/server";
import { connectDB } from "../../libs/db";
import { DataModels } from "../../models/data-schema";

export async function POST(request) {
  try {
    await connectDB();
    const reqBody = await request.json();

    const storeData = new DataModels(reqBody);
    await storeData.save();

    return NextResponse.json({ success: true, data: storeData });
  } catch (error) {
    console.error("POST /api/data error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to save data" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    await connectDB();

    const getData = await DataModels.find().sort({ _id: -1 }).lean();
    if (!getData) {
      return NextResponse.json({ message: "No data available" });
    }

    return NextResponse.json({ success: true, data: getData });
  } catch (error) {
    console.error("GET /api/data error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch data" },
      { status: 500 }
    );
  }
}

export async function DELETE(req, context) {
  try {
    await connectDB();

    // ✅ Await params properly
    const { id } = await context.params;

    const deleted = await DataModels.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Data not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, message: "Data deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(req, context) {
  try {
    await connectDB();
    const { id } = await context.params;
    const body = await req.json();

    const updated = await DataModels.findByIdAndUpdate(id, body, {
      new: true,
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Data not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
