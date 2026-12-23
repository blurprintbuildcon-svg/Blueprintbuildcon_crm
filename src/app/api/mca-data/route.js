import { NextResponse } from "next/server";
import { connectDB } from "../libs/db";
import McaModel from "../models/mca-schema";

export async function POST(request){
    try {
        await connectDB();

        const reqBody = await request.json();
        const mcaData = new McaModel(reqBody);
        await mcaData.save();

        return NextResponse.json({success:true, data: mcaData})
    } catch (error) {
        return NextResponse.json({success: false, error})
    }
}

export async function GET() {
    try {
        await connectDB();

        const getData = await McaModel.find();

        if(!getData){
            return NextResponse.json({message: "No data available"});
        }

        return NextResponse.json({success: true, data: getData})
    } catch (error) {
        return NextResponse.json({success: false, error})
    }
}