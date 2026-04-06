import express from "express";
import { v4 as uuidv4 } from "uuid";
import { db } from "../data/db.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";

const router = express.Router();
router.use(authMiddleware);

// Everyone can read
router.get("/", (_req, res) => res.json([...db.announcements].sort((a,b)=>new Date(b.date)-new Date(a.date))));

// Only admin can create/edit/delete
router.post("/",      requireRole("admin"), (req, res) => {
  const { title, content, priority } = req.body;
  if (!title||!content) return res.status(400).json({ error:"title and content required" });
  const a = { id:uuidv4(), title, content, priority:priority||"low", date:new Date().toISOString().split("T")[0] };
  db.announcements.push(a);
  res.status(201).json(a);
});

router.put("/:id",    requireRole("admin"), (req, res) => {
  const idx = db.announcements.findIndex(a=>a.id===req.params.id);
  if (idx===-1) return res.status(404).json({ error:"Not found" });
  db.announcements[idx] = { ...db.announcements[idx], ...req.body, id:req.params.id };
  res.json(db.announcements[idx]);
});

router.delete("/:id", requireRole("admin"), (req, res) => {
  const idx = db.announcements.findIndex(a=>a.id===req.params.id);
  if (idx===-1) return res.status(404).json({ error:"Not found" });
  db.announcements.splice(idx,1);
  res.json({ message:"Deleted" });
});

export default router;
