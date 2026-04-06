/**
 * dbSync.js — Syncs in-memory db with MongoDB
 * - On startup: seeds MongoDB with seed data, then loads all data into memory
 * - On every write: upserts the changed record to MongoDB
 */
import mongoose from "mongoose";
import { db } from "./db.js";
import { UserModel, StudentModel, TeacherModel, ParentModel, FeeModel } from "./mongodb.js";

const isConnected = () => mongoose.connection.readyState === 1;

// ── Seed MongoDB with seed data on first startup ──────────────────────────────
async function seedMongoDB() {
  if (!isConnected()) return;
  try {
    for (const u of db.users) {
      await UserModel.findOneAndUpdate(
        { _uid: u.id },
        { _uid:u.id, name:u.name, email:u.email, password:u.password, role:u.role, linkedId:u.linkedId||null, avatar:u.avatar||null, googleId:u.googleId||null },
        { upsert:true, new:true, setDefaultsOnInsert:true }
      ).catch(()=>{});
    }
    for (const s of db.students) {
      await StudentModel.findOneAndUpdate(
        { _sid: s.id },
        { $set:{ _sid:s.id, name:s.name, email:s.email, rollNo:s.rollNo, class:s.class, phone:s.phone||"", dob:s.dob||"", address:s.address||"", parentId:s.parentId||null, attendance:s.attendance, grades:s.grades } },
        { upsert:true, new:true }
      ).catch(()=>{});
    }
    for (const t of db.teachers) {
      await TeacherModel.findOneAndUpdate(
        { _tid: t.id },
        { $set:{ _tid:t.id, name:t.name, email:t.email, subject:t.subject, classes:t.classes, phone:t.phone||"", experience:t.experience||"", salary:t.salary||"", qualification:t.qualification||"", joinDate:t.joinDate||"" } },
        { upsert:true, new:true }
      ).catch(()=>{});
    }
    for (const p of db.parents) {
      await ParentModel.findOneAndUpdate(
        { _pid: p.id },
        { $set:{ _pid:p.id, name:p.name, email:p.email, phone:p.phone||"", occupation:p.occupation||"", address:p.address||"", relation:p.relation||"Parent", studentIds:p.studentIds||[] } },
        { upsert:true, new:true }
      ).catch(()=>{});
    }
    for (const f of db.fees) {
      await FeeModel.findOneAndUpdate(
        { _fid: f.id },
        { $set:{ _fid:f.id, studentId:f.studentId, studentName:f.studentName, class:f.class, type:f.type, amount:f.amount, dueDate:f.dueDate, term:f.term||"", paidDate:f.paidDate||null, status:f.status, paymentMode:f.paymentMode||null, receiptNo:f.receiptNo||null } },
        { upsert:true, new:true }
      ).catch(()=>{});
    }
    console.log("🌱  Seed data synced to MongoDB");
  } catch (err) {
    console.warn("⚠️   Seed sync error:", err.message);
  }
}

// ── Load all MongoDB data into memory on startup ──────────────────────────────
export async function loadFromMongoDB() {
  if (!isConnected()) return;
  try {
    await seedMongoDB();

    const [users, students, teachers, parents, fees] = await Promise.all([
      UserModel.find().lean(),
      StudentModel.find().lean(),
      TeacherModel.find().lean(),
      ParentModel.find().lean(),
      FeeModel.find().lean(),
    ]);

    users.forEach(u => {
      const rec = { id:u._uid, name:u.name, email:u.email, password:u.password, role:u.role, linkedId:u.linkedId, avatar:u.avatar, googleId:u.googleId };
      const idx = db.users.findIndex(x => x.id===u._uid || x.email===u.email);
      if (idx===-1) db.users.push(rec); else db.users[idx] = { ...db.users[idx], ...rec };
    });

    students.forEach(s => {
      const rec = { id:s._sid, name:s.name, email:s.email, rollNo:s.rollNo, class:s.class, phone:s.phone||"", dob:s.dob||"", address:s.address||"", parentId:s.parentId, attendance:s.attendance, grades:s.grades||{} };
      const idx = db.students.findIndex(x => x.id===s._sid);
      if (idx===-1) db.students.push(rec); else db.students[idx] = { ...db.students[idx], ...rec };
    });

    teachers.forEach(t => {
      const rec = { id:t._tid, name:t.name, email:t.email, subject:t.subject, classes:t.classes, phone:t.phone||"", experience:t.experience||"", salary:t.salary||"", qualification:t.qualification||"", joinDate:t.joinDate||"" };
      const idx = db.teachers.findIndex(x => x.id===t._tid);
      if (idx===-1) db.teachers.push(rec); else db.teachers[idx] = { ...db.teachers[idx], ...rec };
    });

    parents.forEach(p => {
      const rec = { id:p._pid, name:p.name, email:p.email, phone:p.phone||"", occupation:p.occupation||"", address:p.address||"", relation:p.relation||"Parent", studentIds:p.studentIds||[] };
      const idx = db.parents.findIndex(x => x.id===p._pid);
      if (idx===-1) db.parents.push(rec); else db.parents[idx] = { ...db.parents[idx], ...rec };
    });

    fees.forEach(f => {
      const rec = { id:f._fid, studentId:f.studentId, studentName:f.studentName, class:f.class, type:f.type, amount:f.amount, dueDate:f.dueDate, term:f.term||"", paidDate:f.paidDate||null, status:f.status, paymentMode:f.paymentMode||null, receiptNo:f.receiptNo||null };
      const idx = db.fees.findIndex(x => x.id===f._fid);
      if (idx===-1) db.fees.push(rec); else db.fees[idx] = { ...db.fees[idx], ...rec };
    });

    console.log(`📦  Loaded from MongoDB — users:${users.length} students:${students.length} teachers:${teachers.length} parents:${parents.length} fees:${fees.length}`);
  } catch (err) {
    console.warn("⚠️   Failed to load from MongoDB:", err.message);
  }
}

