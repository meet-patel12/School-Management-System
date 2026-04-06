import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Students from "./pages/Students";
import Teachers from "./pages/Teachers";
import Parents from "./pages/Parents";
import Fees from "./pages/Fees";
import PaymentHistory from "./pages/PaymentHistory";
import Attendance from "./pages/Attendance";
import Announcements from "./pages/Announcements";
import Marks from "./pages/Marks";
import Results from "./pages/Results";

const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID || "YOUR_GOOGLE_CLIENT_ID";

function Protected({ children, roles }) {
  const { isAuth, loading, role } = useAuth();
  if (loading) return null;
  if (!isAuth) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(role)) return (
    <div style={{ padding:60, textAlign:"center" }}>
      <div style={{ fontSize:48, marginBottom:16 }}>🔒</div>
      <h2 style={{ color:"#c0392b" }}>Access Denied</h2>
      <p style={{ color:"#888" }}>You don't have permission to view this page.</p>
      <a href="/dashboard" style={{ color:"#2e86c1", fontWeight:600 }}>← Go to Dashboard</a>
    </div>
  );
  return <Layout>{children}</Layout>;
}

function App() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login"    element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route path="/dashboard"       element={<Protected><Dashboard /></Protected>} />
            <Route path="/announcements"   element={<Protected><Announcements /></Protected>} />
            <Route path="/students"        element={<Protected roles={["admin","teacher","student","parent"]}><Students /></Protected>} />
            <Route path="/teachers"        element={<Protected roles={["admin","teacher","student","parent"]}><Teachers /></Protected>} />
            <Route path="/parents"         element={<Protected roles={["admin","parent"]}><Parents /></Protected>} />
            <Route path="/fees"            element={<Protected roles={["admin","student","parent"]}><Fees /></Protected>} />
            <Route path="/payment-history" element={<Protected roles={["admin","student","parent"]}><PaymentHistory /></Protected>} />
            <Route path="/attendance"      element={<Protected roles={["admin","teacher","student","parent"]}><Attendance /></Protected>} />
            <Route path="/results"      element={<Protected roles={["admin","teacher","student","parent"]}><Results /></Protected>} />
            <Route path="/marks"           element={<Protected roles={["admin","teacher","student","parent"]}><Marks /></Protected>} />

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </GoogleOAuthProvider>
  );
}

export default App;
