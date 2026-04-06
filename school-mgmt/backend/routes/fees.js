import express from "express";
import { v4 as uuidv4 } from "uuid";
import { db } from "../data/db.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";
import { saveFee, deleteDocument } from "../data/dbSync.js";
import { FeeModel, PaymentTransaction } from "../data/mongodb.js";

const router = express.Router();
router.use(authMiddleware);

router.get("/summary", (req, res) => {
  const { role, linkedId } = req.user;
  let fees;
  if      (role === "admin")   fees = db.fees;
  else if (role === "student") fees = db.fees.filter(f => f.studentId === linkedId);
  else if (role === "parent")  {
    const parent = db.parents.find(p => p.id === linkedId);
    fees = parent ? db.fees.filter(f => parent.studentIds.includes(f.studentId)) : [];
  } else return res.status(403).json({ error: "Access denied" });

  res.json({
    total:        fees.length,
    paid:         fees.filter(f => f.status === "paid").length,
    pending:      fees.filter(f => f.status === "pending").length,
    overdue:      fees.filter(f => f.status === "overdue").length,
    totalAmount:  fees.reduce((s,f) => s+f.amount, 0),
    collectedAmt: fees.filter(f => f.status==="paid").reduce((s,f) => s+f.amount, 0),
    pendingAmt:   fees.filter(f => f.status==="pending").reduce((s,f) => s+f.amount, 0),
    overdueAmt:   fees.filter(f => f.status==="overdue").reduce((s,f) => s+f.amount, 0),
  });
});

router.get("/transactions", async (req, res) => {
  const { role, linkedId } = req.user;
  try {
    let query = {};
    if      (role === "student") query.studentId = linkedId;
    else if (role === "parent")  {
      const parent = db.parents.find(p => p.id === linkedId);
      if (!parent) return res.json([]);
      query.studentId = { $in: parent.studentIds };
    } else if (role !== "admin") return res.status(403).json({ error: "Access denied" });

    const transactions = await PaymentTransaction.find(query).sort({ paidAt: -1 }).limit(100).lean();
    res.json(transactions);
  } catch (err) {
    console.error("MongoDB query error:", err.message);
    res.status(500).json({ error: "Failed to fetch transactions" });
  }
});

router.get("/", (req, res) => {
  const { role, linkedId } = req.user;
  const { search, status } = req.query;
  let list;
  if      (role === "admin")   list = [...db.fees];
  else if (role === "student") list = db.fees.filter(f => f.studentId === linkedId);
  else if (role === "parent")  {
    const parent = db.parents.find(p => p.id === linkedId);
    list = parent ? db.fees.filter(f => parent.studentIds.includes(f.studentId)) : [];
  } else return res.status(403).json({ error: "Access denied." });

  if (search) { const q=search.toLowerCase(); list=list.filter(f=>f.studentName.toLowerCase().includes(q)||f.receiptNo?.toLowerCase().includes(q)); }
  if (status) list = list.filter(f => f.status === status);
  list.sort((a,b) => new Date(b.dueDate)-new Date(a.dueDate));
  res.json(list);
});

router.get("/:id", (req, res) => {
  const { role, linkedId } = req.user;
  const f = db.fees.find(f => f.id === req.params.id);
  if (!f) return res.status(404).json({ error: "Fee record not found" });
  if (role === "admin") return res.json(f);
  if (role === "student" && f.studentId === linkedId) return res.json(f);
  if (role === "parent") {
    const p = db.parents.find(p => p.id === linkedId);
    if (p?.studentIds.includes(f.studentId)) return res.json(f);
  }
  return res.status(403).json({ error: "Access denied" });
});

router.post("/", requireRole("admin"), async (req, res) => {
  const { studentId, type, amount, dueDate, term } = req.body;
  if (!studentId||!type||!amount||!dueDate) return res.status(400).json({ error: "studentId, type, amount and dueDate required" });
  const student = db.students.find(s => s.id === studentId);
  if (!student) return res.status(404).json({ error: "Student not found" });

  const fee = { id:uuidv4(), studentId, studentName:student.name, class:student.class, type, amount:Number(amount), dueDate, term:term||"", paidDate:null, status:"pending", paymentMode:null, receiptNo:null, createdAt:new Date().toISOString() };
  db.fees.push(fee);
  await saveFee(fee);   // ← save to MongoDB
  res.status(201).json(fee);
});

router.put("/:id", async (req, res) => {
  const { role, linkedId, name: payerName } = req.user;
  const idx = db.fees.findIndex(f => f.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Fee record not found" });
  const fee = db.fees[idx];

  // Permission check
  if (role === "admin") { /* full access */ }
  else if (role === "student") {
    if (fee.studentId !== linkedId) return res.status(403).json({ error: "You can only pay your own fees" });
    const allowed = ["status","paymentMode","paidDate","receiptNo"];
    if (Object.keys(req.body).some(k => !allowed.includes(k))) return res.status(403).json({ error: "Students can only update payment details" });
  } else if (role === "parent") {
    const parent = db.parents.find(p => p.id === linkedId);
    if (!parent?.studentIds.includes(fee.studentId)) return res.status(403).json({ error: "You can only pay fees for your children" });
    const allowed = ["status","paymentMode","paidDate","receiptNo"];
    if (Object.keys(req.body).some(k => !allowed.includes(k))) return res.status(403).json({ error: "Parents can only update payment details" });
  } else return res.status(403).json({ error: "Access denied" });

  const updated = { ...fee, ...req.body, id: fee.id };
  if (req.body.status === "paid") {
    updated.paidDate  = updated.paidDate  || new Date().toISOString().split("T")[0];
    updated.receiptNo = updated.receiptNo || `RCP${String(Date.now()).slice(-6)}`;
  }
  db.fees[idx] = updated;
  await saveFee(updated);   // ← update fee in MongoDB

  // Save payment transaction to MongoDB when marking as paid
  if (req.body.status === "paid" && fee.status !== "paid") {
    try {
      const tx = new PaymentTransaction({
        feeId: fee.id, studentId: fee.studentId, studentName: fee.studentName,
        studentClass: fee.class, feeType: fee.type, term: fee.term,
        amount: fee.amount, paymentMode: updated.paymentMode || "Unknown",
        receiptNo: updated.receiptNo, paidDate: updated.paidDate,
        paidAt: new Date(), paidBy: payerName || "Unknown",
        paidByRole: role, paidByUserId: req.user.id, status: "success",
        upiApp: req.body.upiApp || null, upiId: req.body.upiId || null,
        bankName: req.body.bankName || null,
        cardNetwork: req.body.cardNetwork || null, cardLast4: req.body.cardLast4 || null,
      });
      await tx.save();
      console.log(`💾  Payment saved — Receipt: ${updated.receiptNo}, ₹${fee.amount} by ${role} (${payerName})`);
    } catch (err) {
      console.error("⚠️  Payment transaction save failed:", err.message);
    }
  }

  res.json(db.fees[idx]);
});

router.delete("/:id", requireRole("admin"), async (req, res) => {
  const idx = db.fees.findIndex(f => f.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Fee record not found" });

  const id = db.fees[idx].id;
  db.fees.splice(idx, 1);
  await deleteDocument(FeeModel, "_fid", id);   // ← delete from MongoDB
  res.json({ message: "Fee record deleted" });
});

export default router;
