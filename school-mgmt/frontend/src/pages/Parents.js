import React, { useEffect, useState, useCallback } from "react";
import Modal from "../components/Modal";
import { useAuth } from "../context/AuthContext";
import api from "../api";

const EMPTY = { name:"", email:"", phone:"", occupation:"", address:"", relation:"Father", studentIds:[] };

export default function Parents() {
  const { isAdmin, role } = useAuth();

  const [parents,    setParents]    = useState([]);
  const [students,   setStudents]   = useState([]);   // all students (for linking)
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState("");

  // Modals
  const [addModal,   setAddModal]   = useState(false);
  const [viewModal,  setViewModal]  = useState(false);
  const [linkModal,  setLinkModal]  = useState(false);  // ← new link modal

  const [viewing,    setViewing]    = useState(null);
  const [linking,    setLinking]    = useState(null);   // parent being linked
  const [editing,    setEditing]    = useState(null);

  const [form,       setForm]       = useState(EMPTY);
  const [errors,     setErrors]     = useState({});
  const [apiErr,     setApiErr]     = useState("");
  const [saving,     setSaving]     = useState(false);
  const [linkSearch, setLinkSearch] = useState("");
  const [linkSaving, setLinkSaving] = useState(null);  // studentId being toggled

  const load = useCallback(() => {
    setLoading(true);
    const reqs = [api.get("/api/parents", { params:{ search } })];
    if (isAdmin) reqs.push(api.get("/api/students"));
    Promise.all(reqs)
      .then(([p, s]) => { setParents(p.data); if (s) setStudents(s.data); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [search, isAdmin]);

  useEffect(() => { load(); }, [load]);

  const pageTitle = role === "parent" ? "My Profile" : "Parents";
  const pageSub   = role === "parent" ? "Your parent/guardian information" : `${parents.length} parent${parents.length !== 1 ? "s" : ""}`;

  // ── Handlers ──────────────────────────────────────────────────────────────
  const openAdd = () => {
    setEditing(null); setForm(EMPTY); setErrors({}); setApiErr(""); setAddModal(true);
  };
  const openEdit = (p) => {
    setEditing(p);
    setForm({ name:p.name, email:p.email, phone:p.phone, occupation:p.occupation, address:p.address, relation:p.relation, studentIds:p.studentIds||[] });
    setErrors({}); setApiErr(""); setAddModal(true);
  };
  const openView = async (p) => {
    try { const { data } = await api.get(`/api/parents/${p.id}`); setViewing(data); setViewModal(true); }
    catch (e) { console.error(e); }
  };
  const openLink = (p) => {
    setLinking(p); setLinkSearch(""); setLinkModal(true);
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim())  e.name  = "Name required";
    if (!form.email.trim()) e.email = "Email required";
    if (!form.phone.trim()) e.phone = "Phone required";
    return e;
  };

  const handleSave = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true); setApiErr("");
    try {
      if (editing) await api.put(`/api/parents/${editing.id}`, form);
      else         await api.post("/api/parents", form);
      setAddModal(false); load();
    } catch (err) { setApiErr(err.response?.data?.error || "Save failed"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this parent? Their students will be unlinked.")) return;
    try { await api.delete(`/api/parents/${id}`); load(); }
    catch (err) { alert(err.response?.data?.error || "Delete failed"); }
  };

  // Toggle link/unlink a student from the linking modal
  const handleToggleLink = async (studentId, isLinked) => {
    setLinkSaving(studentId);
    try {
      const { data } = await api.post(`/api/parents/${linking.id}/link-student`, {
        studentId,
        action: isLinked ? "unlink" : "link",
      });
      // Update linking parent in state immediately
      setLinking(data.parent);
      // Refresh main list
      load();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to update link");
    } finally { setLinkSaving(null); }
  };

  const fld = (key) => ({
    value: form[key] || "",
    onChange: (e) => { setForm({ ...form, [key]: e.target.value }); setErrors({ ...errors, [key]: "" }); }
  });

  // Students not yet linked to anyone (or linked to this parent)
  const filteredStudents = students.filter(st => {
    const matchSearch = !linkSearch ||
      st.name.toLowerCase().includes(linkSearch.toLowerCase()) ||
      st.rollNo.includes(linkSearch) ||
      st.class.toLowerCase().includes(linkSearch.toLowerCase());
    return matchSearch;
  });

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div>
      <div style={s.header}>
        <div>
          <h1 style={s.pageTitle}>{pageTitle}</h1>
          <p style={s.sub}>{pageSub}</p>
        </div>
        {isAdmin && (
          <button style={s.addBtn} onClick={openAdd}>+ Add Parent</button>
        )}
      </div>

      {isAdmin && (
        <div style={s.toolbar}>
          <input style={s.search} placeholder="🔍  Search name or email…" value={search} onChange={e => setSearch(e.target.value)} />
          <span style={s.countBadge}>{parents.length} records</span>
        </div>
      )}

      {loading ? <div style={s.loading}>Loading…</div> : (
        <div style={s.grid}>
          {parents.length === 0
            ? <div style={s.empty}>No parents found</div>
            : parents.map(p => (
              <div key={p.id} style={s.card}>
                {/* Card header */}
                <div style={s.cardTop}>
                  <div style={s.avatar}>{p.name[0]}</div>
                  <div style={{ flex:1 }}>
                    <div style={s.name}>{p.name}</div>
                    <div style={s.meta}>{p.email}</div>
                  </div>
                  <span style={s.relBadge}>{p.relation}</span>
                </div>
                <div style={s.divider} />

                {/* Info row */}
                <div style={s.infoGrid}>
                  <div style={s.infoItem}>
                    <div style={s.infoLbl}>📞 Phone</div>
                    <div style={s.infoVal}>{p.phone}</div>
                  </div>
                  <div style={s.infoItem}>
                    <div style={s.infoLbl}>💼 Occupation</div>
                    <div style={s.infoVal}>{p.occupation || "—"}</div>
                  </div>
                </div>

                {/* Linked children */}
                <div style={s.childrenSection}>
                  <div style={s.childrenHeader}>
                    <span style={s.infoLbl}>🎓 Linked Children ({(p.students || []).length})</span>
                    {isAdmin && (
                      <button style={s.manageBtn} onClick={() => openLink(p)}>
                        🔗 Manage
                      </button>
                    )}
                  </div>
                  <div style={s.chipsRow}>
                    {(p.students || []).length > 0
                      ? p.students.map(st => (
                        <div key={st.id} style={s.studentChip}>
                          <div style={s.chipAvatar}>{st.name[0]}</div>
                          <div>
                            <div style={s.chipName}>{st.name}</div>
                            <div style={s.chipMeta}>{st.class} · Roll {st.rollNo}</div>
                          </div>
                          <span style={{
                            ...s.attBadge,
                            background: st.attendance >= 90 ? "#d5f5e3" : st.attendance >= 75 ? "#fef9e7" : "#fdecea",
                            color:      st.attendance >= 90 ? "#1e8449" : st.attendance >= 75 ? "#b7770d" : "#c0392b",
                          }}>{st.attendance}%</span>
                        </div>
                      ))
                      : <div style={s.noChildren}>
                          No students linked yet
                          {isAdmin && <button style={s.linkNowBtn} onClick={() => openLink(p)}>+ Link Now</button>}
                        </div>
                    }
                  </div>
                </div>

                {/* Actions */}
                {isAdmin && (
                  <div style={s.cardActions}>
                    <button style={s.viewBtn} onClick={() => openView(p)}>👁 View</button>
                    <button style={s.editBtn} onClick={() => openEdit(p)}>✏️ Edit</button>
                    <button style={s.linkBtn} onClick={() => openLink(p)}>🔗 Link Students</button>
                    <button style={s.delBtn}  onClick={() => handleDelete(p.id)}>🗑️</button>
                  </div>
                )}
              </div>
            ))
          }
        </div>
      )}

      {/* ── View Modal ─────────────────────────────────────────────────────── */}
      <Modal isOpen={viewModal} onClose={() => setViewModal(false)} title="Parent Details">
        {viewing && (
          <div>
            <div style={vm.top}>
              <div style={{ ...s.avatar, width:64, height:64, fontSize:28 }}>{viewing.name[0]}</div>
              <div>
                <div style={{ fontSize:20, fontWeight:700 }}>{viewing.name}</div>
                <div style={{ color:"#888", marginTop:4 }}>{viewing.email}</div>
                <span style={s.relBadge}>{viewing.relation}</span>
              </div>
            </div>
            <div style={vm.grid}>
              {[["📞 Phone",viewing.phone],["💼 Occupation",viewing.occupation||"—"],["📍 Address",viewing.address||"—"]].map(([l,v]) => (
                <div key={l} style={vm.item}><div style={vm.lbl}>{l}</div><div style={vm.val}>{v}</div></div>
              ))}
            </div>
            <div style={{ marginTop:20 }}>
              <div style={{ fontWeight:700, marginBottom:12, fontSize:15 }}>🎓 Linked Children ({(viewing.students||[]).length})</div>
              {(viewing.students||[]).length === 0
                ? <div style={{ color:"#aaa", fontSize:14 }}>No students linked</div>
                : viewing.students.map(st => (
                  <div key={st.id} style={vm.childRow}>
                    <div style={{ ...s.chipAvatar, width:38, height:38, fontSize:16, background:"#2e86c1" }}>{st.name[0]}</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600, fontSize:14 }}>{st.name}</div>
                      <div style={{ fontSize:12, color:"#888" }}>Class {st.class} · Roll {st.rollNo}</div>
                    </div>
                    <div style={{ textAlign:"right" }}>
                      <div style={{ fontSize:11, color:"#aaa" }}>Attendance</div>
                      <div style={{ fontWeight:700, color: st.attendance >= 90 ? "#27ae60" : st.attendance >= 75 ? "#e67e22" : "#e74c3c" }}>{st.attendance}%</div>
                    </div>
                  </div>
                ))
              }
            </div>
          </div>
        )}
      </Modal>

      {/* ── Link Students Modal ────────────────────────────────────────────── */}
      {isAdmin && (
        <Modal isOpen={linkModal} onClose={() => setLinkModal(false)} title={`Link Students — ${linking?.name || ""}`} wide>
          {linking && (
            <div>
              {/* Currently linked */}
              <div style={lm.section}>
                <div style={lm.sectionTitle}>
                  ✅ Currently Linked ({(linking.students || []).length})
                </div>
                {(linking.students || []).length === 0
                  ? <div style={lm.emptyLinked}>No students linked yet</div>
                  : (
                    <div style={lm.linkedGrid}>
                      {(linking.students || []).map(st => (
                        <div key={st.id} style={lm.linkedChip}>
                          <div style={lm.chipLeft}>
                            <div style={{ ...s.chipAvatar, background:"#27ae60" }}>{st.name[0]}</div>
                            <div>
                              <div style={lm.chipName}>{st.name}</div>
                              <div style={lm.chipMeta}>{st.class} · Roll {st.rollNo}</div>
                            </div>
                          </div>
                          <button
                            style={lm.unlinkBtn}
                            onClick={() => handleToggleLink(st.id, true)}
                            disabled={linkSaving === st.id}
                          >
                            {linkSaving === st.id ? "…" : "✕ Unlink"}
                          </button>
                        </div>
                      ))}
                    </div>
                  )
                }
              </div>

              <div style={lm.divider} />

              {/* All students to link from */}
              <div style={lm.section}>
                <div style={lm.sectionTitle}>🎓 All Students — click to link / unlink</div>
                <input
                  style={lm.searchBox}
                  placeholder="🔍  Search by name, roll no or class…"
                  value={linkSearch}
                  onChange={e => setLinkSearch(e.target.value)}
                />
                <div style={lm.allGrid}>
                  {filteredStudents.length === 0
                    ? <div style={lm.emptyLinked}>No students match your search</div>
                    : filteredStudents.map(st => {
                      const isLinked = (linking.studentIds || []).includes(st.id);
                      const isProcessing = linkSaving === st.id;
                      const linkedToOther = st.parentId && st.parentId !== linking.id;

                      return (
                        <div key={st.id} style={{
                          ...lm.studentRow,
                          background: isLinked ? "#eafaf1" : linkedToOther ? "#f9f9f9" : "#fff",
                          borderColor: isLinked ? "#27ae60" : linkedToOther ? "#ddd" : "#e8e8e8",
                          opacity: linkedToOther ? 0.7 : 1,
                        }}>
                          <div style={lm.chipLeft}>
                            <div style={{ ...s.chipAvatar, background: isLinked ? "#27ae60" : "#2e86c1" }}>{st.name[0]}</div>
                            <div>
                              <div style={lm.chipName}>{st.name}</div>
                              <div style={lm.chipMeta}>
                                Class {st.class} · Roll {st.rollNo}
                                {linkedToOther && <span style={lm.otherParent}> · Linked to another parent</span>}
                              </div>
                            </div>
                          </div>
                          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                            <span style={{
                              ...s.attBadge,
                              background: st.attendance >= 90 ? "#d5f5e3" : st.attendance >= 75 ? "#fef9e7" : "#fdecea",
                              color:      st.attendance >= 90 ? "#1e8449" : st.attendance >= 75 ? "#b7770d" : "#c0392b",
                            }}>{st.attendance}%</span>
                            <button
                              style={isLinked ? lm.unlinkBtn : lm.linkBtn}
                              onClick={() => handleToggleLink(st.id, isLinked)}
                              disabled={isProcessing}
                            >
                              {isProcessing ? "…" : isLinked ? "✕ Unlink" : "+ Link"}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  }
                </div>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* ── Add / Edit Modal ───────────────────────────────────────────────── */}
      {isAdmin && (
        <Modal isOpen={addModal} onClose={() => setAddModal(false)} title={editing ? "Edit Parent" : "Add Parent"}>
          {apiErr && <div style={s.errBanner}>{apiErr}</div>}
          <div style={s.formGrid}>
            {[
              { key:"name",       label:"Full Name",  type:"text",  req:true,  placeholder:"Ramesh Shah" },
              { key:"email",      label:"Email",      type:"email", req:true,  placeholder:"ramesh@parent.edu" },
              { key:"phone",      label:"Phone",      type:"text",  req:true,  placeholder:"9800000001" },
              { key:"occupation", label:"Occupation", type:"text",  req:false, placeholder:"Engineer" },
              { key:"address",    label:"Address",    type:"text",  req:false, placeholder:"12 MG Road" },
            ].map(({ key, label, type, req, placeholder }) => (
              <div key={key} style={s.mField}>
                <label style={s.mLabel}>{label}{req && <span style={{ color:"#e74c3c" }}> *</span>}</label>
                <input
                  style={{ ...s.mInput, ...(errors[key] ? { borderColor:"#e74c3c" } : {}) }}
                  type={type} placeholder={placeholder} {...fld(key)}
                />
                {errors[key] && <span style={s.fErr}>{errors[key]}</span>}
              </div>
            ))}
            <div style={s.mField}>
              <label style={s.mLabel}>Relation</label>
              <select style={s.mInput} value={form.relation} onChange={e => setForm({ ...form, relation: e.target.value })}>
                {["Father","Mother","Guardian","Grandparent","Other"].map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
          </div>
          <div style={s.mActions}>
            <button style={s.cancelBtn} onClick={() => setAddModal(false)}>Cancel</button>
            <button style={{ ...s.saveBtn, opacity: saving ? 0.7 : 1 }} onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : editing ? "Update" : "Add Parent"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = {
  header:         { display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:24 },
  pageTitle:      { fontSize:28, fontWeight:700, color:"#1a1a2e", margin:0 },
  sub:            { color:"#888", marginTop:4, fontSize:14 },
  addBtn:         { background:"linear-gradient(135deg,#7d3c98,#a569bd)", color:"#fff", border:"none", padding:"11px 22px", borderRadius:9, fontSize:14, fontWeight:600, cursor:"pointer" },
  toolbar:        { display:"flex", gap:14, marginBottom:20, alignItems:"center" },
  search:         { flex:1, padding:"11px 16px", borderRadius:9, border:"1.5px solid #ddd", fontSize:14, outline:"none" },
  countBadge:     { padding:"8px 16px", background:"#fff", borderRadius:9, fontSize:13, color:"#666", border:"1px solid #eee" },
  loading:        { textAlign:"center", padding:40, color:"#888" },
  empty:          { textAlign:"center", padding:60, color:"#aaa", background:"#fff", borderRadius:12, gridColumn:"1/-1" },
  grid:           { display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(340px,1fr))", gap:20 },
  card:           { background:"#fff", borderRadius:16, padding:22, boxShadow:"0 2px 14px rgba(0,0,0,.07)" },
  cardTop:        { display:"flex", alignItems:"center", gap:12, marginBottom:14 },
  avatar:         { width:48, height:48, borderRadius:"50%", background:"linear-gradient(135deg,#7d3c98,#a569bd)", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, fontSize:20, flexShrink:0 },
  name:           { fontSize:16, fontWeight:700, color:"#1a1a2e" },
  meta:           { fontSize:13, color:"#888", marginTop:2 },
  relBadge:       { background:"#f5eef8", color:"#7d3c98", padding:"3px 10px", borderRadius:20, fontSize:12, fontWeight:600, flexShrink:0 },
  divider:        { height:1, background:"#f5f5f5", marginBottom:12 },
  infoGrid:       { display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:14 },
  infoItem:       { background:"#f9f9f9", borderRadius:8, padding:"8px 10px" },
  infoLbl:        { fontSize:11, color:"#aaa", fontWeight:600, marginBottom:3 },
  infoVal:        { fontSize:13, fontWeight:600, color:"#333" },
  childrenSection:{ marginBottom:14 },
  childrenHeader: { display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:8 },
  manageBtn:      { background:"#eaf4fb", color:"#1a5276", border:"none", padding:"4px 10px", borderRadius:6, fontSize:12, cursor:"pointer", fontWeight:600 },
  chipsRow:       { display:"flex", flexDirection:"column", gap:7 },
  studentChip:    { display:"flex", alignItems:"center", gap:10, background:"#f0faf5", border:"1px solid #d5f5e3", borderRadius:10, padding:"8px 12px" },
  chipAvatar:     { width:32, height:32, borderRadius:"50%", background:"#27ae60", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, fontSize:14, flexShrink:0 },
  chipName:       { fontSize:13, fontWeight:600, color:"#1a1a2e" },
  chipMeta:       { fontSize:11, color:"#888" },
  attBadge:       { padding:"3px 9px", borderRadius:20, fontSize:11, fontWeight:700, flexShrink:0 },
  noChildren:     { color:"#aaa", fontSize:13, display:"flex", alignItems:"center", gap:10, padding:"6px 0" },
  linkNowBtn:     { background:"#eaf4fb", color:"#2e86c1", border:"none", padding:"4px 10px", borderRadius:6, fontSize:12, cursor:"pointer", fontWeight:600 },
  cardActions:    { display:"flex", gap:7, flexWrap:"wrap" },
  viewBtn:        { flex:1, background:"#f5eef8", color:"#7d3c98", border:"none", padding:"8px", borderRadius:7, fontSize:12, cursor:"pointer", fontWeight:500 },
  editBtn:        { flex:1, background:"#f5f5f5", color:"#555", border:"none", padding:"8px", borderRadius:7, fontSize:12, cursor:"pointer", fontWeight:500 },
  linkBtn:        { flex:2, background:"linear-gradient(135deg,#1a5276,#2e86c1)", color:"#fff", border:"none", padding:"8px 12px", borderRadius:7, fontSize:12, cursor:"pointer", fontWeight:600 },
  delBtn:         { background:"#fdecea", color:"#c0392b", border:"none", padding:"8px 11px", borderRadius:7, fontSize:12, cursor:"pointer" },
  errBanner:      { background:"#fdecea", border:"1px solid #f5c6cb", color:"#c0392b", padding:"8px 12px", borderRadius:7, fontSize:13, marginBottom:16 },
  formGrid:       { display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0 16px" },
  mField:         { marginBottom:16 },
  mLabel:         { display:"block", fontSize:13, fontWeight:600, color:"#444", marginBottom:5 },
  mInput:         { width:"100%", padding:"10px 13px", borderRadius:7, border:"1.5px solid #ddd", fontSize:14, outline:"none", boxSizing:"border-box" },
  fErr:           { color:"#e74c3c", fontSize:12, marginTop:3, display:"block" },
  mActions:       { display:"flex", gap:10, marginTop:20, justifyContent:"flex-end" },
  cancelBtn:      { padding:"10px 20px", background:"#f5f5f5", border:"none", borderRadius:7, fontSize:14, cursor:"pointer" },
  saveBtn:        { padding:"10px 24px", background:"linear-gradient(135deg,#7d3c98,#a569bd)", color:"#fff", border:"none", borderRadius:7, fontSize:14, fontWeight:600, cursor:"pointer" },
};

const vm = {
  top:      { display:"flex", alignItems:"center", gap:16, marginBottom:20 },
  grid:     { display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 },
  item:     { background:"#f9f9f9", borderRadius:8, padding:"12px 14px" },
  lbl:      { fontSize:12, color:"#aaa", fontWeight:600, marginBottom:4 },
  val:      { fontSize:14, color:"#333", fontWeight:500 },
  childRow: { display:"flex", alignItems:"center", gap:12, padding:"10px 0", borderBottom:"1px solid #f5f5f5" },
};

const lm = {
  section:      { marginBottom:8 },
  sectionTitle: { fontSize:14, fontWeight:700, color:"#1a1a2e", marginBottom:12 },
  emptyLinked:  { color:"#aaa", fontSize:14, padding:"10px 0" },
  linkedGrid:   { display:"flex", flexDirection:"column", gap:8, marginBottom:4 },
  linkedChip:   { display:"flex", alignItems:"center", justifyContent:"space-between", background:"#eafaf1", border:"1.5px solid #a9dfbf", borderRadius:10, padding:"10px 14px" },
  divider:      { height:1, background:"#f0f0f0", margin:"18px 0" },
  searchBox:    { width:"100%", padding:"10px 14px", borderRadius:8, border:"1.5px solid #ddd", fontSize:14, outline:"none", boxSizing:"border-box", marginBottom:12 },
  allGrid:      { display:"flex", flexDirection:"column", gap:8, maxHeight:320, overflowY:"auto" },
  studentRow:   { display:"flex", alignItems:"center", justifyContent:"space-between", border:"1.5px solid", borderRadius:10, padding:"10px 14px", transition:"all .15s" },
  chipLeft:     { display:"flex", alignItems:"center", gap:10 },
  chipName:     { fontSize:13, fontWeight:600, color:"#1a1a2e" },
  chipMeta:     { fontSize:11, color:"#888" },
  otherParent:  { color:"#e67e22", fontWeight:600 },
  linkBtn:      { background:"linear-gradient(135deg,#1a5276,#2e86c1)", color:"#fff", border:"none", padding:"6px 14px", borderRadius:7, fontSize:12, cursor:"pointer", fontWeight:600, whiteSpace:"nowrap" },
  unlinkBtn:    { background:"#fdecea", color:"#c0392b", border:"1px solid #f5c6cb", padding:"6px 14px", borderRadius:7, fontSize:12, cursor:"pointer", fontWeight:600, whiteSpace:"nowrap" },
};
