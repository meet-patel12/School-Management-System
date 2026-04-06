import React, { useEffect, useState, useCallback } from "react";
import Modal from "../components/Modal";
import api from "../api";

const EMPTY = { title:"", content:"", priority:"low" };
const PRIORITY = { high:{ bg:"#fdecea", color:"#c0392b", label:"High" }, medium:{ bg:"#fef9e7", color:"#b7770d", label:"Medium" }, low:{ bg:"#eafaf1", color:"#1e8449", label:"Low" } };

export default function Announcements() {
  const [list,    setList]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(false);
  const [editing, setEditing] = useState(null);
  const [form,    setForm]    = useState(EMPTY);
  const [errors,  setErrors]  = useState({});
  const [apiErr,  setApiErr]  = useState("");
  const [saving,  setSaving]  = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api.get("/api/announcements")
      .then(({ data }) => setList(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const openAdd  = () => { setEditing(null); setForm(EMPTY); setErrors({}); setApiErr(""); setModal(true); };
  const openEdit = (a) => { setEditing(a); setForm({ title:a.title, content:a.content, priority:a.priority }); setErrors({}); setApiErr(""); setModal(true); };
  const closeModal = () => setModal(false);

  const validate = () => {
    const e = {};
    if (!form.title.trim())   e.title   = "Title is required";
    if (!form.content.trim()) e.content = "Content is required";
    return e;
  };

  const handleSave = async () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true); setApiErr("");
    try {
      if (editing) { await api.put(`/api/announcements/${editing.id}`, form); }
      else         { await api.post("/api/announcements", form); }
      closeModal(); load();
    } catch (err) {
      setApiErr(err.response?.data?.error || "Save failed");
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this announcement?")) return;
    try { await api.delete(`/api/announcements/${id}`); load(); }
    catch (err) { alert(err.response?.data?.error || "Delete failed"); }
  };

  return (
    <div>
      <div style={s.header}>
        <div><h1 style={s.pageTitle}>Announcements</h1><p style={s.sub}>Post notices and updates for the school</p></div>
        <button style={s.addBtn} onClick={openAdd}>+ New Announcement</button>
      </div>

      {loading ? <div style={s.loading}>Loading…</div> : (
        <div style={s.list}>
          {list.length === 0
            ? <div style={s.empty}>No announcements yet. Create one!</div>
            : list.map((a) => {
              const p = PRIORITY[a.priority] || PRIORITY.low;
              return (
                <div key={a.id} style={s.card}>
                  <div style={s.cardLeft}>
                    <div style={{ ...s.priorityDot, background: p.color }} />
                  </div>
                  <div style={s.cardBody}>
                    <div style={s.cardTop}>
                      <h3 style={s.cardTitle}>{a.title}</h3>
                      <span style={{ ...s.priorityBadge, background: p.bg, color: p.color }}>{p.label}</span>
                    </div>
                    <p style={s.cardContent}>{a.content}</p>
                    <div style={s.cardMeta}>📅 {a.date}</div>
                  </div>
                  <div style={s.cardActions}>
                    <button style={s.editBtn}  onClick={() => openEdit(a)}>✏️ Edit</button>
                    <button style={s.delBtn}   onClick={() => handleDelete(a.id)}>🗑️</button>
                  </div>
                </div>
              );
            })
          }
        </div>
      )}

      <Modal isOpen={modal} onClose={closeModal} title={editing ? "Edit Announcement" : "New Announcement"}>
        {apiErr && <div style={s.errBanner}>{apiErr}</div>}

        <div style={s.mField}>
          <label style={s.mLabel}>Title</label>
          <input style={{ ...s.mInput, ...(errors.title ? s.mInputErr : {}) }} type="text" placeholder="e.g. Annual Sports Day" value={form.title}
            onChange={(e) => { setForm({ ...form, title: e.target.value }); setErrors({ ...errors, title:"" }); }} />
          {errors.title && <span style={s.mErr}>{errors.title}</span>}
        </div>

        <div style={s.mField}>
          <label style={s.mLabel}>Content</label>
          <textarea style={{ ...s.mInput, ...(errors.content ? s.mInputErr : {}), minHeight:100, resize:"vertical" }} placeholder="Write the announcement details…" value={form.content}
            onChange={(e) => { setForm({ ...form, content: e.target.value }); setErrors({ ...errors, content:"" }); }} />
          {errors.content && <span style={s.mErr}>{errors.content}</span>}
        </div>

        <div style={s.mField}>
          <label style={s.mLabel}>Priority</label>
          <select style={s.mInput} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>

        <div style={s.mActions}>
          <button style={s.cancelBtn} onClick={closeModal}>Cancel</button>
          <button style={{ ...s.saveBtn, opacity: saving ? 0.7 : 1 }} onClick={handleSave} disabled={saving}>{saving ? "Posting…" : editing ? "Update" : "Post"}</button>
        </div>
      </Modal>
    </div>
  );
}

const s = {
  header:       { display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:24 },
  pageTitle:    { fontSize:28, fontWeight:700, color:"#1a1a2e", margin:0 },
  sub:          { color:"#888", marginTop:4, fontSize:14 },
  addBtn:       { background:"linear-gradient(135deg,#6c3483,#8e44ad)", color:"#fff", border:"none", padding:"11px 22px", borderRadius:9, fontSize:14, fontWeight:600, cursor:"pointer" },
  loading:      { textAlign:"center", padding:40, color:"#888" },
  empty:        { textAlign:"center", padding:60, color:"#aaa", background:"#fff", borderRadius:12 },
  list:         { display:"flex", flexDirection:"column", gap:14 },
  card:         { background:"#fff", borderRadius:12, padding:"20px 22px", boxShadow:"0 2px 12px rgba(0,0,0,.06)", display:"flex", gap:16, alignItems:"flex-start" },
  cardLeft:     { paddingTop:4 },
  priorityDot:  { width:10, height:10, borderRadius:"50%", flexShrink:0 },
  cardBody:     { flex:1 },
  cardTop:      { display:"flex", alignItems:"center", gap:12, marginBottom:8 },
  cardTitle:    { fontSize:17, fontWeight:700, color:"#1a1a2e", margin:0 },
  priorityBadge:{ padding:"3px 10px", borderRadius:20, fontSize:12, fontWeight:600, flexShrink:0 },
  cardContent:  { fontSize:14, color:"#555", lineHeight:1.65, margin:"0 0 10px" },
  cardMeta:     { fontSize:12, color:"#aaa" },
  cardActions:  { display:"flex", gap:8, flexShrink:0 },
  editBtn:      { background:"#f5f0fb", color:"#6c3483", border:"none", padding:"7px 14px", borderRadius:7, fontSize:13, cursor:"pointer", fontWeight:500 },
  delBtn:       { background:"#fdecea", color:"#c0392b", border:"none", padding:"7px 11px", borderRadius:7, fontSize:13, cursor:"pointer" },
  errBanner:    { background:"#fdecea", border:"1px solid #f5c6cb", color:"#c0392b", padding:"8px 12px", borderRadius:7, fontSize:13, marginBottom:16 },
  mField:       { marginBottom:16 },
  mLabel:       { display:"block", fontSize:13, fontWeight:600, color:"#444", marginBottom:5 },
  mInput:       { width:"100%", padding:"10px 13px", borderRadius:7, border:"1.5px solid #ddd", fontSize:14, outline:"none", boxSizing:"border-box", fontFamily:"inherit" },
  mInputErr:    { borderColor:"#e74c3c" },
  mErr:         { color:"#e74c3c", fontSize:12, marginTop:3, display:"block" },
  mActions:     { display:"flex", gap:10, marginTop:20, justifyContent:"flex-end" },
  cancelBtn:    { padding:"10px 20px", background:"#f5f5f5", border:"none", borderRadius:7, fontSize:14, cursor:"pointer" },
  saveBtn:      { padding:"10px 24px", background:"linear-gradient(135deg,#6c3483,#8e44ad)", color:"#fff", border:"none", borderRadius:7, fontSize:14, fontWeight:600, cursor:"pointer" },
};
