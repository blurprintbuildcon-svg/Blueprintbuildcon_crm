import mongoose from "mongoose";

const EmployeeLocationSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, index: true },
    employeeName: { type: String, default: "" },
    sessionId: { type: String, default: "", index: true },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 },
    accuracy: { type: Number, default: 0 }, // meters
    capturedAt: { type: Date, default: Date.now },
    captureType: {
      type: String,
      enum: ["login", "watch", "manual"],
      default: "login",
    },
    isSharing: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "employeeLocations" }
);

EmployeeLocationSchema.index({ employeeId: 1, capturedAt: -1 });

export const EmployeeLocationModel =
  mongoose.models.EmployeeLocation ||
  mongoose.model("EmployeeLocation", EmployeeLocationSchema);
