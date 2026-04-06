import express from "express";
import { db } from "../data/db.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";
import { MarksRecord } from "../data/mongodb.js";
import { saveStudent } from "../data/dbSync.js";

const router = express.Router();
router.use(authMiddleware);

const calcGrade = (marks, max = 100) => {
  const p = (marks / max) * 100;
  if (p >= 90) return "A+";
  if (p >= 80) return "A";
  if (p >= 70) return "B";
  if (p >= 60) return "C";
  if (p >= 50) return "D";
  return "F";
};

// GET /api/marks/history — must be before /:id
router.get("/history", async (req, res) => {
  const { role, linkedId } = req.user;
  const { class: cls, subject, examType } = req.query;
  try {
    const query = {};
    if (cls)      query.class    = cls;
    if (subject)  query.subject  = subject;
    if (examType) query.examType = examType;
    if (role === "teacher") query.teacherId = linkedId;
    const records = await MarksRecord.find(query).sort({ createdAt: -1 }).lean();
    res.json(records);
  } catch (err) {
    console.error("marks history error:", err.message);
    res.status(500).json({ error: "Failed to fetch marks history: " + err.message });
  }
});

// GET /api/marks/student/:studentId
router.get("/student/:studentId", async (req, res) => {
  const { role, linkedId } = req.user;
  const { studentId } = req.params;
  if (role === "student" && linkedId !== studentId)
    return res.status(403).json({ error: "Access denied" });
  if (role === "parent") {
    const parent = db.parents.find(p => p.id === linkedId);
    if (!parent?.studentIds.includes(studentId))
      return res.status(403).json({ error: "Access denied" });
  }
  try {
    const records = await MarksRecord.find({ "entries.studentId": studentId }).sort({ examDate: -1 }).lean();
    const result = records.map(r => ({
      _id: r._id, subject: r.subject, class: r.class,
      examType: r.examType, examDate: r.examDate,
      maxMarks: r.maxMarks, teacherName: r.teacherName,
      avgMarks: r.avgMarks, highest: r.highest,
      entry: r.entries.find(e => e.studentId === studentId),
    })).filter(r => r.entry);
    res.json(result);
  } catch (err) {
    console.error("marks student error:", err.message);
    res.status(500).json({ error: "Failed to fetch student marks: " + err.message });
  }
});

// GET /api/marks
router.get("/", async (req, res) => {
  const { role, linkedId } = req.user;
  const { class: cls, subject } = req.query;
  try {
    const query = {};
    if (cls)     query.class   = cls;
    if (subject) query.subject = subject;
    if (role === "teacher")      query.teacherId = linkedId;
    else if (role === "student") query["entries.studentId"] = linkedId;
    else if (role === "parent") {
      const parent = db.parents.find(p => p.id === linkedId);
      if (!parent) return res.json([]);
      query["entries.studentId"] = { $in: parent.studentIds };
    }
    const records = await MarksRecord.find(query).sort({ createdAt: -1 }).lean();
    res.json(records);
  } catch (err) {
    console.error("marks GET error:", err.message);
    res.status(500).json({ error: "Failed to fetch marks: " + err.message });
  }
});

// POST /api/marks — save marks to MongoDB + update student grades
router.post("/", requireRole("admin", "teacher"), async (req, res) => {
  const { role, linkedId, name: teacherName } = req.user;
  const { class: cls, subject, examType, examDate, maxMarks, entries } = req.body;

  if (!cls || !subject || !entries || !Array.isArray(entries) || entries.length === 0)
    return res.status(400).json({ error: "class, subject and entries[] are required" });

  const teacherId = role === "teacher" ? linkedId : (req.body.teacherId || "admin");
  const max = Number(maxMarks) || 100;

  const enriched = entries.map(e => ({
    studentId:   e.studentId,
    studentName: e.studentName,
    rollNo:      e.rollNo,
    marks:       Number(e.marks),
    grade:       calcGrade(Number(e.marks), max),
    remarks:     e.remarks || "",
  }));

  const marksArr     = enriched.map(e => e.marks);
  const avgMarks     = Math.round(marksArr.reduce((a, b) => a + b, 0) / marksArr.length);
  const highest      = Math.max(...marksArr);
  const lowest       = Math.min(...marksArr);

  try {
    // Upsert — one record per teacher+class+subject+examType+examDate
    const record = await MarksRecord.findOneAndUpdate(
      {
        teacherId,
        class:    cls,
        subject:  subject,
        examType: examType || "Unit Test",
        examDate: examDate || "",
      },
      {
        $set: {
          teacherId,
          teacherName: teacherName || "Unknown",
          subject, class: cls,
          examType:  examType || "Unit Test",
          examDate:  examDate || "",
          maxMarks:  max,
          entries:   enriched,
          totalStudents: enriched.length,
          avgMarks, highest, lowest,
        }
      },
      { upsert: true, new: true }
    );

    console.log(`📝  Marks saved — ${subject} | ${cls} | ${examType} | ${enriched.length} students`);

    // Update each student's grades in memory + MongoDB
    for (const entry of enriched) {
      const student = db.students.find(s => s.id === entry.studentId);
      if (!student) continue;
      if (!student.grades) student.grades = {};
      student.grades[subject] = entry.marks;
      await saveStudent(student);
    }

    res.status(201).json({ message: "Marks saved to MongoDB successfully", record });
  } catch (err) {
    console.error("marks POST error:", err.message);
    res.status(500).json({ error: "Failed to save marks: " + err.message });
  }
});

// DELETE /api/marks/:id
router.delete("/:id", requireRole("admin", "teacher"), async (req, res) => {
  try {
    await MarksRecord.findByIdAndDelete(req.params.id);
    res.json({ message: "Marks record deleted" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete: " + err.message });
  }
});

export default router;
