import mongoose from "mongoose";

const ModulePermSchema = new mongoose.Schema(
  {
    view: { type: Boolean, default: false },
    create: { type: Boolean, default: false },
    edit: { type: Boolean, default: false },
    delete: { type: Boolean, default: false },
    export: { type: Boolean, default: false },
  },
  { _id: false }
);

const EmployeeSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: "", lowercase: true, trim: true, index: true },
    phone: { type: String, default: "", trim: true },
    password: { type: String, default: "", select: false },
    designation: { type: String, default: "", trim: true },
    department: { type: String, default: "Sales", trim: true },
    joiningDate: { type: String, default: "" },
    role: { type: String, enum: ["admin", "employee"], default: "employee" },
    accountStatus: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
      index: true,
    },
    permissionTemplate: {
      type: String,
      default: "custom",
    },
    permissions: {
      dashboard: { type: ModulePermSchema, default: () => ({ view: true }) },
      data: { type: ModulePermSchema, default: () => ({}) },
      bulkData: { type: ModulePermSchema, default: () => ({}) },
      uploadCsv: { type: ModulePermSchema, default: () => ({}) },
      leadManagement: { type: ModulePermSchema, default: () => ({}) },
      campaigns: { type: ModulePermSchema, default: () => ({}) },
      followUps: { type: ModulePermSchema, default: () => ({}) },
    },
    states: { type: [String], default: [] },
    services: { type: [String], default: [] },
    isAvailable: { type: Boolean, default: true },
    maxActiveLeads: { type: Number, default: 100 },
    createdBy: { type: String, default: "Admin" },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "employees" }
);

if (
  mongoose.models.LMEmployee &&
  (!mongoose.models.LMEmployee.schema.path("accountStatus") ||
    !mongoose.models.LMEmployee.schema.path("permissions"))
) {
  delete mongoose.models.LMEmployee;
}

export const EmployeeModel =
  mongoose.models.LMEmployee || mongoose.model("LMEmployee", EmployeeSchema);
