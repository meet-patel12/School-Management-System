import mongoose from "mongoose";

// ── Connection ────────────────────────────────────────────────────────────────
export async function connectMongoDB() {
  const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/school_mgmt";
  try {
    await mongoose.connect(uri);
    console.log("✅  MongoDB connected:", uri.replace(/\/\/.*@/, "//***@"));
  } catch (err) {
    console.warn("⚠️   MongoDB connection failed:", err.message);
  }
}

// ── Helper to safely register models (avoids OverwriteModelError on hot reload)
const model = (name, schema) =>
  mongoose.models[name] || mongoose.model(name, schema);

// ── User ──────────────────────────────────────────────────────────────────────
export const UserModel = model("User", new mongoose.Schema({
  _uid:     { type:String, required:true, unique:true },
  name:     { type:String, required:true },
  email:    { type:String, required:true, unique:true, lowercase:true },
  password: { type:String },
  role:     { type:String, enum:["admin","teacher","student","parent"], required:true },
  linkedId: { type:String, default:null },
  avatar:   { type:String, default:null },
  googleId: { type:String, default:null },
}, { timestamps:true, collection:"users" }));

// ── Student ───────────────────────────────────────────────────────────────────
export const StudentModel = model("Student", new mongoose.Schema({
  _sid:       { type:String, required:true, unique:true },
  name:       { type:String, required:true },
  email:      { type:String, required:true, unique:true },
  rollNo:     { type:String, required:true, unique:true },
  class:      { type:String },
  phone:      { type:String },
  dob:        { type:String },
  address:    { type:String },
  parentId:   { type:String, default:null },
  attendance: { type:Number, default:100 },
  grades:     { type:mongoose.Schema.Types.Mixed, default:{ Math:0, Science:0, English:0, History:0 } },
}, { timestamps:true, collection:"students", strict:false }));

// ── Teacher ───────────────────────────────────────────────────────────────────
export const TeacherModel = model("Teacher", new mongoose.Schema({
  _tid:          { type:String, required:true, unique:true },
  name:          { type:String, required:true },
  email:         { type:String, required:true, unique:true },
  subject:       { type:String },
  classes:       { type:String },
  phone:         { type:String },
  experience:    { type:String },
  salary:        { type:String },
  qualification: { type:String },
  joinDate:      { type:String },
}, { timestamps:true, collection:"teachers" }));

// ── Parent ────────────────────────────────────────────────────────────────────
export const ParentModel = model("Parent", new mongoose.Schema({
  _pid:       { type:String, required:true, unique:true },
  name:       { type:String, required:true },
  email:      { type:String, required:true, unique:true },
  phone:      { type:String },
  occupation: { type:String },
  address:    { type:String },
  relation:   { type:String, default:"Parent" },
  studentIds: { type:[String], default:[] },
}, { timestamps:true, collection:"parents" }));

// ── Fee ───────────────────────────────────────────────────────────────────────
export const FeeModel = model("Fee", new mongoose.Schema({
  _fid:        { type:String, required:true, unique:true },
  studentId:   { type:String, required:true },
  studentName: { type:String },
  class:       { type:String },
  type:        { type:String },
  amount:      { type:Number },
  dueDate:     { type:String },
  term:        { type:String },
  paidDate:    { type:String, default:null },
  status:      { type:String, enum:["pending","paid","overdue"], default:"pending" },
  paymentMode: { type:String, default:null },
  receiptNo:   { type:String, default:null },
}, { timestamps:true, collection:"fees" }));

