import mongoose from "mongoose";

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  rollNo: { type: String, required: true },
  class: { type: String, required: true },
  phone: { type: String },
  attendance: { type: Number, default: 0 },
  grades: {
    Math: { type: Number },
    Science: { type: Number },
    English: { type: Number },
    History: { type: Number },
  },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model("Student", studentSchema);

