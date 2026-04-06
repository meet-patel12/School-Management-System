import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api";

const MODE_ICON  = { "UPI":"📱", "Net Banking":"🏦", "Credit Card":"💳", "Debit Card":"💳" };
const MODE_COLOR = { "UPI":"#8e44ad", "Net Banking":"#2e86c1", "Credit Card":"#e67e22", "Debit Card":"#27ae60" };

export default function PaymentHistory() {
  const { role } = useAuth();
  const [txns,    setTxns]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");
  const [search,  setSearch]  = useState("");
  const [filter,  setFilter]  = useState("");

  useEffect(() => {
    api.get("/api/fees/transactions")
      .then(r => setTxns(r.data))
      .catch(err => setError(err.response?.data?.error || "Failed to load transactions"))
      .finally(() => setLoading(false));
  }, []);

  const fmt = n => "₹" + Number(n).toLocaleString("en-IN");

  const filtered = txns.filter(t => {
    const q = search.toLowerCase();
    const matchSearch = !search || t.studentName?.toLowerCase().includes(q) || t.receiptNo?.toLowerCase().includes(q) || t.feeType?.toLowerCase().includes(q);
    const matchFilter = !filter || t.paymentMode === filter;
    return matchSearch && matchFilter;
  });

  const totalPaid = filtered.reduce((s, t) => s + (t.amount || 0), 0);

  return (
    <div>
      <div style={s.header}>
        <div>
          <h1 style={s.pageTitle}>Payment History</h1>
          <p style={s.sub}>{txns.length} total transaction{txns.length !== 1 ? "s" : ""}</p>
        </div>
      </div>

      {/* Summary strip */}
      {!loading && txns.length > 0 && (
        <div style={s.summaryRow}>
          {[
            { label:"Total Collected",  value:fmt(txns.reduce((s,t)=>s+t.amount,0)), icon:"💰", color:"#27ae60", bg:"#eafaf1" },
            { label:"Transactions",     value:txns.length,                            icon:"📋", color:"#2e86c1", bg:"#eaf4fb" },
            { label:"UPI Payments",     value:txns.filter(t=>t.paymentMode==="UPI").length, icon:"📱", color:"#8e44ad", bg:"#f5eef8" },
            { label:"Card Payments",    value:txns.filter(t=>t.paymentMode?.includes("Card")).length, icon:"💳", color:"#e67e22", bg:"#fef5e7" },
          ].map(c => (
            <div key={c.label} style={{ ...s.sumCard, background:c.bg, borderLeft:`4px solid ${c.color}` }}>
              <span style={s.sumIcon}>{c.icon}</span>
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
        <input style={s.search} placeholder="🔍  Search student, receipt, fee type…" value={search} onChange={e => setSearch(e.target.value)} />
        <select style={s.select} value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">All Payment Modes</option>
          <option value="UPI">UPI</option>
          <option value="Net Banking">Net Banking</option>
          <option value="Credit Card">Credit Card</option>
          <option value="Debit Card">Debit Card</option>
        </select>
        {filtered.length > 0 && <div style={s.totalBadge}>Showing: {fmt(totalPaid)}</div>}
      </div>

      {/* Error */}
      {error && <div style={s.errBox}>⚠️ {error} — Make sure MongoDB is running and connected.</div>}

      {/* Table */}
      {loading ? (
        <div style={s.loading}><div style={s.spinner} /><p>Loading from MongoDB…</p></div>
      ) : filtered.length === 0 ? (
        <div style={s.empty}>
          <div style={{ fontSize:48, marginBottom:12 }}>📭</div>
          <div style={{ fontSize:16, fontWeight:600, color:"#555" }}>No payment transactions found</div>
          <div style={{ fontSize:13, color:"#aaa", marginTop:6 }}>
            {txns.length === 0
              ? "Payments will appear here after fees are paid. Requires MongoDB to be connected."
              : "Try adjusting your search or filter."}
          </div>
        </div>
      ) : (
        <div style={s.tableWrap}>
          <table style={s.table}>
            <thead>
              <tr>
                {["Receipt No","Student","Class","Fee Type","Amount","Payment Mode","Paid By","Date & Time","Status"].map(h => (
                  <th key={h} style={s.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(t => {
                const modeColor = MODE_COLOR[t.paymentMode] || "#888";
                const modeIcon  = MODE_ICON[t.paymentMode]  || "💸";
                const paidAt    = t.paidAt ? new Date(t.paidAt) : null;
                return (
                  <tr key={t._id} style={s.tr}>
                    <td style={s.td}>
                      <span style={s.receipt}>{t.receiptNo}</span>
                    </td>
                    <td style={s.td}>
                      <div style={s.nameCell}>
                        <div style={s.mini}>{t.studentName?.[0]}</div>
                        <div>
                          <div style={{ fontWeight:600, fontSize:13 }}>{t.studentName}</div>
                          <div style={{ fontSize:11, color:"#aaa" }}>{t.feeType}</div>
                        </div>
                      </div>
                    </td>
                    <td style={s.td}><span style={s.classBadge}>{t.studentClass}</span></td>
                    <td style={s.td}>{t.feeType}</td>
                    <td style={{ ...s.td, fontWeight:800, color:"#1a1a2e", fontSize:14 }}>{fmt(t.amount)}</td>
                    <td style={s.td}>
                      <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                        <span style={{ ...s.modeBadge, background: modeColor + "18", color: modeColor, border:`1px solid ${modeColor}33` }}>
                          {modeIcon} {t.paymentMode}
                        </span>
                      </div>
                      {/* Extra detail */}
                      {t.upiApp   && <div style={s.subDetail}>via {t.upiApp}</div>}
                      {t.bankName && <div style={s.subDetail}>{t.bankName}</div>}
                      {t.cardLast4 && <div style={s.subDetail}>•••• {t.cardLast4} {t.cardNetwork}</div>}
                    </td>
                    <td style={s.td}>
                      <div style={{ fontWeight:600, fontSize:13 }}>{t.paidBy || "—"}</div>
                      <div style={{ fontSize:11, color:"#aaa", textTransform:"capitalize" }}>{t.paidByRole}</div>
                    </td>
                    <td style={s.td}>
                      <div style={{ fontSize:13, fontWeight:500 }}>
                        {paidAt ? paidAt.toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" }) : t.paidDate}
                      </div>
                      <div style={{ fontSize:11, color:"#aaa" }}>
                        {paidAt ? paidAt.toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit" }) : ""}
                      </div>
                    </td>
                    <td style={s.td}>
                      <span style={{ ...s.statusBadge, background: t.status === "success" ? "#d5f5e3" : "#fdecea", color: t.status === "success" ? "#1e8449" : "#c0392b" }}>
                        {t.status === "success" ? "✅ Success" : "❌ Failed"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const s = {
  header:     { display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:24 },
  pageTitle:  { fontSize:28, fontWeight:700, color:"#1a1a2e", margin:0 },
  sub:        { color:"#888", marginTop:4, fontSize:14 },

  summaryRow: { display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:16, marginBottom:22 },
  sumCard:    { borderRadius:12, padding:"16px 18px", display:"flex", alignItems:"center", gap:12 },
  sumIcon:    { fontSize:24 },
  sumValue:   { fontSize:20, fontWeight:800 },
  sumLabel:   { fontSize:11, color:"#666", marginTop:2 },
  toolbar:    { display:"flex", gap:12, marginBottom:18, alignItems:"center" },
  search:     { flex:1, padding:"11px 16px", borderRadius:9, border:"1.5px solid #ddd", fontSize:14, outline:"none" },
  select:     { padding:"11px 16px", borderRadius:9, border:"1.5px solid #ddd", fontSize:14, background:"#fff", cursor:"pointer" },
  totalBadge: { padding:"8px 16px", background:"#eafaf1", border:"1px solid #a9dfbf", borderRadius:9, fontSize:13, fontWeight:700, color:"#1e8449", whiteSpace:"nowrap" },
  errBox:     { background:"#fef9e7", border:"1px solid #f9e79f", color:"#b7770d", padding:"12px 16px", borderRadius:10, marginBottom:18, fontSize:14 },
  loading:    { textAlign:"center", padding:60, color:"#888", display:"flex", flexDirection:"column", alignItems:"center", gap:12 },
  spinner:    { width:36, height:36, border:"4px solid #eee", borderTop:"4px solid #27ae60", borderRadius:"50%", animation:"spin .8s linear infinite" },
  empty:      { background:"#fff", borderRadius:12, padding:"60px 40px", textAlign:"center", boxShadow:"0 2px 12px rgba(0,0,0,.06)" },
  tableWrap:  { background:"#fff", borderRadius:12, boxShadow:"0 2px 12px rgba(0,0,0,.06)", overflow:"auto" },
  table:      { width:"100%", borderCollapse:"collapse", minWidth:1000 },
  th:         { padding:"12px 14px", textAlign:"left", fontSize:11, fontWeight:700, color:"#888", textTransform:"uppercase", letterSpacing:.5, borderBottom:"2px solid #f5f5f5", whiteSpace:"nowrap" },
  tr:         { borderBottom:"1px solid #f9f9f9" },
  td:         { padding:"12px 14px", fontSize:13, color:"#333", verticalAlign:"middle" },
  receipt:    { background:"#f0f0f0", color:"#555", padding:"3px 8px", borderRadius:5, fontSize:12, fontFamily:"monospace", fontWeight:600 },
  nameCell:   { display:"flex", alignItems:"center", gap:10 },
  mini:       { width:30, height:30, borderRadius:"50%", background:"#27ae60", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, fontSize:13, flexShrink:0 },
  classBadge: { background:"#eafaf1", color:"#145a32", padding:"3px 8px", borderRadius:6, fontSize:12, fontWeight:600 },
  modeBadge:  { padding:"4px 10px", borderRadius:20, fontSize:12, fontWeight:600, whiteSpace:"nowrap" },
  subDetail:  { fontSize:11, color:"#aaa", marginTop:3 },
  statusBadge:{ padding:"4px 10px", borderRadius:20, fontSize:12, fontWeight:600, whiteSpace:"nowrap" },
};
