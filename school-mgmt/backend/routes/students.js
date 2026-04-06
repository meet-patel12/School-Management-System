import express from "express";
import { v4 as uuidv4 } from "uuid";
import { db } from "../data/db.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";
import { saveStudent, deleteDocument } from "../data/dbSync.js";
import { StudentModel } from "../data/mongodb.js";

const router = express.Router();
router.use(authMiddleware);

router.get("/", (req, res) => {
  const { role, linkedId } = req.user;
  const { search, sortBy } = req.query;
  let list;
  if      (role === "admin")   list = [...db.students];
  else if (role === "teacher") list = [...db.students];
  else if (role === "student") list = db.students.filter(s => s.id === linkedId);
  else if (role === "parent")  {
    const parent = db.parents.find(p => p.id === linkedId);
    list = parent ? db.students.filter(s => parent.studentIds.includes(s.id)) : [];
  } else return res.status(403).json({ error: "Access denied" });

  if (search) {
    const q = search.toLowerCase();
    list = list.filter(s => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q) || s.rollNo.includes(q));
  }
  if (sortBy === "name")       list.sort((a,b) => a.name.localeCompare(b.name));
  if (sortBy === "rollNo")     list.sort((a,b) => a.rollNo.localeCompare(b.rollNo));
  if (sortBy === "attendance") list.sort((a,b) => b.attendance - a.attendance);
  res.json(list);
});

router.get("/:id", (req, res) => {
  const { role, linkedId } = req.user;
  const s = db.students.find(s => s.id === req.params.id);
  if (!s) return res.status(404).json({ error: "Student not found" });
  if (role === "admin" || role === "teacher") return res.json(s);
  if (role === "student" && linkedId === s.id) return res.json(s);
  if (role === "parent") {
    const p = db.parents.find(p => p.id === linkedId);
    if (p?.studentIds.includes(s.id)) return res.json(s);
  }
  return res.status(403).json({ error: "Access denied" });
});

router.post("/", requireRole("admin"), async (req, res) => {
  const { name, email, rollNo, class: cls, phone } = req.body;
  if (!name || !email || !rollNo || !cls) return res.status(400).json({ error: "name, email, rollNo and class are required" });
  if (db.students.find(s => s.email === email)) return res.status(409).json({ error: "Email already exists" });
  if (db.students.find(s => s.rollNo === rollNo)) return res.status(409).json({ error: "Roll number already exists" });

  const student = { id:uuidv4(), name, email, rollNo, class:cls, phone:phone||"", dob:"", address:"", parentId:null, attendance:100, grades:{Math:0,Science:0,English:0,History:0}, createdAt:new Date().toISOString().split("T")[0] };
  db.students.push(student);
  await saveStudent(student);   // ← save to MongoDB
  res.status(201).json(student);
});

router.put("/:id", requireRole("admin"), async (req, res) => {
  const idx = db.students.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Student not found" });

  db.students[idx] = { ...db.students[idx], ...req.body, id: req.params.id };
  await saveStudent(db.students[idx]);   // ← update in MongoDB
  res.json(db.students[idx]);
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  const idx = db.students.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Student not found" });

  const id = db.students[idx].id;
  db.students.splice(idx, 1);
  await deleteDocument(StudentModel, "_sid", id);   // ← delete from MongoDB
  res.json({ message: "Student deleted" });
});

export default router;
