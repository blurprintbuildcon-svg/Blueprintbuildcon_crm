import mongoose from "mongoose";

const csvSchema = new mongoose.Schema(
    {
        csvData: { type: mongoose.Schema.Types.Mixed, required: true },
        sourceFile: { type: String },
    },
    { timestamps: true }
);

const fileModel =
    mongoose.models.CSVData || mongoose.model("CSVData", csvSchema);

export default fileModel;

