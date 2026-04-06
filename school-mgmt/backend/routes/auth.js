import express from "express";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { v4 as uuidv4 } from "uuid";
import { db } from "../data/db.js";
import { saveUser, saveStudent, saveTeacher, saveParent } from "../data/dbSync.js";

const router = express.Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const makeToken = (user) =>
  jwt.sign(
    { id:user.id, email:user.email, name:user.name, role:user.role, linkedId:user.linkedId, avatar:user.avatar },
    process.env.JWT_SECRET || "dev_secret",
    { expiresIn: "7d" }
  );

const sanitize = (u) => ({ id:u.id, name:u.name, email:u.email, role:u.role, linkedId:u.linkedId, avatar:u.avatar });

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post("/login", (req, res) => {
  const { email, password, role } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: "Email and password are required" });

  const user = db.users.find(u => u.email === email.trim().toLowerCase() && u.password === password);
  if (!user)
    return res.status(401).json({ error: "Invalid email or password" });

  if (role && user.role !== role)
    return res.status(403).json({ error: `This account is registered as a ${user.role}. Please use the ${user.role} login portal.` });

  return res.json({ token: makeToken(user), user: sanitize(user) });
});

// ── POST /api/auth/register ───────────────────────────────────────────────────
router.post("/register", async (req, res) => {
  const { name, email, password, role, phone, rollNo, studentClass, subject, relation } = req.body;

  if (!name || !email || !password || !role)
    return res.status(400).json({ error: "name, email, password and role are required" });

  const VALID_ROLES = ["admin","teacher","student","parent"];
  if (!VALID_ROLES.includes(role))
    return res.status(400).json({ error: "Invalid role" });

  const normalEmail = email.trim().toLowerCase();

  if (db.users.find(u => u.email === normalEmail))
    return res.status(409).json({ error: "Email already registered" });

  let linkedId = null;

  if (role === "student") {
    if (rollNo && db.students.find(s => s.rollNo === rollNo))
      return res.status(409).json({ error: "Roll number already taken" });
    const student = {
      id: uuidv4(), name, email: normalEmail,
      rollNo: rollNo || `R${Date.now().toString().slice(-4)}`,
      class: studentClass || "—",
      phone: phone || "", dob: "", address: "",
      parentId: null, attendance: 100,
      grades: { Math:0, Science:0, English:0, History:0 },
      createdAt: new Date().toISOString().split("T")[0]
    };
    db.students.push(student);
    linkedId = student.id;
    await saveStudent(student);  // ← persist to MongoDB
  }

  if (role === "teacher") {
    const teacher = {
      id: uuidv4(), name, email: normalEmail,
      subject: subject || "—",
      classes: "", phone: phone || "",
      experience: "", salary: "", qualification: "",
      joinDate: new Date().toISOString().split("T")[0]
    };
    db.teachers.push(teacher);
    linkedId = teacher.id;
    await saveTeacher(teacher);  // ← persist to MongoDB
  }

  if (role === "parent") {
    const parent = {
      id: uuidv4(), name, email: normalEmail,
      phone: phone || "",
      occupation: "", address: "",
      relation: relation || "Parent",
      studentIds: [],
      createdAt: new Date().toISOString()
    };
    db.parents.push(parent);
    linkedId = parent.id;
    await saveParent(parent);    // ← persist to MongoDB
  }

  const user = {
    id: uuidv4(), name, email: normalEmail, password,
    role, linkedId, avatar: null, googleId: null,
    createdAt: new Date().toISOString()
  };
  db.users.push(user);
  await saveUser(user);          // ← persist to MongoDB

  return res.status(201).json({ token: makeToken(user), user: sanitize(user) });
});

// ── POST /api/auth/google ─────────────────────────────────────────────────────
router.post("/google", async (req, res) => {
  const { credential, role } = req.body;
  if (!credential)
    return res.status(400).json({ error: "Google credential missing" });

  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;
    const normalEmail = email.toLowerCase();

    let user = db.users.find(u => u.googleId === googleId || u.email === normalEmail);

    if (!user) {
      const newRole = role || "admin";
      let linkedId = null;

      if (newRole === "student") {
        const s = { id:uuidv4(), name, email:normalEmail, rollNo:`R${Date.now().toString().slice(-4)}`, class:"—", phone:"", dob:"", address:"", parentId:null, attendance:100, grades:{Math:0,Science:0,English:0,History:0}, createdAt:new Date().toISOString().split("T")[0] };
        db.students.push(s); linkedId = s.id;
        await saveStudent(s);
      }
      if (newRole === "teacher") {
        const t = { id:uuidv4(), name, email:normalEmail, subject:"—", classes:"", phone:"", experience:"", salary:"", qualification:"", joinDate:new Date().toISOString().split("T")[0] };
        db.teachers.push(t); linkedId = t.id;
        await saveTeacher(t);
      }
      if (newRole === "parent") {
        const p = { id:uuidv4(), name, email:normalEmail, phone:"", occupation:"", address:"", relation:"Parent", studentIds:[], createdAt:new Date().toISOString() };
        db.parents.push(p); linkedId = p.id;
        await saveParent(p);
      }

      user = { id:uuidv4(), name, email:normalEmail, password:null, role:newRole, linkedId, avatar:picture, googleId, createdAt:new Date().toISOString() };
      db.users.push(user);
      await saveUser(user);
    } else {
      if (role && user.role !== role)
        return res.status(403).json({ error: `This Google account is registered as a ${user.role}. Please use the ${user.role} login portal.` });
      user.googleId = googleId;
      user.avatar = picture;
      await saveUser(user);
    }

    return res.json({ token: makeToken(user), user: sanitize(user) });
  } catch (err) {
    console.error("Google auth error:", err.message);
    return res.status(401).json({ error: "Google authentication failed" });
  }
});

export default router;
