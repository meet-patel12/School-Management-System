import React, { useEffect, useState, useCallback } from "react";
import Modal from "../components/Modal";
import { useAuth } from "../context/AuthContext";
import api from "../api";

const EMPTY = { name:"", email:"", subject:"", classes:"", phone:"", experience:"", qualification:"", salary:"", joinDate:"" };

export default function Teachers() {
  const { isAdmin, role } = useAuth();
  const canEdit = isAdmin;

  const [teachers, setTeachers] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState("");
  const [modal,    setModal]    = useState(false);
  const [viewing,  setViewing]  = useState(null);
  const [viewModal,setViewModal]= useState(false);
  const [editing,  setEditing]  = useState(null);
  const [form,     setForm]     = useState(EMPTY);
  const [errors,   setErrors]   = useState({});
  const [apiErr,   setApiErr]   = useState("");
  const [saving,   setSaving]   = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api.get("/api/teachers", { params:{ search } })
      .then(r => setTeachers(r.data))
      .catch(console.error)
      .finally(()=>setLoading(false));
  }, [search]);

  useEffect(()=>{ load(); },[load]);

  const pageTitle = role==="teacher" ? "My Profile" : "Teachers";
  const pageSub   = role==="student"||role==="parent" ? "Your teaching staff" : role==="teacher" ? "Your profile" : `${teachers.length} teacher${teachers.length!==1?"s":""}`;

  const openAdd  = () => { setEditing(null); setForm(EMPTY); setErrors({}); setApiErr(""); setModal(true); };
  const openEdit = (t) => { setEditing(t); setForm({name:t.name,email:t.email,subject:t.subject,classes:t.classes,phone:t.phone,experience:t.experience,qualification:t.qualification,salary:t.salary||"",joinDate:t.joinDate}); setErrors({}); setApiErr(""); setModal(true); };
  const openView = (t) => { setViewing(t); setViewModal(true); };

  const validate = () => {
    const e={};
    if(!form.name.trim())   e.name="Name required";
    if(!form.email.trim())  e.email="Email required";
    if(!form.subject.trim())e.subject="Subject required";
    return e;
  };

  const handleSave = async () => {
    const e=validate(); if(Object.keys(e).length){setErrors(e);return;}
    setSaving(true); setApiErr("");
    try {
      if(editing) await api.put(`/api/teachers/${editing.id}`,form);
      else        await api.post("/api/teachers",form);
      setModal(false); load();
    } catch(err){ setApiErr(err.response?.data?.error||"Save failed"); }
    finally{ setSaving(false); }
  };

  const handleDelete = async (id) => {
    if(!window.confirm("Delete this teacher?")) return;
    try { await api.delete(`/api/teachers/${id}`); load(); }
    catch(err){ alert(err.response?.data?.error||"Delete failed"); }
  };

  const fld=(key)=>({value:form[key]||"",onChange:(e)=>{setForm({...form,[key]:e.target.value});setErrors({...errors,[key]:""});}});

  const SUBJ_COLORS={"Mathematics":"#2e86c1","Science":"#27ae60","English":"#8e44ad","History":"#e67e22","Physics":"#c0392b","Chemistry":"#16a085","Biology":"#d35400"};
  const subColor=(sub)=>SUBJ_COLORS[sub]||"#555";

  return (
    <div>
      <div style={s.header}>
        <div><h1 style={s.pageTitle}>{pageTitle}</h1><p style={s.sub}>{pageSub}</p></div>
        {canEdit && <button style={s.addBtn} onClick={openAdd}>+ Add Teacher</button>}
      </div>

      {(canEdit||role==="student"||role==="parent") && (
        <div style={s.toolbar}>
          <input style={s.search} placeholder="🔍  Search by name or subject…" value={search} onChange={e=>setSearch(e.target.value)}/>
        </div>
      )}

      {loading ? <div style={s.loading}>Loading…</div> : (
        <div style={s.grid}>
          {teachers.length===0
            ? <div style={s.empty}>No teachers found</div>
            : teachers.map(t=>(
              <div key={t.id} style={s.card}>
                <div style={s.cardTop}>
                  <div style={{...s.avatar,background:`linear-gradient(135deg,${subColor(t.subject)},${subColor(t.subject)}99)`}}>{t.name[0]}</div>
                  <div style={{flex:1}}>
                    <div style={s.name}>{t.name}</div>
                    <div style={s.meta}>{t.email}</div>
                  </div>
                  <span style={{...s.subjBadge,background:subColor(t.subject)+"22",color:subColor(t.subject)}}>{t.subject}</span>
                </div>
                <div style={s.divider}/>
                <div style={s.infoGrid}>
                  <div style={s.infoItem}><div style={s.infoLbl}>📞 Phone</div><div style={s.infoVal}>{t.phone||"—"}</div></div>
                  <div style={s.infoItem}><div style={s.infoLbl}>⏳ Experience</div><div style={s.infoVal}>{t.experience||"—"}</div></div>
                  <div style={s.infoItem}><div style={s.infoLbl}>🏫 Classes</div><div style={s.infoVal}>{t.classes||"—"}</div></div>
                  <div style={s.infoItem}><div style={s.infoLbl}>🎓 Qualification</div><div style={s.infoVal}>{t.qualification||"—"}</div></div>
                  {/* Salary only shown if present (admin only from API) */}
                  {t.salary && <div style={{...s.infoItem,gridColumn:"1/-1",background:"#eafaf1"}}><div style={s.infoLbl}>💰 Salary</div><div style={{...s.infoVal,color:"#27ae60",fontWeight:800}}>₹{Number(t.salary).toLocaleString("en-IN")}/mo</div></div>}
                </div>
                <div style={s.cardActions}>
                  <button style={s.viewBtn} onClick={()=>openView(t)}>👁 View</button>
                  {canEdit && <>
                    <button style={s.editBtn} onClick={()=>openEdit(t)}>✏️ Edit</button>
                    <button style={s.delBtn}  onClick={()=>handleDelete(t.id)}>🗑️</button>
                  </>}
                </div>
              </div>
            ))
          }
        </div>
      )}

      {/* View Modal */}
      <Modal isOpen={viewModal} onClose={()=>setViewModal(false)} title="Teacher Details">
        {viewing && (
          <div>
            <div style={vm.top}>
              <div style={{...s.avatar,width:64,height:64,fontSize:28,background:`linear-gradient(135deg,${subColor(viewing.subject)},${subColor(viewing.subject)}88)`}}>{viewing.name[0]}</div>
              <div>
                <div style={{fontSize:20,fontWeight:700}}>{viewing.name}</div>
                <div style={{color:"#888",marginTop:4}}>{viewing.email}</div>
                <span style={{...s.subjBadge,background:subColor(viewing.subject)+"22",color:subColor(viewing.subject)}}>{viewing.subject}</span>
              </div>
            </div>
            <div style={vm.grid}>
              {[
                ["📞 Phone",       viewing.phone||"—"],
                ["🏫 Classes",     viewing.classes||"—"],
                ["🎓 Qualification",viewing.qualification||"—"],
                ["⏳ Experience",  viewing.experience||"—"],
                ["📅 Join Date",   viewing.joinDate||"—"],
              ].map(([l,v])=>(
                <div key={l} style={vm.item}><div style={vm.lbl}>{l}</div><div style={vm.val}>{v}</div></div>
              ))}
              {viewing.salary && (
                <div style={{...vm.item,background:"#eafaf1",gridColumn:"1/-1"}}>
                  <div style={vm.lbl}>💰 Monthly Salary</div>
                  <div style={{...vm.val,color:"#27ae60",fontWeight:800,fontSize:20}}>₹{Number(viewing.salary).toLocaleString("en-IN")}</div>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Add/Edit — admin only */}
      {canEdit && (
        <Modal isOpen={modal} onClose={()=>setModal(false)} title={editing?"Edit Teacher":"Add Teacher"}>
          {apiErr && <div style={s.errBanner}>{apiErr}</div>}
          <div style={s.formGrid}>
            {[
              {key:"name",          label:"Full Name",    type:"text",  req:true,  placeholder:"Dr. Rajesh Sharma"},
              {key:"email",         label:"Email",        type:"email", req:true,  placeholder:"rajesh@school.edu"},
              {key:"subject",       label:"Subject",      type:"text",  req:true,  placeholder:"Mathematics"},
              {key:"classes",       label:"Classes",      type:"text",  req:false, placeholder:"10-A, 10-B"},
              {key:"phone",         label:"Phone",        type:"text",  req:false, placeholder:"9111111111"},
              {key:"experience",    label:"Experience",   type:"text",  req:false, placeholder:"12 years"},
              {key:"qualification", label:"Qualification",type:"text",  req:false, placeholder:"M.Sc, B.Ed"},
              {key:"salary",        label:"Salary (₹)",  type:"number",req:false, placeholder:"55000"},
              {key:"joinDate",      label:"Join Date",    type:"date",  req:false, placeholder:""},
            ].map(({key,label,type,req,placeholder})=>(
              <div key={key} style={s.mField}>
                <label style={s.mLabel}>{label}{req&&<span style={{color:"#e74c3c"}}> *</span>}</label>
                <input style={{...s.mInput,...(errors[key]?{borderColor:"#e74c3c"}:{})}} type={type} placeholder={placeholder} {...fld(key)}/>
                {errors[key]&&<span style={s.fErr}>{errors[key]}</span>}
              </div>
            ))}
          </div>
          <div style={s.mActions}>
            <button style={s.cancelBtn} onClick={()=>setModal(false)}>Cancel</button>
            <button style={{...s.saveBtn,opacity:saving?.7:1}} onClick={handleSave} disabled={saving}>{saving?"Saving…":editing?"Update":"Add Teacher"}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

const s={header:{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:24},pageTitle:{fontSize:28,fontWeight:700,color:"#1a1a2e",margin:0},sub:{color:"#888",marginTop:4,fontSize:14},addBtn:{background:"linear-gradient(135deg,#145a32,#27ae60)",color:"#fff",border:"none",padding:"11px 22px",borderRadius:9,fontSize:14,fontWeight:600,cursor:"pointer"},toolbar:{display:"flex",gap:14,marginBottom:20},search:{flex:1,padding:"11px 16px",borderRadius:9,border:"1.5px solid #ddd",fontSize:14,outline:"none"},loading:{textAlign:"center",padding:40,color:"#888"},empty:{textAlign:"center",padding:60,color:"#aaa",background:"#fff",borderRadius:12,gridColumn:"1/-1"},grid:{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))",gap:18},card:{background:"#fff",borderRadius:14,padding:20,boxShadow:"0 2px 12px rgba(0,0,0,.06)"},cardTop:{display:"flex",alignItems:"center",gap:12,marginBottom:14},avatar:{width:48,height:48,borderRadius:"50%",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:20,flexShrink:0},name:{fontSize:16,fontWeight:700,color:"#1a1a2e"},meta:{fontSize:13,color:"#888",marginTop:2},subjBadge:{padding:"3px 10px",borderRadius:20,fontSize:12,fontWeight:600,flexShrink:0},divider:{height:1,background:"#f5f5f5",marginBottom:12},infoGrid:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:12},infoItem:{background:"#f9f9f9",borderRadius:8,padding:"8px 10px"},infoLbl:{fontSize:11,color:"#aaa",marginBottom:3},infoVal:{fontSize:13,fontWeight:600,color:"#333"},cardActions:{display:"flex",gap:8},viewBtn:{flex:1,background:"#f5f5f5",color:"#555",border:"none",padding:"8px",borderRadius:7,fontSize:12,cursor:"pointer",fontWeight:500},editBtn:{flex:1,background:"#eafaf1",color:"#145a32",border:"none",padding:"8px",borderRadius:7,fontSize:12,cursor:"pointer",fontWeight:500},delBtn:{background:"#fdecea",color:"#c0392b",border:"none",padding:"8px 11px",borderRadius:7,fontSize:12,cursor:"pointer"},errBanner:{background:"#fdecea",border:"1px solid #f5c6cb",color:"#c0392b",padding:"8px 12px",borderRadius:7,fontSize:13,marginBottom:16},formGrid:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 16px"},mField:{marginBottom:16},mLabel:{display:"block",fontSize:13,fontWeight:600,color:"#444",marginBottom:5},mInput:{width:"100%",padding:"10px 13px",borderRadius:7,border:"1.5px solid #ddd",fontSize:14,outline:"none",boxSizing:"border-box"},fErr:{color:"#e74c3c",fontSize:12,marginTop:3,display:"block"},mActions:{display:"flex",gap:10,marginTop:20,justifyContent:"flex-end"},cancelBtn:{padding:"10px 20px",background:"#f5f5f5",border:"none",borderRadius:7,fontSize:14,cursor:"pointer"},saveBtn:{padding:"10px 24px",background:"linear-gradient(135deg,#145a32,#27ae60)",color:"#fff",border:"none",borderRadius:7,fontSize:14,fontWeight:600,cursor:"pointer"}};
const vm={top:{display:"flex",alignItems:"center",gap:16,marginBottom:20},grid:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12},item:{background:"#f9f9f9",borderRadius:8,padding:"12px 14px"},lbl:{fontSize:12,color:"#aaa",fontWeight:600,marginBottom:4},val:{fontSize:14,color:"#333",fontWeight:500}};
