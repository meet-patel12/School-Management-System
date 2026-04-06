import express from "express";
import { db } from "../data/db.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";
import { AttendanceRecord } from "../data/mongodb.js";
import { saveStudent } from "../data/dbSync.js";

const router = express.Router();
router.use(authMiddleware);

// ── GET /api/attendance/history ───────────────────────────────────────────────
// MUST be before /:id to avoid route conflict
router.get("/history", async (req, res) => {
  const { role, linkedId } = req.user;
  const { class: cls, month } = req.query;
  try {
    const query = {};
    if (cls)   query.class = cls;
    if (month) query.date  = { $regex: `^${month}` };
    if (role === "teacher") query.teacherId = linkedId;
    const records = await AttendanceRecord.find(query).sort({ date: -1 }).lean();
    res.json(records);
  } catch (err) {
    console.error("history error:", err.message);
    res.status(500).json({ error: "Failed to fetch history" });
  }
});

// ── GET /api/attendance ───────────────────────────────────────────────────────
router.get("/", async (req, res) => {
  const { role, linkedId } = req.user;
  const { date, class: cls, teacherId } = req.query;

  try {
    // Student — return their own records across all sessions
    if (role === "student") {
      const records = await AttendanceRecord.find({}).lean();
      const myRecords = records.map(r => ({
        date: r.date, class: r.class, subject: r.subject,
        studentId: linkedId,
        record: r.records.find(rec => rec.studentId === linkedId),
      })).filter(r => r.record);
      return res.json(myRecords);
    }

    // Parent — return records for all their children
    if (role === "parent") {
      const parent = db.parents.find(p => p.id === linkedId);
      if (!parent) return res.json([]);
      const records = await AttendanceRecord.find({}).lean();
      const childRecords = records.flatMap(r =>
        parent.studentIds.map(sid => {
          const rec = r.records.find(rec => rec.studentId === sid);
          return rec ? { date: r.date, class: r.class, subject: r.subject, studentId: sid, record: rec } : null;
        }).filter(Boolean)
      );
      return res.json(childRecords);
    }

    // Teacher / Admin — return records filtered by query params
    const query = {};
    if (date)      query.date      = date;
    if (cls)       query.class     = cls;
    if (teacherId) query.teacherId = teacherId;
    if (role === "teacher") query.teacherId = linkedId;

    const records = await AttendanceRecord.find(query).sort({ date: -1 }).limit(50).lean();
    res.json(records);
  } catch (err) {
    console.error("attendance GET error:", err.message);
    res.status(500).json({ error: "Failed to fetch attendance" });
  }
});

// ── POST /api/attendance — Mark attendance ────────────────────────────────────
router.post("/", requireRole("admin", "teacher"), async (req, res) => {
  const { role, linkedId, name: markedBy } = req.user;
  const { date, class: cls, subject, records } = req.body;

  if (!date || !cls || !records || !Array.isArray(records))
    return res.status(400).json({ error: "date, class and records[] are required" });

  const teacherId = role === "teacher" ? linkedId : (req.body.teacherId || "admin");

  try {
    const totalPresent = records.filter(r => r.status === "present").length;
    const totalAbsent  = records.filter(r => r.status === "absent").length;
    const totalLate    = records.filter(r => r.status === "late").length;

    // Upsert — one attendance record per date+class+teacher
    const attendance = await AttendanceRecord.findOneAndUpdate(
      { date, teacherId, class: cls },
      {
        $set: {
          date, teacherId, class: cls,
          subject: subject || "",
          records, markedBy: markedBy || "Unknown",
          totalPresent, totalAbsent, totalLate,
        }
      },
      { upsert: true, new: true }
    );

    // Recalculate each student's overall attendance %
    for (const rec of records) {
      const student = db.students.find(s => s.id === rec.studentId);
      if (!student) continue;
      const allRecords = await AttendanceRecord.find({ "records.studentId": rec.studentId }).lean();
      let total = 0, present = 0, late = 0;
      allRecords.forEach(r => {
        r.records.filter(x => x.studentId === rec.studentId).forEach(x => {
          total++;
          if (x.status === "present") present++;
          if (x.status === "late")    late++;
        });
      });
      student.attendance = total > 0 ? Math.round(((present + late * 0.5) / total) * 100) : 100;
      await saveStudent(student);
    }

    res.status(201).json({ message: "Attendance saved successfully", attendance });
  } catch (err) {
    console.error("attendance POST error:", err.message);
    res.status(500).json({ error: "Failed to save attendance: " + err.message });
  }
});

export default router;
