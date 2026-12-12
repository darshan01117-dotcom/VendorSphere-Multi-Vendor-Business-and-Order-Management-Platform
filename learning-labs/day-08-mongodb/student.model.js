// Topic 36: Mongoose Schema and Model (Isolated Student Management Model)
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Student name is required."],
      trim: true,
      minlength: [2, "Name must be at least 2 characters."],
    },
    rollNumber: {
      type: String,
      required: [true, "Roll number is required."],
      unique: true,
      uppercase: true,
      trim: true,
    },
    department: {
      type: String,
      required: true,
      enum: ["CSE", "IT", "AI&DS", "ECE"],
    },
    year: {
      type: Number,
      required: true,
      min: 1,
      max: 4,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "lab_students",
  }
);

export const LabStudent =
  mongoose.models.LabStudent || mongoose.model("LabStudent", studentSchema);

export default LabStudent;
