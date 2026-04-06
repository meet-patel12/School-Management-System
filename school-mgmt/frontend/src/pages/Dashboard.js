import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { useAuth } from "../context/AuthContext";
import api from "../api";

const fmt = n => "₹" + Number(n).toLocaleString("en-IN");

// ── Admin Dashboard ─────────────────────────────────────────────────────────
function AdminDashboard({ stats, user }) {
  const navigate = useNavigate();
  const topCards = [
    { label:"Total Students", value:stats.totalStudents, icon:"🎓", color:"#2e86c1", path:"/students" },
    { label:"Total Teachers", value:stats.totalTeachers, icon:"👨‍🏫", color:"#27ae60", path:"/teachers" },
    { label:"Total Parents",  value:stats.totalParents,  icon:"👨‍👩‍👧", color:"#8e44ad", path:"/parents"  },
    { label:"Avg Attendance", value:`${stats.avgAttendance}%`, icon:"📋", color:"#e67e22", path:"/students" },
  ];
  const feeCards = [
    { label:"Fees Collected",  value:fmt(stats.collectedFees), icon:"💰", color:"#27ae60", bg:"#eafaf1" },
    { label:"Fees Pending",    value:fmt(stats.pendingFees),   icon:"⏳", color:"#b7770d", bg:"#fef9e7" },
    { label:"Overdue Records", value:stats.overdueCount,       icon:"⚠️",  color:"#c0392b", bg:"#fdecea" },
    { label:"Announcements",   value:stats.announcements,      icon:"📢", color:"#2e86c1", bg:"#eaf4fb" },
  ];
  return (
    <div>
      <div style={s.header}>
        <div><h1 style={s.pageTitle}>Admin Dashboard</h1><p style={s.welcome}>Welcome back, <strong>{user?.name}</strong> 👋</p></div>
        <div style={s.dateBox}>{new Date().toLocaleDateString("en-IN",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}</div>
      </div>
      <div style={s.cardsRow}>
        {topCards.map(c => (
          <div key={c.label} style={{...s.card, borderTop:`4px solid ${c.color}`, cursor:"pointer"}} onClick={()=>navigate(c.path)}>
            <div style={s.cardIcon}>{c.icon}</div>
            <div style={{...s.cardValue,color:c.color}}>{c.value}</div>
            <div style={s.cardLabel}>{c.label}</div>
          </div>
        ))}
      </div>
      <div style={s.cardsRow}>
        {feeCards.map(c => (
          <div key={c.label} style={{...s.card2, background:c.bg, borderLeft:`4px solid ${c.color}`}}>
            <span style={s.card2Icon}>{c.icon}</span>
            <div><div style={{...s.card2Value,color:c.color}}>{c.value}</div><div style={s.card2Label}>{c.label}</div></div>
          </div>
        ))}
      </div>
      <div style={s.chartsRow}>
        <div style={s.chartBox}>
          <h3 style={s.boxTitle}>📈 Monthly Attendance</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={stats.attendanceData} margin={{top:5,right:15,left:0,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
              <XAxis dataKey="month" tick={{fontSize:12}}/>
              <YAxis domain={[60,100]} tick={{fontSize:12}}/>
              <Tooltip formatter={v=>[`${v}%`,"Attendance"]}/>
              <Line type="monotone" dataKey="attendance" stroke="#2e86c1" strokeWidth={2.5} dot={{r:4}}/>
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div style={s.chartBox}>
          <h3 style={s.boxTitle}>💰 Fee Collection vs Pending</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stats.feeData} margin={{top:5,right:15,left:0,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
              <XAxis dataKey="month" tick={{fontSize:12}}/>
              <YAxis tick={{fontSize:10}} tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`}/>
              <Tooltip formatter={v=>[`₹${Number(v).toLocaleString("en-IN")}`]}/>
              <Legend/>
              <Bar dataKey="collected" fill="#27ae60" name="Collected" radius={[4,4,0,0]}/>
              <Bar dataKey="pending"   fill="#f39c12" name="Pending"   radius={[4,4,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div style={s.bottomRow}>
        <div style={s.listBox}>
          <h3 style={s.boxTitle}>🎓 Recent Students</h3>
          {stats.recentStudents.map(st=>(
            <div key={st.id} style={s.listRow}>
              <div style={s.listAvatar}>{st.name[0]}</div>
              <div style={{flex:1}}><div style={s.listName}>{st.name}</div><div style={s.listSub}>Class {st.class} · Roll {st.rollNo}</div></div>
              <span style={{...s.attBadge,background:st.attendance>=90?"#d5f5e3":st.attendance>=75?"#fef9e7":"#fdecea",color:st.attendance>=90?"#1e8449":st.attendance>=75?"#b7770d":"#c0392b"}}>{st.attendance}%</span>
            </div>
          ))}
        </div>
        <div style={s.listBox}>
          <h3 style={s.boxTitle}>💳 Recent Fee Records</h3>
          {stats.recentFees.map(f=>{
            const ST={paid:{c:"#1e8449",bg:"#d5f5e3"},pending:{c:"#b7770d",bg:"#fef9e7"},overdue:{c:"#c0392b",bg:"#fdecea"}};
            const st=ST[f.status]||ST.pending;
            return (
              <div key={f.id} style={s.listRow}>
                <div style={{...s.listAvatar,background:"#2e86c1",fontSize:12}}>₹</div>
                <div style={{flex:1}}><div style={s.listName}>{f.studentName}</div><div style={s.listSub}>{f.type} · {f.term}</div></div>
                <div style={{textAlign:"right"}}><div style={{fontWeight:700,fontSize:14}}>{fmt(f.amount)}</div><span style={{...s.attBadge,background:st.bg,color:st.c}}>{f.status}</span></div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Student Dashboard ────────────────────────────────────────────────────────
function StudentDashboard({ stats, user }) {
  const st = stats.student;
  const grades = st?.grades || {};
  const gradeData = Object.entries(grades).map(([subject,marks])=>({subject,marks}));
  const avg = gradeData.length ? Math.round(gradeData.reduce((s,g)=>s+g.marks,0)/gradeData.length) : 0;

  return (
    <div>
      <div style={s.header}>
        <div><h1 style={s.pageTitle}>My Dashboard</h1><p style={s.welcome}>Hello, <strong>{user?.name}</strong> 👋</p></div>
        <div style={s.dateBox}>{new Date().toLocaleDateString("en-IN",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}</div>
      </div>

      {/* Profile card */}
      <div style={sd.profileCard}>
        <div style={sd.profileAvatar}>{st?.name?.[0]}</div>
        <div style={{flex:1}}>
          <div style={sd.profileName}>{st?.name}</div>
          <div style={sd.profileMeta}>Class {st?.class} &nbsp;·&nbsp; Roll No. {st?.rollNo} &nbsp;·&nbsp; {st?.email}</div>
          <div style={sd.profileMeta}>📞 {st?.phone} &nbsp;·&nbsp; 🎂 {st?.dob}</div>
        </div>
        <div style={sd.attCircle}>
          <div style={{...sd.attNum, color:st?.attendance>=90?"#27ae60":st?.attendance>=75?"#e67e22":"#e74c3c"}}>{st?.attendance}%</div>
          <div style={sd.attLbl}>Attendance</div>
        </div>
      </div>

      <div style={s.chartsRow}>
        {/* Grades */}
        <div style={s.chartBox}>
          <h3 style={s.boxTitle}>📊 My Grades</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={gradeData} margin={{top:5,right:15,left:0,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
              <XAxis dataKey="subject" tick={{fontSize:12}}/>
              <YAxis domain={[0,100]} tick={{fontSize:12}}/>
              <Tooltip formatter={v=>[`${v}/100`,"Marks"]}/>
              <Bar dataKey="marks" radius={[6,6,0,0]}>
                {gradeData.map((g,i)=>(
                  <rect key={i} fill={g.marks>=80?"#27ae60":g.marks>=60?"#f39c12":"#e74c3c"}/>
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div style={sd.avgRow}>Average: <strong style={{color: avg>=80?"#27ae60":avg>=60?"#e67e22":"#e74c3c"}}>{avg}/100</strong></div>
        </div>

        {/* Fee summary */}
        <div style={s.chartBox}>
          <h3 style={s.boxTitle}>💰 My Fee Status</h3>
          <div style={sd.feeSummaryGrid}>
            {[
              {label:"Paid",    value:fmt(stats.paidFees),    color:"#27ae60", bg:"#eafaf1", icon:"✅"},
              {label:"Pending", value:fmt(stats.pendingFees), color:"#b7770d", bg:"#fef9e7", icon:"⏳"},
            ].map(c=>(
              <div key={c.label} style={{...sd.feeSumCard, background:c.bg, borderLeft:`4px solid ${c.color}`}}>
                <span style={{fontSize:22}}>{c.icon}</span>
                <div><div style={{fontSize:20,fontWeight:800,color:c.color}}>{c.value}</div><div style={{fontSize:12,color:"#666"}}>{c.label}</div></div>
              </div>
            ))}
          </div>
          <div style={{marginTop:12}}>
            {stats.fees?.filter(f=>f.status!=="paid").slice(0,3).map(f=>(
              <div key={f.id} style={sd.feeRow}>
                <div style={{flex:1}}><div style={{fontWeight:600,fontSize:13}}>{f.type}</div><div style={{fontSize:11,color:"#aaa"}}>Due: {f.dueDate}</div></div>
                <div style={{textAlign:"right"}}><div style={{fontWeight:700}}>{fmt(f.amount)}</div>
                  <span style={{...s.attBadge,background:f.status==="overdue"?"#fdecea":"#fef9e7",color:f.status==="overdue"?"#c0392b":"#b7770d",fontSize:11}}>{f.status}</span>
                </div>
              </div>
            ))}
            {stats.fees?.filter(f=>f.status!=="paid").length===0 && <div style={{textAlign:"center",color:"#27ae60",padding:20,fontSize:15}}>🎉 All fees paid!</div>}
          </div>
        </div>
      </div>

      {/* Announcements */}
      <div style={s.listBox}>
        <h3 style={s.boxTitle}>📢 Announcements</h3>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:12}}>
          {stats.announcements?.map(a=>{
            const P={high:{bg:"#fdecea",color:"#c0392b",border:"#f5c6cb"},medium:{bg:"#fef9e7",color:"#b7770d",border:"#fde68a"},low:{bg:"#eafaf1",color:"#1e8449",border:"#a9dfbf"}};
            const p=P[a.priority]||P.low;
            return (
              <div key={a.id} style={{background:p.bg,border:`1px solid ${p.border}`,borderRadius:10,padding:"14px 16px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                  <div style={{fontWeight:700,fontSize:14,color:"#1a1a2e"}}>{a.title}</div>
                  <span style={{background:p.color,color:"#fff",padding:"2px 8px",borderRadius:10,fontSize:11,fontWeight:600}}>{a.priority}</span>
                </div>
                <div style={{fontSize:13,color:"#555",lineHeight:1.5}}>{a.content}</div>
                <div style={{fontSize:11,color:"#aaa",marginTop:8}}>{a.date}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Parent Dashboard ─────────────────────────────────────────────────────────
function ParentDashboard({ stats, user }) {
  return (
    <div>
      <div style={s.header}>
        <div><h1 style={s.pageTitle}>Parent Dashboard</h1><p style={s.welcome}>Welcome, <strong>{user?.name}</strong> 👋</p></div>
        <div style={s.dateBox}>{new Date().toLocaleDateString("en-IN",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}</div>
      </div>

      {/* Fee overview */}
      <div style={s.cardsRow}>
        {[
          {label:"Children",       value:stats.children?.length||0,   icon:"👨‍👩‍👧", color:"#8e44ad", bg:"#f5eef8"},
          {label:"Fees Paid",      value:fmt(stats.paidFees),         icon:"✅",   color:"#27ae60", bg:"#eafaf1"},
          {label:"Fees Pending",   value:fmt(stats.pendingFees),      icon:"⏳",   color:"#b7770d", bg:"#fef9e7"},
          {label:"Announcements",  value:stats.announcements?.length||0, icon:"📢", color:"#2e86c1", bg:"#eaf4fb"},
        ].map(c=>(
          <div key={c.label} style={{...s.card2,background:c.bg,borderLeft:`4px solid ${c.color}`}}>
            <span style={s.card2Icon}>{c.icon}</span>
            <div><div style={{...s.card2Value,color:c.color}}>{c.value}</div><div style={s.card2Label}>{c.label}</div></div>
          </div>
        ))}
      </div>

      {/* Children cards */}
      <div style={s.listBox}>
        <h3 style={s.boxTitle}>🎓 My Children</h3>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))",gap:14}}>
          {stats.children?.map(ch=>{
            const grades = ch.grades||{};
            const avg = Object.values(grades).length ? Math.round(Object.values(grades).reduce((a,b)=>a+b,0)/Object.values(grades).length) : 0;
            return (
              <div key={ch.id} style={pd.childCard}>
                <div style={pd.childTop}>
                  <div style={{...s.listAvatar,width:48,height:48,fontSize:20,background:"#8e44ad"}}>{ch.name[0]}</div>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700,fontSize:16,color:"#1a1a2e"}}>{ch.name}</div>
                    <div style={{fontSize:13,color:"#888"}}>Class {ch.class} &nbsp;·&nbsp; Roll {ch.rollNo}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontSize:11,color:"#aaa"}}>Attendance</div>
                    <div style={{fontWeight:800,fontSize:18,color:ch.attendance>=90?"#27ae60":ch.attendance>=75?"#e67e22":"#e74c3c"}}>{ch.attendance}%</div>
                  </div>
                </div>
                <div style={pd.gradesRow}>
                  {Object.entries(grades).map(([sub,m])=>(
                    <div key={sub} style={{...pd.grade,background:m>=80?"#eafaf1":m>=60?"#fef9e7":"#fdecea",color:m>=80?"#1e8449":m>=60?"#b7770d":"#c0392b"}}>
                      <div style={{fontSize:11,fontWeight:600}}>{sub}</div>
                      <div style={{fontSize:16,fontWeight:800}}>{m}</div>
                    </div>
                  ))}
                  <div style={{...pd.grade,background:"#eaf4fb",color:"#1a5276"}}>
                    <div style={{fontSize:11,fontWeight:600}}>Avg</div>
                    <div style={{fontSize:16,fontWeight:800}}>{avg}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pending fees */}
      <div style={{...s.listBox,marginTop:18}}>
        <h3 style={s.boxTitle}>💰 Pending Fees</h3>
        {stats.fees?.filter(f=>f.status!=="paid").length===0
          ? <div style={{textAlign:"center",color:"#27ae60",padding:24,fontSize:15}}>🎉 All fees are paid!</div>
          : stats.fees?.filter(f=>f.status!=="paid").map(f=>(
            <div key={f.id} style={s.listRow}>
              <div style={{...s.listAvatar,background:"#e67e22",fontSize:12}}>₹</div>
              <div style={{flex:1}}><div style={s.listName}>{f.studentName} — {f.type}</div><div style={s.listSub}>Due: {f.dueDate} · {f.term}</div></div>
              <div style={{textAlign:"right"}}>
                <div style={{fontWeight:700,fontSize:15}}>{fmt(f.amount)}</div>
                <span style={{...s.attBadge,background:f.status==="overdue"?"#fdecea":"#fef9e7",color:f.status==="overdue"?"#c0392b":"#b7770d"}}>{f.status}</span>
              </div>
            </div>
          ))
        }
      </div>
    </div>
  );
}

// ── Teacher Dashboard ────────────────────────────────────────────────────────
function TeacherDashboard({ stats, user }) {
  const t = stats.teacher;
  const attendanceData = stats.students?.slice(0,6).map(st=>({name:st.name.split(" ")[0],attendance:st.attendance}));
  return (
    <div>
      <div style={s.header}>
        <div><h1 style={s.pageTitle}>Teacher Dashboard</h1><p style={s.welcome}>Welcome, <strong>{user?.name}</strong> 👋</p></div>
        <div style={s.dateBox}>{new Date().toLocaleDateString("en-IN",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}</div>
      </div>

      {/* Teacher profile */}
      <div style={td.profileCard}>
        <div style={{...sd.profileAvatar,background:"#27ae60"}}>{t?.name?.[0]}</div>
        <div style={{flex:1}}>
          <div style={sd.profileName}>{t?.name}</div>
          <div style={sd.profileMeta}>📚 {t?.subject} &nbsp;·&nbsp; 🏫 Classes: {t?.classes}</div>
          <div style={sd.profileMeta}>🎓 {t?.qualification} &nbsp;·&nbsp; ⏳ {t?.experience}</div>
        </div>
        <div style={td.statsCol}>
          <div style={td.statChip}><strong style={{fontSize:22,color:"#27ae60"}}>{stats.totalStudents}</strong><div style={{fontSize:12,color:"#888"}}>Students</div></div>
          <div style={td.statChip}><strong style={{fontSize:22,color:"#2e86c1"}}>{stats.avgAttendance}%</strong><div style={{fontSize:12,color:"#888"}}>Avg Attendance</div></div>
        </div>
      </div>

      {/* Student attendance chart */}
      <div style={s.chartsRow}>
        <div style={s.chartBox}>
          <h3 style={s.boxTitle}>📊 Student Attendance Overview</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={attendanceData} margin={{top:5,right:15,left:0,bottom:20}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
              <XAxis dataKey="name" tick={{fontSize:11}} angle={-25} textAnchor="end"/>
              <YAxis domain={[0,100]} tick={{fontSize:11}}/>
              <Tooltip formatter={v=>[`${v}%`,"Attendance"]}/>
              <Bar dataKey="attendance" fill="#27ae60" radius={[5,5,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={s.chartBox}>
          <h3 style={s.boxTitle}>📢 Announcements</h3>
          {stats.announcements?.map(a=>{
            const P={high:"#e74c3c",medium:"#e67e22",low:"#27ae60"};
            return (
              <div key={a.id} style={{padding:"10px 0",borderBottom:"1px solid #f5f5f5"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
                  <div style={{fontWeight:600,fontSize:14}}>{a.title}</div>
                  <span style={{background:P[a.priority]||"#888",color:"#fff",padding:"2px 8px",borderRadius:10,fontSize:11}}>{a.priority}</span>
                </div>
                <div style={{fontSize:13,color:"#666"}}>{a.content}</div>
                <div style={{fontSize:11,color:"#aaa",marginTop:4}}>{a.date}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Student list */}
      <div style={s.listBox}>
        <h3 style={s.boxTitle}>🎓 My Students</h3>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:12}}>
          {stats.students?.map(st=>{
            const avg = Object.values(st.grades||{}).length ? Math.round(Object.values(st.grades).reduce((a,b)=>a+b,0)/Object.values(st.grades).length) : 0;
            return (
              <div key={st.id} style={td.studentCard}>
                <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                  <div style={{...s.listAvatar,background:"#2e86c1",width:38,height:38,fontSize:16}}>{st.name[0]}</div>
                  <div style={{flex:1}}><div style={{fontWeight:600,fontSize:14}}>{st.name}</div><div style={{fontSize:12,color:"#888"}}>Roll {st.rollNo} · {st.class}</div></div>
                </div>
                <div style={{display:"flex",justifyContent:"space-between"}}>
                  <div><div style={{fontSize:11,color:"#aaa"}}>Attendance</div>
                    <div style={{fontWeight:700,color:st.attendance>=90?"#27ae60":st.attendance>=75?"#e67e22":"#e74c3c"}}>{st.attendance}%</div>
                  </div>
                  <div><div style={{fontSize:11,color:"#aaa"}}>Avg Marks</div>
                    <div style={{fontWeight:700,color:avg>=80?"#27ae60":avg>=60?"#e67e22":"#e74c3c"}}>{avg}/100</div>
                  </div>
                  <div><div style={{fontSize:11,color:"#aaa"}}>Subject ({t?.subject})</div>
                    <div style={{fontWeight:700,color:"#2e86c1"}}>{st.grades?.[t?.subject]||"—"}/100</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Main Dashboard (router) ──────────────────────────────────────────────────
export default function Dashboard() {
  const { user, role } = useAuth();
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");

  useEffect(() => {
    api.get("/api/dashboard")
      .then(({ data }) => setStats(data))
      .catch(err => setError(err.response?.data?.error || "Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={s.loading}><div style={s.spinner}/><p>Loading dashboard…</p></div>;
  if (error)   return <div style={s.errorBox}>⚠️ {error}</div>;
  if (!stats)  return null;

  if (role === "admin")   return <AdminDashboard   stats={stats} user={user} />;
  if (role === "student") return <StudentDashboard stats={stats} user={user} />;
  if (role === "parent")  return <ParentDashboard  stats={stats} user={user} />;
  if (role === "teacher") return <TeacherDashboard stats={stats} user={user} />;
  return <div style={s.errorBox}>Unknown role: {role}</div>;
}

// ── Shared styles ────────────────────────────────────────────────────────────
const s = {
  loading:   { padding:60, textAlign:"center", color:"#888", fontSize:16, display:"flex", flexDirection:"column", alignItems:"center", gap:12 },
  spinner:   { width:40, height:40, border:"4px solid #eee", borderTop:"4px solid #2e86c1", borderRadius:"50%", animation:"spin .8s linear infinite" },
  errorBox:  { padding:30, background:"#fdecea", borderRadius:12, color:"#c0392b", fontSize:15 },
  header:    { display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:24 },
  pageTitle: { fontSize:28, fontWeight:700, color:"#1a1a2e", margin:0 },
  welcome:   { color:"#666", marginTop:4, fontSize:15 },
  dateBox:   { fontSize:13, color:"#888", background:"#fff", padding:"8px 14px", borderRadius:8, boxShadow:"0 1px 6px rgba(0,0,0,.06)" },
  cardsRow:  { display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:16, marginBottom:18 },
  card:      { background:"#fff", borderRadius:12, padding:"20px", boxShadow:"0 2px 12px rgba(0,0,0,.06)", cursor:"pointer" },
  cardIcon:  { fontSize:26, marginBottom:8 },
  cardValue: { fontSize:30, fontWeight:800 },
  cardLabel: { fontSize:13, color:"#888", marginTop:4 },
  card2:     { borderRadius:12, padding:"18px 20px", display:"flex", alignItems:"center", gap:14 },
  card2Icon: { fontSize:28 },
  card2Value:{ fontSize:22, fontWeight:800 },
  card2Label:{ fontSize:12, color:"#666", marginTop:2 },
  chartsRow: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:18, marginBottom:18 },
  chartBox:  { background:"#fff", borderRadius:12, padding:"20px", boxShadow:"0 2px 12px rgba(0,0,0,.06)" },
  boxTitle:  { fontSize:15, fontWeight:700, color:"#1a1a2e", marginBottom:16, marginTop:0 },
  bottomRow: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:18 },
  listBox:   { background:"#fff", borderRadius:12, padding:"20px", boxShadow:"0 2px 12px rgba(0,0,0,.06)" },
  listRow:   { display:"flex", alignItems:"center", gap:12, padding:"10px 0", borderBottom:"1px solid #f5f5f5" },
  listAvatar:{ width:36, height:36, borderRadius:"50%", background:"#8e44ad", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, fontSize:15, flexShrink:0 },
  listName:  { fontSize:14, fontWeight:600, color:"#1a1a2e" },
  listSub:   { fontSize:12, color:"#888", marginTop:2 },
  attBadge:  { padding:"3px 9px", borderRadius:20, fontSize:11, fontWeight:600, flexShrink:0 },
};
const sd = {
  profileCard:  { background:"linear-gradient(135deg,#1a1a2e,#2e86c1)", borderRadius:16, padding:"24px 28px", display:"flex", alignItems:"center", gap:20, marginBottom:22, color:"#fff" },
  profileAvatar:{ width:72, height:72, borderRadius:"50%", background:"#8e44ad", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, fontSize:30, flexShrink:0 },
  profileName:  { fontSize:22, fontWeight:800, marginBottom:6 },
  profileMeta:  { fontSize:14, opacity:.8, marginTop:4 },
  attCircle:    { textAlign:"center", background:"rgba(255,255,255,.15)", borderRadius:14, padding:"16px 24px" },
  attNum:       { fontSize:30, fontWeight:800 },
  attLbl:       { fontSize:12, opacity:.8, marginTop:4 },
  avgRow:       { textAlign:"right", fontSize:14, color:"#666", marginTop:8 },
  feeSummaryGrid:{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:14 },
  feeSumCard:   { borderRadius:10, padding:"14px 16px", display:"flex", alignItems:"center", gap:12 },
  feeRow:       { display:"flex", alignItems:"center", padding:"10px 0", borderBottom:"1px solid #f5f5f5" },
};
const pd = {
  childCard:   { background:"#fff", borderRadius:14, padding:"18px", boxShadow:"0 2px 12px rgba(0,0,0,.06)" },
  childTop:    { display:"flex", alignItems:"center", gap:12, marginBottom:14 },
  gradesRow:   { display:"flex", gap:8, flexWrap:"wrap" },
  grade:       { borderRadius:8, padding:"8px 12px", textAlign:"center", minWidth:60 },
};
const td = {
  profileCard: { background:"linear-gradient(135deg,#145a32,#27ae60)", borderRadius:16, padding:"24px 28px", display:"flex", alignItems:"center", gap:20, marginBottom:22, color:"#fff" },
  statsCol:    { display:"flex", gap:16 },
  statChip:    { background:"rgba(255,255,255,.2)", borderRadius:12, padding:"14px 20px", textAlign:"center" },
  studentCard: { background:"#f9f9f9", borderRadius:12, padding:"16px", border:"1px solid #eee" },
};
