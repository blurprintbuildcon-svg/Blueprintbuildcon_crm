import { NextResponse } from "next/server";
import { connectDB } from "../libs/db";
import { BulkDataModel } from "../models/bulk-data-schema";
import { LEAD_FIELDS } from "@/app/lib/leadFields";

function normalizeHeader(str) {
  return String(str || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function normalizePhone(raw) {
  if (!raw) return "";
  const digits = String(raw).replace(/\D/g, "");
  if (!digits) return "";
  return digits.length > 10 ? digits.slice(-10) : digits;
}

// Build lookup table: normalized header/key -> schema key
const HEADER_TO_KEY = {};
for (const field of LEAD_FIELDS) {
  HEADER_TO_KEY[normalizeHeader(field.key)] = field.key;
  HEADER_TO_KEY[normalizeHeader(field.label)] = field.key;
}

function mapRowToLead(row) {
  const mapped = {};
  for (const field of LEAD_FIELDS) {
    mapped[field.key] = "";
  }
  if (!row || typeof row !== "object") return mapped;

  for (const [rawKey, rawVal] of Object.entries(row)) {
    const schemaKey = HEADER_TO_KEY[normalizeHeader(rawKey)];
    if (schemaKey) {
      mapped[schemaKey] =
        rawVal === null || rawVal === undefined ? "" : String(rawVal).trim();
    }
  }
  return mapped;
}

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    const rows = Array.isArray(body.data) ? body.data : [];
    const sourceFile = body.sourceFile ? String(body.sourceFile) : "";

    if (!rows.length) {
      return NextResponse.json(
        { success: false, message: "Uploaded file has no rows." },
        { status: 400 }
      );
    }

    const batchId = `BATCH-${Date.now()}`;

    // Map incoming rows to schema fields and filter out completely empty rows
    const mappedRows = rows
      .map(mapRowToLead)
      .filter((r) => Object.values(r).some((v) => v !== ""));

    if (!mappedRows.length) {
      return NextResponse.json(
        {
          success: false,
          message:
            "No matching columns found. Please use the sample template headers.",
        },
        { status: 400 }
      );
    }

    // Fetch existing mobile numbers to prevent duplicates
    const existingDocs = await BulkDataModel.find()
      .select("mobileNumber")
      .lean();
    const existingPhones = new Set(
      existingDocs.map((d) => normalizePhone(d.mobileNumber)).filter(Boolean)
    );

    const seenInBatch = new Set();
    const toInsert = [];
    let skipped = 0;

    for (const row of mappedRows) {
      const phone = normalizePhone(row.mobileNumber);
      if (phone) {
        if (seenInBatch.has(phone) || existingPhones.has(phone)) {
          skipped++;
          continue;
        }
        seenInBatch.add(phone);
      }
      toInsert.push({ ...row, sourceFile, batchId });
    }

    if (!toInsert.length) {
      return NextResponse.json(
        {
          success: false,
          message: "All rows already exist in Bulk Data (duplicate numbers).",
          rowsInserted: 0,
          skipped,
        },
        { status: 200 }
      );
    }

    await BulkDataModel.insertMany(toInsert);

    return NextResponse.json({
      success: true,
      message: `${toInsert.length} record(s) uploaded successfully.${
        skipped ? ` (${skipped} duplicate(s) skipped)` : ""
      }`,
      rowsInserted: toInsert.length,
      skipped,
      batchId,
    });
  } catch (error) {
    console.error("POST /api/bulk-data error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Bulk upload failed." },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    await connectDB();
    const data = await BulkDataModel.find().sort({ _id: -1 }).lean();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("GET /api/bulk-data error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch bulk data." },
      { status: 500 }
    );
  }
}

export async function DELETE(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Record ID is required." },
        { status: 400 }
      );
    }

    const deleted = await BulkDataModel.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Bulk record not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Bulk record deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE /api/bulk-data error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Delete failed." },
      { status: 500 }
    );
  }
}

export async function PUT(req) {
  try {
    await connectDB();
    const body = await req.json();
    const { _id, ...updateFields } = body || {};

    if (!_id) {
      return NextResponse.json(
        { success: false, message: "Record _id is required." },
        { status: 400 }
      );
    }

    const updated = await BulkDataModel.findByIdAndUpdate(_id, updateFields, {
      new: true,
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Bulk record not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PUT /api/bulk-data error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Update failed." },
      { status: 500 }
    );
  }
}
