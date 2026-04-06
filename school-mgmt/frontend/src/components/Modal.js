import React from "react";

export default function Modal({ isOpen, onClose, title, children, wide }) {
  if (!isOpen) return null;
  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={{ ...s.modal, maxWidth: wide ? 600 : 480 }} onClick={e => e.stopPropagation()}>
        <div style={s.header}>
          <h3 style={s.title}>{title}</h3>
          <button style={s.closeBtn} onClick={onClose}>✕</button>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
}

const s = {
  overlay: { position:"fixed",inset:0,background:"rgba(0,0,0,.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20 },
  modal:   { background:"#fff",borderRadius:16,padding:"28px 30px",width:"100%",boxShadow:"0 20px 60px rgba(0,0,0,.25)",maxHeight:"92vh",overflowY:"auto" },
  header:  { display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:22 },
  title:   { fontSize:18,fontWeight:700,color:"#1a1a2e",margin:0 },
  closeBtn:{ background:"transparent",border:"none",fontSize:18,cursor:"pointer",color:"#888",padding:4 },
};
