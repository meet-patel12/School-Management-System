import React, { useEffect, useState, useCallback } from "react";
import Modal from "../components/Modal";
import { useAuth } from "../context/AuthContext";
import api from "../api";

const EMPTY = { name:"", email:"", rollNo:"", class:"", phone:"", dob:"", address:"", parentId:"" };

export default function Students() {
  const { isAdmin, isTeacher, role } = useAuth();
  const canEdit   = isAdmin;
  const canViewAll= isAdmin || isTeacher;

  const [students, setStudents] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState("");
  const [sortBy,   setSortBy]   = useState("name");
  const [modal,    setModal]    = useState(false);
  const [editing,  setEditing]  = useState(null);
  const [viewing,  setViewing]  = useState(null);
  const [viewModal,setViewModal]= useState(false);
  const [form,     setForm]     = useState(EMPTY);
  const [errors,   setErrors]   = useState({});
  const [apiErr,   setApiErr]   = useState("");
  const [saving,   setSaving]   = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api.get("/api/students", { params:{ search, sortBy } })
      .then(r => setStudents(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [search, sortBy]);

  useEffect(() => { load(); }, [load]);

  const pageTitle = role==="student" ? "My Profile" : role==="parent" ? "My Children" : role==="teacher" ? "My Students" : "Students";

  const openAdd  = () => { setEditing(null); setForm(EMPTY); setErrors({}); setApiErr(""); setModal(true); };
  const openEdit = (s) => { setEditing(s); setForm({name:s.name,email:s.email,rollNo:s.rollNo,class:s.class,phone:s.phone,dob:s.dob,address:s.address,parentId:s.parentId||""}); setErrors({}); setApiErr(""); setModal(true); };
  const openView = (s) => { setViewing(s); setViewModal(true); };

  const validate = () => {
    const e={};
    if(!form.name.trim())  e.name="Name required";
    if(!form.email.trim()) e.email="Email required";
    if(!form.rollNo.trim())e.rollNo="Roll No required";
    if(!form.class.trim()) e.class="Class required";
    return e;
  };

  const handleSave = async () => {
    const e=validate(); if(Object.keys(e).length){setErrors(e);return;}
    setSaving(true); setApiErr("");
    try {
      if(editing) await api.put(`/api/students/${editing.id}`,form);
      else        await api.post("/api/students",form);
      setModal(false); load();
    } catch(err){ setApiErr(err.response?.data?.error||"Save failed"); }
    finally{ setSaving(false); }
  };

  const handleDelete = async (id) => {
    if(!window.confirm("Delete this student?")) return;
    try { await api.delete(`/api/students/${id}`); load(); }
    catch(err){ alert(err.response?.data?.error||"Delete failed"); }
  };

  const fld = (key) => ({ value:form[key]||"", onChange:(e)=>{setForm({...form,[key]:e.target.value});setErrors({...errors,[key]:""}); } });

  const attColor = (a) => a>=90?"#27ae60":a>=75?"#e67e22":"#e74c3c";
  const avgGrade = (grades={}) => {
    const vals=Object.values(grades); return vals.length?Math.round(vals.reduce((a,b)=>a+b,0)/vals.length):0;
  };

  return (
    <div>
      <div style={s.header}>
        <div>
          <h1 style={s.pageTitle}>{pageTitle}</h1>
          <p style={s.sub}>{canViewAll ? `${students.length} student${students.length!==1?"s":""}` : "Your academic information"}</p>
        </div>
        {canEdit && <button style={s.addBtn} onClick={openAdd}>+ Add Student</button>}
      </div>

      {canViewAll && (
        <div style={s.toolbar}>
          <input style={s.search} placeholder="🔍  Search name, email, roll no…" value={search} onChange={e=>setSearch(e.target.value)}/>
          <select style={s.sel} value={sortBy} onChange={e=>setSortBy(e.target.value)}>
            <option value="name">Sort: Name</option>
            <option value="rollNo">Sort: Roll No</option>
            <option value="attendance">Sort: Attendance</option>
          </select>
        </div>
      )}

      {loading ? <div style={s.loading}>Loading…</div> : (
        <div style={s.grid}>
          {students.length===0
            ? <div style={s.empty}>No students found</div>
            : students.map(st=>{
              const avg = avgGrade(st.grades);
              return (
                <div key={st.id} style={s.card}>
                  <div style={s.cardTop}>
                    <div style={{...s.avatar,background:"linear-gradient(135deg,#1a5276,#2e86c1)"}}>{st.name[0]}</div>
                    <div style={{flex:1}}>
                      <div style={s.name}>{st.name}</div>
                      <div style={s.meta}>{st.email}</div>
                    </div>
                    <span style={s.classBadge}>{st.class}</span>
                  </div>
                  <div style={s.divider}/>
                  <div style={s.infoGrid}>
                    <div style={s.infoItem}><div style={s.infoLbl}>Roll No</div><div style={s.infoVal}>{st.rollNo}</div></div>
                    <div style={s.infoItem}><div style={s.infoLbl}>📞 Phone</div><div style={s.infoVal}>{st.phone||"—"}</div></div>
                    <div style={s.infoItem}>
                      <div style={s.infoLbl}>Attendance</div>
                      <div style={{...s.infoVal,fontWeight:800,color:attColor(st.attendance)}}>{st.attendance}%</div>
                    </div>
                    <div style={s.infoItem}>
                      <div style={s.infoLbl}>Avg Marks</div>
                      <div style={{...s.infoVal,fontWeight:800,color:avg>=80?"#27ae60":avg>=60?"#e67e22":"#e74c3c"}}>{avg}/100</div>
                    </div>
                  </div>
                  {/* Grades strip */}
                  <div style={s.gradesRow}>
                    {Object.entries(st.grades||{}).map(([sub,m])=>(
                      <div key={sub} style={{...s.gradeChip,background:m>=80?"#eafaf1":m>=60?"#fef9e7":"#fdecea",color:m>=80?"#1e8449":m>=60?"#b7770d":"#c0392b"}}>
                        <div style={{fontSize:10}}>{sub.slice(0,3)}</div>
                        <div style={{fontWeight:800,fontSize:14}}>{m}</div>
                      </div>
                    ))}
                  </div>
                  <div style={s.cardActions}>
                    <button style={s.viewBtn} onClick={()=>openView(st)}>👁 Details</button>
                    {canEdit && <>
                      <button style={s.editBtn} onClick={()=>openEdit(st)}>✏️ Edit</button>
                      <button style={s.delBtn}  onClick={()=>handleDelete(st.id)}>🗑️</button>
                    </>}
                  </div>
                </div>
              );
            })
          }
        </div>
      )}

      {/* View Modal */}
      <Modal isOpen={viewModal} onClose={()=>setViewModal(false)} title="Student Details">
        {viewing && (
          <div>
            <div style={vm.top}>
              <div style={{...s.avatar,width:64,height:64,fontSize:28,background:"linear-gradient(135deg,#1a5276,#2e86c1)"}}>{viewing.name[0]}</div>
              <div>
                <div style={{fontSize:20,fontWeight:700}}>{viewing.name}</div>
                <div style={{color:"#888",marginTop:4}}>{viewing.email}</div>
                <span style={s.classBadge}>Class {viewing.class} · Roll {viewing.rollNo}</span>
              </div>
            </div>
            <div style={vm.grid}>
              {[["📞 Phone",viewing.phone||"—"],["🎂 Date of Birth",viewing.dob||"—"],["📍 Address",viewing.address||"—"]].map(([l,v])=>(
                <div key={l} style={vm.item}><div style={vm.lbl}>{l}</div><div style={vm.val}>{v}</div></div>
              ))}
              <div style={vm.item}><div style={vm.lbl}>📋 Attendance</div><div style={{...vm.val,fontWeight:800,fontSize:20,color:attColor(viewing.attendance)}}>{viewing.attendance}%</div></div>
            </div>
            <div style={{marginTop:20}}>
              <div style={{fontWeight:700,marginBottom:12,color:"#1a1a2e"}}>📊 Subject Grades</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10}}>
                {Object.entries(viewing.grades||{}).map(([sub,m])=>(
                  <div key={sub} style={{background:m>=80?"#eafaf1":m>=60?"#fef9e7":"#fdecea",borderRadius:10,padding:"12px",textAlign:"center"}}>
                    <div style={{fontSize:12,color:"#666",marginBottom:4}}>{sub}</div>
                    <div style={{fontWeight:800,fontSize:24,color:m>=80?"#1e8449":m>=60?"#b7770d":"#c0392b"}}>{m}</div>
                    <div style={{fontSize:11,color:"#aaa"}}>/ 100</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add/Edit Modal — admin only */}
      {canEdit && (
        <Modal isOpen={modal} onClose={()=>setModal(false)} title={editing?"Edit Student":"Add Student"}>
          {apiErr && <div style={s.errBanner}>{apiErr}</div>}
          <div style={s.formGrid}>
            {[
              {key:"name",   label:"Full Name", type:"text", placeholder:"Aarav Shah",        req:true},
              {key:"email",  label:"Email",     type:"email",placeholder:"aarav@school.edu",  req:true},
              {key:"rollNo", label:"Roll No",   type:"text", placeholder:"101",                req:true},
              {key:"class",  label:"Class",     type:"text", placeholder:"10-A",               req:true},
              {key:"phone",  label:"Phone",     type:"text", placeholder:"9876543210"},
              {key:"dob",    label:"Date of Birth",type:"date",placeholder:""},
              {key:"address",label:"Address",   type:"text", placeholder:"12 MG Road"},
            ].map(({key,label,type,placeholder,req})=>(
              <div key={key} style={s.mField}>
                <label style={s.mLabel}>{label}{req&&<span style={{color:"#e74c3c"}}> *</span>}</label>
                <input style={{...s.mInput,...(errors[key]?{borderColor:"#e74c3c"}:{})}} type={type} placeholder={placeholder} {...fld(key)}/>
                {errors[key]&&<span style={s.fErr}>{errors[key]}</span>}
              </div>
            ))}
          </div>
          <div style={s.mActions}>
            <button style={s.cancelBtn} onClick={()=>setModal(false)}>Cancel</button>
            <button style={{...s.saveBtn,opacity:saving?.7:1}} onClick={handleSave} disabled={saving}>{saving?"Saving…":editing?"Update":"Add Student"}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

const s={
  header:{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:24},
  pageTitle:{fontSize:28,fontWeight:700,color:"#1a1a2e",margin:0},
  sub:{color:"#888",marginTop:4,fontSize:14},
  addBtn:{background:"linear-gradient(135deg,#1a5276,#2e86c1)",color:"#fff",border:"none",padding:"11px 22px",borderRadius:9,fontSize:14,fontWeight:600,cursor:"pointer"},
  toolbar:{display:"flex",gap:14,marginBottom:20},
  search:{flex:1,padding:"11px 16px",borderRadius:9,border:"1.5px solid #ddd",fontSize:14,outline:"none"},
  sel:{padding:"11px 14px",borderRadius:9,border:"1.5px solid #ddd",fontSize:14,background:"#fff",cursor:"pointer"},
  loading:{textAlign:"center",padding:40,color:"#888"},
  empty:{textAlign:"center",padding:60,color:"#aaa",background:"#fff",borderRadius:12,gridColumn:"1/-1"},
  grid:{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(290px,1fr))",gap:18},
  card:{background:"#fff",borderRadius:14,padding:20,boxShadow:"0 2px 12px rgba(0,0,0,.06)"},
  cardTop:{display:"flex",alignItems:"center",gap:12,marginBottom:14},
  avatar:{width:48,height:48,borderRadius:"50%",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:20,flexShrink:0},
  name:{fontSize:16,fontWeight:700,color:"#1a1a2e"},
  meta:{fontSize:13,color:"#888",marginTop:2},
  classBadge:{background:"#eafaf1",color:"#145a32",padding:"3px 10px",borderRadius:20,fontSize:12,fontWeight:600,flexShrink:0},
  divider:{height:1,background:"#f5f5f5",marginBottom:12},
  infoGrid:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12},
  infoItem:{background:"#f9f9f9",borderRadius:8,padding:"8px 10px"},
  infoLbl:{fontSize:11,color:"#aaa",marginBottom:3},
  infoVal:{fontSize:13,fontWeight:600,color:"#333"},
  gradesRow:{display:"flex",gap:6,flexWrap:"wrap",marginBottom:14},
  gradeChip:{borderRadius:7,padding:"5px 9px",textAlign:"center",minWidth:44},
  cardActions:{display:"flex",gap:8},
  viewBtn:{flex:1,background:"#eaf4fb",color:"#1a5276",border:"none",padding:"8px",borderRadius:7,fontSize:12,cursor:"pointer",fontWeight:500},
  editBtn:{flex:1,background:"#f5f5f5",color:"#555",border:"none",padding:"8px",borderRadius:7,fontSize:12,cursor:"pointer",fontWeight:500},
  delBtn:{background:"#fdecea",color:"#c0392b",border:"none",padding:"8px 11px",borderRadius:7,fontSize:12,cursor:"pointer"},
  errBanner:{background:"#fdecea",border:"1px solid #f5c6cb",color:"#c0392b",padding:"8px 12px",borderRadius:7,fontSize:13,marginBottom:16},
  formGrid:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 16px"},
  mField:{marginBottom:16},
  mLabel:{display:"block",fontSize:13,fontWeight:600,color:"#444",marginBottom:5},
  mInput:{width:"100%",padding:"10px 13px",borderRadius:7,border:"1.5px solid #ddd",fontSize:14,outline:"none",boxSizing:"border-box"},
  fErr:{color:"#e74c3c",fontSize:12,marginTop:3,display:"block"},
  mActions:{display:"flex",gap:10,marginTop:20,justifyContent:"flex-end"},
  cancelBtn:{padding:"10px 20px",background:"#f5f5f5",border:"none",borderRadius:7,fontSize:14,cursor:"pointer"},
  saveBtn:{padding:"10px 24px",background:"linear-gradient(135deg,#1a5276,#2e86c1)",color:"#fff",border:"none",borderRadius:7,fontSize:14,fontWeight:600,cursor:"pointer"},
};
const vm={
  top:{display:"flex",alignItems:"center",gap:16,marginBottom:20},
  grid:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12},
  item:{background:"#f9f9f9",borderRadius:8,padding:"12px 14px"},
  lbl:{fontSize:12,color:"#aaa",fontWeight:600,marginBottom:4},
  val:{fontSize:14,color:"#333",fontWeight:500},
};
