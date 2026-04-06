import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api";

const EXAM_TYPES = ["Unit Test", "Mid Term", "Final Exam", "Assignment", "Practical", "Project"];

const GRADE_STYLE = {
  "A+": { bg:"#d5f5e3", color:"#1e8449", border:"#a9dfbf" },
  "A":  { bg:"#eafaf1", color:"#27ae60", border:"#a9dfbf" },
  "B":  { bg:"#eaf4fb", color:"#1a5276", border:"#aed6f1" },
  "C":  { bg:"#fef9e7", color:"#b7770d", border:"#f9e79f" },
  "D":  { bg:"#fef5e7", color:"#ca6f1e", border:"#fad7a0" },
  "F":  { bg:"#fdecea", color:"#c0392b", border:"#f5c6cb" },
};

const calcGrade = (marks, max) => {
  const pct = (marks / max) * 100;
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B";
  if (pct >= 60) return "C";
  if (pct >= 50) return "D";
  return "F";
};

export default function Marks() {
  const { user, isAdmin, isTeacher, isStudent, isParent } = useAuth();

  const [activeTab,   setActiveTab]   = useState("entry");
  const [allStudents, setAllStudents] = useState([]);
  const [allTeachers, setAllTeachers] = useState([]);

  // Entry form state
  const [selClass,    setSelClass]    = useState("");
  const [selSubject,  setSelSubject]  = useState("");
  const [examType,    setExamType]    = useState("Unit Test");
  const [examDate,    setExamDate]    = useState(new Date().toISOString().split("T")[0]);
  const [maxMarks,    setMaxMarks]    = useState(100);
  const [students,    setStudents]    = useState([]);
  const [marks,       setMarks]       = useState({});  // { studentId: number }
  const [remarks,     setRemarks]     = useState({});
  const [saving,      setSaving]      = useState(false);
  const [saved,       setSaved]       = useState(false);
  const [error,       setError]       = useState("");

  // History state
  const [history,     setHistory]     = useState([]);
  const [histClass,   setHistClass]   = useState("");
  const [histSubject, setHistSubject] = useState("");
  const [histExam,    setHistExam]    = useState("");
  const [expanded,    setExpanded]    = useState(null);

  // Student/parent view
  const [studentMarks, setStudentMarks] = useState([]);
  const [selStudent,   setSelStudent]   = useState("");

  // Load students and teachers
  useEffect(() => {
    api.get("/api/students").then(r => setAllStudents(r.data)).catch(console.error);
    if (isAdmin) api.get("/api/teachers").then(r => setAllTeachers(r.data)).catch(console.error);
  }, [isAdmin]);

  // When class changes → load students for that class + pre-fill subject
  useEffect(() => {
    if (!selClass) { setStudents([]); setMarks({}); setRemarks({}); return; }
    const filtered = allStudents.filter(s => s.class === selClass);
    setStudents(filtered);
    const m = {}, r = {};
    filtered.forEach(s => { m[s.id] = ""; r[s.id] = ""; });
    setMarks(m); setRemarks(r);

    // Auto-fill subject from teacher profile
    if (isTeacher && user?.linkedId) {
      const teacher = allTeachers.length
        ? allTeachers.find(t => t.id === user.linkedId)
        : null;
      if (teacher?.subject && !selSubject) setSelSubject(teacher.subject);
    }
  }, [selClass, allStudents]);

  // Load history
  const loadHistory = useCallback(() => {
    const params = {};
    if (histClass)   params.class   = histClass;
    if (histSubject) params.subject = histSubject;
    if (histExam)    params.examType = histExam;
    api.get("/api/marks/history", { params })
      .then(r => setHistory(r.data))
      .catch(console.error);
  }, [histClass, histSubject, histExam]);

  useEffect(() => { if (activeTab === "history") loadHistory(); }, [activeTab, loadHistory]);

  // Load student marks for student/parent view
  useEffect(() => {
    if (!isStudent && !isParent) return;
    const sid = isStudent ? user?.linkedId : selStudent;
    if (!sid) return;
    api.get(`/api/marks/student/${sid}`)
      .then(r => setStudentMarks(r.data))
      .catch(console.error);
  }, [isStudent, isParent, user, selStudent]);

  const allClasses = [...new Set(allStudents.map(s => s.class))].sort();

  const setMark   = (sid, val) => setMarks(m  => ({ ...m, [sid]: val  }));
  const setRemark = (sid, val) => setRemarks(r => ({ ...r, [sid]: val }));

  const filledCount = students.filter(s => marks[s.id] !== "" && marks[s.id] !== undefined).length;
  const avg = students.length && filledCount
    ? Math.round(students.filter(s => marks[s.id] !== "").reduce((a,s) => a + Number(marks[s.id]), 0) / filledCount)
    : 0;
  const highest = filledCount ? Math.max(...students.filter(s => marks[s.id] !== "").map(s => Number(marks[s.id]))) : 0;
  const lowest  = filledCount ? Math.min(...students.filter(s => marks[s.id] !== "").map(s => Number(marks[s.id]))) : 0;

  const handleSave = async () => {
    if (!selClass)   { setError("Please select a class");   return; }
    if (!selSubject) { setError("Please enter subject");     return; }
    if (filledCount === 0) { setError("Enter marks for at least one student"); return; }

    const entries = students
      .filter(s => marks[s.id] !== "" && marks[s.id] !== undefined)
      .map(s => ({
        studentId: s.id, studentName: s.name, rollNo: s.rollNo,
        marks: Number(marks[s.id]),
        grade: calcGrade(Number(marks[s.id]), maxMarks),
        remarks: remarks[s.id] || "",
      }));

    setSaving(true); setError(""); setSaved(false);
    try {
      await api.post("/api/marks", { class: selClass, subject: selSubject, examType, examDate, maxMarks, entries });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to save marks");
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this marks record?")) return;
    try {
      await api.delete(`/api/marks/${id}`);
      loadHistory();
    } catch (err) { alert("Delete failed"); }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div>
      <div style={s.header}>
        <div>
          <h1 style={s.pageTitle}>Subject Marks</h1>
          <p style={s.sub}>
            {isTeacher ? "Enter and manage marks for your students" :
             isAdmin   ? "View and manage all marks records" :
             "Your academic marks and grades"}
          </p>
        </div>

      </div>

      {/* Tabs */}
      <div style={s.tabs}>
        {(isTeacher || isAdmin) && (
          <button style={{ ...s.tab, ...(activeTab==="entry" ? s.tabActive : {}) }} onClick={() => setActiveTab("entry")}>
            ✏️ Enter Marks
          </button>
        )}
        {(isTeacher || isAdmin) && (
          <button style={{ ...s.tab, ...(activeTab==="history" ? s.tabActive : {}) }} onClick={() => setActiveTab("history")}>
            📋 History
          </button>
        )}
        {(isStudent || isParent) && (
          <button style={{ ...s.tab, ...(activeTab==="view" ? s.tabActive : {}) }} onClick={() => setActiveTab("view")}>
            📊 My Marks
          </button>
        )}
      </div>

      {/* ── ENTRY TAB ──────────────────────────────────────────────────────── */}
      {activeTab === "entry" && (isTeacher || isAdmin) && (
        <div>
          {/* Controls */}
          <div style={s.controlsCard}>
            <div style={s.ctrlGrid}>
              <div style={s.ctrlGroup}>
                <label style={s.ctrlLabel}>🏫 Class <span style={{color:"#e74c3c"}}>*</span></label>
                <select style={s.ctrlInput} value={selClass} onChange={e => setSelClass(e.target.value)}>
                  <option value="">— Select Class —</option>
                  {allClasses.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div style={s.ctrlGroup}>
                <label style={s.ctrlLabel}>📚 Subject <span style={{color:"#e74c3c"}}>*</span></label>
                <input style={s.ctrlInput} type="text" placeholder="e.g. Mathematics"
                  value={selSubject} onChange={e => setSelSubject(e.target.value)} />
              </div>
              <div style={s.ctrlGroup}>
                <label style={s.ctrlLabel}>📝 Exam Type</label>
                <select style={s.ctrlInput} value={examType} onChange={e => setExamType(e.target.value)}>
                  {EXAM_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div style={s.ctrlGroup}>
                <label style={s.ctrlLabel}>📅 Exam Date</label>
                <input style={s.ctrlInput} type="date" value={examDate} onChange={e => setExamDate(e.target.value)} />
              </div>
              <div style={s.ctrlGroup}>
                <label style={s.ctrlLabel}>🎯 Max Marks</label>
                <input style={s.ctrlInput} type="number" min={1} max={1000} value={maxMarks}
                  onChange={e => setMaxMarks(Number(e.target.value))} />
              </div>
            </div>
          </div>

          {selClass && students.length > 0 && (
            <>
              {/* Live summary */}
              <div style={s.summaryBar}>
                {[
                  { label:"Students", value:students.length,             icon:"👥", color:"#2e86c1", bg:"#eaf4fb" },
                  { label:"Filled",   value:`${filledCount}/${students.length}`, icon:"✏️", color:"#8e44ad", bg:"#f5eef8" },
                  { label:"Average",  value:filledCount ? `${avg}/${maxMarks}` : "—", icon:"📊", color:"#27ae60", bg:"#eafaf1" },
                  { label:"Highest",  value:filledCount ? `${highest}/${maxMarks}` : "—", icon:"🏆", color:"#e67e22", bg:"#fef5e7" },
                  { label:"Lowest",   value:filledCount ? `${lowest}/${maxMarks}` : "—",  icon:"📉", color:"#e74c3c", bg:"#fdecea" },
                ].map(c => (
                  <div key={c.label} style={{ ...s.statChip, background:c.bg }}>
                    <span>{c.icon}</span>
                    <div style={{ fontWeight:800, fontSize:17, color:c.color }}>{c.value}</div>
                    <div style={{ fontSize:11, color:"#888" }}>{c.label}</div>
                  </div>
                ))}
              </div>

              {/* Grade legend */}
              <div style={s.gradeLegend}>
                <span style={s.legendLabel}>Grade Scale:</span>
                {Object.entries(GRADE_STYLE).map(([g, st]) => (
                  <span key={g} style={{ ...s.legendChip, background:st.bg, color:st.color, border:`1px solid ${st.border}` }}>
                    {g}
                  </span>
                ))}
                <span style={{ fontSize:12, color:"#aaa", marginLeft:4 }}>based on {maxMarks} marks</span>
              </div>

              {/* Student marks table */}
              <div style={s.tableWrap}>
                <table style={s.table}>
                  <thead>
                    <tr>
                      <th style={s.th}>#</th>
                      <th style={s.th}>Student</th>
                      <th style={s.th}>Roll No</th>
                      <th style={s.th}>Marks (out of {maxMarks})</th>
                      <th style={s.th}>Grade</th>
                      <th style={s.th}>Percentage</th>
                      <th style={s.th}>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((st, i) => {
                      const m    = marks[st.id];
                      const num  = m !== "" && m !== undefined ? Number(m) : null;
                      const grade = num !== null ? calcGrade(num, maxMarks) : null;
                      const gs   = grade ? GRADE_STYLE[grade] : null;
                      const pct  = num !== null ? Math.round((num / maxMarks) * 100) : null;
                      const isInvalid = num !== null && (num < 0 || num > maxMarks);

                      return (
                        <tr key={st.id} style={{ ...s.tr, background: num !== null ? gs?.bg + "44" : "#fff" }}>
                          <td style={s.td}><span style={s.rowNum}>{i+1}</span></td>
                          <td style={s.td}>
                            <div style={s.nameCell}>
                              <div style={{ ...s.miniAvatar, background: grade ? gs.color : "#aaa" }}>{st.name[0]}</div>
                              <div>
                                <div style={{ fontWeight:600, fontSize:13 }}>{st.name}</div>
                                <div style={{ fontSize:11, color:"#aaa" }}>{st.class}</div>
                              </div>
                            </div>
                          </td>
                          <td style={s.td}><span style={s.rollBadge}>{st.rollNo}</span></td>
                          <td style={s.td}>
                            <input
                              style={{ ...s.markInput, borderColor: isInvalid ? "#e74c3c" : num !== null ? gs.color : "#ddd" }}
                              type="number" min={0} max={maxMarks}
                              placeholder={`0–${maxMarks}`}
                              value={m || ""}
                              onChange={e => setMark(st.id, e.target.value)}
                            />
                            {isInvalid && <div style={{ color:"#e74c3c", fontSize:11, marginTop:2 }}>Max is {maxMarks}</div>}
                          </td>
                          <td style={s.td}>
                            {grade
                              ? <span style={{ ...s.gradePill, background:gs.bg, color:gs.color, border:`1.5px solid ${gs.border}` }}>{grade}</span>
                              : <span style={s.gradeEmpty}>—</span>
                            }
                          </td>
                          <td style={s.td}>
                            {pct !== null && (
                              <div>
                                <div style={{ fontWeight:700, color: gs.color }}>{pct}%</div>
                                <div style={{ height:4, background:"#f0f0f0", borderRadius:2, marginTop:4, width:80 }}>
                                  <div style={{ height:4, background:gs.color, borderRadius:2, width:`${Math.min(pct,100)}%` }} />
                                </div>
                              </div>
                            )}
                          </td>
                          <td style={s.td}>
                            <input style={s.remarkInput} placeholder="Optional remark"
                              value={remarks[st.id] || ""}
                              onChange={e => setRemark(st.id, e.target.value)} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {error  && <div style={s.errBox}>⚠️ {error}</div>}
              {saved  && <div style={s.successBox}>✅ Marks saved successfully!</div>}

              {/* Save bar */}
              <div style={s.saveBar}>
                <div style={s.saveInfo}>
                  📚 {selSubject} &nbsp;·&nbsp; 🏫 {selClass} &nbsp;·&nbsp; 📝 {examType} &nbsp;·&nbsp; 📅 {examDate} &nbsp;·&nbsp; 🎯 Max: {maxMarks}
                </div>
                <button style={{ ...s.saveBtn, opacity: saving ? 0.7 : 1 }} onClick={handleSave} disabled={saving}>
                  {saving ? "Saving…" : "💾 Save Marks"}
                </button>
              </div>
            </>
          )}

          {selClass && students.length === 0 && (
            <div style={s.emptyBox}>No students found in class <strong>{selClass}</strong></div>
          )}
          {!selClass && (
            <div style={s.emptyBox}>
              <div style={{ fontSize:40, marginBottom:12 }}>📝</div>
              <div style={{ fontSize:16, fontWeight:600, color:"#555" }}>Select a class to start entering marks</div>
            </div>
          )}
        </div>
      )}

      {/* ── HISTORY TAB ────────────────────────────────────────────────────── */}
      {activeTab === "history" && (
        <div>
          <div style={s.histControls}>
            <div style={s.ctrlGroup}>
              <label style={s.ctrlLabel}>🏫 Class</label>
              <select style={s.ctrlInput} value={histClass} onChange={e => setHistClass(e.target.value)}>
                <option value="">All Classes</option>
                {allClasses.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div style={s.ctrlGroup}>
              <label style={s.ctrlLabel}>📚 Subject</label>
              <input style={s.ctrlInput} placeholder="All subjects" value={histSubject}
                onChange={e => setHistSubject(e.target.value)} />
            </div>
            <div style={s.ctrlGroup}>
              <label style={s.ctrlLabel}>📝 Exam Type</label>
              <select style={s.ctrlInput} value={histExam} onChange={e => setHistExam(e.target.value)}>
                <option value="">All Types</option>
                {EXAM_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <button style={s.refreshBtn} onClick={loadHistory}>🔄 Refresh</button>
          </div>

          {history.length === 0 ? (
            <div style={s.emptyBox}>No marks records found</div>
          ) : (
            <div style={s.histList}>
              {history.map(rec => (
                <div key={rec._id} style={s.histCard}>
                  {/* Card header */}
                  <div style={s.histHead}>
                    <div style={{ flex:1 }}>
                      <div style={s.histTitle}>
                        <span style={s.subjectTag}>{rec.subject}</span>
                        <span style={s.examTag}>{rec.examType}</span>
                        <span style={s.classTag}>Class {rec.class}</span>
                      </div>
                      <div style={s.histMeta}>
                        📅 {rec.examDate} &nbsp;·&nbsp; 👤 {rec.teacherName} &nbsp;·&nbsp; 🎯 Max: {rec.maxMarks} &nbsp;·&nbsp; 👥 {rec.totalStudents} students
                      </div>
                    </div>
                    <div style={s.histStats}>
                      {[
                        { l:"Avg",     v:`${rec.avgMarks}/${rec.maxMarks}`, c:"#2e86c1", bg:"#eaf4fb" },
                        { l:"Highest", v:rec.highest, c:"#27ae60", bg:"#eafaf1" },
                        { l:"Lowest",  v:rec.lowest,  c:"#e74c3c", bg:"#fdecea" },
                      ].map(x => (
                        <div key={x.l} style={{ ...s.histStat, background:x.bg, color:x.c }}><strong>{x.v}</strong> {x.l}</div>
                      ))}
                    </div>
                    <div style={s.histActions}>
                      <button style={s.expandBtn} onClick={() => setExpanded(expanded === rec._id ? null : rec._id)}>
                        {expanded === rec._id ? "▲ Hide" : "▼ Show"}
                      </button>
                      {(isAdmin || isTeacher) && (
                        <button style={s.delHistBtn} onClick={() => handleDelete(rec._id)}>🗑️</button>
                      )}
                    </div>
                  </div>

                  {/* Expanded student list */}
                  {expanded === rec._id && (
                    <div style={s.histStudents}>
                      <div style={s.histTableWrap}>
                        <table style={{ ...s.table, minWidth:600 }}>
                          <thead>
                            <tr>
                              {["Student","Roll","Marks","Grade","%","Remarks"].map(h => (
                                <th key={h} style={s.th}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {(rec.entries || []).sort((a,b) => b.marks - a.marks).map((e, i) => {
                              const gs = GRADE_STYLE[e.grade] || GRADE_STYLE["F"];
                              const pct = Math.round((e.marks / rec.maxMarks) * 100);
                              return (
                                <tr key={e.studentId} style={{ ...s.tr, background: i === 0 ? "#fffde7" : "#fff" }}>
                                  <td style={s.td}>
                                    <div style={s.nameCell}>
                                      {i === 0 && <span style={{ fontSize:14 }}>🏆</span>}
                                      <div style={{ ...s.miniAvatar, background:gs.color, width:28, height:28, fontSize:12 }}>{e.studentName?.[0]}</div>
                                      <span style={{ fontWeight:600, fontSize:13 }}>{e.studentName}</span>
                                    </div>
                                  </td>
                                  <td style={s.td}><span style={s.rollBadge}>{e.rollNo}</span></td>
                                  <td style={{ ...s.td, fontWeight:800, fontSize:15, color:gs.color }}>{e.marks}</td>
                                  <td style={s.td}><span style={{ ...s.gradePill, background:gs.bg, color:gs.color, border:`1px solid ${gs.border}` }}>{e.grade}</span></td>
                                  <td style={s.td}>
                                    <div style={{ fontWeight:600, color:gs.color }}>{pct}%</div>
                                    <div style={{ height:3, background:"#f0f0f0", borderRadius:2, marginTop:3, width:60 }}>
                                      <div style={{ height:3, background:gs.color, borderRadius:2, width:`${Math.min(pct,100)}%` }} />
                                    </div>
                                  </td>
                                  <td style={{ ...s.td, color:"#888", fontSize:12, fontStyle:"italic" }}>{e.remarks || "—"}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── STUDENT / PARENT VIEW ──────────────────────────────────────────── */}
      {activeTab === "view" && (isStudent || isParent) && (
        <div>
          {isParent && (
            <div style={{ marginBottom:18 }}>
              <label style={s.ctrlLabel}>Select Child</label>
              <select style={{ ...s.ctrlInput, maxWidth:280, marginTop:6 }} value={selStudent} onChange={e => setSelStudent(e.target.value)}>
                <option value="">— Select Child —</option>
                {allStudents.filter(st => {
                  const parent = null; // will use API
                  return true;
                }).map(st => <option key={st.id} value={st.id}>{st.name} ({st.class})</option>)}
              </select>
            </div>
          )}

          {studentMarks.length === 0 ? (
            <div style={s.emptyBox}>No marks records found yet</div>
          ) : (
            <div>
              {/* Subject summary cards */}
              <div style={s.subjectCards}>
                {Object.entries(
                  studentMarks.reduce((acc, r) => {
                    if (!acc[r.subject]) acc[r.subject] = [];
                    acc[r.subject].push(r);
                    return acc;
                  }, {})
                ).map(([subject, recs]) => {
                  const latest = recs[0];
                  const gs = latest?.entry ? GRADE_STYLE[latest.entry.grade] || GRADE_STYLE["F"] : GRADE_STYLE["F"];
                  return (
                    <div key={subject} style={{ ...s.subjectCard, borderTop:`4px solid ${gs.color}` }}>
                      <div style={{ fontWeight:700, fontSize:16, color:"#1a1a2e", marginBottom:8 }}>{subject}</div>
                      <div style={{ fontSize:28, fontWeight:800, color:gs.color }}>{latest?.entry?.marks ?? "—"}</div>
                      <div style={{ fontSize:12, color:"#aaa" }}>/ {latest?.maxMarks}</div>
                      <span style={{ ...s.gradePill, background:gs.bg, color:gs.color, border:`1px solid ${gs.border}`, marginTop:8, display:"inline-block" }}>
                        {latest?.entry?.grade ?? "—"}
                      </span>
                      <div style={{ fontSize:12, color:"#aaa", marginTop:6 }}>{latest?.examType} · {latest?.examDate}</div>
                    </div>
                  );
                })}
              </div>

              {/* Detailed list */}
              <div style={s.histList}>
                {studentMarks.map((r, i) => {
                  const gs = r.entry ? GRADE_STYLE[r.entry.grade] || GRADE_STYLE["F"] : GRADE_STYLE["F"];
                  const pct = r.entry ? Math.round((r.entry.marks / r.maxMarks) * 100) : 0;
                  return (
                    <div key={i} style={{ ...s.histCard, borderLeft:`4px solid ${gs.color}` }}>
                      <div style={s.histHead}>
                        <div>
                          <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:6 }}>
                            <span style={s.subjectTag}>{r.subject}</span>
                            <span style={s.examTag}>{r.examType}</span>
                          </div>
                          <div style={s.histMeta}>📅 {r.examDate} &nbsp;·&nbsp; 👤 {r.teacherName} &nbsp;·&nbsp; Class avg: {r.avgMarks}/{r.maxMarks} &nbsp;·&nbsp; Highest: {r.highest}</div>
                        </div>
                        <div style={{ display:"flex", alignItems:"center", gap:16 }}>
                          <div style={{ textAlign:"center" }}>
                            <div style={{ fontSize:28, fontWeight:800, color:gs.color }}>{r.entry?.marks}</div>
                            <div style={{ fontSize:12, color:"#aaa" }}>/ {r.maxMarks}</div>
                          </div>
                          <div style={{ textAlign:"center" }}>
                            <span style={{ ...s.gradePill, background:gs.bg, color:gs.color, border:`1.5px solid ${gs.border}`, fontSize:16, padding:"6px 16px" }}>
                              {r.entry?.grade}
                            </span>
                            <div style={{ fontSize:12, color:gs.color, fontWeight:700, marginTop:4 }}>{pct}%</div>
                          </div>
                        </div>
                      </div>
                      {r.entry?.remarks && (
                        <div style={{ fontSize:13, color:"#888", fontStyle:"italic", marginTop:8, paddingTop:8, borderTop:"1px solid #f5f5f5" }}>
                          📝 Teacher's remark: "{r.entry.remarks}"
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const s = {
  header:       { display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:24 },
  pageTitle:    { fontSize:28, fontWeight:700, color:"#1a1a2e", margin:0 },
  sub:          { color:"#888", marginTop:4, fontSize:14 },

  tabs:         { display:"flex", gap:8, marginBottom:20 },
  tab:          { padding:"10px 22px", borderRadius:9, border:"1.5px solid #ddd", background:"#fff", fontSize:14, fontWeight:600, cursor:"pointer", color:"#888" },
  tabActive:    { background:"linear-gradient(135deg,#1a3c6e,#2e86c1)", color:"#fff", border:"none" },
  controlsCard: { background:"#fff", borderRadius:12, padding:20, boxShadow:"0 2px 12px rgba(0,0,0,.06)", marginBottom:18 },
  ctrlGrid:     { display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:14 },
  ctrlGroup:    { display:"flex", flexDirection:"column", gap:6 },
  ctrlLabel:    { fontSize:13, fontWeight:600, color:"#555" },
  ctrlInput:    { padding:"10px 13px", borderRadius:8, border:"1.5px solid #ddd", fontSize:14, outline:"none" },
  summaryBar:   { display:"flex", gap:12, marginBottom:14, flexWrap:"wrap" },
  statChip:     { borderRadius:10, padding:"12px 18px", display:"flex", flexDirection:"column", alignItems:"center", gap:3, minWidth:90, boxShadow:"0 1px 6px rgba(0,0,0,.06)" },
  gradeLegend:  { display:"flex", alignItems:"center", gap:8, marginBottom:14, flexWrap:"wrap" },
  legendLabel:  { fontSize:13, color:"#888", fontWeight:600 },
  legendChip:   { padding:"3px 10px", borderRadius:20, fontSize:12, fontWeight:700 },
  tableWrap:    { background:"#fff", borderRadius:12, boxShadow:"0 2px 12px rgba(0,0,0,.06)", overflow:"auto", marginBottom:16 },
  table:        { width:"100%", borderCollapse:"collapse", minWidth:700 },
  th:           { padding:"12px 14px", textAlign:"left", fontSize:11, fontWeight:700, color:"#888", textTransform:"uppercase", letterSpacing:.5, borderBottom:"2px solid #f5f5f5", whiteSpace:"nowrap" },
  tr:           { borderBottom:"1px solid #f9f9f9" },
  td:           { padding:"11px 14px", fontSize:13, color:"#333", verticalAlign:"middle" },
  rowNum:       { width:24, height:24, borderRadius:"50%", background:"#f0f0f0", color:"#888", display:"inline-flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:700 },
  nameCell:     { display:"flex", alignItems:"center", gap:10 },
  miniAvatar:   { width:32, height:32, borderRadius:"50%", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, fontSize:14, flexShrink:0 },
  rollBadge:    { background:"#f5f5f5", color:"#555", padding:"3px 8px", borderRadius:6, fontSize:12, fontWeight:600 },
  markInput:    { width:90, padding:"8px 10px", borderRadius:7, border:"2px solid", fontSize:14, fontWeight:700, outline:"none", textAlign:"center" },
  gradePill:    { padding:"4px 12px", borderRadius:20, fontSize:13, fontWeight:800 },
  gradeEmpty:   { color:"#ccc", fontSize:16 },
  remarkInput:  { padding:"7px 10px", borderRadius:7, border:"1.5px solid #ddd", fontSize:12, outline:"none", width:140 },
  errBox:       { background:"#fdecea", border:"1px solid #f5c6cb", color:"#c0392b", padding:"12px 16px", borderRadius:9, marginBottom:14 },
  successBox:   { background:"#eafaf1", border:"1px solid #a9dfbf", color:"#1e8449", padding:"12px 16px", borderRadius:9, marginBottom:14, fontWeight:600 },
  saveBar:      { display:"flex", alignItems:"center", justifyContent:"space-between", background:"#fff", padding:"16px 20px", borderRadius:12, boxShadow:"0 2px 12px rgba(0,0,0,.06)" },
  saveInfo:     { fontSize:13, color:"#888" },
  saveBtn:      { background:"linear-gradient(135deg,#1a3c6e,#2e86c1)", color:"#fff", border:"none", padding:"12px 28px", borderRadius:9, fontSize:15, fontWeight:700, cursor:"pointer" },
  emptyBox:     { background:"#fff", borderRadius:12, padding:"60px 40px", textAlign:"center", boxShadow:"0 2px 12px rgba(0,0,0,.06)", color:"#aaa" },
  histControls: { display:"flex", gap:14, marginBottom:18, flexWrap:"wrap", background:"#fff", padding:18, borderRadius:12, boxShadow:"0 2px 12px rgba(0,0,0,.06)", alignItems:"flex-end" },
  refreshBtn:   { padding:"10px 18px", background:"#eaf4fb", color:"#1a5276", border:"1px solid #aed6f1", borderRadius:8, fontSize:14, fontWeight:600, cursor:"pointer" },
  histList:     { display:"flex", flexDirection:"column", gap:14 },
  histCard:     { background:"#fff", borderRadius:14, padding:20, boxShadow:"0 2px 12px rgba(0,0,0,.06)" },
  histHead:     { display:"flex", alignItems:"center", gap:14, flexWrap:"wrap" },
  histTitle:    { display:"flex", gap:8, alignItems:"center", marginBottom:8 },
  subjectTag:   { background:"#eaf4fb", color:"#1a5276", padding:"4px 12px", borderRadius:20, fontSize:13, fontWeight:700 },
  examTag:      { background:"#f5eef8", color:"#7d3c98", padding:"4px 12px", borderRadius:20, fontSize:12, fontWeight:600 },
  classTag:     { background:"#eafaf1", color:"#1e8449", padding:"4px 12px", borderRadius:20, fontSize:12, fontWeight:600 },
  histMeta:     { fontSize:13, color:"#888" },
  histStats:    { display:"flex", gap:8 },
  histStat:     { padding:"6px 12px", borderRadius:8, fontSize:12, fontWeight:600 },
  histActions:  { display:"flex", gap:8 },
  expandBtn:    { background:"#f5f5f5", color:"#555", border:"none", padding:"7px 14px", borderRadius:7, fontSize:13, cursor:"pointer", fontWeight:600 },
  delHistBtn:   { background:"#fdecea", color:"#c0392b", border:"none", padding:"7px 10px", borderRadius:7, fontSize:13, cursor:"pointer" },
  histStudents: { marginTop:14 },
  histTableWrap:{ overflow:"auto" },
  subjectCards: { display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))", gap:14, marginBottom:20 },
  subjectCard:  { background:"#fff", borderRadius:12, padding:18, boxShadow:"0 2px 12px rgba(0,0,0,.06)", textAlign:"center" },
};
