import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api";

const STATUS = {
  present: { label:"Present", color:"#27ae60", bg:"#eafaf1", border:"#a9dfbf", icon:"✅" },
  absent:  { label:"Absent",  color:"#e74c3c", bg:"#fdecea", border:"#f5c6cb", icon:"❌" },
  late:    { label:"Late",    color:"#e67e22", bg:"#fef5e7", border:"#fad7a0", icon:"⏰" },
};

export default function Attendance() {
  const { user, isAdmin, isTeacher, isStudent, isParent, role } = useAuth();

  // Form state
  const [date,       setDate]       = useState(new Date().toISOString().split("T")[0]);
  const [selClass,   setSelClass]   = useState("");
  const [selSubject, setSelSubject] = useState("");
  const [students,   setStudents]   = useState([]);   // students in selected class
  const [records,    setRecords]    = useState({});   // { studentId: "present"|"absent"|"late" }
  const [remarks,    setRemarks]    = useState({});   // { studentId: string }

  // History state
  const [history,    setHistory]    = useState([]);
  const [histClass,  setHistClass]  = useState("");
  const [histMonth,  setHistMonth]  = useState(new Date().toISOString().slice(0,7));
  const [activeTab,  setActiveTab]  = useState("mark");  // "mark" | "history"

  const [allStudents, setAllStudents] = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [saved,       setSaved]       = useState(false);
  const [error,       setError]       = useState("");

  // All classes derived from students teacher teaches
  const teacher = isTeacher ? { classes: user?.classes || "" } : null;

  // Fetch all students once
  useEffect(() => {
    api.get("/api/students")
      .then(r => setAllStudents(r.data))
      .catch(console.error);
  }, []);

  // When class changes, filter students and load existing attendance for that date
  useEffect(() => {
    if (!selClass) { setStudents([]); setRecords({}); setRemarks({}); return; }
    const filtered = allStudents.filter(s => s.class === selClass);
    setStudents(filtered);

    // Initialize all as present
    const initRecords = {};
    const initRemarks = {};
    filtered.forEach(s => { initRecords[s.id] = "present"; initRemarks[s.id] = ""; });
    setRecords(initRecords);
    setRemarks(initRemarks);

    // Load existing attendance for this date+class if any
    if (date && selClass) {
      api.get("/api/attendance", { params: { date, class: selClass } })
        .then(r => {
          const existing = r.data.find(a => a.date === date && a.class === selClass);
          if (existing?.records) {
            const rec = {}, rem = {};
            existing.records.forEach(x => { rec[x.studentId] = x.status; rem[x.studentId] = x.remarks || ""; });
            setRecords(rec);
            setRemarks(rem);
          }
        })
        .catch(() => {});
    }
  }, [selClass, date, allStudents]);

  // Load history
  const loadHistory = useCallback(() => {
    const params = {};
    if (histClass) params.class = histClass;
    if (histMonth) params.month = histMonth;
    api.get("/api/attendance/history", { params })
      .then(r => setHistory(r.data))
      .catch(console.error);
  }, [histClass, histMonth]);

  useEffect(() => { if (activeTab === "history") loadHistory(); }, [activeTab, loadHistory]);

  // All classes from students list
  const allClasses = [...new Set(allStudents.map(s => s.class))].sort();

  const setStatus = (studentId, status) => setRecords(r => ({ ...r, [studentId]: status }));
  const setRemark = (studentId, val)    => setRemarks(r => ({ ...r, [studentId]: val }));

  const markAll = (status) => {
    const rec = {};
    students.forEach(s => { rec[s.id] = status; });
    setRecords(rec);
  };

  const present = students.filter(s => records[s.id] === "present").length;
  const absent  = students.filter(s => records[s.id] === "absent").length;
  const late    = students.filter(s => records[s.id] === "late").length;

  const handleSave = async () => {
    if (!selClass) { setError("Please select a class"); return; }
    if (!date)     { setError("Please select a date"); return; }
    if (students.length === 0) { setError("No students in this class"); return; }
    setSaving(true); setError(""); setSaved(false);
    try {
      const recordsArr = students.map(s => ({
        studentId: s.id, studentName: s.name, rollNo: s.rollNo,
        status: records[s.id] || "present",
        remarks: remarks[s.id] || "",
      }));
      await api.post("/api/attendance", {
        date, class: selClass, subject: selSubject, records: recordsArr,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      if (activeTab === "history") loadHistory();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to save attendance");
    } finally { setSaving(false); }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div>
      {/* Header */}
      <div style={s.header}>
        <div>
          <h1 style={s.pageTitle}>Attendance</h1>
          <p style={s.sub}>
            {isTeacher ? "Mark and view attendance for your classes" :
             isAdmin   ? "View and manage all attendance records" :
             isStudent ? "Your attendance record" : "Your children's attendance"}
          </p>
        </div>
      </div>

      {/* Tabs */}
      {(isTeacher || isAdmin) && (
        <div style={s.tabs}>
          <button style={{ ...s.tab, ...(activeTab==="mark"    ? s.tabActive : {}) }} onClick={() => setActiveTab("mark")}>📝 Mark Attendance</button>
          <button style={{ ...s.tab, ...(activeTab==="history" ? s.tabActive : {}) }} onClick={() => setActiveTab("history")}>📋 History</button>
        </div>
      )}

      {/* ── MARK ATTENDANCE TAB ─────────────────────────────────────────── */}
      {activeTab === "mark" && (isTeacher || isAdmin) && (
        <div>
          {/* Controls */}
          <div style={s.controlsRow}>
            <div style={s.controlGroup}>
              <label style={s.ctrlLabel}>📅 Date</label>
              <input style={s.ctrlInput} type="date" value={date} max={new Date().toISOString().split("T")[0]} onChange={e => setDate(e.target.value)} />
            </div>
            <div style={s.controlGroup}>
              <label style={s.ctrlLabel}>🏫 Class</label>
              <select style={s.ctrlInput} value={selClass} onChange={e => setSelClass(e.target.value)}>
                <option value="">— Select Class —</option>
                {allClasses.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div style={s.controlGroup}>
              <label style={s.ctrlLabel}>📚 Subject</label>
              <input style={s.ctrlInput} type="text" placeholder="e.g. Mathematics" value={selSubject} onChange={e => setSelSubject(e.target.value)} />
            </div>
          </div>

          {selClass && students.length > 0 && (
            <>
              {/* Summary + bulk actions */}
              <div style={s.summaryBar}>
                <div style={s.summaryStats}>
                  {[
                    { label:"Present", count:present, ...STATUS.present },
                    { label:"Absent",  count:absent,  ...STATUS.absent  },
                    { label:"Late",    count:late,     ...STATUS.late    },
                    { label:"Total",   count:students.length, color:"#2e86c1", bg:"#eaf4fb", border:"#aed6f1", icon:"👥" },
                  ].map(st => (
                    <div key={st.label} style={{ ...s.statChip, background:st.bg, border:`1.5px solid ${st.border}` }}>
                      <span>{st.icon}</span>
                      <span style={{ fontWeight:800, color:st.color, fontSize:18 }}>{st.count}</span>
                      <span style={{ fontSize:12, color:"#666" }}>{st.label}</span>
                    </div>
                  ))}
                </div>
                <div style={s.bulkBtns}>
                  <span style={s.bulkLabel}>Mark all:</span>
                  {Object.entries(STATUS).map(([key, st]) => (
                    <button key={key} style={{ ...s.bulkBtn, background:st.bg, color:st.color, border:`1px solid ${st.border}` }} onClick={() => markAll(key)}>
                      {st.icon} All {st.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Student list */}
              <div style={s.studentList}>
                {students.map((st, i) => {
                  const status = records[st.id] || "present";
                  const ss = STATUS[status];
                  return (
                    <div key={st.id} style={{ ...s.studentRow, background: ss.bg, borderLeft:`4px solid ${ss.color}` }}>
                      {/* Student info */}
                      <div style={s.stuLeft}>
                        <div style={s.stuNum}>{i + 1}</div>
                        <div style={{ ...s.stuAvatar, background: ss.color }}>{st.name[0]}</div>
                        <div>
                          <div style={s.stuName}>{st.name}</div>
                          <div style={s.stuMeta}>Roll {st.rollNo} · Class {st.class}</div>
                        </div>
                      </div>

                      {/* Status buttons */}
                      <div style={s.statusBtns}>
                        {Object.entries(STATUS).map(([key, sst]) => (
                          <button
                            key={key}
                            onClick={() => setStatus(st.id, key)}
                            style={{
                              ...s.statusBtn,
                              background:   status === key ? sst.color  : "#fff",
                              color:        status === key ? "#fff"     : sst.color,
                              border:       `2px solid ${sst.color}`,
                              fontWeight:   status === key ? 700 : 500,
                              transform:    status === key ? "scale(1.05)" : "scale(1)",
                            }}
                          >
                            {sst.icon} {sst.label}
                          </button>
                        ))}
                      </div>

                      {/* Remarks */}
                      <input
                        style={s.remarkInput}
                        placeholder="Remarks (optional)"
                        value={remarks[st.id] || ""}
                        onChange={e => setRemark(st.id, e.target.value)}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Error / Success */}
              {error  && <div style={s.errBox}>⚠️ {error}</div>}
              {saved  && <div style={s.successBox}>✅ Attendance saved successfully!</div>}

              {/* Save button */}
              <div style={s.saveRow}>
                <div style={s.saveInfo}>
                  📅 {new Date(date).toLocaleDateString("en-IN", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}
                  &nbsp;·&nbsp; 🏫 Class {selClass}
                  {selSubject && <>&nbsp;·&nbsp; 📚 {selSubject}</>}
                </div>
                <button
                  style={{ ...s.saveBtn, opacity: saving ? 0.7 : 1 }}
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? "Saving…" : "💾 Save Attendance"}
                </button>
              </div>
            </>
          )}

          {selClass && students.length === 0 && (
            <div style={s.emptyBox}>No students found in class <strong>{selClass}</strong></div>
          )}

          {!selClass && (
            <div style={s.emptyBox}>
              <div style={{ fontSize:40, marginBottom:12 }}>📋</div>
              <div style={{ fontSize:16, fontWeight:600, color:"#555" }}>Select a class to start marking attendance</div>
            </div>
          )}
        </div>
      )}

      {/* ── HISTORY TAB ─────────────────────────────────────────────────── */}
      {activeTab === "history" && (
        <div>
          <div style={s.histControls}>
            <div style={s.controlGroup}>
              <label style={s.ctrlLabel}>🏫 Filter by Class</label>
              <select style={s.ctrlInput} value={histClass} onChange={e => setHistClass(e.target.value)}>
                <option value="">All Classes</option>
                {allClasses.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div style={s.controlGroup}>
              <label style={s.ctrlLabel}>📅 Month</label>
              <input style={s.ctrlInput} type="month" value={histMonth} onChange={e => setHistMonth(e.target.value)} />
            </div>
            <button style={s.refreshBtn} onClick={loadHistory}>🔄 Refresh</button>
          </div>

          {history.length === 0 ? (
            <div style={s.emptyBox}>No attendance records found for the selected filters</div>
          ) : (
            <div style={s.historyList}>
              {history.map((rec, i) => (
                <div key={i} style={s.histCard}>
                  {/* Header */}
                  <div style={s.histHead}>
                    <div>
                      <div style={s.histDate}>
                        📅 {new Date(rec.date + "T00:00:00").toLocaleDateString("en-IN", { weekday:"short", day:"numeric", month:"short", year:"numeric" })}
                      </div>
                      <div style={s.histMeta}>
                        🏫 Class {rec.class}
                        {rec.subject && <> &nbsp;·&nbsp; 📚 {rec.subject}</>}
                        {rec.markedBy && <> &nbsp;·&nbsp; 👤 {rec.markedBy}</>}
                      </div>
                    </div>
                    <div style={s.histStats}>
                      {[
                        { label:"Present", count:rec.totalPresent, color:"#27ae60", bg:"#eafaf1" },
                        { label:"Absent",  count:rec.totalAbsent,  color:"#e74c3c", bg:"#fdecea" },
                        { label:"Late",    count:rec.totalLate,    color:"#e67e22", bg:"#fef5e7" },
                      ].map(s2 => (
                        <div key={s2.label} style={{ ...s.histStat, background:s2.bg, color:s2.color }}>
                          <strong>{s2.count}</strong> {s2.label}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Student rows */}
                  <div style={s.histStudents}>
                    {(rec.records || []).map(r => {
                      const ss = STATUS[r.status] || STATUS.present;
                      return (
                        <div key={r.studentId} style={{ ...s.histStudRow, borderLeft:`3px solid ${ss.color}` }}>
                          <div style={{ ...s.miniAvatar, background:ss.color }}>{r.studentName?.[0]}</div>
                          <div style={{ flex:1 }}>
                            <span style={s.stuName}>{r.studentName}</span>
                            <span style={s.stuMetaInline}> · Roll {r.rollNo}</span>
                          </div>
                          <span style={{ ...s.statusPill, background:ss.bg, color:ss.color, border:`1px solid ${ss.border}` }}>
                            {ss.icon} {ss.label}
                          </span>
                          {r.remarks && <span style={s.remarkText}>"{r.remarks}"</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── STUDENT/PARENT VIEW ──────────────────────────────────────────── */}
      {(isStudent || isParent) && (
        <StudentParentView role={role} userId={user?.linkedId} allStudents={allStudents} />
      )}
    </div>
  );
}

// ── Student / Parent read-only attendance view ────────────────────────────────
function StudentParentView({ role, userId, allStudents }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/api/attendance")
      .then(r => setRecords(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={s.emptyBox}>Loading attendance…</div>;
  if (records.length === 0) return <div style={s.emptyBox}>No attendance records found yet</div>;

  // Group by student for parent view
  const grouped = {};
  records.forEach(r => {
    const sid = r.studentId || r.record?.studentId;
    if (!grouped[sid]) grouped[sid] = [];
    grouped[sid].push(r);
  });

  return (
    <div>
      {Object.entries(grouped).map(([sid, recs]) => {
        const student = allStudents.find(s => s.id === sid);
        const present = recs.filter(r => (r.record?.status || r.status) === "present").length;
        const absent  = recs.filter(r => (r.record?.status || r.status) === "absent").length;
        const late    = recs.filter(r => (r.record?.status || r.status) === "late").length;
        const pct     = recs.length ? Math.round(((present + late * 0.5) / recs.length) * 100) : 100;

        return (
          <div key={sid} style={s.histCard}>
            <div style={s.histHead}>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <div style={{ ...s.stuAvatar, background:"#2e86c1", width:44, height:44, fontSize:18 }}>
                  {student?.name?.[0] || "?"}
                </div>
                <div>
                  <div style={{ fontWeight:700, fontSize:16 }}>{student?.name || sid}</div>
                  <div style={s.histMeta}>Class {student?.class} · Roll {student?.rollNo}</div>
                </div>
              </div>
              <div style={{ display:"flex", gap:10, alignItems:"center" }}>
                {[{l:"Present",c:present,col:"#27ae60",bg:"#eafaf1"},{l:"Absent",c:absent,col:"#e74c3c",bg:"#fdecea"},{l:"Late",c:late,col:"#e67e22",bg:"#fef5e7"}].map(x=>(
                  <div key={x.l} style={{...s.histStat,background:x.bg,color:x.col}}><strong>{x.c}</strong> {x.l}</div>
                ))}
                <div style={{ textAlign:"center", background: pct>=90?"#eafaf1":pct>=75?"#fef5e7":"#fdecea", padding:"8px 14px", borderRadius:10 }}>
                  <div style={{ fontSize:22, fontWeight:800, color: pct>=90?"#27ae60":pct>=75?"#e67e22":"#e74c3c" }}>{pct}%</div>
                  <div style={{ fontSize:11, color:"#888" }}>Attendance</div>
                </div>
              </div>
            </div>
            <div style={s.histStudents}>
              {recs.slice(0, 10).map((r, i) => {
                const status = r.record?.status || r.status || "present";
                const ss = STATUS[status] || STATUS.present;
                return (
                  <div key={i} style={{ ...s.histStudRow, borderLeft:`3px solid ${ss.color}` }}>
                    <span style={s.stuMetaInline}>📅 {r.date}</span>
                    <span style={s.stuMetaInline}>📚 {r.subject || r.class}</span>
                    <span style={{ ...s.statusPill, background:ss.bg, color:ss.color, border:`1px solid ${ss.border}` }}>
                      {ss.icon} {ss.label}
                    </span>
                    {(r.record?.remarks || r.remarks) && <span style={s.remarkText}>"{r.record?.remarks || r.remarks}"</span>}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = {
  header:       { display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:24 },
  pageTitle:    { fontSize:28, fontWeight:700, color:"#1a1a2e", margin:0 },
  sub:          { color:"#888", marginTop:4, fontSize:14 },
  tabs:         { display:"flex", gap:8, marginBottom:20 },
  tab:          { padding:"10px 22px", borderRadius:9, border:"1.5px solid #ddd", background:"#fff", fontSize:14, fontWeight:600, cursor:"pointer", color:"#888" },
  tabActive:    { background:"linear-gradient(135deg,#1a3c6e,#2e86c1)", color:"#fff", border:"none" },
  controlsRow:  { display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:16, marginBottom:20, background:"#fff", padding:20, borderRadius:12, boxShadow:"0 2px 12px rgba(0,0,0,.06)" },
  controlGroup: { display:"flex", flexDirection:"column", gap:6 },
  ctrlLabel:    { fontSize:13, fontWeight:600, color:"#555" },
  ctrlInput:    { padding:"10px 13px", borderRadius:8, border:"1.5px solid #ddd", fontSize:14, outline:"none" },
  summaryBar:   { display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:14, background:"#fff", padding:"16px 20px", borderRadius:12, boxShadow:"0 2px 12px rgba(0,0,0,.06)", marginBottom:16 },
  summaryStats: { display:"flex", gap:10 },
  statChip:     { borderRadius:10, padding:"10px 16px", display:"flex", flexDirection:"column", alignItems:"center", gap:3, minWidth:70 },
  bulkBtns:     { display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" },
  bulkLabel:    { fontSize:13, color:"#888", fontWeight:600 },
  bulkBtn:      { padding:"7px 14px", borderRadius:7, fontSize:13, fontWeight:600, cursor:"pointer" },
  studentList:  { display:"flex", flexDirection:"column", gap:10, marginBottom:20 },
  studentRow:   { display:"flex", alignItems:"center", gap:14, padding:"14px 18px", borderRadius:12, background:"#fff", boxShadow:"0 1px 6px rgba(0,0,0,.05)", flexWrap:"wrap" },
  stuLeft:      { display:"flex", alignItems:"center", gap:10, minWidth:200, flex:1 },
  stuNum:       { width:28, height:28, borderRadius:"50%", background:"#e0e0e0", color:"#666", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:700, flexShrink:0 },
  stuAvatar:    { width:38, height:38, borderRadius:"50%", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, fontSize:16, flexShrink:0 },
  stuName:      { fontSize:14, fontWeight:700, color:"#1a1a2e" },
  stuMeta:      { fontSize:12, color:"#888", marginTop:2 },
  stuMetaInline:{ fontSize:12, color:"#888" },
  statusBtns:   { display:"flex", gap:8 },
  statusBtn:    { padding:"8px 16px", borderRadius:8, fontSize:13, cursor:"pointer", transition:"all .15s" },
  remarkInput:  { padding:"8px 12px", borderRadius:7, border:"1.5px solid #ddd", fontSize:13, outline:"none", minWidth:160, flex:1 },
  errBox:       { background:"#fdecea", border:"1px solid #f5c6cb", color:"#c0392b", padding:"12px 16px", borderRadius:9, marginBottom:14, fontSize:14 },
  successBox:   { background:"#eafaf1", border:"1px solid #a9dfbf", color:"#1e8449", padding:"12px 16px", borderRadius:9, marginBottom:14, fontSize:14, fontWeight:600 },
  saveRow:      { display:"flex", alignItems:"center", justifyContent:"space-between", background:"#fff", padding:"16px 20px", borderRadius:12, boxShadow:"0 2px 12px rgba(0,0,0,.06)" },
  saveInfo:     { fontSize:13, color:"#888" },
  saveBtn:      { background:"linear-gradient(135deg,#145a32,#27ae60)", color:"#fff", border:"none", padding:"12px 28px", borderRadius:9, fontSize:15, fontWeight:700, cursor:"pointer" },
  emptyBox:     { background:"#fff", borderRadius:12, padding:"60px 40px", textAlign:"center", boxShadow:"0 2px 12px rgba(0,0,0,.06)", color:"#aaa" },
  histControls: { display:"flex", gap:14, marginBottom:18, alignItems:"flex-end", background:"#fff", padding:18, borderRadius:12, boxShadow:"0 2px 12px rgba(0,0,0,.06)" },
  refreshBtn:   { padding:"10px 18px", background:"#eaf4fb", color:"#1a5276", border:"1px solid #aed6f1", borderRadius:8, fontSize:14, fontWeight:600, cursor:"pointer" },
  historyList:  { display:"flex", flexDirection:"column", gap:16 },
  histCard:     { background:"#fff", borderRadius:14, padding:20, boxShadow:"0 2px 12px rgba(0,0,0,.06)" },
  histHead:     { display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14, flexWrap:"wrap", gap:10 },
  histDate:     { fontSize:16, fontWeight:700, color:"#1a1a2e" },
  histMeta:     { fontSize:13, color:"#888", marginTop:4 },
  histStats:    { display:"flex", gap:8 },
  histStat:     { padding:"6px 12px", borderRadius:8, fontSize:13, fontWeight:600 },
  histStudents: { display:"flex", flexDirection:"column", gap:6 },
  histStudRow:  { display:"flex", alignItems:"center", gap:10, padding:"8px 12px", borderRadius:8, background:"#f9f9f9", flexWrap:"wrap" },
  miniAvatar:   { width:28, height:28, borderRadius:"50%", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, fontSize:13, flexShrink:0 },
  statusPill:   { padding:"3px 10px", borderRadius:20, fontSize:12, fontWeight:600, whiteSpace:"nowrap" },
  remarkText:   { fontSize:12, color:"#888", fontStyle:"italic" },
};
