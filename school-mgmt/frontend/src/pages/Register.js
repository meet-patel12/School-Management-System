import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api";

const ROLES = [
  {
    id: "admin", label: "Admin", icon: "⬡", color: "#00d4ff",
    grad: "linear-gradient(135deg,#0a1628,#0d2d4a)",
    border: "rgba(0,212,255,0.25)", desc: "Full system access",
    extraFields: [],
  },
  {
    id: "teacher", label: "Teacher", icon: "◈", color: "#00ff88",
    grad: "linear-gradient(135deg,#0a1e10,#0d2e18)",
    border: "rgba(0,255,136,0.25)", desc: "Teaching staff",
    extraFields: [
      { key:"subject", label:"Subject",      type:"text", placeholder:"Mathematics", required:true  },
      { key:"phone",   label:"Phone Number", type:"text", placeholder:"9111111111",  required:false },
    ],
  },
  {
    id: "student", label: "Student", icon: "◇", color: "#bf7fff",
    grad: "linear-gradient(135deg,#150a2a,#1e0f3a)",
    border: "rgba(191,127,255,0.25)", desc: "Student portal",
    extraFields: [
      { key:"rollNo",       label:"Roll Number", type:"text", placeholder:"101",  required:true  },
      { key:"studentClass", label:"Class",       type:"text", placeholder:"10-A", required:true  },
      { key:"phone",        label:"Phone",       type:"text", placeholder:"9876543210", required:false },
    ],
  },
  {
    id: "parent", label: "Parent", icon: "◎", color: "#ffaa00",
    grad: "linear-gradient(135deg,#1a1000,#2a1a00)",
    border: "rgba(255,170,0,0.25)", desc: "Guardian access",
    extraFields: [
      { key:"phone",    label:"Phone Number", type:"text",   placeholder:"9800000001", required:false },
      { key:"relation", label:"Relation",     type:"select", options:["Father","Mother","Guardian","Grandparent","Other"], required:false },
    ],
  },
];

