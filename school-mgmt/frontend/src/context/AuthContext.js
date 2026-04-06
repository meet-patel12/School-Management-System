import React, { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [token,   setToken]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem("sms_token");
    const u = localStorage.getItem("sms_user");
    if (t && u) {
      setToken(t); setUser(JSON.parse(u));
      axios.defaults.headers.common["Authorization"] = `Bearer ${t}`;
    }
    setLoading(false);
  }, []);

  const login = (tokenVal, userData) => {
    setToken(tokenVal); setUser(userData);
    localStorage.setItem("sms_token", tokenVal);
    localStorage.setItem("sms_user", JSON.stringify(userData));
    axios.defaults.headers.common["Authorization"] = `Bearer ${tokenVal}`;
  };

  const logout = () => {
    setToken(null); setUser(null);
    localStorage.removeItem("sms_token");
    localStorage.removeItem("sms_user");
    delete axios.defaults.headers.common["Authorization"];
  };

  // Role helpers
  const isAdmin   = user?.role === "admin";
  const isTeacher = user?.role === "teacher";
  const isStudent = user?.role === "student";
  const isParent  = user?.role === "parent";
  const role      = user?.role;

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuth:!!token, loading, isAdmin, isTeacher, isStudent, isParent, role }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