// ── Save helpers — all use $set to properly handle nested objects ──────────────
export async function saveUser(user) {
  if (!isConnected()) return;
  try {
    await UserModel.findOneAndUpdate(
      { _uid: user.id },
      { $set:{ _uid:user.id, name:user.name, email:user.email, password:user.password, role:user.role, linkedId:user.linkedId||null, avatar:user.avatar||null, googleId:user.googleId||null } },
      { upsert:true, new:true }
    );
    console.log(`💾  User saved: ${user.name} (${user.role})`);
  } catch (err) {
    if (!err.message.includes("duplicate key")) console.warn("saveUser error:", err.message);
  }
}

export async function saveStudent(student) {
  if (!isConnected()) {
    console.warn("⚠️  MongoDB not connected — student not saved to DB");
    return;
  }
  try {
    await StudentModel.findOneAndUpdate(
      { _sid: student.id },
      { $set:{ _sid:student.id, name:student.name, email:student.email, rollNo:student.rollNo, class:student.class, phone:student.phone||"", dob:student.dob||"", address:student.address||"", parentId:student.parentId||null, attendance:student.attendance, grades:student.grades||{} } },
      { upsert:true, new:true }
    );
    console.log(`💾  Student saved: ${student.name} (${student.rollNo})`);
  } catch (err) {
    console.warn("saveStudent error:", err.message);
  }
}

export async function saveTeacher(teacher) {
  if (!isConnected()) {
    console.warn("⚠️  MongoDB not connected — teacher not saved to DB");
    return;
  }
  try {
    await TeacherModel.findOneAndUpdate(
      { _tid: teacher.id },
      { $set:{ _tid:teacher.id, name:teacher.name, email:teacher.email, subject:teacher.subject||"", classes:teacher.classes||"", phone:teacher.phone||"", experience:teacher.experience||"", salary:teacher.salary||"", qualification:teacher.qualification||"", joinDate:teacher.joinDate||"" } },
      { upsert:true, new:true }
    );
    console.log(`💾  Teacher saved: ${teacher.name}`);
  } catch (err) {
    console.warn("saveTeacher error:", err.message);
  }
}

export async function saveParent(parent) {
  if (!isConnected()) {
    console.warn("⚠️  MongoDB not connected — parent not saved to DB");
    return;
  }
  try {
    await ParentModel.findOneAndUpdate(
      { _pid: parent.id },
      { $set:{ _pid:parent.id, name:parent.name, email:parent.email, phone:parent.phone||"", occupation:parent.occupation||"", address:parent.address||"", relation:parent.relation||"Parent", studentIds:parent.studentIds||[] } },
      { upsert:true, new:true }
    );
    console.log(`💾  Parent saved: ${parent.name}`);
  } catch (err) {
    console.warn("saveParent error:", err.message);
  }
}

export async function saveFee(fee) {
  if (!isConnected()) {
    console.warn("⚠️  MongoDB not connected — fee not saved to DB");
    return;
  }
  try {
    await FeeModel.findOneAndUpdate(
      { _fid: fee.id },
      { $set:{ _fid:fee.id, studentId:fee.studentId, studentName:fee.studentName, class:fee.class, type:fee.type, amount:fee.amount, dueDate:fee.dueDate, term:fee.term||"", paidDate:fee.paidDate||null, status:fee.status, paymentMode:fee.paymentMode||null, receiptNo:fee.receiptNo||null } },
      { upsert:true, new:true }
    );
    console.log(`💾  Fee saved: ${fee.studentName} — ${fee.type} (${fee.status})`);
  } catch (err) {
    console.warn("saveFee error:", err.message);
  }
}

export async function deleteDocument(Model, field, id) {
  if (!isConnected()) return;
  try {
    await Model.deleteOne({ [field]: id });
    console.log(`🗑️   Deleted from MongoDB: ${field}=${id}`);
  } catch (err) {
    console.warn("deleteDocument error:", err.message);
  }
}
