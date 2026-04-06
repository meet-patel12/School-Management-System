import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectMongoDB } from "./data/mongodb.js";
import { loadFromMongoDB } from "./data/dbSync.js";
import authRoutes         from "./routes/auth.js";
import studentRoutes      from "./routes/students.js";
import teacherRoutes      from "./routes/teachers.js";
import parentRoutes       from "./routes/parents.js";
import feeRoutes          from "./routes/fees.js";
import announcementRoutes from "./routes/announcements.js";
import dashboardRoutes    from "./routes/dashboard.js";
import attendanceRoutes  from "./routes/attendance.js";
import marksRoutes       from "./routes/marks.js";
import resultsRoutes     from "./routes/results.js";

dotenv.config();

const app  = express();
const PORT = process.env.PORT || 5001;

// ── Connect MongoDB then load persisted data into memory ──────────────────────
async function startServer() {
  await connectMongoDB();
  await loadFromMongoDB();   // ← loads registered users/students/parents from DB into memory

  app.use(cors({
    origin: [
      process.env.CLIENT_URL || "http://localhost:3000",
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ],
    credentials: true,
    methods: ["GET","POST","PUT","DELETE","OPTIONS"],
    allowedHeaders: ["Content-Type","Authorization"],
  }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use("/api/auth",          authRoutes);
  app.use("/api/students",      studentRoutes);
  app.use("/api/teachers",      teacherRoutes);
  app.use("/api/parents",       parentRoutes);
  app.use("/api/fees",          feeRoutes);
  app.use("/api/announcements", announcementRoutes);
  app.use("/api/dashboard",     dashboardRoutes);
  app.use("/api/attendance",    attendanceRoutes);
  app.use("/api/marks",         marksRoutes);
  app.use("/api/results",       resultsRoutes);

  app.get("/api/health", (_req, res) => res.json({
    status: "OK",
    mongodb: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  }));
  app.use((_req, res) => res.status(404).json({ error: "Route not found" }));

  app.listen(PORT, () => console.log(`✅  Server running on http://localhost:${PORT}`));
}

startServer();
