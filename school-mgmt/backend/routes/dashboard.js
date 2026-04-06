import express from "express";
import { db } from "../data/db.js";
import { authMiddleware } from "../middleware/auth.js";

const router = express.Router();
router.use(authMiddleware);

router.get("/", (req, res) => {
  const { role, linkedId } = req.user;

  if (role === "admin") {
    const students = db.students;
    const fees     = db.fees;
    const avgAttendance = Math.round(students.reduce((s,st)=>s+st.attendance,0)/students.length);
    const collectedFees = fees.filter(f=>f.status==="paid").reduce((s,f)=>s+f.amount,0);
    const pendingFees   = fees.filter(f=>f.status!=="paid").reduce((s,f)=>s+f.amount,0);
    return res.json({
      role:"admin", totalStudents:students.length, totalTeachers:db.teachers.length,
      totalParents:db.parents.length, announcements:db.announcements.length,
      avgAttendance, collectedFees, pendingFees, overdueCount:fees.filter(f=>f.status==="overdue").length,
      recentStudents:students.slice(-4).reverse(),
      recentFees:[...fees].sort((a,b)=>new Date(b.dueDate)-new Date(a.dueDate)).slice(0,5),
      attendanceData:[{month:"Oct",attendance:88},{month:"Nov",attendance:85},{month:"Dec",attendance:79},{month:"Jan",attendance:91},{month:"Feb",attendance:87},{month:"Mar",attendance:avgAttendance}],
      feeData:[{month:"Oct",collected:62000,pending:18000},{month:"Nov",collected:71000,pending:9000},{month:"Dec",collected:55000,pending:25000},{month:"Jan",collected:78000,pending:12000},{month:"Feb",collected:collectedFees,pending:pendingFees}],
    });
  }

  if (role === "student") {
    const student  = db.students.find(s=>s.id===linkedId);
    if (!student)  return res.status(404).json({ error:"Student profile not found" });
    const myFees   = db.fees.filter(f=>f.studentId===linkedId);
    const teachers = db.teachers.map(({salary,...t})=>t);
    return res.json({
      role:"student", student, teachers,
      fees: myFees,
      paidFees:   myFees.filter(f=>f.status==="paid").reduce((s,f)=>s+f.amount,0),
      pendingFees:myFees.filter(f=>f.status!=="paid").reduce((s,f)=>s+f.amount,0),
      announcements: db.announcements.slice(0,3),
    });
  }

  if (role === "parent") {
    const parent = db.parents.find(p=>p.id===linkedId);
    if (!parent) return res.status(404).json({ error:"Parent profile not found" });
    const children = db.students.filter(s=>parent.studentIds.includes(s.id));
    const myFees   = db.fees.filter(f=>parent.studentIds.includes(f.studentId));
    const teachers = db.teachers.map(({salary,...t})=>t);
    return res.json({
      role:"parent", parent, children, teachers,
      fees: myFees,
      paidFees:   myFees.filter(f=>f.status==="paid").reduce((s,f)=>s+f.amount,0),
      pendingFees:myFees.filter(f=>f.status!=="paid").reduce((s,f)=>s+f.amount,0),
      announcements: db.announcements.slice(0,3),
    });
  }

  if (role === "teacher") {
    const teacher  = db.teachers.find(t=>t.id===linkedId);
    if (!teacher)  return res.status(404).json({ error:"Teacher profile not found" });
    // Teacher sees students in their classes
    const myClasses = teacher.classes.split(",").map(c=>c.trim());
    const students  = db.students.filter(s=>myClasses.includes(s.class));
    return res.json({
      role:"teacher", teacher,
      totalStudents: students.length,
      students,
      avgAttendance: students.length ? Math.round(students.reduce((s,st)=>s+st.attendance,0)/students.length) : 0,
      announcements: db.announcements.slice(0,3),
    });
  }

  return res.status(403).json({ error: "Unknown role" });
});

export default router;
