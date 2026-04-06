import mongoose from "mongoose";

const teacherSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  subject: { type: String, required: true },
  classes: { type: String },
  phone: { type: String },
  experience: { type: String },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model("Teacher", teacherSchema);

