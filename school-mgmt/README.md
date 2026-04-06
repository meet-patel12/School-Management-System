# 🏫 EduCore — School Management System

A full-stack School Management System built with **React.js** (frontend) and **Express.js** (backend), featuring **Google OAuth login**, JWT authentication, and complete CRUD for Students, Teachers, and Announcements.

---

## 🗂️ Project Structure

```
school-mgmt/
├── backend/                        # Express.js API
│   ├── data/
│   │   └── db.js                   # In-memory database with seed data
│   ├── middleware/
│   │   └── auth.js                 # JWT authentication middleware
│   ├── routes/
│   │   ├── auth.js                 # POST /login, /register, /google
│   │   ├── students.js             # GET/POST/PUT/DELETE /students
│   │   ├── teachers.js             # GET/POST/PUT/DELETE /teachers
│   │   ├── announcements.js        # GET/POST/PUT/DELETE /announcements
│   │   └── dashboard.js            # GET /dashboard (stats)
│   ├── .env.example                # Environment variable template
│   ├── package.json
│   └── server.js                   # Express app entry point
│
├── frontend/                       # React.js App
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.js           # Sidebar + navigation layout
│   │   │   ├── Modal.js            # Reusable modal dialog
│   │   │   └── ProtectedRoute.js   # Auth guard for private routes
│   │   ├── context/
│   │   │   └── AuthContext.js      # Global auth state (React Context)
│   │   ├── pages/
│   │   │   ├── Login.js            # Login page with Google OAuth
│   │   │   ├── Register.js         # Registration page
│   │   │   ├── Dashboard.js        # Stats + charts overview
│   │   │   ├── Students.js         # Students CRUD (search, sort, add, edit, delete)
│   │   │   ├── Teachers.js         # Teachers CRUD (search, add, edit, delete)
│   │   │   └── Announcements.js    # Announcements CRUD
│   │   ├── api.js                  # Axios instance with interceptors
│   │   ├── App.js                  # React Router configuration
│   │   └── index.js                # React entry point
│   ├── .env.example
│   └── package.json
│
└── README.md
```

---

## 🚀 Setup & Running

### 1. Set up Google OAuth Client ID

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project → APIs & Services → Credentials
3. Create OAuth 2.0 Client ID (Web application)
4. Add authorized origins: `http://localhost:3000`
5. Copy the **Client ID**

---

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env — paste your GOOGLE_CLIENT_ID
npm install
npm run dev
```

Backend runs at: **http://localhost:5000**

---

### 3. Frontend Setup

```bash
cd frontend
cp .env.example .env
# Edit .env — paste your REACT_APP_GOOGLE_CLIENT_ID
npm install
npm start
```

Frontend runs at: **http://localhost:3000**

---

## 🔐 Authentication

| Method | Details |
|--------|---------|
| Email/Password | `admin@school.edu` / `admin123` (demo account) |
| Google OAuth | Uses `@react-oauth/google` + `google-auth-library` on backend |
| Sessions | JWT tokens stored in localStorage, 7-day expiry |

---

## 📡 API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | No | Email/password login |
| POST | `/api/auth/register` | No | Create account |
| POST | `/api/auth/google` | No | Google OAuth login |
| GET | `/api/dashboard` | ✅ | Stats + chart data |
| GET | `/api/students` | ✅ | List students (search, sort) |
| POST | `/api/students` | ✅ | Add student |
| PUT | `/api/students/:id` | ✅ | Update student |
| DELETE | `/api/students/:id` | ✅ | Delete student |
| GET | `/api/teachers` | ✅ | List teachers |
| POST | `/api/teachers` | ✅ | Add teacher |
| PUT | `/api/teachers/:id` | ✅ | Update teacher |
| DELETE | `/api/teachers/:id` | ✅ | Delete teacher |
| GET | `/api/announcements` | ✅ | List announcements |
| POST | `/api/announcements` | ✅ | Create announcement |
| PUT | `/api/announcements/:id` | ✅ | Update announcement |
| DELETE | `/api/announcements/:id` | ✅ | Delete announcement |

---

## ✅ Features

- 🔐 Google OAuth + Email/Password login
- 🛡️ JWT protected routes (frontend + backend)
- 📊 Dashboard with stats and attendance chart (Recharts)
- 🎓 Students: Add, Edit, Delete, Search, Sort, Attendance bar
- 👨‍🏫 Teachers: Card-based view with full CRUD
- 📢 Announcements: Priority-based notice board
- ✅ Form validation with red error messages
- 🚪 Collapsible sidebar with user profile
- 📱 Responsive layout

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router v6, Recharts, Axios |
| Auth (Frontend) | @react-oauth/google |
| Backend | Express.js, Node.js (ESM) |
| Auth (Backend) | JWT, google-auth-library |
| Database | In-memory (swap MongoDB/PostgreSQL for production) |

---

## 🔄 Upgrade to Real Database (Production)

Replace `backend/data/db.js` arrays with:
- **MongoDB** using Mongoose: `npm install mongoose`
- **PostgreSQL** using Prisma: `npm install @prisma/client`
- Add **bcrypt** for password hashing: `npm install bcryptjs`
