import { NextResponse } from "next/server";
import { connectDB } from "../libs/db";
import fileModel from "../models/csv-schema";


// detect phone-like field
function detectPhoneKey(row) {
    if (!row || typeof row !== "object") return null;
    const keys = Object.keys(row);
    return keys.find((k) => /phone|mobile|contact|tel|whatsapp/i.test(k)) || null;
}

// normalize phone number (keep last 10 digits)
function normalizePhone(raw) {
    if (!raw) return "";
    const digits = String(raw).replace(/\D/g, "");
    if (!digits) return "";
    return digits.length > 10 ? digits.slice(-10) : digits;
}

export async function POST(req) {
    try {
        await connectDB();
        const body = await req.json();
        let rows = Array.isArray(body.data) ? body.data : [];
        const sourceFile = body.sourceFile || "";

        if (!rows.length) {
            return NextResponse.json({ success: false, message: "CSV file is empty." });
        }

        // detect phone key
        const sample = rows.find((r) => r && typeof r === "object");
        const phoneKey = detectPhoneKey(sample);

        if (!phoneKey) {
            return NextResponse.json({
                success: false,
                message: "No phone/mobile column detected in CSV.",
            });
        }

        // 1. Remove _id if exists
        rows = rows.map(({ _id, ...rest }) => rest);

        // 2. Deduplicate inside the CSV
        const seen = new Set();
        const deduped = [];
        for (const r of rows) {
            const phone = normalizePhone(r[phoneKey]);
            if (!phone) continue; // skip rows without number
            if (seen.has(phone)) continue; // skip duplicates
            seen.add(phone);
            deduped.push({ phone, row: r });
        }

        if (!deduped.length) {
            return NextResponse.json({
                success: false,
                message: "No valid phone numbers found in CSV.",
            });
        }

        // 3. Check DB for existing numbers
        const existingDocs = await fileModel.find().select(`csvData.${phoneKey}`);
        const existingNumbers = new Set(
            existingDocs
                .map((d) => normalizePhone(d.csvData?.[phoneKey]))
                .filter(Boolean)
        );

        // 4. Keep only new numbers
        const uniqueData = deduped.filter((d) => !existingNumbers.has(d.phone));

        if (!uniqueData.length) {
            return NextResponse.json({
                success: false,
                message: "All numbers already exist in database.",
            });
        }

        // 5. Insert into DB
        await fileModel.insertMany(
            uniqueData.map((d) => ({ csvData: d.row, sourceFile }))
        );

        return NextResponse.json({
            success: true,
            message: `${uniqueData.length} new numbers uploaded successfully.`,
            rowsInserted: uniqueData.length,
        });
    } catch (error) {
        console.error("Upload error:", error);
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}

export async function GET() {
    try {
        await connectDB();
        const docs = await fileModel.find().sort({ _id: -1 }).lean();
        const leads = docs.map((d) => ({
            id: d._id,
            ...((d.csvData && typeof d.csvData === "object") ? d.csvData : {}),
            sourceFile: d.sourceFile,
            createdAt: d.createdAt,
        }));
        return NextResponse.json({ success: true, leads });
    } catch (error) {
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}
