import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api";

const EXAM_TYPES  = ["Unit Test","Mid Term","Final Exam","Annual Exam","Quarterly","Half Yearly"];
const SUBJECTS    = ["Mathematics","Science","English","History","Geography","Computer","Hindi","Physics","Chemistry","Biology"];
const GRADE_STYLE = { "A+":{ bg:"#ecfdf5",color:"#059669",border:"#6ee7b7" }, "A":{ bg:"#f0fdf4",color:"#16a34a",border:"#86efac" }, "B":{ bg:"#eff6ff",color:"#2563eb",border:"#93c5fd" }, "C":{ bg:"#fffbeb",color:"#d97706",border:"#fcd34d" }, "D":{ bg:"#fff7ed",color:"#ea580c",border:"#fdba74" }, "F":{ bg:"#fef2f2",color:"#dc2626",border:"#fca5a5" } };
const gs = (g) => GRADE_STYLE[g] || GRADE_STYLE["F"];
const currentYear = () => { const y = new Date().getFullYear(); return `${y}-${String(y+1).slice(-2)}`; };

// ─────────────────────────────────────────────────────────────────────────────
// TEACHER / ADMIN — Create Result
// ─────────────────────────────────────────────────────────────────────────────
function CreateResult({ user }) {
  const [step, setStep]       = useState(1); // 1=setup, 2=enter marks, 3=preview, 4=done
  const [allStudents, setAllStudents] = useState([]);

  // Setup fields
  const [cls,          setCls]          = useState("");
  const [examType,     setExamType]     = useState("Unit Test");
  const [examDate,     setExamDate]     = useState(new Date().toISOString().split("T")[0]);
  const [academicYear, setAcademicYear] = useState(currentYear());
  const [subjects,     setSubjects]     = useState([{ name:"Mathematics", maxMarks:100 }, { name:"Science", maxMarks:100 }, { name:"English", maxMarks:100 }]);
  const [teacherRemarks, setTeacherRemarks] = useState("");
  const [publishNow,   setPublishNow]   = useState(false);

  // Marks state: { [studentId]: { [subject]: marks } }
  const [marksData,    setMarksData]    = useState({});
  const [remarkData,   setRemarkData]   = useState({});
  const [saving,       setSaving]       = useState(false);
  const [error,        setError]        = useState("");
  const [result,       setResult]       = useState(null);

  const classStudents = allStudents.filter(s => s.class === cls);
  const allClasses    = [...new Set(allStudents.map(s => s.class))].sort();

  useEffect(() => {
    api.get("/api/students").then(r => setAllStudents(r.data)).catch(console.error);
  }, []);

  // When class changes init marks
  useEffect(() => {
    if (!cls) return;
    const m = {}, r = {};
    classStudents.forEach(s => {
      m[s.id] = {};
      subjects.forEach(sub => { m[s.id][sub.name] = ""; });
      r[s.id] = "";
    });
    setMarksData(m); setRemarkData(r);
  }, [cls, subjects.length]);

  const addSubject    = () => setSubjects([...subjects, { name:"", maxMarks:100 }]);
  const removeSubject = (i) => setSubjects(subjects.filter((_,idx) => idx !== i));
  const updateSubject = (i, key, val) => setSubjects(subjects.map((s,idx) => idx===i ? {...s,[key]:val} : s));
  const setMark       = (sid, sub, val) => setMarksData(m => ({ ...m, [sid]: { ...m[sid], [sub]: val } }));
  const setRemark     = (sid, val)      => setRemarkData(r => ({ ...r, [sid]: val }));

  const calcPct = (sid) => {
    const total    = subjects.reduce((s, sub) => s + (Number(marksData[sid]?.[sub.name]) || 0), 0);
    const maxTotal = subjects.reduce((s, sub) => s + sub.maxMarks, 0);
    return maxTotal > 0 ? Math.round((total / maxTotal) * 100) : 0;
  };
  const getGrade = (pct) => pct>=90?"A+":pct>=80?"A":pct>=70?"B":pct>=60?"C":pct>=50?"D":"F";

  const validateSetup = () => {
    if (!cls)      { setError("Please select a class"); return false; }
    if (!examType) { setError("Please select exam type"); return false; }
    if (subjects.some(s => !s.name.trim())) { setError("All subject names are required"); return false; }
    if (classStudents.length === 0) { setError("No students in selected class"); return false; }
    setError(""); return true;
  };

  const handleSave = async () => {
    setSaving(true); setError("");
    try {
      const studentResults = classStudents.map(st => ({
        studentId: st.id,
        teacherRemarks: remarkData[st.id] || "",
        subjects: subjects.map(sub => ({
          subject: sub.name, maxMarks: sub.maxMarks,
          marks: Number(marksData[st.id]?.[sub.name]) || 0,
        })),
      }));
      const { data } = await api.post("/api/results", {
        class: cls, examType, examDate, academicYear,
        teacherRemarks, isPublished: publishNow, studentResults,
      });
      setResult(data);
      setStep(4);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to save results");
    } finally { setSaving(false); }
  };

  // ── Step 1: Setup ────────────────────────────────────────────────────────
  if (step === 1) return (
    <div>
      <div style={t.card}>
        <div style={t.cardTitle}>📋 Exam Setup</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr 1fr", gap:16, marginBottom:20 }}>
          <div>
            <label style={t.lbl}>Class <span style={{color:"#ef4444"}}>*</span></label>
            <select style={t.input} value={cls} onChange={e=>setCls(e.target.value)}>
              <option value="">— Select Class —</option>
              {allClasses.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label style={t.lbl}>Exam Type <span style={{color:"#ef4444"}}>*</span></label>
            <select style={t.input} value={examType} onChange={e=>setExamType(e.target.value)}>
              {EXAM_TYPES.map(e => <option key={e}>{e}</option>)}
            </select>
          </div>
          <div>
            <label style={t.lbl}>Exam Date</label>
            <input style={t.input} type="date" value={examDate} onChange={e=>setExamDate(e.target.value)}/>
          </div>
          <div>
            <label style={t.lbl}>Academic Year</label>
            <input style={t.input} type="text" value={academicYear} onChange={e=>setAcademicYear(e.target.value)} placeholder="2024-25"/>
          </div>
        </div>

        {/* Subjects */}
        <div style={t.cardTitle}>📚 Subjects & Max Marks</div>
        <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:16 }}>
          {subjects.map((sub, i) => (
            <div key={i} style={{ display:"flex", alignItems:"center", gap:12 }}>
              <div style={{ flex:1 }}>
                <select style={t.input} value={sub.name} onChange={e => updateSubject(i,"name",e.target.value)}>
                  <option value="">— Select Subject —</option>
                  {SUBJECTS.map(s => <option key={s}>{s}</option>)}
                  <option value={sub.name}>{sub.name}</option>
                </select>
              </div>
              <div style={{ width:120 }}>
                <input style={t.input} type="number" min={1} max={1000} value={sub.maxMarks}
                  onChange={e => updateSubject(i,"maxMarks",Number(e.target.value))}
                  placeholder="Max marks"/>
              </div>
              <button onClick={() => removeSubject(i)} style={t.removeBtn} disabled={subjects.length<=1}>✕</button>
            </div>
          ))}
        </div>
        <button onClick={addSubject} style={t.addSubBtn}>+ Add Subject</button>

        <div style={{ marginTop:20 }}>
          <label style={t.lbl}>Teacher Remarks (for all students)</label>
          <textarea style={{ ...t.input, height:70, resize:"vertical" }} placeholder="General remarks for this exam…"
            value={teacherRemarks} onChange={e=>setTeacherRemarks(e.target.value)}/>
        </div>

        <div style={{ display:"flex", alignItems:"center", gap:10, marginTop:16 }}>
          <input type="checkbox" id="pub" checked={publishNow} onChange={e=>setPublishNow(e.target.checked)} style={{ width:16,height:16 }}/>
          <label htmlFor="pub" style={{ fontSize:14, color:"#555", cursor:"pointer" }}>
            Publish immediately (students can see results right away)
          </label>
        </div>
      </div>

      {error && <div style={t.errBox}>⚠️ {error}</div>}

      {cls && classStudents.length > 0 && (
        <div style={{ ...t.card, marginTop:16, background:"#f0fdf4", border:"1px solid #bbf7d0" }}>
          <div style={{ fontSize:14, color:"#16a34a", fontWeight:600 }}>
            ✅ Ready to enter marks for <strong>{classStudents.length} students</strong> in class <strong>{cls}</strong> — {subjects.length} subject(s)
          </div>
        </div>
      )}

      <div style={t.stepFooter}>
        <div/>
        <button style={t.nextBtn} onClick={() => { if(validateSetup()) setStep(2); }}>
          Enter Marks →
        </button>
      </div>
    </div>
  );

  // ── Step 2: Enter Marks ──────────────────────────────────────────────────
  if (step === 2) return (
    <div>
      <div style={{ display:"flex", gap:10, flexWrap:"wrap", marginBottom:18 }}>
        <span style={{ ...t.badge, background:"#eef2ff", color:"#4338ca" }}>🏫 Class {cls}</span>
        <span style={{ ...t.badge, background:"#f5f3ff", color:"#7c3aed" }}>📝 {examType}</span>
        <span style={{ ...t.badge, background:"#ecfdf5", color:"#059669" }}>📅 {examDate}</span>
        <span style={{ ...t.badge, background:"#fffbeb", color:"#d97706" }}>📚 {subjects.length} subjects</span>
      </div>

      <div style={{ overflowX:"auto" }}>
        <table style={t.table}>
          <thead>
            <tr>
              <th style={t.th}>#</th>
              <th style={t.th}>Student</th>
              <th style={t.th}>Roll</th>
              {subjects.map(s => <th key={s.name} style={t.th}>{s.name}<br/><span style={{fontSize:10,color:"#aaa",fontWeight:400}}>/{s.maxMarks}</span></th>)}
              <th style={t.th}>Total</th>
              <th style={t.th}>%</th>
              <th style={t.th}>Grade</th>
              <th style={t.th}>Remarks</th>
            </tr>
          </thead>
          <tbody>
            {classStudents.map((st, i) => {
              const pct   = calcPct(st.id);
              const grade = getGrade(pct);
              const gst   = gs(grade);
              const total = subjects.reduce((s,sub) => s + (Number(marksData[st.id]?.[sub.name])||0), 0);
              const maxT  = subjects.reduce((s,sub) => s + sub.maxMarks, 0);
              return (
                <tr key={st.id} style={{ background: i%2===0?"#fff":"#fafafa" }}>
                  <td style={t.td}><span style={t.rowNum}>{i+1}</span></td>
                  <td style={t.td}>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <div style={{ width:32,height:32,borderRadius:8,background:`${gst.color}20`,color:gst.color,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:13,flexShrink:0 }}>{st.name[0]}</div>
                      <div style={{ fontWeight:600, fontSize:13 }}>{st.name}</div>
                    </div>
                  </td>
                  <td style={t.td}><span style={t.rollChip}>{st.rollNo}</span></td>
                  {subjects.map(sub => {
                    const val = marksData[st.id]?.[sub.name] ?? "";
                    const num = val !== "" ? Number(val) : null;
                    const invalid = num !== null && (num < 0 || num > sub.maxMarks);
                    return (
                      <td key={sub.name} style={t.td}>
                        <input type="number" min={0} max={sub.maxMarks}
                          style={{ ...t.markInput, borderColor: invalid ? "#ef4444" : num !== null ? gst.color : "#e5e7eb" }}
                          value={val} onChange={e => setMark(st.id, sub.name, e.target.value)}/>
                      </td>
                    );
                  })}
                  <td style={{ ...t.td, fontWeight:700 }}>{total}/{maxT}</td>
                  <td style={{ ...t.td, fontWeight:700, color:gst.color }}>{pct}%</td>
                  <td style={t.td}>
                    <span style={{ background:gst.bg, color:gst.color, border:`1px solid ${gst.border}`, padding:"3px 10px", borderRadius:20, fontWeight:700, fontSize:13 }}>{grade}</span>
                  </td>
                  <td style={t.td}>
                    <input style={{ ...t.remarkInput }} placeholder="Remark…"
                      value={remarkData[st.id]||""} onChange={e => setRemark(st.id, e.target.value)}/>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {error && <div style={t.errBox}>⚠️ {error}</div>}
      <div style={t.stepFooter}>
        <button style={t.backBtn} onClick={() => setStep(1)}>← Back</button>
        <button style={t.nextBtn} onClick={() => setStep(3)}>Preview Result →</button>
      </div>
    </div>
  );

  // ── Step 3: Preview ──────────────────────────────────────────────────────
  if (step === 3) return (
    <div>
      <div style={t.card}>
        <div style={{ textAlign:"center", marginBottom:20 }}>
          <div style={{ fontSize:11,fontWeight:700,letterSpacing:2,color:"#888",textTransform:"uppercase",marginBottom:6 }}>Result Preview</div>
          <div style={{ fontSize:22,fontWeight:800,color:"#0a0a1a",fontFamily:"'Space Grotesk',sans-serif" }}>Class {cls} — {examType}</div>
          <div style={{ color:"#888",fontSize:13,marginTop:4 }}>{academicYear} · {examDate} · {classStudents.length} students</div>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))", gap:14 }}>
          {classStudents.map(st => {
            const pct   = calcPct(st.id);
            const grade = getGrade(pct);
            const gst   = gs(grade);
            const total = subjects.reduce((s,sub) => s + (Number(marksData[st.id]?.[sub.name])||0), 0);
            const maxT  = subjects.reduce((s,sub) => s + sub.maxMarks, 0);
            return (
              <div key={st.id} style={{ borderRadius:14, border:`2px solid ${gst.border}`, background:gst.bg, padding:"16px 18px" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
                  <div>
                    <div style={{ fontWeight:700,fontSize:14,color:"#0a0a1a" }}>{st.name}</div>
                    <div style={{ fontSize:12,color:"#888" }}>Roll {st.rollNo}</div>
                  </div>
                  <div style={{ textAlign:"center" }}>
                    <div style={{ fontSize:28,fontWeight:800,color:gst.color,fontFamily:"'Space Grotesk',sans-serif" }}>{grade}</div>
                    <div style={{ fontSize:12,color:gst.color,fontWeight:600 }}>{pct}%</div>
                  </div>
                </div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                  {subjects.map(sub => (
                    <div key={sub.name} style={{ background:"rgba(255,255,255,0.7)", borderRadius:7, padding:"4px 10px", fontSize:12 }}>
                      <span style={{ color:"#888" }}>{sub.name.slice(0,3)}: </span>
                      <span style={{ fontWeight:700, color:gst.color }}>{marksData[st.id]?.[sub.name]||0}</span>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop:10, fontSize:12, color:"#666", display:"flex", justifyContent:"space-between" }}>
                  <span>Total: <strong>{total}/{maxT}</strong></span>
                  <span style={{ fontWeight:700, color:pct>=35?"#16a34a":"#dc2626" }}>{pct>=35?"✅ Pass":"❌ Fail"}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop:20, padding:"14px 18px", background:"#f8fafc", borderRadius:10, border:"1px solid #e2e8f0", display:"flex", alignItems:"center", gap:10 }}>
          <input type="checkbox" id="pub2" checked={publishNow} onChange={e=>setPublishNow(e.target.checked)} style={{ width:16,height:16 }}/>
          <label htmlFor="pub2" style={{ fontSize:14,color:"#555",cursor:"pointer" }}>
            <strong>Publish results now</strong> — students will be able to see their result card
          </label>
        </div>
      </div>

      {error && <div style={t.errBox}>⚠️ {error}</div>}
      <div style={t.stepFooter}>
        <button style={t.backBtn} onClick={() => setStep(2)}>← Edit Marks</button>
        <button style={{ ...t.nextBtn, opacity: saving ? 0.7 : 1 }} onClick={handleSave} disabled={saving}>
          {saving ? "Saving to MongoDB…" : "💾 Save Results"}
        </button>
      </div>
    </div>
  );

  // ── Step 4: Done ─────────────────────────────────────────────────────────
  return (
    <div style={{ ...t.card, textAlign:"center", padding:"48px 32px" }}>
      <div style={{ fontSize:60, marginBottom:16 }}>🎉</div>
      <div style={{ fontSize:24, fontWeight:800, color:"#0a0a1a", fontFamily:"'Space Grotesk',sans-serif", marginBottom:8 }}>Results Saved!</div>
      <div style={{ color:"#888", fontSize:15, marginBottom:24 }}>
        {result?.saved?.length || 0} student results saved to MongoDB
        {publishNow ? " and published for students to view." : ". Publish them when ready."}
      </div>
      <div style={{ display:"flex", gap:12, justifyContent:"center" }}>
        <button style={t.backBtn} onClick={() => { setStep(1); setCls(""); setResult(null); }}>Create Another</button>
        {!publishNow && (
          <button style={t.nextBtn} onClick={async () => {
            await api.patch("/api/results/publish", { class: cls, examType, academicYear, isPublished: true });
            alert("Results published! Students can now view them.");
          }}>📢 Publish Now</button>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TEACHER — View All Results
// ─────────────────────────────────────────────────────────────────────────────
function ViewResults() {
  const [results, setResults]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filterClass, setFilterClass]   = useState("");
  const [filterExam,  setFilterExam]    = useState("");
  const [expanded, setExpanded]   = useState(null);
  const [allStudents, setAllStudents]   = useState([]);

  const allClasses = [...new Set(allStudents.map(s => s.class))].sort();

  useEffect(() => {
    api.get("/api/students").then(r => setAllStudents(r.data)).catch(console.error);
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    const params = {};
    if (filterClass) params.class    = filterClass;
    if (filterExam)  params.examType = filterExam;
    api.get("/api/results", { params })
      .then(r => setResults(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [filterClass, filterExam]);

  useEffect(() => { load(); }, [load]);

  // Group results by class+examType
  const groups = results.reduce((acc, r) => {
    const key = `${r.studentClass}__${r.examType}__${r.academicYear}`;
    if (!acc[key]) acc[key] = { class:r.studentClass, examType:r.examType, academicYear:r.academicYear, examDate:r.examDate, results:[], isPublished:r.isPublished };
    acc[key].results.push(r);
    return acc;
  }, {});

  const handlePublishToggle = async (cls, examType, academicYear, current) => {
    await api.patch("/api/results/publish", { class:cls, examType, academicYear, isPublished: !current });
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this result?")) return;
    await api.delete(`/api/results/${id}`);
    load();
  };

  return (
    <div>
      <div style={{ display:"flex", gap:14, marginBottom:20 }}>
        <select style={t.input} value={filterClass} onChange={e=>setFilterClass(e.target.value)}>
          <option value="">All Classes</option>
          {allClasses.map(c => <option key={c}>{c}</option>)}
        </select>
        <select style={t.input} value={filterExam} onChange={e=>setFilterExam(e.target.value)}>
          <option value="">All Exam Types</option>
          {EXAM_TYPES.map(e => <option key={e}>{e}</option>)}
        </select>
        <button style={t.backBtn} onClick={load}>🔄 Refresh</button>
      </div>

      {loading ? <div style={t.empty}>Loading…</div> :
       Object.keys(groups).length === 0 ? <div style={t.empty}>No results found. Create results using the "Create Result" tab.</div> :
       Object.entries(groups).map(([key, g]) => {
         const isExp = expanded === key;
         const passCount = g.results.filter(r => r.result === "Pass").length;
         const avgPct    = Math.round(g.results.reduce((s,r) => s+r.percentage, 0) / g.results.length);
         return (
           <div key={key} style={{ ...t.card, marginBottom:14 }}>
             <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:12 }}>
               <div>
                 <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:6 }}>
                   <span style={{ ...t.badge, background:"#eef2ff", color:"#4338ca", fontSize:14 }}>Class {g.class}</span>
                   <span style={{ ...t.badge, background:"#f5f3ff", color:"#7c3aed" }}>{g.examType}</span>
                   <span style={{ ...t.badge, background:g.isPublished?"#dcfce7":"#fef3c7", color:g.isPublished?"#16a34a":"#d97706" }}>
                     {g.isPublished ? "✅ Published" : "⏳ Draft"}
                   </span>
                 </div>
                 <div style={{ fontSize:12, color:"#888" }}>{g.academicYear} · {g.examDate} · {g.results.length} students</div>
               </div>
               <div style={{ display:"flex", gap:10, alignItems:"center" }}>
                 <div style={{ display:"flex", gap:10 }}>
                   {[{l:"Pass",v:passCount,c:"#16a34a",bg:"#f0fdf4"},{l:"Fail",v:g.results.length-passCount,c:"#dc2626",bg:"#fef2f2"},{l:"Avg",v:`${avgPct}%`,c:"#2563eb",bg:"#eff6ff"}].map(x=>(
                     <div key={x.l} style={{ background:x.bg, padding:"6px 12px", borderRadius:8, textAlign:"center" }}>
                       <div style={{ fontWeight:800, color:x.c, fontSize:14 }}>{x.v}</div>
                       <div style={{ fontSize:10, color:"#888" }}>{x.l}</div>
                     </div>
                   ))}
                 </div>
                 <button style={{ ...t.badge, cursor:"pointer", background:g.isPublished?"#fef2f2":"#f0fdf4", color:g.isPublished?"#dc2626":"#16a34a" }}
                   onClick={() => handlePublishToggle(g.class, g.examType, g.academicYear, g.isPublished)}>
                   {g.isPublished ? "Unpublish" : "Publish"}
                 </button>
                 <button style={t.expandBtn} onClick={() => setExpanded(isExp ? null : key)}>
                   {isExp ? "▲ Hide" : "▼ Show"}
                 </button>
               </div>
             </div>

             {isExp && (
               <div style={{ marginTop:16, overflowX:"auto" }}>
                 <table style={t.table}>
                   <thead>
                     <tr>
                       <th style={t.th}>Rank</th>
                       <th style={t.th}>Student</th>
                       {(g.results[0]?.subjects||[]).map(s=><th key={s.subject} style={t.th}>{s.subject}<br/><span style={{fontSize:10,color:"#aaa",fontWeight:400}}>/{s.maxMarks}</span></th>)}
                       <th style={t.th}>Total</th>
                       <th style={t.th}>%</th>
                       <th style={t.th}>Grade</th>
                       <th style={t.th}>Result</th>
                       <th style={t.th}>Action</th>
                     </tr>
                   </thead>
                   <tbody>
                     {[...g.results].sort((a,b)=>(a.rank||99)-(b.rank||99)).map((r,i)=>{
                       const gst = gs(r.overallGrade);
                       return (
                         <tr key={r._id} style={{ background:i===0?"#fffbeb":i%2===0?"#fff":"#fafafa" }}>
                           <td style={t.td}>{i===0?"🏆":r.rank||i+1}</td>
                           <td style={t.td}><div style={{fontWeight:600,fontSize:13}}>{r.studentName}</div><div style={{fontSize:11,color:"#aaa"}}>Roll {r.rollNo}</div></td>
                           {(r.subjects||[]).map(s=><td key={s.subject} style={{...t.td,fontWeight:600,color:gs(s.grade).color}}>{s.marks}</td>)}
                           <td style={{...t.td,fontWeight:700}}>{r.totalMarks}/{r.maxTotalMarks}</td>
                           <td style={{...t.td,fontWeight:700,color:gst.color}}>{r.percentage}%</td>
                           <td style={t.td}><span style={{background:gst.bg,color:gst.color,border:`1px solid ${gst.border}`,padding:"2px 9px",borderRadius:20,fontWeight:700,fontSize:12}}>{r.overallGrade}</span></td>
                           <td style={t.td}><span style={{color:r.result==="Pass"?"#16a34a":"#dc2626",fontWeight:700,fontSize:12}}>{r.result==="Pass"?"✅ Pass":"❌ Fail"}</span></td>
                           <td style={t.td}><button style={{background:"#fef2f2",color:"#dc2626",border:"none",padding:"4px 8px",borderRadius:6,cursor:"pointer",fontSize:12}} onClick={()=>handleDelete(r._id)}>🗑️</button></td>
                         </tr>
                       );
                     })}
                   </tbody>
                 </table>
               </div>
             )}
           </div>
         );
       })
      }
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STUDENT / PARENT — View Result Card
// ─────────────────────────────────────────────────────────────────────────────
function StudentResultView({ targetStudentId, studentName }) {
  const [results,  setResults]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!targetStudentId) return;
    api.get(`/api/results/student/${targetStudentId}`)
      .then(r => { setResults(r.data); if (r.data.length > 0) setSelected(r.data[0]._id); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [targetStudentId]);

  if (loading) return <div style={t.empty}>Loading results…</div>;
  if (results.length === 0) return (
    <div style={{ ...t.card, textAlign:"center", padding:"60px 40px" }}>
      <div style={{ fontSize:48, marginBottom:14 }}>📋</div>
      <div style={{ fontSize:16, fontWeight:600, color:"#555" }}>No results published yet</div>
      <div style={{ fontSize:13, color:"#aaa", marginTop:8 }}>Your teacher will publish results after the exam</div>
    </div>
  );

  const result = results.find(r => r._id === selected) || results[0];
  const gst    = gs(result.overallGrade);

  return (
    <div>
      {/* Exam selector */}
      {results.length > 1 && (
        <div style={{ display:"flex", gap:10, marginBottom:20, flexWrap:"wrap" }}>
          {results.map(r => (
            <button key={r._id} onClick={() => setSelected(r._id)}
              style={{ padding:"8px 18px", borderRadius:20, border:"1.5px solid", cursor:"pointer", fontSize:13, fontWeight:600,
                background: selected===r._id ? "#4338ca" : "#fff",
                color:      selected===r._id ? "#fff" : "#555",
                borderColor:selected===r._id ? "#4338ca" : "#e2e8f0" }}>
              {r.examType} — {r.academicYear}
            </button>
          ))}
        </div>
      )}

      {/* Result Card */}
      <div style={{ background:"#fff", borderRadius:20, overflow:"hidden", boxShadow:"0 4px 24px rgba(0,0,0,0.1)" }}>
        {/* Header */}
        <div style={{ background:`linear-gradient(135deg,${gst.color}22,${gst.color}08)`, borderBottom:`3px solid ${gst.color}`, padding:"28px 32px" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:16 }}>
            <div>
              <div style={{ fontSize:11, fontWeight:700, letterSpacing:2, color:gst.color, textTransform:"uppercase", marginBottom:8 }}>Result Card</div>
              <div style={{ fontSize:24, fontWeight:800, color:"#0a0a1a", fontFamily:"'Space Grotesk',sans-serif", marginBottom:4 }}>{result.studentName}</div>
              <div style={{ color:"#888", fontSize:14 }}>Class {result.studentClass} &nbsp;·&nbsp; Roll No. {result.rollNo} &nbsp;·&nbsp; {result.examType} &nbsp;·&nbsp; {result.academicYear}</div>
              {result.examDate && <div style={{ color:"#aaa", fontSize:12, marginTop:4 }}>📅 Exam Date: {result.examDate}</div>}
            </div>
            <div style={{ display:"flex", gap:16, alignItems:"center" }}>
              <div style={{ textAlign:"center", background:"rgba(255,255,255,0.8)", borderRadius:16, padding:"20px 28px", border:`2px solid ${gst.border}` }}>
                <div style={{ fontSize:48, fontWeight:900, color:gst.color, fontFamily:"'Space Grotesk',sans-serif", lineHeight:1 }}>{result.overallGrade}</div>
                <div style={{ fontSize:20, fontWeight:700, color:"#555", marginTop:4 }}>{result.percentage}%</div>
                <div style={{ fontSize:11, color:"#aaa", marginTop:2 }}>Overall Grade</div>
              </div>
              <div style={{ textAlign:"center", background: result.result==="Pass"?"#f0fdf4":"#fef2f2", borderRadius:16, padding:"20px 24px", border:`2px solid ${result.result==="Pass"?"#86efac":"#fca5a5"}` }}>
                <div style={{ fontSize:32 }}>{result.result==="Pass"?"✅":"❌"}</div>
                <div style={{ fontSize:16, fontWeight:800, color:result.result==="Pass"?"#16a34a":"#dc2626", marginTop:6 }}>{result.result}</div>
                {result.rank && <div style={{ fontSize:11, color:"#aaa", marginTop:2 }}>Rank: #{result.rank}</div>}
              </div>
            </div>
          </div>
        </div>

        {/* Subject breakdown */}
        <div style={{ padding:"24px 32px" }}>
          <div style={{ fontSize:12, fontWeight:700, color:"#888", letterSpacing:1.5, textTransform:"uppercase", marginBottom:16 }}>Subject-wise Marks</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:12, marginBottom:20 }}>
            {(result.subjects||[]).map(s => {
              const spct  = Math.round((s.marks / s.maxMarks) * 100);
              const sgst  = gs(s.grade);
              return (
                <div key={s.subject} style={{ borderRadius:12, border:`1.5px solid ${sgst.border}`, background:sgst.bg, padding:"14px 16px" }}>
                  <div style={{ fontSize:12, color:"#888", marginBottom:8, fontWeight:600 }}>{s.subject}</div>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                    <div style={{ fontSize:26, fontWeight:800, color:sgst.color, fontFamily:"'Space Grotesk',sans-serif" }}>{s.marks}</div>
                    <span style={{ background:"white", color:sgst.color, border:`1px solid ${sgst.border}`, padding:"4px 12px", borderRadius:20, fontWeight:800, fontSize:14 }}>{s.grade}</span>
                  </div>
                  <div style={{ fontSize:11, color:"#888", marginBottom:6 }}>Out of {s.maxMarks} &nbsp;·&nbsp; <span style={{ color:sgst.color, fontWeight:700 }}>{spct}%</span></div>
                  <div style={{ height:5, background:"#f0f0f0", borderRadius:3 }}>
                    <div style={{ height:5, background:sgst.color, borderRadius:3, width:`${Math.min(spct,100)}%`, transition:"width 1s" }}/>
                  </div>
                  {s.remarks && <div style={{ fontSize:11, color:"#888", fontStyle:"italic", marginTop:8 }}>"{s.remarks}"</div>}
                </div>
              );
            })}
          </div>

          {/* Totals row */}
          <div style={{ background:"#f8fafc", borderRadius:12, padding:"16px 20px", display:"flex", justifyContent:"space-around", flexWrap:"wrap", gap:12, marginBottom:20 }}>
            {[
              { l:"Total Marks", v:`${result.totalMarks}/${result.maxTotalMarks}`, c:"#0a0a1a" },
              { l:"Percentage",  v:`${result.percentage}%`,  c:gst.color },
              { l:"Grade",       v:result.overallGrade,      c:gst.color },
              { l:"Result",      v:result.result,            c:result.result==="Pass"?"#16a34a":"#dc2626" },
              ...(result.rank ? [{ l:"Class Rank", v:`#${result.rank}`, c:"#7c3aed" }] : []),
            ].map(x => (
              <div key={x.l} style={{ textAlign:"center" }}>
                <div style={{ fontSize:22, fontWeight:800, color:x.c, fontFamily:"'Space Grotesk',sans-serif" }}>{x.v}</div>
                <div style={{ fontSize:12, color:"#aaa", marginTop:4 }}>{x.l}</div>
              </div>
            ))}
          </div>

          {/* Teacher remarks */}
          {result.teacherRemarks && (
            <div style={{ background:"#fffbeb", border:"1px solid #fcd34d", borderRadius:10, padding:"14px 18px" }}>
              <div style={{ fontSize:12, fontWeight:700, color:"#d97706", marginBottom:6 }}>📝 Teacher's Remarks</div>
              <div style={{ fontSize:14, color:"#555", lineHeight:1.6 }}>{result.teacherRemarks}</div>
              {result.teacherName && <div style={{ fontSize:12, color:"#aaa", marginTop:8 }}>— {result.teacherName}</div>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PARENT — Children selector + result view
// ─────────────────────────────────────────────────────────────────────────────
function ParentResultView() {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [selChild, setSelChild] = useState(null);

  useEffect(() => {
    api.get("/api/students").then(r => {
      setChildren(r.data);
      if (r.data.length > 0) setSelChild(r.data[0]);
    }).catch(console.error);
  }, []);

  return (
    <div>
      {children.length > 1 && (
        <div style={{ display:"flex", gap:10, marginBottom:20 }}>
          {children.map(c => (
            <button key={c.id} onClick={() => setSelChild(c)}
              style={{ padding:"10px 20px", borderRadius:20, border:"1.5px solid", cursor:"pointer", fontSize:13, fontWeight:600,
                background: selChild?.id===c.id ? "#7c3aed" : "#fff",
                color:      selChild?.id===c.id ? "#fff" : "#555",
                borderColor:selChild?.id===c.id ? "#7c3aed" : "#e2e8f0" }}>
              {c.name} ({c.class})
            </button>
          ))}
        </div>
      )}
      {selChild && <StudentResultView targetStudentId={selChild.id} studentName={selChild.name} />}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN EXPORT
// ─────────────────────────────────────────────────────────────────────────────
export default function Results() {
  const { isAdmin, isTeacher, isStudent, isParent, user } = useAuth();
  const [activeTab, setActiveTab] = useState(isTeacher||isAdmin ? "create" : "view");

  const tabs = [
    ...(isTeacher||isAdmin ? [{ id:"create", label:"✏️ Create Result" }, { id:"manage", label:"📋 Manage Results" }] : []),
    ...(isStudent||isParent ? [{ id:"view",   label:"📊 My Result Card" }] : []),
  ];

  return (
    <div style={{ fontFamily:"'DM Sans','Segoe UI',sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');`}</style>

      <div style={{ marginBottom:24 }}>
        <h1 style={{ fontSize:28, fontWeight:800, color:"#0a0a1a", fontFamily:"'Space Grotesk',sans-serif", margin:"0 0 6px" }}>
          {isTeacher||isAdmin ? "Result Management" : "My Results"}
        </h1>
        <p style={{ color:"#888", fontSize:14, margin:0 }}>
          {isTeacher||isAdmin ? "Create, manage and publish student result cards · Saved to MongoDB" : "View your published result cards"}
        </p>
      </div>

      <div style={{ display:"flex", gap:8, marginBottom:24 }}>
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{ padding:"10px 22px", borderRadius:10, border:"1.5px solid", cursor:"pointer", fontSize:14, fontWeight:600, transition:"all 0.2s",
              background: activeTab===tab.id ? "#0a0a1a" : "#fff",
              color:      activeTab===tab.id ? "#fff" : "#555",
              borderColor:activeTab===tab.id ? "#0a0a1a" : "#e2e8f0" }}>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "create" && (isTeacher||isAdmin) && <CreateResult user={user} />}
      {activeTab === "manage" && (isTeacher||isAdmin) && <ViewResults />}
      {activeTab === "view"   && isStudent && <StudentResultView targetStudentId={user?.linkedId} studentName={user?.name} />}
      {activeTab === "view"   && isParent  && <ParentResultView />}
    </div>
  );
}

// ── Shared styles ─────────────────────────────────────────────────────────────
const t = {
  card:       { background:"#fff", borderRadius:16, padding:"22px 24px", boxShadow:"0 2px 14px rgba(0,0,0,0.06)", marginBottom:16 },
  cardTitle:  { fontSize:12, fontWeight:700, color:"#888", letterSpacing:1.5, textTransform:"uppercase", marginBottom:14 },
  lbl:        { display:"block", fontSize:12, fontWeight:600, color:"#555", marginBottom:6 },
  input:      { width:"100%", padding:"10px 13px", borderRadius:8, border:"1.5px solid #e2e8f0", fontSize:14, outline:"none", boxSizing:"border-box", fontFamily:"'DM Sans',sans-serif" },
  badge:      { padding:"5px 12px", borderRadius:20, fontSize:12, fontWeight:600 },
  removeBtn:  { background:"#fef2f2", color:"#dc2626", border:"none", width:36, height:36, borderRadius:8, cursor:"pointer", fontSize:16, fontWeight:700, flexShrink:0 },
  addSubBtn:  { background:"#eef2ff", color:"#4338ca", border:"1px solid #c7d2fe", padding:"8px 18px", borderRadius:8, cursor:"pointer", fontSize:13, fontWeight:600 },
  table:      { width:"100%", borderCollapse:"collapse", minWidth:700 },
  th:         { padding:"11px 12px", textAlign:"left", fontSize:11, fontWeight:700, color:"#888", textTransform:"uppercase", letterSpacing:0.5, borderBottom:"2px solid #f1f5f9", whiteSpace:"nowrap" },
  td:         { padding:"10px 12px", fontSize:13, color:"#333", verticalAlign:"middle", borderBottom:"1px solid #f8f9fa" },
  rowNum:     { width:22, height:22, borderRadius:"50%", background:"#f1f5f9", color:"#888", display:"inline-flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:700 },
  rollChip:   { background:"#f1f5f9", color:"#555", padding:"2px 8px", borderRadius:6, fontSize:12, fontWeight:600 },
  markInput:  { width:70, padding:"7px 8px", borderRadius:7, border:"2px solid", fontSize:14, fontWeight:700, outline:"none", textAlign:"center", boxSizing:"border-box" },
  remarkInput:{ padding:"7px 10px", borderRadius:7, border:"1.5px solid #e2e8f0", fontSize:12, outline:"none", width:130 },
  errBox:     { background:"#fef2f2", border:"1px solid #fca5a5", color:"#dc2626", padding:"12px 16px", borderRadius:9, marginTop:12, fontSize:14 },
  empty:      { background:"#fff", borderRadius:12, padding:"60px 40px", textAlign:"center", color:"#aaa", boxShadow:"0 2px 14px rgba(0,0,0,0.05)" },
  stepFooter: { display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:20, paddingTop:16, borderTop:"1px solid #f1f5f9" },
  backBtn:    { padding:"10px 22px", background:"#f1f5f9", border:"none", borderRadius:9, fontSize:14, fontWeight:600, cursor:"pointer", color:"#555" },
  nextBtn:    { padding:"11px 26px", background:"linear-gradient(135deg,#1e1b4b,#4338ca)", color:"#fff", border:"none", borderRadius:9, fontSize:14, fontWeight:700, cursor:"pointer" },
  expandBtn:  { padding:"7px 14px", background:"#f1f5f9", color:"#555", border:"none", borderRadius:7, fontSize:13, fontWeight:600, cursor:"pointer" },
};
