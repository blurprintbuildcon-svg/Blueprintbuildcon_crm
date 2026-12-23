import { connectDB } from "../libs/db";
import McaModel from "../models/mca-schema";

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

    let query = { [field]: value };

    const existingLead = await McaModel.findOne(query);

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

