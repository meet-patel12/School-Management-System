import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const NAV_ADMIN = [
  { to:"/dashboard",       icon:"⬡", label:"Dashboard"       },
  { to:"/students",        icon:"◈", label:"Students"        },
  { to:"/teachers",        icon:"◉", label:"Teachers"        },
  { to:"/parents",         icon:"◎", label:"Parents"         },
  { to:"/fees",            icon:"◆", label:"Fee Management"  },
  { to:"/attendance",      icon:"◇", label:"Attendance"      },
  { to:"/marks",           icon:"◈", label:"Marks Entry"     },
  { to:"/payment-history", icon:"◉", label:"Payments"        },
  { to:"/announcements",   icon:"◎", label:"Announcements"   },
];
const NAV_TEACHER = [
  { to:"/dashboard",  icon:"⬡", label:"Dashboard"   },
  { to:"/attendance", icon:"◇", label:"Attendance"  },
  { to:"/marks",      icon:"◈", label:"Marks Entry" },
  { to:"/students",   icon:"◈", label:"My Students" },
  { to:"/teachers",   icon:"◉", label:"My Profile"  },
];
const NAV_STUDENT = [
  { to:"/dashboard",       icon:"⬡", label:"Dashboard"       },
  { to:"/students",        icon:"◈", label:"My Profile"      },
  { to:"/teachers",        icon:"◉", label:"My Teachers"     },
  { to:"/fees",            icon:"◆", label:"My Fees"         },
  { to:"/attendance",      icon:"◇", label:"Attendance"      },
  { to:"/marks",           icon:"◈", label:"My Marks"        },
  { to:"/payment-history", icon:"◉", label:"Payments"        },
];
const NAV_PARENT = [
  { to:"/dashboard",       icon:"⬡", label:"Dashboard"       },
  { to:"/students",        icon:"◈", label:"My Children"     },
  { to:"/teachers",        icon:"◉", label:"Teachers"        },
  { to:"/fees",            icon:"◆", label:"Pay Fees"        },
  { to:"/attendance",      icon:"◇", label:"Attendance"      },
  { to:"/marks",           icon:"◈", label:"Marks"           },
  { to:"/payment-history", icon:"◉", label:"Payments"        },
];

// Per-role theme config
const THEMES = {
  admin: {
    sidebar: "linear-gradient(180deg, #0a0a1a 0%, #0d1b2a 50%, #0a0a1a 100%)",
    accent: "#00d4ff",
    accentGlow: "rgba(0,212,255,0.15)",
    accentHover: "rgba(0,212,255,0.08)",
    badge: "linear-gradient(135deg,#00d4ff,#0099cc)",
    label: "ADMIN",
    dot: "#00d4ff",
  },
  teacher: {
    sidebar: "linear-gradient(180deg, #0a1a0f 0%, #0d2010 50%, #0a1a0f 100%)",
    accent: "#00ff88",
    accentGlow: "rgba(0,255,136,0.15)",
    accentHover: "rgba(0,255,136,0.08)",
    badge: "linear-gradient(135deg,#00ff88,#00cc66)",
    label: "TEACHER",
    dot: "#00ff88",
  },
  student: {
    sidebar: "linear-gradient(180deg, #150a2a 0%, #1a0d35 50%, #150a2a 100%)",
    accent: "#bf7fff",
    accentGlow: "rgba(191,127,255,0.15)",
    accentHover: "rgba(191,127,255,0.08)",
    badge: "linear-gradient(135deg,#bf7fff,#9933ff)",
    label: "STUDENT",
    dot: "#bf7fff",
  },
  parent: {
    sidebar: "linear-gradient(180deg, #1a0f00 0%, #221500 50%, #1a0f00 100%)",
    accent: "#ffaa00",
    accentGlow: "rgba(255,170,0,0.15)",
    accentHover: "rgba(255,170,0,0.08)",
    badge: "linear-gradient(135deg,#ffaa00,#cc8800)",
    label: "PARENT",
    dot: "#ffaa00",
  },
};

