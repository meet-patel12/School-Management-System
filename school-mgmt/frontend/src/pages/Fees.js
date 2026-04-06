import React, { useEffect, useState, useCallback } from "react";
import Modal from "../components/Modal";
import PaymentGateway from "../components/PaymentGateway";
import { useAuth } from "../context/AuthContext";
import api from "../api";

const STATUS_STYLE = {
  paid:    { bg:"#d5f5e3", color:"#1e8449", label:"✅ Paid"    },
  pending: { bg:"#fef9e7", color:"#b7770d", label:"⏳ Pending" },
  overdue: { bg:"#fdecea", color:"#c0392b", label:"🔴 Overdue" },
};
const EMPTY_FEE = { studentId:"", type:"Tuition Fee", amount:"", dueDate:"", term:"Q1 2025" };
const FEE_TYPES = ["Tuition Fee","Lab Fee","Sports Fee","Library Fee","Transport Fee","Exam Fee","Other"];

export default function Fees() {
  const { isAdmin, isStudent, isParent } = useAuth();
  const canAdd    = isAdmin;
  const canDelete = isAdmin;
  const canPay    = isStudent || isParent;
  const pageTitle = isAdmin ? "Fee Management" : "My Fees";
  const pageSub   = isAdmin ? "Track, collect and manage student fees" : "View and pay your fees";

  const [fees,         setFees]         = useState([]);
  const [summary,      setSummary]      = useState(null);
  const [students,     setStudents]     = useState([]);   // only loaded for admin
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState("");
  const [search,       setSearch]       = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [addModal,     setAddModal]     = useState(false);
  const [payModal,     setPayModal]     = useState(false);
  const [payingFee,    setPayingFee]    = useState(null);
  const [form,         setForm]         = useState(EMPTY_FEE);
  const [errors,       setErrors]       = useState({});
  const [apiErr,       setApiErr]       = useState("");
  const [saving,       setSaving]       = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError("");

    // Build requests — only admin needs student list
    const requests = [
      api.get("/api/fees", { params: { search, status: filterStatus } }),
      api.get("/api/fees/summary"),
    ];
    if (isAdmin) {
      requests.push(api.get("/api/students"));
    }

    Promise.all(requests)
      .then(([feesRes, summaryRes, studentsRes]) => {
        setFees(feesRes.data);
        setSummary(summaryRes.data);
        if (studentsRes) setStudents(studentsRes.data);
      })
      .catch(err => {
        console.error(err);
        setError(err.response?.data?.error || "Failed to load fees");
      })
      .finally(() => setLoading(false));
  }, [search, filterStatus, isAdmin]);

  useEffect(() => { load(); }, [load]);

  const openPay = (fee) => { setPayingFee(fee); setPayModal(true); };

  const handlePaymentSuccess = async (payData) => {
    try {
      await api.put(`/api/fees/${payingFee.id}`, { status: "paid", ...payData });
    } catch (e) { console.error(e); }
    setPayModal(false);
    setPayingFee(null);
    load();
  };

  const handleAddFee = async () => {
    const e = {};
    if (!form.studentId)              e.studentId = "Select a student";
    if (!form.amount || isNaN(form.amount)) e.amount = "Valid amount required";
    if (!form.dueDate)                e.dueDate   = "Due date required";
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true); setApiErr("");
    try {
      await api.post("/api/fees", form);
      setAddModal(false); setForm(EMPTY_FEE); load();
    } catch (err) {
      setApiErr(err.response?.data?.error || "Failed to add fee");
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this fee record?")) return;
    try { await api.delete(`/api/fees/${id}`); load(); }
    catch (err) { alert(err.response?.data?.error || "Delete failed"); }
  };

  const fld = (key) => ({
    value: form[key] || "",
    onChange: (e) => { setForm({ ...form, [key]: e.target.value }); setErrors({ ...errors, [key]: "" }); }
  });

  const fmt = (n) => "₹" + Number(n).toLocaleString("en-IN");

  // ── Render ──────────────────────────────────────────────────────────────
  return (
    <div>
      {/* Page header */}
      <div style={s.header}>
        <div>
          <h1 style={s.pageTitle}>{pageTitle}</h1>
          <p style={s.sub}>{pageSub}</p>
        </div>
        {canAdd && (
          <button style={s.addBtn} onClick={() => { setForm(EMPTY_FEE); setErrors({}); setApiErr(""); setAddModal(true); }}>
            + Add Fee Record
          </button>
        )}
      </div>

      {/* Error banner */}
      {error && <div style={s.errBanner}>⚠️ {error}</div>}

      {/* Summary cards */}
      {summary && (
        <div style={s.summaryRow}>
          {[
            { label:"Total Collected", value:fmt(summary.collectedAmt), icon:"💰", color:"#27ae60", bg:"#eafaf1" },
            { label:"Pending Amount",  value:fmt(summary.pendingAmt),   icon:"⏳", color:"#b7770d", bg:"#fef9e7" },
            { label:"Overdue Amount",  value:fmt(summary.overdueAmt),   icon:"🔴", color:"#c0392b", bg:"#fdecea" },
            { label:"Total Records",   value:summary.total,             icon:"📋", color:"#2e86c1", bg:"#eaf4fb" },
          ].map(c => (
            <div key={c.label} style={{ ...s.sumCard, background:c.bg, borderLeft:`4px solid ${c.color}` }}>
              <div style={s.sumIcon}>{c.icon}</div>
              <div>
                <div style={{ ...s.sumValue, color:c.color }}>{c.value}</div>
                <div style={s.sumLabel}>{c.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Toolbar */}
      <div style={s.toolbar}>
        <input
          style={s.search}
          placeholder="🔍  Search student or receipt…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select style={s.select} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div style={s.loading}>Loading…</div>
      ) : (
        <div style={s.tableWrap}>
          <table style={s.table}>
            <thead>
              <tr>
                {["Student","Class","Fee Type","Amount","Term","Due Date","Paid Date","Status","Receipt","Actions"].map(h => (
                  <th key={h} style={s.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fees.length === 0 ? (
                <tr><td colSpan={10} style={s.empty}>No fee records found</td></tr>
              ) : (
                fees.map(f => {
                  const st = STATUS_STYLE[f.status] || STATUS_STYLE.pending;
                  return (
                    <tr key={f.id} style={s.tr}>
                      <td style={s.td}>
                        <div style={s.nameCell}>
                          <div style={s.mini}>{f.studentName[0]}</div>
                          <div>
                            <div style={{ fontWeight:600 }}>{f.studentName}</div>
                            <div style={{ fontSize:11, color:"#aaa" }}>{f.paymentMode || "—"}</div>
                          </div>
                        </div>
                      </td>
                      <td style={s.td}><span style={s.classBadge}>{f.class}</span></td>
                      <td style={s.td}>{f.type}</td>
                      <td style={{ ...s.td, fontWeight:700, color:"#1a1a2e" }}>{fmt(f.amount)}</td>
                      <td style={s.td}>{f.term}</td>
                      <td style={s.td}>{f.dueDate}</td>
                      <td style={s.td}>{f.paidDate || <span style={{ color:"#ccc" }}>—</span>}</td>
                      <td style={s.td}>
                        <span style={{ ...s.badge, background:st.bg, color:st.color }}>{st.label}</span>
                      </td>
                      <td style={s.td}>
                        {f.receiptNo
                          ? <span style={s.receipt}>{f.receiptNo}</span>
                          : <span style={{ color:"#ccc", fontSize:12 }}>—</span>
                        }
                      </td>
                      <td style={s.td}>
                        {f.status !== "paid" && canPay && (
                          <button style={s.payBtn} onClick={() => openPay(f)}>💳 Pay Now</button>
                        )}
                        {f.status === "paid" && (
                          <span style={s.paidTag}>✅ Done</span>
                        )}
                        {canDelete && (
                          <button style={s.delBtn2} onClick={() => handleDelete(f.id)} title="Delete">🗑️</button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Fee Modal — admin only */}
      {canAdd && (
        <Modal isOpen={addModal} onClose={() => setAddModal(false)} title="Add Fee Record">
          {apiErr && <div style={s.errBanner}>{apiErr}</div>}
          <div style={s.mField}>
            <label style={s.mLabel}>Student <span style={{ color:"#e74c3c" }}>*</span></label>
            <select
              style={{ ...s.mInput, ...(errors.studentId ? { borderColor:"#e74c3c" } : {}) }}
              value={form.studentId}
              onChange={e => { setForm({ ...form, studentId:e.target.value }); setErrors({ ...errors, studentId:"" }); }}
            >
              <option value="">— Select Student —</option>
              {students.map(st => (
                <option key={st.id} value={st.id}>{st.name} ({st.class} · {st.rollNo})</option>
              ))}
            </select>
            {errors.studentId && <span style={s.fErr}>{errors.studentId}</span>}
          </div>
          <div style={s.row2}>
            <div style={s.mField}>
              <label style={s.mLabel}>Fee Type</label>
              <select style={s.mInput} value={form.type} onChange={e => setForm({ ...form, type:e.target.value })}>
                {FEE_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div style={s.mField}>
              <label style={s.mLabel}>Amount (₹) <span style={{ color:"#e74c3c" }}>*</span></label>
              <input
                style={{ ...s.mInput, ...(errors.amount ? { borderColor:"#e74c3c" } : {}) }}
                type="number" placeholder="12000" {...fld("amount")}
              />
              {errors.amount && <span style={s.fErr}>{errors.amount}</span>}
            </div>
          </div>
          <div style={s.row2}>
            <div style={s.mField}>
              <label style={s.mLabel}>Due Date <span style={{ color:"#e74c3c" }}>*</span></label>
              <input
                style={{ ...s.mInput, ...(errors.dueDate ? { borderColor:"#e74c3c" } : {}) }}
                type="date" {...fld("dueDate")}
              />
              {errors.dueDate && <span style={s.fErr}>{errors.dueDate}</span>}
            </div>
            <div style={s.mField}>
              <label style={s.mLabel}>Term</label>
              <input style={s.mInput} type="text" placeholder="Q1 2025" {...fld("term")} />
            </div>
          </div>
          <div style={s.mActions}>
            <button style={s.cancelBtn} onClick={() => setAddModal(false)}>Cancel</button>
            <button
              style={{ ...s.saveBtn, opacity: saving ? 0.7 : 1 }}
              onClick={handleAddFee}
              disabled={saving}
            >
              {saving ? "Adding…" : "Add Fee"}
            </button>
          </div>
        </Modal>
      )}

      {/* Payment Gateway Modal — student & parent */}
      <Modal
        isOpen={payModal}
        onClose={() => { setPayModal(false); setPayingFee(null); }}
        title="Online Payment"
        wide
      >
        {payingFee && (
          <PaymentGateway
            fee={payingFee}
            onSuccess={handlePaymentSuccess}
            onCancel={() => { setPayModal(false); setPayingFee(null); }}
          />
        )}
      </Modal>
    </div>
  );
}

const s = {
  header:     { display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:24 },
  pageTitle:  { fontSize:28, fontWeight:700, color:"#1a1a2e", margin:0 },
  sub:        { color:"#888", marginTop:4, fontSize:14 },
  addBtn:     { background:"linear-gradient(135deg,#1a5276,#2e86c1)", color:"#fff", border:"none", padding:"11px 22px", borderRadius:9, fontSize:14, fontWeight:600, cursor:"pointer" },
  summaryRow: { display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:16, marginBottom:22 },
  sumCard:    { borderRadius:12, padding:"18px 20px", display:"flex", alignItems:"center", gap:14 },
  sumIcon:    { fontSize:28 },
  sumValue:   { fontSize:22, fontWeight:800 },
  sumLabel:   { fontSize:12, color:"#666", marginTop:2 },
  toolbar:    { display:"flex", gap:14, marginBottom:18 },
  search:     { flex:1, padding:"11px 16px", borderRadius:9, border:"1.5px solid #ddd", fontSize:14, outline:"none" },
  select:     { padding:"11px 16px", borderRadius:9, border:"1.5px solid #ddd", fontSize:14, background:"#fff", cursor:"pointer" },
  loading:    { textAlign:"center", padding:40, color:"#888" },
  tableWrap:  { background:"#fff", borderRadius:12, boxShadow:"0 2px 12px rgba(0,0,0,.06)", overflow:"auto" },
  table:      { width:"100%", borderCollapse:"collapse", minWidth:900 },
  th:         { padding:"13px 14px", textAlign:"left", fontSize:11, fontWeight:700, color:"#888", textTransform:"uppercase", letterSpacing:.5, borderBottom:"2px solid #f5f5f5", whiteSpace:"nowrap" },
  tr:         { borderBottom:"1px solid #f9f9f9" },
  td:         { padding:"12px 14px", fontSize:13, color:"#333", verticalAlign:"middle" },
  empty:      { textAlign:"center", padding:40, color:"#aaa" },
  nameCell:   { display:"flex", alignItems:"center", gap:10 },
  mini:       { width:30, height:30, borderRadius:"50%", background:"#2e86c1", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, fontSize:13, flexShrink:0 },
  classBadge: { background:"#eafaf1", color:"#145a32", padding:"3px 9px", borderRadius:6, fontSize:12, fontWeight:600 },
  badge:      { padding:"4px 10px", borderRadius:20, fontSize:12, fontWeight:600, whiteSpace:"nowrap" },
  receipt:    { background:"#f0f0f0", color:"#555", padding:"3px 8px", borderRadius:5, fontSize:12, fontFamily:"monospace" },
  payBtn:     { background:"linear-gradient(135deg,#1a5276,#2e86c1)", color:"#fff", border:"none", padding:"7px 14px", borderRadius:7, fontSize:12, cursor:"pointer", fontWeight:600, marginRight:6 },
  paidTag:    { fontSize:12, color:"#27ae60", fontWeight:600, marginRight:8 },
  delBtn2:    { background:"#fdecea", color:"#c0392b", border:"none", padding:"7px 10px", borderRadius:7, fontSize:12, cursor:"pointer" },
  errBanner:  { background:"#fdecea", border:"1px solid #f5c6cb", color:"#c0392b", padding:"8px 12px", borderRadius:7, fontSize:13, marginBottom:16 },
  mField:     { marginBottom:16 },
  mLabel:     { display:"block", fontSize:13, fontWeight:600, color:"#444", marginBottom:5 },
  mInput:     { width:"100%", padding:"10px 13px", borderRadius:7, border:"1.5px solid #ddd", fontSize:14, outline:"none", boxSizing:"border-box" },
  fErr:       { color:"#e74c3c", fontSize:12, marginTop:3, display:"block" },
  row2:       { display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 },
  mActions:   { display:"flex", gap:10, marginTop:20, justifyContent:"flex-end" },
  cancelBtn:  { padding:"10px 20px", background:"#f5f5f5", border:"none", borderRadius:7, fontSize:14, cursor:"pointer" },
  saveBtn:    { padding:"10px 24px", background:"linear-gradient(135deg,#1a5276,#2e86c1)", color:"#fff", border:"none", borderRadius:7, fontSize:14, fontWeight:600, cursor:"pointer" },
};
