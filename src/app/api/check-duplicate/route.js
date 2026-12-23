import { connectDB } from "../libs/db";
import { DataModels } from "../models/data-schema";

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    const { field, value } = body;

    if (!field || !value) {
      return new Response(
        JSON.stringify({ message: "Field and value are required" }),
        { status: 400 }
      );
    }

    const query = { [field]: value };

    const existingLead = await DataModels.findOne(query);

    if (existingLead) {
      return new Response(JSON.stringify({ exists: true }), { status: 200 });
    } else {
      return new Response(JSON.stringify({ exists: false }), { status: 200 });
    }
  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ message: "Server error" }), {
      status: 500,
    });
  }
}

