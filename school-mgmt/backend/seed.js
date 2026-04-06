import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./models/User.js";
import Student from "./models/Student.js";
import Teacher from "./models/Teacher.js";
import Announcement from "./models/Announcement.js";

dotenv.config();

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/school_mgmt");
    console.log("Connected to MongoDB");

    // Clear existing data
    await User.deleteMany({});
    await Student.deleteMany({});
    await Teacher.deleteMany({});
    await Announcement.deleteMany({});
    console.log("Cleared existing data");

    // Create admin user
    const admin = new User({
      name: "Admin User",
      email: "admin@school.edu",
      password: "admin123",
      role: "admin",
      avatar: null,
      googleId: null,
    });
    await admin.save();
    console.log("Created admin user");

    // Create students
    const students = [
      { name: "Aarav Shah", email: "aarav@school.edu", rollNo: "101", class: "10-A", phone: "9876543210", attendance: 92, grades: { Math: 88, Science: 91, English: 85, History: 78 } },
      { name: "Priya Patel", email: "priya@school.edu", rollNo: "102", class: "10-A", phone: "9876543211", attendance: 87, grades: { Math: 95, Science: 89, English: 92, History: 88 } },
      { name: "Rohan Verma", email: "rohan@school.edu", rollNo: "103", class: "10-B", phone: "9876543212", attendance: 79, grades: { Math: 72, Science: 80, English: 68, History: 75 } },
      { name: "Sneha Joshi", email: "sneha@school.edu", rollNo: "104", class: "10-B", phone: "9876543213", attendance: 95, grades: { Math: 98, Science: 96, English: 94, History: 97 } },
      { name: "Meet Patel", email: "meet@school.edu", rollNo: "105", class: "10-C", phone: "9876543214", attendance: 88, grades: { Math: 82, Science: 85, English: 79, History: 83 } },
      { name: "Kavya Singh", email: "kavya@school.edu", rollNo: "106", class: "10-C", phone: "9876543215", attendance: 91, grades: { Math: 90, Science: 88, English: 93, History: 86 } },
    ];
    await Student.insertMany(students);
    console.log("Created students");

    // Create teachers
    const teachers = [
      { name: "Dr. Rajesh Sharma", email: "rajesh@school.edu", subject: "Mathematics", classes: "10-A, 10-B", phone: "9111111111", experience: "12 years" },
      { name: "Mrs. Anita Kulkarni", email: "anita@school.edu", subject: "Science", classes: "10-A, 10-C", phone: "9222222222", experience: "8 years" },
      { name: "Mr. Suresh Nair", email: "suresh@school.edu", subject: "English", classes: "10-B, 10-C", phone: "9333333333", experience: "15 years" },
      { name: "Ms. Deepa Iyer", email: "deepa@school.edu", subject: "History", classes: "10-A, 10-B", phone: "9444444444", experience: "6 years" },
    ];
    await Teacher.insertMany(teachers);
    console.log("Created teachers");

    // Create announcements
    const announcements = [
      { title: "Annual Sports Day", content: "Annual Sports Day will be held on 15th March. All students must participate.", date: "2025-03-10", priority: "high" },
      { title: "Exam Schedule", content: "Final exams begin from 1st April. Timetable available on notice board.", date: "2025-03-08", priority: "high" },
      { title: "Holiday Notice", content: "School will remain closed on 20th March for local festival.", date: "2025-03-05", priority: "medium" },
      { title: "Fee Reminder", content: "Last date for Q4 fee submission is 25th March. Avoid late fine.", date: "2025-03-01", priority: "low" },
    ];
    await Announcement.insertMany(announcements);
    console.log("Created announcements");

    console.log("Database seeded successfully!");
    process.exit(0);
  } catch (err) {
    console.error("Error seeding database:", err);
    process.exit(1);
  }
};

seedDB();