// ── Payment Transaction ───────────────────────────────────────────────────────
export const PaymentTransaction = model("PaymentTransaction", new mongoose.Schema({
  feeId:        { type:String, required:true },
  studentId:    { type:String, required:true },
  studentName:  { type:String },
  studentClass: { type:String },
  feeType:      { type:String },
  term:         { type:String },
  amount:       { type:Number, required:true },
  paymentMode:  { type:String, required:true },
  receiptNo:    { type:String, required:true, unique:true },
  paidDate:     { type:String },
  paidAt:       { type:Date, default:Date.now },
  paidBy:       { type:String },
  paidByRole:   { type:String },
  paidByUserId: { type:String },
  upiId:        { type:String },
  upiApp:       { type:String },
  cardNetwork:  { type:String },
  cardLast4:    { type:String },
  bankName:     { type:String },
  status:       { type:String, default:"success", enum:["success","failed","refunded"] },
}, { timestamps:true, collection:"payment_transactions" }));

// ── Attendance Record ─────────────────────────────────────────────────────────
const attendanceSchema = new mongoose.Schema({
  date:      { type:String, required:true },
  teacherId: { type:String, required:true },
  class:     { type:String, required:true },
  subject:   { type:String },
  records: [{
    studentId:   { type:String, required:true },
    studentName: { type:String },
    rollNo:      { type:String },
    status:      { type:String, enum:["present","absent","late"], default:"present" },
    remarks:     { type:String, default:"" },
  }],
  markedBy:     { type:String },
  totalPresent: { type:Number, default:0 },
  totalAbsent:  { type:Number, default:0 },
  totalLate:    { type:Number, default:0 },
}, { timestamps:true, collection:"attendance_records" });
attendanceSchema.index({ date:1, teacherId:1, class:1 }, { unique:true });
export const AttendanceRecord = model("AttendanceRecord", attendanceSchema);

// ── Marks / Grade Entry ───────────────────────────────────────────────────────
const marksSchema = new mongoose.Schema({
  teacherId:   { type:String, required:true },
  teacherName: { type:String },
  subject:     { type:String, required:true },
  class:       { type:String, required:true },
  examType:    { type:String, default:"Unit Test" },
  examDate:    { type:String },
  maxMarks:    { type:Number, default:100 },
  entries: [{
    studentId:   { type:String, required:true },
    studentName: { type:String },
    rollNo:      { type:String },
    marks:       { type:Number, required:true },
    grade:       { type:String },
    remarks:     { type:String, default:"" },
  }],
  totalStudents: { type:Number, default:0 },
  avgMarks:      { type:Number, default:0 },
  highest:       { type:Number, default:0 },
  lowest:        { type:Number, default:0 },
}, { timestamps:true, collection:"marks_records" });
marksSchema.index({ teacherId:1, class:1, subject:1, examType:1, examDate:1 });
export const MarksRecord = model("MarksRecord", marksSchema);

// ── Student Result Schema ─────────────────────────────────────────────────────
const resultSchema = new mongoose.Schema({
  studentId:    { type:String, required:true, index:true },
  studentName:  { type:String, required:true },
  studentClass: { type:String, required:true },
  rollNo:       { type:String },
  teacherId:    { type:String, required:true },
  teacherName:  { type:String },
  examType:     { type:String, required:true },  // "Unit Test","Mid Term","Final Exam","Annual"
  examDate:     { type:String },
  academicYear: { type:String },                 // "2024-25"
  subjects: [{
    subject:   { type:String, required:true },
    maxMarks:  { type:Number, default:100 },
    marks:     { type:Number, required:true },
    grade:     { type:String },
    remarks:   { type:String, default:"" },
  }],
  totalMarks:   { type:Number, default:0 },
  maxTotalMarks:{ type:Number, default:0 },
  percentage:   { type:Number, default:0 },
  overallGrade: { type:String },
  rank:         { type:Number },
  result:       { type:String, enum:["Pass","Fail"], default:"Pass" },
  teacherRemarks:{ type:String, default:"" },
  isPublished:  { type:Boolean, default:false },
}, { timestamps:true, collection:"student_results" });

resultSchema.index({ studentId:1, examType:1, academicYear:1 });
resultSchema.index({ studentClass:1, examType:1, academicYear:1 });
export const StudentResult = model("StudentResult", resultSchema);
