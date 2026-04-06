import express from "express";
import { v4 as uuidv4 } from "uuid";
import { db } from "../data/db.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";
import { saveTeacher, deleteDocument } from "../data/dbSync.js";
import { TeacherModel } from "../data/mongodb.js";

const router = express.Router();
router.use(authMiddleware);

router.get("/", (req, res) => {
  const { role, linkedId } = req.user;
  if (!["admin","teacher","student","parent"].includes(role))
    return res.status(403).json({ error: "Access denied" });

  const { search } = req.query;
  let list = [...db.teachers];
  if (search) {
    const q = search.toLowerCase();
    list = list.filter(t => t.name.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q));
  }
  if (role !== "admin") list = list.map(({ salary, ...rest }) => rest);
  if (role === "teacher") list = list.filter(t => t.id === linkedId);
  res.json(list);
});

router.get("/:id", (req, res) => {
  const { role } = req.user;
  const t = db.teachers.find(t => t.id === req.params.id);
  if (!t) return res.status(404).json({ error: "Teacher not found" });
  if (!["admin","teacher","student","parent"].includes(role))
    return res.status(403).json({ error: "Access denied" });
  const result = role === "admin" ? t : (({ salary, ...rest }) => rest)(t);
  res.json(result);
});

router.post("/", requireRole("admin"), async (req, res) => {
  const { name, email, subject, classes, phone, experience, qualification, salary, joinDate } = req.body;
  if (!name || !email || !subject) return res.status(400).json({ error: "name, email and subject required" });
  if (db.teachers.find(t => t.email === email)) return res.status(409).json({ error: "Email already exists" });

  const teacher = { id:uuidv4(), name, email, subject, classes:classes||"", phone:phone||"", experience:experience||"", qualification:qualification||"", salary:salary||"", joinDate:joinDate||"" };
  db.teachers.push(teacher);
  await saveTeacher(teacher);   // ← save to MongoDB
  res.status(201).json(teacher);
});

router.put("/:id", requireRole("admin"), async (req, res) => {
  const idx = db.teachers.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Teacher not found" });

  db.teachers[idx] = { ...db.teachers[idx], ...req.body, id: req.params.id };
  await saveTeacher(db.teachers[idx]);   // ← update in MongoDB
  res.json(db.teachers[idx]);
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  const idx = db.teachers.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Teacher not found" });

  const id = db.teachers[idx].id;
  db.teachers.splice(idx, 1);
  await deleteDocument(TeacherModel, "_tid", id);   // ← delete from MongoDB
  res.json({ message: "Teacher deleted" });
});

export default router;