export default function Layout({ children }) {
  const { user, logout, role } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [hoveredItem, setHoveredItem] = useState(null);

  const navItems = role==="admin" ? NAV_ADMIN : role==="teacher" ? NAV_TEACHER : role==="student" ? NAV_STUDENT : NAV_PARENT;
  const theme = THEMES[role] || THEMES.admin;

  const handleLogout = () => { logout(); navigate("/login"); };

  return (
    <div style={{ display:"flex", minHeight:"100vh", fontFamily:"'DM Sans', 'Segoe UI', sans-serif", background:"#f4f6fa" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap');
        .nav-link-item { transition: all 0.2s ease !important; }
        .nav-link-item:hover { background: ${theme.accentHover} !important; transform: translateX(3px); }
        .nav-link-item.active-nav { background: ${theme.accentGlow} !important; border-left: 3px solid ${theme.accent} !important; }
        .logout-btn:hover { background: rgba(255,80,80,0.15) !important; color: #ff6b6b !important; }
        .collapse-btn:hover { background: rgba(255,255,255,0.1) !important; }
        .main-content { flex:1; overflow:auto; }
        * { box-sizing: border-box; }
      `}</style>

      {/* Sidebar */}
      <aside style={{
        width: collapsed ? 70 : 240,
        background: theme.sidebar,
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        transition: "width 0.3s cubic-bezier(0.4,0,0.2,1)",
        overflow: "hidden",
        position: "relative",
        borderRight: `1px solid ${theme.accentGlow}`,
      }}>
        {/* Decorative glow */}
        <div style={{ position:"absolute", top:0, left:0, right:0, height:1, background:`linear-gradient(90deg,transparent,${theme.accent},transparent)`, opacity:0.5 }} />

        {/* Brand */}
        <div style={{ padding: collapsed ? "20px 16px" : "20px 20px 16px", display:"flex", alignItems:"center", gap:10, justifyContent: collapsed ? "center" : "space-between" }}>
          {!collapsed && (
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <div style={{ width:34, height:34, borderRadius:10, background:theme.badge, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, boxShadow:`0 0 12px ${theme.accentGlow}` }}>🏫</div>
              <div>
                <div style={{ color:"#fff", fontSize:15, fontWeight:700, fontFamily:"'Space Grotesk',sans-serif", letterSpacing:0.5 }}>EduCore</div>
                <div style={{ fontSize:9, fontWeight:700, letterSpacing:2, color:theme.accent, textTransform:"uppercase" }}>{theme.label}</div>
              </div>
            </div>
          )}
          {collapsed && <div style={{ width:34, height:34, borderRadius:10, background:theme.badge, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 }}>🏫</div>}
          <button className="collapse-btn" onClick={() => setCollapsed(!collapsed)} style={{ background:"transparent", border:"none", color:"rgba(255,255,255,0.4)", cursor:"pointer", padding:4, borderRadius:6, fontSize:13, marginLeft: collapsed ? 0 : "auto" }}>
            {collapsed ? "▶" : "◀"}
          </button>
        </div>

        {/* User info */}
        {!collapsed && (
          <div style={{ margin:"0 12px 14px", padding:"12px", background:"rgba(255,255,255,0.04)", borderRadius:10, border:`1px solid ${theme.accentGlow}` }}>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              {user?.avatar
                ? <img src={user.avatar} alt="" style={{ width:32, height:32, borderRadius:"50%", border:`2px solid ${theme.accent}` }} />
                : <div style={{ width:32, height:32, borderRadius:"50%", background:theme.badge, color:"#000", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, fontSize:13, border:`2px solid ${theme.accent}` }}>{user?.name?.[0]}</div>
              }
              <div style={{ overflow:"hidden" }}>
                <div style={{ color:"#fff", fontSize:12, fontWeight:600, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{user?.name}</div>
                <div style={{ fontSize:10, color:theme.accent, fontWeight:700, letterSpacing:1, textTransform:"uppercase" }}>{role}</div>
              </div>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav style={{ flex:1, padding:"0 10px", display:"flex", flexDirection:"column", gap:2, overflowY:"auto" }}>
          {navItems.map(({ to, icon, label }) => (
            <NavLink key={to+label} to={to}
              className={({ isActive }) => `nav-link-item${isActive ? " active-nav" : ""}`}
              style={({ isActive }) => ({
                display: "flex", alignItems: "center", gap: 12,
                padding: collapsed ? "10px 0" : "10px 12px",
                justifyContent: collapsed ? "center" : "flex-start",
                borderRadius: 8,
                color: isActive ? theme.accent : "rgba(255,255,255,0.55)",
                textDecoration: "none", fontSize: 13, fontWeight: isActive ? 600 : 400,
                borderLeft: isActive ? `3px solid ${theme.accent}` : "3px solid transparent",
                paddingLeft: isActive && !collapsed ? 9 : (collapsed ? 0 : 12),
              })}>
              <span style={{ fontSize: 14, opacity: 0.9, flexShrink: 0 }}>{icon}</span>
              {!collapsed && <span style={{ whiteSpace:"nowrap" }}>{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div style={{ padding: "12px 10px 20px" }}>
          <div style={{ height:1, background:`linear-gradient(90deg,transparent,${theme.accentGlow},transparent)`, marginBottom:12 }} />
          <button className="logout-btn" onClick={handleLogout}
            style={{ width:"100%", padding: collapsed ? "10px 0" : "10px 12px", background:"transparent", border:`1px solid rgba(255,255,255,0.08)`, color:"rgba(255,255,255,0.45)", borderRadius:8, cursor:"pointer", fontSize:13, display:"flex", alignItems:"center", gap:10, justifyContent: collapsed ? "center" : "flex-start" }}>
            <span>⎋</span>
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="main-content" style={{ padding: 28, background:"#f4f6fa" }}>
        {children}
      </main>
    </div>
  );
}
