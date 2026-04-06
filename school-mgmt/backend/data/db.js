export const db = {
  users: [
    // Admin
    { id:"u1", name:"Admin User",       email:"admin@school.edu",    password:"admin123",   role:"admin",   linkedId:null, avatar:null, googleId:null, createdAt:new Date().toISOString() },
    // Teachers
    { id:"u2", name:"Dr. Rajesh Sharma",   email:"rajesh@school.edu",  password:"teacher123", role:"teacher", linkedId:"t1", avatar:null, googleId:null, createdAt:new Date().toISOString() },
    { id:"u5", name:"Mrs. Anita Kulkarni", email:"anita@school.edu",   password:"teacher123", role:"teacher", linkedId:"t2", avatar:null, googleId:null, createdAt:new Date().toISOString() },
    // Students
    { id:"u3", name:"Aarav Shah",  email:"aarav@school.edu",  password:"student123", role:"student", linkedId:"s1", avatar:null, googleId:null, createdAt:new Date().toISOString() },
    { id:"u6", name:"Priya Patel", email:"priya@school.edu",  password:"student123", role:"student", linkedId:"s2", avatar:null, googleId:null, createdAt:new Date().toISOString() },
    { id:"u7", name:"Meet Patel",  email:"meet@school.edu",   password:"student123", role:"student", linkedId:"s5", avatar:null, googleId:null, createdAt:new Date().toISOString() },
    // Parents
    { id:"u4", name:"Ramesh Shah",  email:"ramesh@parent.edu", password:"parent123",  role:"parent",  linkedId:"p1", avatar:null, googleId:null, createdAt:new Date().toISOString() },
    { id:"u8", name:"Geeta Patel",  email:"geeta@parent.edu",  password:"parent123",  role:"parent",  linkedId:"p2", avatar:null, googleId:null, createdAt:new Date().toISOString() },
  ],

  students: [
    { id:"s1", name:"Aarav Shah",   email:"aarav@school.edu",  rollNo:"101", class:"10-A", phone:"9876543210", dob:"2008-05-12", address:"12 MG Road, Ahmedabad",     parentId:"p1", attendance:92, grades:{Math:88,Science:91,English:85,History:78}, createdAt:"2024-06-01" },
    { id:"s2", name:"Priya Patel",  email:"priya@school.edu",  rollNo:"102", class:"10-A", phone:"9876543211", dob:"2008-09-21", address:"34 Ring Road, Surat",        parentId:"p2", attendance:87, grades:{Math:95,Science:89,English:92,History:88}, createdAt:"2024-06-01" },
    { id:"s3", name:"Rohan Verma",  email:"rohan@school.edu",  rollNo:"103", class:"10-B", phone:"9876543212", dob:"2008-03-15", address:"56 Station Road, Baroda",    parentId:"p3", attendance:79, grades:{Math:72,Science:80,English:68,History:75}, createdAt:"2024-06-01" },
    { id:"s4", name:"Sneha Joshi",  email:"sneha@school.edu",  rollNo:"104", class:"10-B", phone:"9876543213", dob:"2009-01-08", address:"78 Civil Lines, Rajkot",     parentId:"p4", attendance:95, grades:{Math:98,Science:96,English:94,History:97}, createdAt:"2024-06-01" },
    { id:"s5", name:"Meet Patel",   email:"meet@school.edu",   rollNo:"105", class:"10-C", phone:"9876543214", dob:"2008-11-30", address:"90 Navrangpura, Ahmedabad",  parentId:"p1", attendance:88, grades:{Math:82,Science:85,English:79,History:83}, createdAt:"2024-06-02" },
    { id:"s6", name:"Kavya Singh",  email:"kavya@school.edu",  rollNo:"106", class:"10-C", phone:"9876543215", dob:"2008-07-17", address:"23 Satellite, Ahmedabad",    parentId:"p5", attendance:91, grades:{Math:90,Science:88,English:93,History:86}, createdAt:"2024-06-02" },
  ],

  teachers: [
    { id:"t1", name:"Dr. Rajesh Sharma",   email:"rajesh@school.edu",  subject:"Mathematics", classes:"10-A, 10-B", phone:"9111111111", experience:"12 years", salary:"55000", qualification:"M.Sc, B.Ed", joinDate:"2012-07-01" },
    { id:"t2", name:"Mrs. Anita Kulkarni", email:"anita@school.edu",   subject:"Science",     classes:"10-A, 10-C", phone:"9222222222", experience:"8 years",  salary:"48000", qualification:"M.Sc, B.Ed", joinDate:"2016-06-15" },
    { id:"t3", name:"Mr. Suresh Nair",     email:"suresh@school.edu",  subject:"English",     classes:"10-B, 10-C", phone:"9333333333", experience:"15 years", salary:"60000", qualification:"M.A, B.Ed",  joinDate:"2009-07-01" },
    { id:"t4", name:"Ms. Deepa Iyer",      email:"deepa@school.edu",   subject:"History",     classes:"10-A, 10-B", phone:"9444444444", experience:"6 years",  salary:"44000", qualification:"M.A, B.Ed",  joinDate:"2018-06-20" },
  ],

  parents: [
    { id:"p1", name:"Ramesh Shah",   email:"ramesh@parent.edu", phone:"9800000001", occupation:"Engineer",    address:"12 MG Road, Ahmedabad",   studentIds:["s1","s5"], relation:"Father" },
    { id:"p2", name:"Geeta Patel",   email:"geeta@parent.edu",  phone:"9800000002", occupation:"Doctor",      address:"34 Ring Road, Surat",      studentIds:["s2"],      relation:"Mother" },
    { id:"p3", name:"Sunil Verma",   email:"sunil@parent.edu",  phone:"9800000003", occupation:"Businessman", address:"56 Station Road, Baroda",  studentIds:["s3"],      relation:"Father" },
    { id:"p4", name:"Pooja Joshi",   email:"pooja@parent.edu",  phone:"9800000004", occupation:"Teacher",     address:"78 Civil Lines, Rajkot",   studentIds:["s4"],      relation:"Mother" },
    { id:"p5", name:"Arvind Singh",  email:"arvind@parent.edu", phone:"9800000005", occupation:"Lawyer",      address:"23 Satellite, Ahmedabad",  studentIds:["s6"],      relation:"Father" },
  ],

  fees: [
    { id:"f1", studentId:"s1", studentName:"Aarav Shah",  class:"10-A", type:"Tuition Fee", amount:12000, dueDate:"2025-01-31", paidDate:"2025-01-20", status:"paid",    paymentMode:"UPI",    receiptNo:"RCP001", term:"Q1 2025" },
    { id:"f2", studentId:"s2", studentName:"Priya Patel", class:"10-A", type:"Tuition Fee", amount:12000, dueDate:"2025-01-31", paidDate:"2025-01-25", status:"paid",    paymentMode:"Card",   receiptNo:"RCP002", term:"Q1 2025" },
    { id:"f3", studentId:"s3", studentName:"Rohan Verma", class:"10-B", type:"Tuition Fee", amount:12000, dueDate:"2025-01-31", paidDate:null,         status:"overdue", paymentMode:null,     receiptNo:null,     term:"Q1 2025" },
    { id:"f4", studentId:"s4", studentName:"Sneha Joshi", class:"10-B", type:"Tuition Fee", amount:12000, dueDate:"2025-03-31", paidDate:null,         status:"pending", paymentMode:null,     receiptNo:null,     term:"Q1 2025" },
    { id:"f5", studentId:"s5", studentName:"Meet Patel",  class:"10-C", type:"Tuition Fee", amount:12000, dueDate:"2025-01-31", paidDate:"2025-01-28", status:"paid",    paymentMode:"Net Banking", receiptNo:"RCP003", term:"Q1 2025" },
    { id:"f6", studentId:"s6", studentName:"Kavya Singh", class:"10-C", type:"Tuition Fee", amount:12000, dueDate:"2025-03-31", paidDate:null,         status:"pending", paymentMode:null,     receiptNo:null,     term:"Q1 2025" },
    { id:"f7", studentId:"s1", studentName:"Aarav Shah",  class:"10-A", type:"Lab Fee",     amount:3000,  dueDate:"2025-02-28", paidDate:"2025-02-10", status:"paid",    paymentMode:"UPI",    receiptNo:"RCP004", term:"Q1 2025" },
    { id:"f8", studentId:"s3", studentName:"Rohan Verma", class:"10-B", type:"Sports Fee",  amount:2000,  dueDate:"2025-02-28", paidDate:null,         status:"overdue", paymentMode:null,     receiptNo:null,     term:"Q1 2025" },
    { id:"f9", studentId:"s5", studentName:"Meet Patel",  class:"10-C", type:"Lab Fee",     amount:3000,  dueDate:"2025-03-31", paidDate:null,         status:"pending", paymentMode:null,     receiptNo:null,     term:"Q1 2025" },
  ],

  announcements: [
    { id:"a1", title:"Annual Sports Day",  content:"Annual Sports Day will be held on 15th March. All students must participate.", date:"2025-03-10", priority:"high"   },
    { id:"a2", title:"Exam Schedule",      content:"Final exams begin from 1st April. Timetable available on notice board.",      date:"2025-03-08", priority:"high"   },
    { id:"a3", title:"Holiday Notice",     content:"School will remain closed on 20th March for local festival.",                 date:"2025-03-05", priority:"medium" },
    { id:"a4", title:"Fee Reminder",       content:"Last date for Q1 fee submission is 31st March. Avoid late fine.",            date:"2025-03-01", priority:"low"    },
  ],
};
