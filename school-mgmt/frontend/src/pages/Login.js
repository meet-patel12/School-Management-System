import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext";
import api from "../api";

const ROLES = [
  { id:"admin",   label:"Admin",   icon:"⬡", color:"#00d4ff", grad:"linear-gradient(135deg,#0a1628,#0d2d4a)", card:"rgba(0,212,255,0.06)", border:"rgba(0,212,255,0.25)", desc:"Full system access", demo:{ email:"admin@school.edu",  password:"admin123"   } },
  { id:"teacher", label:"Teacher", icon:"◈", color:"#00ff88", grad:"linear-gradient(135deg,#0a1e10,#0d2e18)", card:"rgba(0,255,136,0.06)", border:"rgba(0,255,136,0.25)", desc:"Teaching staff",     demo:{ email:"rajesh@school.edu", password:"teacher123" } },
  { id:"student", label:"Student", icon:"◇", color:"#bf7fff", grad:"linear-gradient(135deg,#150a2a,#1e0f3a)", card:"rgba(191,127,255,0.06)", border:"rgba(191,127,255,0.25)", desc:"Student portal",  demo:{ email:"aarav@school.edu",  password:"student123" } },
  { id:"parent",  label:"Parent",  icon:"◎", color:"#ffaa00", grad:"linear-gradient(135deg,#1a1000,#2a1a00)", card:"rgba(255,170,0,0.06)", border:"rgba(255,170,0,0.25)",   desc:"Guardian access",   demo:{ email:"ramesh@parent.edu", password:"parent123"  } },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState(null);
  const [form, setForm] = useState({ email:"", password:"" });
  const [apiErr, setApiErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const role = ROLES.find(r => r.id === selectedRole);

  const handleRoleSelect = (id) => { setSelectedRole(id); setApiErr(""); setForm({ email:"", password:"" }); };
  const handleBack = () => { setSelectedRole(null); setApiErr(""); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setApiErr("");
    try {
      const { data } = await api.post("/api/auth/login", { ...form, role: selectedRole });
      login(data.token, data.user);
      navigate("/dashboard");
    } catch (err) {
      setApiErr(err.response?.data?.error || (err.message==="Network Error" ? "Cannot reach server — make sure backend is running on port 5001" : "Login failed"));
    } finally { setLoading(false); }
  };

  const handleGoogle = async (credentialResponse) => {
    setLoading(true); setApiErr("");
    try {
      const { data } = await api.post("/api/auth/google", { credential: credentialResponse.credential, role: selectedRole });
      login(data.token, data.user);
      navigate("/dashboard");
    } catch (err) { setApiErr(err.response?.data?.error || "Google login failed"); }
    finally { setLoading(false); }
  };

  // ── Role selection screen ──────────────────────────────────────────────────
  if (!selectedRole) return (
    <div style={s.bg}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');
        .role-card:hover { transform: translateY(-4px) scale(1.01) !important; box-shadow: 0 20px 60px rgba(0,0,0,0.4) !important; }
        .role-card { transition: all 0.25s cubic-bezier(0.34,1.56,0.64,1) !important; cursor: pointer; }
      `}</style>
      <div style={s.orb1}/><div style={s.orb2}/><div style={s.orb3}/>
      <div style={s.pickWrap}>
        <div style={s.pickBrand}>
          <div style={s.pickLogo}>🏫</div>
          <div>
            <div style={s.pickBrandName}>EduCore</div>
            <div style={s.pickBrandSub}>School Management System</div>
          </div>
        </div>
        <h1 style={s.pickTitle}>Choose your portal</h1>
        <p style={s.pickDesc}> Choose your role to get started</p>
        <div style={s.rolesGrid}>
          {ROLES.map(r => (
            <button key={r.id} className="role-card" onClick={() => handleRoleSelect(r.id)}
              style={{ background:r.grad, border:`1px solid ${r.border}`, borderRadius:20, padding:"28px 24px", textAlign:"center", display:"flex", flexDirection:"column", alignItems:"center", gap:14 }}>
              <div style={{ width:64, height:64, borderRadius:18, background:`${r.color}18`, border:`2px solid ${r.color}44`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:28, boxShadow:`0 0 24px ${r.color}22` }}>{r.icon}</div>
              <div style={{ color:"#fff", fontSize:18, fontWeight:700, fontFamily:"'Space Grotesk',sans-serif" }}>{r.label}</div>
              <div style={{ color:"rgba(255,255,255,0.5)", fontSize:13 }}>{r.desc}</div>
              <div style={{ color:r.color, fontSize:13, fontWeight:600, marginTop:4 }}>Sign in →</div>
            </button>
          ))}
        </div>
        <p style={{ color:"rgba(255,255,255,0.3)", fontSize:14, textAlign:"center", marginTop:8 }}>
          New here? <Link to="/register" style={{ color:"rgba(255,255,255,0.6)", fontWeight:600 }}>Create account</Link>
        </p>
      </div>
    </div>
  );

  // ── Login form ─────────────────────────────────────────────────────────────
  return (
    <div style={{ ...s.bg, background: role.grad }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');
        .login-input:focus { border-color: ${role.color} !important; box-shadow: 0 0 0 3px ${role.color}22 !important; }
        .login-btn:hover { opacity: 0.9 !important; transform: translateY(-1px); box-shadow: 0 8px 30px ${role.color}44 !important; }
        .demo-btn:hover { background: ${role.color}22 !important; }
        .back-btn:hover { color: rgba(255,255,255,0.8) !important; }
      `}</style>
      <div style={s.orb1}/><div style={s.orb2}/>

      <div style={s.loginWrap}>
        {/* Left — branding */}
        <div style={s.loginLeft}>
          <button className="back-btn" onClick={handleBack} style={{ background:"rgba(255,255,255,0.08)", border:"1px solid rgba(255,255,255,0.15)", color:"rgba(255,255,255,0.5)", padding:"8px 18px", borderRadius:20, cursor:"pointer", fontSize:13, marginBottom:40, alignSelf:"flex-start" }}>← All Portals</button>
          <div style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center" }}>
            <div style={{ fontSize:64, marginBottom:20, filter:`drop-shadow(0 0 20px ${role.color}66)` }}>{role.icon}</div>
            <div style={{ fontSize:36, fontWeight:700, color:"#fff", fontFamily:"'Space Grotesk',sans-serif", lineHeight:1.2, marginBottom:12 }}>{role.label}<br/>Portal</div>
            <div style={{ color:"rgba(255,255,255,0.45)", fontSize:15, lineHeight:1.7 }}>{role.desc}</div>
            <div style={{ marginTop:32, padding:"16px 20px", background:"rgba(255,255,255,0.05)", borderRadius:12, border:`1px solid ${role.color}33` }}>
              <div style={{ color:"rgba(255,255,255,0.4)", fontSize:11, fontWeight:700, letterSpacing:2, textTransform:"uppercase", marginBottom:10 }}>Demo Credentials</div>
              <div style={{ color:role.color, fontSize:13, fontFamily:"monospace", marginBottom:4 }}>{role.demo.email}</div>
              <div style={{ color:"rgba(255,255,255,0.4)", fontSize:12 }}>Password: {role.demo.password}</div>
              <button className="demo-btn" onClick={() => setForm({ email:role.demo.email, password:role.demo.password })}
                style={{ marginTop:12, padding:"7px 16px", background:"transparent", border:`1px solid ${role.color}55`, color:role.color, borderRadius:8, cursor:"pointer", fontSize:12, fontWeight:600, width:"100%" }}>
                ↓ Fill credentials
              </button>
            </div>
          </div>
        </div>

        {/* Right — form */}
        <div style={s.loginRight}>
          <div style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"6px 14px", background:`${role.color}15`, border:`1px solid ${role.color}33`, borderRadius:20, marginBottom:20 }}>
            <span style={{ color:role.color, fontSize:14 }}>{role.icon}</span>
            <span style={{ color:role.color, fontSize:12, fontWeight:700, textTransform:"uppercase", letterSpacing:1 }}>{role.label} Login</span>
          </div>
          <h2 style={{ fontSize:28, fontWeight:700, color:"#0a0a1a", fontFamily:"'Space Grotesk',sans-serif", margin:"0 0 6px" }}>Welcome back</h2>
          <p style={{ color:"#8a9ab0", fontSize:14, marginBottom:26 }}>Sign in to your {role.label.toLowerCase()} account</p>

          {apiErr && <div style={{ background:"#fef2f2", border:"1px solid #fecaca", color:"#dc2626", padding:"10px 14px", borderRadius:9, fontSize:13, marginBottom:18 }}>⚠️ {apiErr}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div style={{ marginBottom:16 }}>
              <label style={{ display:"block", fontSize:12, fontWeight:600, color:"#4a5568", marginBottom:6, textTransform:"uppercase", letterSpacing:0.5 }}>Email Address</label>
              <input className="login-input" style={s.input} type="email" placeholder={`your@${selectedRole==="parent"?"parent":"school"}.edu`}
                value={form.email} onChange={e=>setForm({...form,email:e.target.value})} autoFocus />
            </div>
            <div style={{ marginBottom:20 }}>
              <label style={{ display:"block", fontSize:12, fontWeight:600, color:"#4a5568", marginBottom:6, textTransform:"uppercase", letterSpacing:0.5 }}>Password</label>
              <div style={{ position:"relative" }}>
                <input className="login-input" style={{ ...s.input, paddingRight:44 }} type={showPass?"text":"password"} placeholder="••••••••"
                  value={form.password} onChange={e=>setForm({...form,password:e.target.value})} />
                <button type="button" onClick={() => setShowPass(!showPass)} style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", fontSize:15, color:"#999" }}>{showPass?"🙈":"👁️"}</button>
              </div>
            </div>
            <button className="login-btn" type="submit" disabled={loading}
              style={{ width:"100%", padding:"13px", background:`linear-gradient(135deg,${role.color},${role.color}cc)`, color:"#000", border:"none", borderRadius:10, fontSize:15, fontWeight:700, cursor:"pointer", fontFamily:"'Space Grotesk',sans-serif", transition:"all 0.2s", opacity: loading ? 0.7 : 1 }}>
              {loading ? "Signing in…" : `Sign In as ${role.label}`}
            </button>
          </form>

          <div style={{ display:"flex", alignItems:"center", gap:12, margin:"20px 0" }}>
            <div style={{ flex:1, height:1, background:"#e8ecf0" }}/><span style={{ color:"#aaa", fontSize:13 }}>or</span><div style={{ flex:1, height:1, background:"#e8ecf0" }}/>
          </div>
          <div style={{ marginBottom:20 }}>
            <GoogleLogin onSuccess={handleGoogle} onError={() => setApiErr("Google login failed")} width="100%" shape="rectangular" theme="outline" />
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <button onClick={handleBack} style={{ background:"none", border:"none", color:"#8a9ab0", cursor:"pointer", fontSize:13 }}>← Switch portal</button>
            <Link to="/register" style={{ color:"#2e86c1", fontWeight:600, fontSize:13, textDecoration:"none" }}>Create account</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

const s = {
  bg:          { minHeight:"100vh", background:"linear-gradient(135deg,#050510 0%,#0a0a1a 50%,#050510 100%)", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'DM Sans',sans-serif", position:"relative", overflow:"hidden" },
  orb1:        { position:"absolute", width:400, height:400, borderRadius:"50%", background:"radial-gradient(circle,rgba(0,212,255,0.08),transparent 70%)", top:"-10%", left:"5%", pointerEvents:"none" },
  orb2:        { position:"absolute", width:500, height:500, borderRadius:"50%", background:"radial-gradient(circle,rgba(191,127,255,0.06),transparent 70%)", bottom:"-15%", right:"5%", pointerEvents:"none" },
  orb3:        { position:"absolute", width:300, height:300, borderRadius:"50%", background:"radial-gradient(circle,rgba(0,255,136,0.05),transparent 70%)", top:"40%", right:"20%", pointerEvents:"none" },
  pickWrap:    { zIndex:1, width:"100%", maxWidth:560, padding:"48px 40px", textAlign:"center" },
  pickBrand:   { display:"flex", alignItems:"center", justifyContent:"center", gap:12, marginBottom:36 },
  pickLogo:    { width:44, height:44, borderRadius:12, background:"linear-gradient(135deg,#00d4ff,#0099cc)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, boxShadow:"0 0 20px rgba(0,212,255,0.3)" },
  pickBrandName:{ color:"#fff", fontSize:22, fontWeight:700, fontFamily:"'Space Grotesk',sans-serif" },
  pickBrandSub: { color:"rgba(255,255,255,0.35)", fontSize:12, marginTop:2 },
  pickTitle:   { fontSize:36, fontWeight:700, color:"#fff", fontFamily:"'Space Grotesk',sans-serif", margin:"0 0 8px" },
  pickDesc:    { color:"rgba(255,255,255,0.35)", fontSize:15, marginBottom:32 },
  rolesGrid:   { display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:24 },
  loginWrap:   { zIndex:1, display:"flex", width:"100%", maxWidth:920, minHeight:"80vh", borderRadius:24, overflow:"hidden", boxShadow:"0 40px 120px rgba(0,0,0,0.5)" },
  loginLeft:   { flex:"0 0 340px", padding:"36px 32px", display:"flex", flexDirection:"column" },
  loginRight:  { flex:1, background:"#fff", padding:"48px 44px", display:"flex", flexDirection:"column", justifyContent:"center" },
  input:       { width:"100%", padding:"11px 14px", borderRadius:9, border:"1.5px solid #e2e8f0", fontSize:14, outline:"none", boxSizing:"border-box", fontFamily:"'DM Sans',sans-serif", transition:"all 0.2s", color:"#1a1a2e" },
};