export default function Register() {
  const { login } = useAuth();
  const navigate  = useNavigate();

  const [step,         setStep]        = useState(0); // 0=pick role, 1=form, 2=success
  const [selectedRole, setSelectedRole]= useState(null);
  const [form,         setForm]        = useState({ name:"", email:"", password:"", confirm:"", phone:"", subject:"", rollNo:"", studentClass:"", relation:"Father" });
  const [errors,  setErrors]  = useState({});
  const [apiErr,  setApiErr]  = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass,setShowPass]= useState(false);
  const [showCfm, setShowCfm] = useState(false);

  const role = ROLES.find(r => r.id === selectedRole);

  const pickRole = (id) => { setSelectedRole(id); setErrors({}); setApiErr(""); setStep(1); };
  const goBack   = ()   => { setStep(0); setSelectedRole(null); setApiErr(""); setErrors({}); };
  const setField = (k,v)=> { setForm(f=>({...f,[k]:v})); setErrors(e=>({...e,[k]:""})); };

  const validate = () => {
    const e = {};
    if (!form.name.trim())     e.name     = "Full name required";
    if (!form.email.trim())    e.email    = "Email required";
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Enter a valid email";
    if (!form.password)        e.password = "Password required";
    else if (form.password.length < 6)          e.password = "Minimum 6 characters";
    if (form.password !== form.confirm)          e.confirm  = "Passwords do not match";
    if (selectedRole === "student") {
      if (!form.rollNo.trim())       e.rollNo       = "Roll number required";
      if (!form.studentClass.trim()) e.studentClass = "Class required";
    }
    if (selectedRole === "teacher" && !form.subject.trim()) e.subject = "Subject required";
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true); setApiErr("");
    try {
      const { data } = await api.post("/api/auth/register", {
        name: form.name.trim(), email: form.email.trim(),
        password: form.password, role: selectedRole,
        phone: form.phone, subject: form.subject,
        rollNo: form.rollNo, studentClass: form.studentClass, relation: form.relation,
      });
      login(data.token, data.user);
      setStep(2);
      setTimeout(() => navigate("/dashboard"), 2200);
    } catch (err) {
      setApiErr(err.response?.data?.error || (err.message==="Network Error" ? "Cannot reach server — make sure backend is running on port 5001" : "Registration failed"));
    } finally { setLoading(false); }
  };

  // ── Step 0: Role Picker (same dark style as Login) ─────────────────────────
  if (step === 0) return (
    <div style={s.bg}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');
        .role-card { transition: all 0.25s cubic-bezier(0.34,1.56,0.64,1) !important; cursor:pointer; }
        .role-card:hover { transform: translateY(-4px) scale(1.01) !important; box-shadow: 0 20px 60px rgba(0,0,0,0.45) !important; }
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
        <h1 style={s.pickTitle}>Create your account</h1>
        <p style={s.pickDesc}>Choose your role to get started</p>
        <div style={s.rolesGrid}>
          {ROLES.map(r => (
            <button key={r.id} className="role-card" onClick={() => pickRole(r.id)}
              style={{ background:r.grad, border:`1px solid ${r.border}`, borderRadius:20, padding:"28px 24px", textAlign:"center", display:"flex", flexDirection:"column", alignItems:"center", gap:14 }}>
              <div style={{ width:64, height:64, borderRadius:18, background:`${r.color}18`, border:`2px solid ${r.color}44`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:28, boxShadow:`0 0 24px ${r.color}22` }}>{r.icon}</div>
              <div style={{ color:"#fff", fontSize:18, fontWeight:700, fontFamily:"'Space Grotesk',sans-serif" }}>{r.label}</div>
              <div style={{ color:"rgba(255,255,255,0.5)", fontSize:13 }}>{r.desc}</div>
              <div style={{ color:r.color, fontSize:13, fontWeight:600, marginTop:4 }}>Register →</div>
            </button>
          ))}
        </div>
        <p style={{ color:"rgba(255,255,255,0.3)", fontSize:14, textAlign:"center", marginTop:8 }}>
          Already have an account? <Link to="/login" style={{ color:"rgba(255,255,255,0.6)", fontWeight:600 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );

  // ── Step 2: Success ────────────────────────────────────────────────────────
  if (step === 2) return (
    <div style={{ ...s.bg, background: role.grad }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');
        @keyframes popIn { from{transform:scale(0.5);opacity:0} to{transform:scale(1);opacity:1} }
        @keyframes grow  { from{width:0} to{width:100%} }
      `}</style>
      <div style={s.orb1}/><div style={s.orb2}/>
      <div style={{ zIndex:1, background:"rgba(255,255,255,0.96)", borderRadius:24, padding:"52px 44px", textAlign:"center", maxWidth:420, width:"100%", boxShadow:"0 40px 100px rgba(0,0,0,0.4)" }}>
        <div style={{ width:80, height:80, borderRadius:"50%", background:`${role.color}18`, border:`3px solid ${role.color}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:36, margin:"0 auto 20px", animation:"popIn 0.4s cubic-bezier(0.34,1.56,0.64,1)" }}>✓</div>
        <h2 style={{ fontSize:26, fontWeight:800, color:"#0a0a1a", fontFamily:"'Space Grotesk',sans-serif", marginBottom:10 }}>Account Created!</h2>
        <p style={{ color:"#888", fontSize:15, marginBottom:24 }}>
          Welcome to EduCore as a <strong style={{ color:role.color }}>{role.label}</strong>.<br/>Redirecting to your dashboard…
        </p>
        <div style={{ height:4, background:"#f0f0f0", borderRadius:2, overflow:"hidden" }}>
          <div style={{ height:4, background:role.color, borderRadius:2, animation:"grow 2.2s linear forwards" }}/>
        </div>
      </div>
    </div>
  );

  // ── Step 1: Registration Form (same split layout as Login) ─────────────────
  return (
    <div style={{ ...s.bg, background: role.grad }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');
        .reg-input:focus { border-color: ${role.color} !important; box-shadow: 0 0 0 3px ${role.color}22 !important; }
        .reg-btn:hover   { opacity:0.9 !important; transform:translateY(-1px); box-shadow: 0 8px 30px ${role.color}44 !important; }
        .back-btn:hover  { color: rgba(255,255,255,0.8) !important; }
      `}</style>
      <div style={s.orb1}/><div style={s.orb2}/>

      <div style={s.loginWrap}>
        {/* Left panel — same as Login */}
        <div style={s.loginLeft}>
          <button className="back-btn" onClick={goBack}
            style={{ background:"rgba(255,255,255,0.08)", border:"1px solid rgba(255,255,255,0.15)", color:"rgba(255,255,255,0.5)", padding:"8px 18px", borderRadius:20, cursor:"pointer", fontSize:13, marginBottom:40, alignSelf:"flex-start" }}>
            ← All Portals
          </button>
          <div style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center" }}>
            <div style={{ fontSize:64, marginBottom:20, filter:`drop-shadow(0 0 20px ${role.color}66)` }}>{role.icon}</div>
            <div style={{ fontSize:36, fontWeight:700, color:"#fff", fontFamily:"'Space Grotesk',sans-serif", lineHeight:1.2, marginBottom:12 }}>{role.label}<br/>Registration</div>
            <div style={{ color:"rgba(255,255,255,0.45)", fontSize:15, lineHeight:1.7 }}>{role.desc}</div>

            {/* Features list */}
            <div style={{ marginTop:28, display:"flex", flexDirection:"column", gap:10 }}>
              {(selectedRole==="admin"   ? ["Full system access","Manage all data","View reports","Post announcements"] :
                selectedRole==="teacher" ? ["Mark attendance","Enter grades","View students","Class management"] :
                selectedRole==="student" ? ["View your grades","Track attendance","Pay fees online","Get announcements"] :
                                           ["Monitor children","Track grades","Pay school fees","View attendance"]).map(f => (
                <div key={f} style={{ display:"flex", alignItems:"center", gap:10, color:"rgba(255,255,255,0.55)", fontSize:14 }}>
                  <span style={{ color:role.color, fontSize:12, fontWeight:700 }}>✓</span>{f}
                </div>
              ))}
            </div>
          </div>
          <div style={{ padding:"16px 20px", background:"rgba(255,255,255,0.05)", borderRadius:12, border:`1px solid ${role.color}33`, fontSize:13, color:"rgba(255,255,255,0.4)" }}>
            🔒 Your information is encrypted and secure
          </div>
        </div>

        {/* Right panel — form */}
        <div style={s.loginRight}>
          <div style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"6px 14px", background:`${role.color}15`, border:`1px solid ${role.color}33`, borderRadius:20, marginBottom:20 }}>
            <span style={{ color:role.color, fontSize:14 }}>{role.icon}</span>
            <span style={{ color:role.color, fontSize:12, fontWeight:700, textTransform:"uppercase", letterSpacing:1 }}>{role.label} Registration</span>
          </div>
          <h2 style={{ fontSize:28, fontWeight:700, color:"#0a0a1a", fontFamily:"'Space Grotesk',sans-serif", margin:"0 0 6px" }}>Create account</h2>
          <p style={{ color:"#8a9ab0", fontSize:14, marginBottom:24 }}>Fill in your details to get started</p>

          {apiErr && <div style={{ background:"#fef2f2", border:"1px solid #fecaca", color:"#dc2626", padding:"10px 14px", borderRadius:9, fontSize:13, marginBottom:18 }}>⚠️ {apiErr}</div>}

          <form onSubmit={handleSubmit} noValidate style={{ overflowY:"auto", maxHeight:"60vh", paddingRight:4 }}>
            {/* Common fields */}
            {[
              { key:"name",  label:"Full Name",     type:"text",  placeholder:"Your full name",  required:true  },
              { key:"email", label:"Email Address",  type:"email", placeholder:"you@school.edu",  required:true  },
            ].map(f => (
              <div key={f.key} style={{ marginBottom:16 }}>
                <label style={s.lbl}>{f.label} {f.required && <span style={{ color:"#ef4444" }}>*</span>}</label>
                <input className="reg-input" style={{ ...s.input, ...(errors[f.key] ? { borderColor:"#ef4444" } : {}) }}
                  type={f.type} placeholder={f.placeholder}
                  value={form[f.key]} onChange={e => setField(f.key, e.target.value)} autoFocus={f.key==="name"} />
                {errors[f.key] && <span style={s.err}>{errors[f.key]}</span>}
              </div>
            ))}

            {/* Role-specific fields */}
            {role.extraFields.map(f => (
              <div key={f.key} style={{ marginBottom:16 }}>
                <label style={s.lbl}>{f.label} {f.required && <span style={{ color:"#ef4444" }}>*</span>}</label>
                {f.type === "select"
                  ? <select className="reg-input" style={s.input} value={form[f.key]} onChange={e => setField(f.key, e.target.value)}>
                      {f.options.map(o => <option key={o}>{o}</option>)}
                    </select>
                  : <input className="reg-input" style={{ ...s.input, ...(errors[f.key] ? { borderColor:"#ef4444" } : {}) }}
                      type={f.type} placeholder={f.placeholder}
                      value={form[f.key]} onChange={e => setField(f.key, e.target.value)} />
                }
                {errors[f.key] && <span style={s.err}>{errors[f.key]}</span>}
              </div>
            ))}

            {/* Password row */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:20 }}>
              {[
                { key:"password", label:"Password",         show:showPass, toggle:()=>setShowPass(!showPass), placeholder:"Min 6 chars"    },
                { key:"confirm",  label:"Confirm Password", show:showCfm,  toggle:()=>setShowCfm(!showCfm),   placeholder:"Repeat password" },
              ].map(f => (
                <div key={f.key}>
                  <label style={s.lbl}>{f.label} <span style={{ color:"#ef4444" }}>*</span></label>
                  <div style={{ position:"relative" }}>
                    <input className="reg-input" style={{ ...s.input, paddingRight:40, ...(errors[f.key] ? { borderColor:"#ef4444" } : {}) }}
                      type={f.show ? "text" : "password"} placeholder={f.placeholder}
                      value={form[f.key]} onChange={e => setField(f.key, e.target.value)} />
                    <button type="button" onClick={f.toggle}
                      style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", fontSize:14, color:"#999" }}>
                      {f.show ? "🙈" : "👁️"}
                    </button>
                  </div>
                  {errors[f.key] && <span style={s.err}>{errors[f.key]}</span>}
                </div>
              ))}
            </div>

            <button className="reg-btn" type="submit" disabled={loading}
              style={{ width:"100%", padding:"13px", background:`linear-gradient(135deg,${role.color},${role.color}cc)`, color:"#000", border:"none", borderRadius:10, fontSize:15, fontWeight:700, cursor:"pointer", fontFamily:"'Space Grotesk',sans-serif", transition:"all 0.2s", opacity: loading ? 0.7 : 1 }}>
              {loading ? "Creating account…" : `Create ${role.label} Account`}
            </button>
          </form>

          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:18 }}>
            <button onClick={goBack} style={{ background:"none", border:"none", color:"#8a9ab0", cursor:"pointer", fontSize:13 }}>← Change role</button>
            <span style={{ fontSize:13, color:"#8a9ab0" }}>Have account? <Link to="/login" style={{ color:"#2e86c1", fontWeight:600, textDecoration:"none" }}>Sign in</Link></span>
          </div>
        </div>
      </div>
    </div>
  );
}

const s = {
  bg:           { minHeight:"100vh", background:"linear-gradient(135deg,#050510 0%,#0a0a1a 50%,#050510 100%)", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'DM Sans',sans-serif", position:"relative", overflow:"hidden" },
  orb1:         { position:"absolute", width:400, height:400, borderRadius:"50%", background:"radial-gradient(circle,rgba(0,212,255,0.08),transparent 70%)", top:"-10%", left:"5%", pointerEvents:"none" },
  orb2:         { position:"absolute", width:500, height:500, borderRadius:"50%", background:"radial-gradient(circle,rgba(191,127,255,0.06),transparent 70%)", bottom:"-15%", right:"5%", pointerEvents:"none" },
  orb3:         { position:"absolute", width:300, height:300, borderRadius:"50%", background:"radial-gradient(circle,rgba(0,255,136,0.05),transparent 70%)", top:"40%", right:"20%", pointerEvents:"none" },
  pickWrap:     { zIndex:1, width:"100%", maxWidth:560, padding:"48px 40px", textAlign:"center" },
  pickBrand:    { display:"flex", alignItems:"center", justifyContent:"center", gap:12, marginBottom:36 },
  pickLogo:     { width:44, height:44, borderRadius:12, background:"linear-gradient(135deg,#00d4ff,#0099cc)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, boxShadow:"0 0 20px rgba(0,212,255,0.3)" },
  pickBrandName:{ color:"#fff", fontSize:22, fontWeight:700, fontFamily:"'Space Grotesk',sans-serif" },
  pickBrandSub: { color:"rgba(255,255,255,0.35)", fontSize:12, marginTop:2 },
  pickTitle:    { fontSize:36, fontWeight:700, color:"#fff", fontFamily:"'Space Grotesk',sans-serif", margin:"0 0 8px" },
  pickDesc:     { color:"rgba(255,255,255,0.35)", fontSize:15, marginBottom:32 },
  rolesGrid:    { display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:24 },
  loginWrap:    { zIndex:1, display:"flex", width:"100%", maxWidth:920, minHeight:"80vh", borderRadius:24, overflow:"hidden", boxShadow:"0 40px 120px rgba(0,0,0,0.5)" },
  loginLeft:    { flex:"0 0 340px", padding:"36px 32px", display:"flex", flexDirection:"column" },
  loginRight:   { flex:1, background:"#fff", padding:"44px 44px 32px", display:"flex", flexDirection:"column", justifyContent:"center" },
  lbl:          { display:"block", fontSize:12, fontWeight:600, color:"#4a5568", marginBottom:6, textTransform:"uppercase", letterSpacing:0.5 },
  input:        { width:"100%", padding:"11px 14px", borderRadius:9, border:"1.5px solid #e2e8f0", fontSize:14, outline:"none", boxSizing:"border-box", fontFamily:"'DM Sans',sans-serif", transition:"all 0.2s", color:"#1a1a2e" },
  err:          { color:"#ef4444", fontSize:12, marginTop:4, display:"block" },
};
