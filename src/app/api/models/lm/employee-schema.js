import mongoose from "mongoose";

const EmployeeSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: "", lowercase: true, trim: true },
    phone: { type: String, default: "" },
    department: { type: String, default: "Sales" },
    role: { type: String, enum: ["admin", "employee"], default: "employee" },
    states: { type: [String], default: [] },
    services: { type: [String], default: [] },
    isAvailable: { type: Boolean, default: true },
    maxActiveLeads: { type: Number, default: 100 },
  },
  { timestamps: true, collection: "employees" }
);

export const EmployeeModel =
  mongoose.models.LMEmployee || mongoose.model("LMEmployee", EmployeeSchema);
