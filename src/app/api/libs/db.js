import mongoose from "mongoose";
import { NextResponse } from "next/server";

export const connectDB = async () => {
    try {
        if (!process.env.MONGODB_URI){
            return NextResponse.json({message: "No URI available"})
        }

        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connection successfull");
        
    } catch (error) {
        console.log("MongoDB connection failed", error);
    }
}