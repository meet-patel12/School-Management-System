import express from "express";
import { v4 as uuidv4 } from "uuid";
import { db } from "../data/db.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";
import { saveParent, saveStudent, deleteDocument } from "../data/dbSync.js";
import { ParentModel } from "../data/mongodb.js";

const router = express.Router();
router.use(authMiddleware);

const enrich = (p) => ({
  ...p,
  students: (p.studentIds || []).map(sid => {
    const s = db.students.find(st => st.id === sid);
    return s ? { id:s.id, name:s.name, class:s.class, rollNo:s.rollNo, attendance:s.attendance } : null;
  }).filter(Boolean)
});

router.get("/", (req, res) => {
  const { role, linkedId } = req.user;
  const { search } = req.query;
  let list;
  if (role === "admin")       list = db.parents.map(enrich);
  else if (role === "parent") list = db.parents.filter(p => p.id === linkedId).map(enrich);
  else return res.status(403).json({ error: "Access denied." });

  if (search) {
    const q = search.toLowerCase();
    list = list.filter(p => p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q));
  }
  res.json(list);
});

router.get("/:id", (req, res) => {
  const { role, linkedId } = req.user;
  const p = db.parents.find(p => p.id === req.params.id);
  if (!p) return res.status(404).json({ error: "Parent not found" });
  if (role === "admin") return res.json(enrich(p));
  if (role === "parent" && p.id === linkedId) return res.json(enrich(p));
  return res.status(403).json({ error: "Access denied" });
});

router.post("/", requireRole("admin"), async (req, res) => {
  const { name, email, phone, occupation, address, relation, studentIds } = req.body;
  if (!name || !email || !phone) return res.status(400).json({ error: "name, email and phone required" });
  if (db.parents.find(p => p.email === email)) return res.status(409).json({ error: "Email already exists" });

  const parent = { id:uuidv4(), name, email, phone, occupation:occupation||"", address:address||"", relation:relation||"Parent", studentIds:studentIds||[], createdAt:new Date().toISOString() };

  // Link students
  (studentIds || []).forEach(sid => {
    const s = db.students.find(st => st.id === sid);
    if (s) { s.parentId = parent.id; saveStudent(s); }
  });

  db.parents.push(parent);
  await saveParent(parent);   // ← save to MongoDB
  res.status(201).json(enrich(parent));
});

router.put("/:id", requireRole("admin"), async (req, res) => {
  const idx = db.parents.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Parent not found" });

  db.parents[idx] = { ...db.parents[idx], ...req.body, id: req.params.id };
  await saveParent(db.parents[idx]);   // ← update in MongoDB
  res.json(enrich(db.parents[idx]));
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  const idx = db.parents.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Parent not found" });

  const parent = db.parents[idx];
  // Unlink students
  (parent.studentIds || []).forEach(sid => {
    const s = db.students.find(st => st.id === sid);
    if (s && s.parentId === parent.id) { s.parentId = null; saveStudent(s); }
  });

  db.parents.splice(idx, 1);
  await deleteDocument(ParentModel, "_pid", parent.id);   // ← delete from MongoDB
  res.json({ message: "Parent deleted" });
});

// ── POST /api/parents/:id/link-student ───────────────────────────────────────
router.post("/:id/link-student", requireRole("admin"), async (req, res) => {
  const parent = db.parents.find(p => p.id === req.params.id);
  if (!parent) return res.status(404).json({ error: "Parent not found" });

  const { studentId, action } = req.body;
  if (!studentId || !action) return res.status(400).json({ error: "studentId and action required" });

  const student = db.students.find(s => s.id === studentId);
  if (!student) return res.status(404).json({ error: "Student not found" });

  if (action === "link") {
    if (!parent.studentIds.includes(studentId)) parent.studentIds.push(studentId);
    student.parentId = parent.id;
  } else if (action === "unlink") {
    parent.studentIds = parent.studentIds.filter(id => id !== studentId);
    if (student.parentId === parent.id) student.parentId = null;
  } else {
    return res.status(400).json({ error: "action must be 'link' or 'unlink'" });
  }

  // Save both to MongoDB
  await saveParent(parent);
  await saveStudent(student);

  res.json({ parent: enrich(parent), student });
});

export default router;
