import express from "express";
import { db } from "../data/db.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";
import { StudentResult } from "../data/mongodb.js";

const router = express.Router();
router.use(authMiddleware);

const calcGrade = (pct) => {
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B";
  if (pct >= 60) return "C";
  if (pct >= 50) return "D";
  return "F";
};

// ── GET /api/results/class/:class — teacher sees all results for a class ──────
router.get("/class/:class", async (req, res) => {
  const { role, linkedId } = req.user;
  if (!["admin","teacher"].includes(role))
    return res.status(403).json({ error: "Access denied" });
  try {
    const query = { studentClass: req.params.class };
    if (role === "teacher") query.teacherId = linkedId;
    const { examType, academicYear } = req.query;
    if (examType)     query.examType     = examType;
    if (academicYear) query.academicYear = academicYear;
    const results = await StudentResult.find(query).sort({ rank:1, percentage:-1 }).lean();
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch results: " + err.message });
  }
});

// ── GET /api/results/student/:studentId — student/parent sees their results ───
router.get("/student/:studentId", async (req, res) => {
  const { role, linkedId } = req.user;
  const { studentId } = req.params;

  // Access control
  if (role === "student" && linkedId !== studentId)
    return res.status(403).json({ error: "Access denied" });
  if (role === "parent") {
    const parent = db.parents.find(p => p.id === linkedId);
    if (!parent?.studentIds.includes(studentId))
      return res.status(403).json({ error: "Access denied" });
  }
  if (role === "teacher" || role === "admin") { /* full access */ }

  try {
    const query = { studentId };
    if (role === "student" || role === "parent") query.isPublished = true;
    const results = await StudentResult.find(query).sort({ createdAt: -1 }).lean();
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch results: " + err.message });
  }
});

// ── GET /api/results — list all (admin/teacher) ───────────────────────────────
router.get("/", async (req, res) => {
  const { role, linkedId } = req.user;
  if (!["admin","teacher"].includes(role))
    return res.status(403).json({ error: "Access denied" });
  try {
    const query = {};
    if (role === "teacher") query.teacherId = linkedId;
    const { class: cls, examType, academicYear, isPublished } = req.query;
    if (cls)          query.studentClass = cls;
    if (examType)     query.examType     = examType;
    if (academicYear) query.academicYear = academicYear;
    if (isPublished !== undefined) query.isPublished = isPublished === "true";
    const results = await StudentResult.find(query).sort({ createdAt: -1 }).lean();
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch results: " + err.message });
  }
});

// ── POST /api/results — teacher creates results for entire class ───────────────
router.post("/", requireRole("admin", "teacher"), async (req, res) => {
  const { role, linkedId, name: teacherName } = req.user;
  const { class: cls, examType, examDate, academicYear, studentResults, teacherRemarks, isPublished } = req.body;

  if (!cls || !examType || !studentResults || !Array.isArray(studentResults) || studentResults.length === 0)
    return res.status(400).json({ error: "class, examType and studentResults[] are required" });

  const teacherId = role === "teacher" ? linkedId : (req.body.teacherId || "admin");
  const saved = [];
  const errors = [];

  for (const sr of studentResults) {
    try {
      const { studentId, subjects } = sr;
      const student = db.students.find(s => s.id === studentId);
      if (!student) { errors.push(`Student ${studentId} not found`); continue; }

      // Calculate totals
      const totalMarks    = subjects.reduce((sum, s) => sum + Number(s.marks), 0);
      const maxTotalMarks = subjects.reduce((sum, s) => sum + Number(s.maxMarks || 100), 0);
      const percentage    = maxTotalMarks > 0 ? Math.round((totalMarks / maxTotalMarks) * 100) : 0;
      const overallGrade  = calcGrade(percentage);
      const result        = percentage >= 35 ? "Pass" : "Fail";

      // Add grade to each subject
      const enrichedSubjects = subjects.map(s => ({
        ...s,
        marks: Number(s.marks),
        maxMarks: Number(s.maxMarks || 100),
        grade: calcGrade(Math.round((Number(s.marks) / Number(s.maxMarks || 100)) * 100)),
      }));

      // Upsert — one result per student per exam type per year
      const doc = await StudentResult.findOneAndUpdate(
        { studentId, examType, academicYear: academicYear || new Date().getFullYear().toString() },
        {
          $set: {
            studentId, studentName: student.name,
            studentClass: student.class, rollNo: student.rollNo,
            teacherId, teacherName: teacherName || "Unknown",
            examType, examDate: examDate || "",
            academicYear: academicYear || new Date().getFullYear().toString(),
            subjects: enrichedSubjects,
            totalMarks, maxTotalMarks, percentage,
            overallGrade, result,
            teacherRemarks: sr.teacherRemarks || teacherRemarks || "",
            isPublished: isPublished || false,
          }
        },
        { upsert: true, new: true }
      );
      saved.push(doc);
    } catch (err) {
      errors.push(`Error saving result for student: ${err.message}`);
    }
  }

  // Calculate and update ranks within this class+examType
  try {
    const allResults = await StudentResult.find({
      studentClass: cls, examType,
      academicYear: academicYear || new Date().getFullYear().toString()
    }).sort({ percentage: -1 }).lean();

    for (let i = 0; i < allResults.length; i++) {
      await StudentResult.findByIdAndUpdate(allResults[i]._id, { $set: { rank: i + 1 } });
    }
  } catch (err) {
    console.warn("Rank update failed:", err.message);
  }

  console.log(`📊  Results saved — ${cls} | ${examType} | ${saved.length} students`);
  res.status(201).json({ message: `Results saved for ${saved.length} student(s)`, saved, errors });
});

// ── PUT /api/results/:id — update/publish result ──────────────────────────────
router.put("/:id", requireRole("admin", "teacher"), async (req, res) => {
  try {
    const result = await StudentResult.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    if (!result) return res.status(404).json({ error: "Result not found" });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Failed to update: " + err.message });
  }
});

// ── PATCH /api/results/publish — publish all results for a class+examType ────
router.patch("/publish", requireRole("admin", "teacher"), async (req, res) => {
  const { class: cls, examType, academicYear, isPublished } = req.body;
  try {
    const query = { studentClass: cls, examType };
    if (academicYear) query.academicYear = academicYear;
    await StudentResult.updateMany(query, { $set: { isPublished: isPublished !== false } });
    const count = await StudentResult.countDocuments(query);
    res.json({ message: `${count} result(s) ${isPublished !== false ? "published" : "unpublished"}` });
  } catch (err) {
    res.status(500).json({ error: "Failed to publish: " + err.message });
  }
});

// ── DELETE /api/results/:id ───────────────────────────────────────────────────
router.delete("/:id", requireRole("admin", "teacher"), async (req, res) => {
  try {
    await StudentResult.findByIdAndDelete(req.params.id);
    res.json({ message: "Result deleted" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete: " + err.message });
  }
});

export default router;
