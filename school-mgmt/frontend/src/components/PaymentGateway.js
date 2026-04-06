import React, { useState, useEffect } from "react";

// ─── helpers ───────────────────────────────────────────────────────────────
const fmt = (n) => "₹" + Number(n).toLocaleString("en-IN");

const BANKS = [
  { id:"sbi",   name:"State Bank of India",   logo:"🏦", color:"#1a3c6e" },
  { id:"hdfc",  name:"HDFC Bank",              logo:"🔵", color:"#004c8f" },
  { id:"icici", name:"ICICI Bank",             logo:"🟠", color:"#b5371c" },
  { id:"axis",  name:"Axis Bank",              logo:"🟣", color:"#97144d" },
  { id:"kotak", name:"Kotak Mahindra Bank",    logo:"🔴", color:"#c0392b" },
  { id:"pnb",   name:"Punjab National Bank",   logo:"🟤", color:"#7d3c10" },
  { id:"bob",   name:"Bank of Baroda",         logo:"⬛", color:"#1a1a2e" },
  { id:"canara",name:"Canara Bank",            logo:"🟢", color:"#145a32" },
];

const UPI_APPS = [
  { id:"gpay",    name:"Google Pay",    icon:"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/Google_Pay_Logo.svg/512px-Google_Pay_Logo.svg.png",   color:"#4285f4" },
  { id:"phonepe", name:"PhonePe",       icon:"https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/PhonePe_Logo.svg/512px-PhonePe_Logo.svg.png",      color:"#5f259f" },
  { id:"paytm",   name:"Paytm",         icon:"https://upload.wikimedia.org/wikipedia/commons/thumb/4/42/Paytm_logo.png/512px-Paytm_logo.png",               color:"#00baf2" },
  { id:"bhim",    name:"BHIM UPI",      icon:"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/BHIM_SVG_Logo.svg/512px-BHIM_SVG_Logo.svg.png",     color:"#3b5998" },
  { id:"amazonpay",name:"Amazon Pay",   icon:"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Amazon_Pay_logo.svg/512px-Amazon_Pay_logo.svg.png", color:"#ff9900" },
  { id:"other",   name:"Other UPI",     icon:null, color:"#666" },
];

// ─── Spinner ───────────────────────────────────────────────────────────────
function Spinner() {
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", padding:"40px 0" }}>
      <div style={{
        width: 44, height: 44,
        border: "4px solid #e0e0e0",
        borderTop: "4px solid #2e86c1",
        borderRadius: "50%",
        animation: "spin 0.8s linear infinite"
      }}/>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─── Success Screen ────────────────────────────────────────────────────────
function SuccessScreen({ fee, method, receiptNo, onClose }) {
  const [count, setCount] = useState(5);
  useEffect(() => {
    const t = setInterval(() => setCount(c => {
      if (c <= 1) { clearInterval(t); onClose(); }
      return c - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [onClose]);

  return (
    <div style={ss.wrap}>
      <div style={ss.circle}>
        <div style={ss.check}>✓</div>
      </div>
      <h2 style={ss.title}>Payment Successful!</h2>
      <p style={ss.sub}>Your payment has been processed successfully</p>

      <div style={ss.receipt}>
        <div style={ss.rRow}><span style={ss.rKey}>Amount Paid</span>  <span style={{...ss.rVal, color:"#27ae60", fontSize:20, fontWeight:800}}>{fmt(fee.amount)}</span></div>
        <div style={ss.rRow}><span style={ss.rKey}>Student</span>      <span style={ss.rVal}>{fee.studentName}</span></div>
        <div style={ss.rRow}><span style={ss.rKey}>Fee Type</span>     <span style={ss.rVal}>{fee.type}</span></div>
        <div style={ss.rRow}><span style={ss.rKey}>Payment Method</span><span style={ss.rVal}>{method}</span></div>
        <div style={ss.rRow}><span style={ss.rKey}>Receipt No</span>   <span style={{...ss.rVal, fontFamily:"monospace", background:"#f0f0f0", padding:"2px 8px", borderRadius:4}}>{receiptNo}</span></div>
        <div style={ss.rRow}><span style={ss.rKey}>Date & Time</span>  <span style={ss.rVal}>{new Date().toLocaleString("en-IN")}</span></div>
      </div>

      <button style={ss.btn} onClick={onClose}>
        Close ({count}s)
      </button>
      <p style={ss.hint}>💡 Download receipt from the fee records table</p>
      <style>{`
        @keyframes popIn { 0%{transform:scale(0);opacity:0} 60%{transform:scale(1.15)} 100%{transform:scale(1);opacity:1} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
      `}</style>
    </div>
  );
}

const ss = {
  wrap:    { textAlign:"center", padding:"20px 10px" },
  circle:  { width:80, height:80, borderRadius:"50%", background:"linear-gradient(135deg,#27ae60,#2ecc71)", margin:"0 auto 20px", display:"flex", alignItems:"center", justifyContent:"center", animation:"popIn .5s cubic-bezier(.175,.885,.32,1.275) both", boxShadow:"0 8px 30px rgba(39,174,96,.4)" },
  check:   { color:"#fff", fontSize:40, fontWeight:700, lineHeight:1 },
  title:   { fontSize:24, fontWeight:800, color:"#1a1a2e", marginBottom:6, animation:"fadeUp .4s .2s both" },
  sub:     { color:"#888", fontSize:15, marginBottom:24, animation:"fadeUp .4s .3s both" },
  receipt: { background:"#f9f9f9", borderRadius:12, padding:"18px 20px", textAlign:"left", marginBottom:24, animation:"fadeUp .4s .4s both" },
  rRow:    { display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderBottom:"1px solid #eee" },
  rKey:    { fontSize:13, color:"#888" },
  rVal:    { fontSize:14, fontWeight:600, color:"#1a1a2e" },
  btn:     { background:"linear-gradient(135deg,#1a5276,#2e86c1)", color:"#fff", border:"none", padding:"13px 36px", borderRadius:9, fontSize:16, fontWeight:600, cursor:"pointer", animation:"fadeUp .4s .5s both" },
  hint:    { fontSize:12, color:"#aaa", marginTop:12, animation:"fadeUp .4s .6s both" },
};

// ─── UPI Tab ───────────────────────────────────────────────────────────────
function UPITab({ fee, onSuccess }) {
  const [mode, setMode]         = useState("app"); // "app" | "id"
  const [selectedApp, setApp]   = useState(null);
  const [upiId, setUpiId]       = useState("");
  const [upiErr, setUpiErr]     = useState("");
  const [step, setStep]         = useState("select"); // select | verify | processing
  const [verifiedName, setVerifiedName] = useState("");

  const verifyUpi = () => {
    if (mode === "id") {
      if (!upiId.trim()) { setUpiErr("Enter a UPI ID"); return; }
      if (!upiId.includes("@")) { setUpiErr("Invalid UPI ID format (e.g. name@upi)"); return; }
    } else {
      if (!selectedApp) { setUpiErr("Select a UPI app to continue"); return; }
    }
    setUpiErr(""); setStep("verify");
    // Simulate name fetch
    setTimeout(() => {
      setVerifiedName("Ramesh Shah");
      setStep("verified");
    }, 1200);
  };

  const pay = () => {
    setStep("processing");
    setTimeout(() => {
      const rcpt = "UPI" + Date.now().toString().slice(-6);
      onSuccess({ paymentMode: "UPI", receiptNo: rcpt, paidDate: new Date().toISOString().split("T")[0] }, mode === "app" ? (selectedApp?.name || "UPI App") : `UPI (${upiId})`);
    }, 2000);
  };

  return (
    <div>
      {/* Mode toggle */}
      <div style={u.tabs}>
        <button style={{ ...u.tab, ...(mode==="app"?u.tabActive:{}) }} onClick={() => { setMode("app"); setStep("select"); setUpiErr(""); }}>UPI Apps</button>
        <button style={{ ...u.tab, ...(mode==="id"?u.tabActive:{}) }}  onClick={() => { setMode("id");  setStep("select"); setUpiErr(""); }}>Enter UPI ID</button>
      </div>

      {mode === "app" && step !== "processing" && (
        <div>
          <p style={u.hint}>Select your preferred UPI app</p>
          <div style={u.appGrid}>
            {UPI_APPS.map(app => (
              <div key={app.id} style={{ ...u.appCard, ...(selectedApp?.id===app.id?u.appActive:{}) }} onClick={() => { setApp(app); setStep("select"); setUpiErr(""); }}>
                {app.icon
                  ? <img src={app.icon} alt={app.name} style={u.appImg} onError={e => { e.target.style.display="none"; }} />
                  : <div style={{ ...u.appFallback, background:app.color }}>💳</div>
                }
                <div style={u.appName}>{app.name}</div>
                {selectedApp?.id===app.id && <div style={u.appTick}>✓</div>}
              </div>
            ))}
          </div>
          {upiErr && <div style={u.err}>{upiErr}</div>}
          <button style={u.proceedBtn} onClick={verifyUpi}>Continue with {selectedApp?.name||"UPI App"}</button>
        </div>
      )}

      {mode === "id" && step !== "processing" && (
        <div>
          <p style={u.hint}>Enter your UPI ID to pay</p>
          <div style={u.upiIdWrap}>
            <input style={{ ...u.upiInput, ...(upiErr?{borderColor:"#e74c3c"}:{}) }}
              placeholder="yourname@upi / 9876543210@paytm"
              value={upiId}
              onChange={e => { setUpiId(e.target.value); setUpiErr(""); setStep("select"); }}
            />
            <div style={u.upiIcon}>@</div>
          </div>
          {upiErr && <div style={u.err}>{upiErr}</div>}
          {step === "verify" && <div style={u.verifying}><Spinner /></div>}
          {step === "verified" && (
            <div style={u.verifiedBox}>
              <span style={u.verifiedIcon}>✓</span>
              <div><div style={{fontWeight:600,fontSize:14}}>{verifiedName}</div><div style={{color:"#888",fontSize:12}}>UPI ID verified</div></div>
            </div>
          )}
          <button style={u.proceedBtn} onClick={step === "verified" ? pay : verifyUpi}>
            {step === "verified" ? `Pay ${fmt(fee.amount)}` : "Verify & Continue"}
          </button>
        </div>
      )}

      {(step === "verified" && mode === "app") && (
        <div style={u.qrBox}>
          <div style={u.qrCode}>
            <div style={u.qrInner}>
              {[...Array(5)].map((_,i) => <div key={i} style={{display:"flex",gap:4}}>{[...Array(5)].map((_,j)=><div key={j} style={{width:14,height:14,background:((i+j)%3===0)?"#1a1a2e":"transparent",borderRadius:2}}/>)}</div>)}
            </div>
          </div>
          <p style={{fontSize:14,color:"#555",textAlign:"center",marginTop:12}}>Scan with <strong>{selectedApp?.name}</strong> to pay <strong>{fmt(fee.amount)}</strong></p>
          <p style={{fontSize:12,color:"#aaa",textAlign:"center"}}>Or open your UPI app and approve the payment request</p>
          <button style={u.proceedBtn} onClick={pay}>✅ I've Paid via {selectedApp?.name}</button>
        </div>
      )}

      {step === "processing" && (
        <div style={{textAlign:"center",padding:"20px 0"}}>
          <Spinner />
          <p style={{color:"#555",fontSize:15,marginTop:8}}>Processing your UPI payment…</p>
          <p style={{color:"#aaa",fontSize:13}}>Please do not close this window</p>
        </div>
      )}
    </div>
  );
}

const u = {
  tabs:        { display:"flex", background:"#f0f2f5", borderRadius:9, padding:3, marginBottom:20 },
  tab:         { flex:1, padding:"9px", border:"none", background:"transparent", borderRadius:7, fontSize:14, fontWeight:500, color:"#888", cursor:"pointer" },
  tabActive:   { background:"#fff", color:"#1a1a2e", fontWeight:600, boxShadow:"0 1px 4px rgba(0,0,0,.1)" },
  hint:        { color:"#888", fontSize:13, marginBottom:14 },
  appGrid:     { display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:16 },
  appCard:     { border:"2px solid #eee", borderRadius:12, padding:"14px 8px", display:"flex", flexDirection:"column", alignItems:"center", gap:6, cursor:"pointer", transition:"all .15s", position:"relative" },
  appActive:   { border:"2px solid #2e86c1", background:"#eaf4fb" },
  appImg:      { width:40, height:40, objectFit:"contain" },
  appFallback: { width:40, height:40, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20 },
  appName:     { fontSize:11, fontWeight:600, color:"#444", textAlign:"center" },
  appTick:     { position:"absolute", top:6, right:8, background:"#2e86c1", color:"#fff", width:18, height:18, borderRadius:"50%", fontSize:10, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700 },
  upiIdWrap:   { position:"relative", marginBottom:14 },
  upiInput:    { width:"100%", padding:"12px 40px 12px 14px", borderRadius:9, border:"1.5px solid #ddd", fontSize:15, outline:"none", boxSizing:"border-box" },
  upiIcon:     { position:"absolute", right:14, top:"50%", transform:"translateY(-50%)", fontWeight:700, color:"#888", fontSize:18 },
  verifying:   { marginBottom:10 },
  verifiedBox: { display:"flex", alignItems:"center", gap:10, background:"#eafaf1", border:"1.5px solid #27ae60", borderRadius:9, padding:"10px 14px", marginBottom:14 },
  verifiedIcon:{ width:28, height:28, borderRadius:"50%", background:"#27ae60", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, fontSize:14, flexShrink:0 },
  proceedBtn:  { width:"100%", padding:"13px", background:"linear-gradient(135deg,#1a5276,#2e86c1)", color:"#fff", border:"none", borderRadius:9, fontSize:15, fontWeight:600, cursor:"pointer", marginTop:8 },
  err:         { color:"#e74c3c", fontSize:13, marginBottom:10, padding:"8px 12px", background:"#fdecea", borderRadius:7 },
  qrBox:       { display:"flex", flexDirection:"column", alignItems:"center", padding:"10px 0" },
  qrCode:      { width:120, height:120, border:"3px solid #1a1a2e", borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center" },
  qrInner:     { display:"flex", flexDirection:"column", gap:4 },
};

// ─── Net Banking Tab ───────────────────────────────────────────────────────
function NetBankingTab({ fee, onSuccess }) {
  const [selectedBank, setBank] = useState(null);
  const [step, setStep]         = useState("select"); // select | login | otp | processing
  const [nbForm, setNbForm]     = useState({ userId:"", password:"" });
  const [otp, setOtp]           = useState(["","","","","",""]);
  const [err, setErr]           = useState("");
  const [search, setSearch]     = useState("");

  const filtered = BANKS.filter(b => b.name.toLowerCase().includes(search.toLowerCase()));

  const proceedToLogin = () => {
    if (!selectedBank) { setErr("Please select a bank"); return; }
    setErr(""); setStep("login");
  };

  const submitLogin = () => {
    if (!nbForm.userId.trim() || !nbForm.password.trim()) { setErr("Enter User ID and Password"); return; }
    setErr(""); setStep("otp");
  };

  const submitOtp = () => {
    const full = otp.join("");
    if (full.length < 6) { setErr("Enter the complete 6-digit OTP"); return; }
    setErr(""); setStep("processing");
    setTimeout(() => {
      const rcpt = "NB" + Date.now().toString().slice(-6);
      onSuccess({ paymentMode:"Net Banking", receiptNo:rcpt, paidDate:new Date().toISOString().split("T")[0] }, `Net Banking (${selectedBank.name})`);
    }, 2200);
  };

  const handleOtpKey = (i, val) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp]; next[i] = val;
    setOtp(next);
    if (val && i < 5) document.getElementById(`otp-${i+1}`)?.focus();
    if (!val && i > 0) document.getElementById(`otp-${i-1}`)?.focus();
  };

  if (step === "processing") return (
    <div style={{textAlign:"center",padding:"30px 0"}}>
      <Spinner />
      <p style={{color:"#555",fontSize:15,marginTop:8}}>Connecting to {selectedBank?.name}…</p>
      <p style={{color:"#aaa",fontSize:13}}>Verifying and processing your payment</p>
    </div>
  );

  if (step === "otp") return (
    <div>
      <div style={nb.bankHeader}>
        <span style={{fontSize:24}}>{selectedBank.logo}</span>
        <div><div style={{fontWeight:700,fontSize:15}}>{selectedBank.name}</div><div style={{fontSize:12,color:"#888"}}>Secure Net Banking</div></div>
      </div>
      <p style={nb.otpHint}>🔒 OTP sent to your registered mobile number ending in **43</p>
      <div style={nb.otpRow}>
        {otp.map((d,i) => (
          <input key={i} id={`otp-${i}`} style={nb.otpBox} maxLength={1} value={d}
            onChange={e => handleOtpKey(i, e.target.value)}
            onKeyDown={e => e.key==="Backspace" && !d && i>0 && document.getElementById(`otp-${i-1}`)?.focus()}
          />
        ))}
      </div>
      {err && <div style={nb.err}>{err}</div>}
      <div style={nb.timerRow}><span style={{color:"#888",fontSize:13}}>OTP valid for</span><span style={{fontWeight:700,color:"#e74c3c"}}>5:00</span></div>
      <button style={nb.btn} onClick={submitOtp}>Verify OTP & Pay {fmt(fee.amount)}</button>
      <p style={nb.resend}>Didn't receive OTP? <span style={{color:"#2e86c1",cursor:"pointer",fontWeight:600}}>Resend</span></p>
    </div>
  );

  if (step === "login") return (
    <div>
      <div style={nb.bankHeader}>
        <span style={{fontSize:28}}>{selectedBank.logo}</span>
        <div><div style={{fontWeight:700,fontSize:16}}>{selectedBank.name}</div><div style={{color:"#888",fontSize:13}}>Secure Login</div></div>
      </div>
      <div style={{marginBottom:16}}>
        <label style={nb.label}>User ID / Customer ID</label>
        <input style={{...nb.input,...(err&&!nbForm.userId?{borderColor:"#e74c3c"}:{})}} placeholder="Enter your Net Banking User ID" value={nbForm.userId} onChange={e=>setNbForm({...nbForm,userId:e.target.value})} />
      </div>
      <div style={{marginBottom:16}}>
        <label style={nb.label}>Password</label>
        <input style={{...nb.input,...(err&&!nbForm.password?{borderColor:"#e74c3c"}:{})}} type="password" placeholder="Enter your Net Banking Password" value={nbForm.password} onChange={e=>setNbForm({...nbForm,password:e.target.value})} />
      </div>
      {err && <div style={nb.err}>{err}</div>}
      <div style={nb.secureNote}>🔒 Your credentials are 256-bit SSL encrypted and never stored</div>
      <button style={nb.btn} onClick={submitLogin}>Login & Proceed to Pay</button>
      <button style={nb.backBtn} onClick={() => setStep("select")}>← Change Bank</button>
    </div>
  );

  return (
    <div>
      <p style={nb.hint}>Select your bank to pay via Net Banking</p>
      <input style={nb.bankSearch} placeholder="🔍 Search bank…" value={search} onChange={e=>setSearch(e.target.value)} />
      <div style={nb.bankGrid}>
        {filtered.map(b => (
          <div key={b.id} style={{...nb.bankCard,...(selectedBank?.id===b.id?nb.bankActive:{})}} onClick={()=>{setBank(b);setErr("");}}>
            <span style={{fontSize:22}}>{b.logo}</span>
            <div style={{fontSize:12,fontWeight:600,color:"#333",textAlign:"center",lineHeight:1.3}}>{b.name.replace(" Bank","")}</div>
            {selectedBank?.id===b.id && <div style={nb.tick}>✓</div>}
          </div>
        ))}
      </div>
      {err && <div style={nb.err}>{err}</div>}
      <button style={nb.btn} onClick={proceedToLogin}>Proceed to Net Banking</button>
    </div>
  );
}

const nb = {
  hint:       { color:"#888", fontSize:13, marginBottom:12 },
  bankSearch: { width:"100%", padding:"10px 14px", borderRadius:8, border:"1.5px solid #ddd", fontSize:14, outline:"none", boxSizing:"border-box", marginBottom:14 },
  bankGrid:   { display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:8, maxHeight:220, overflowY:"auto", marginBottom:16 },
  bankCard:   { border:"2px solid #eee", borderRadius:10, padding:"12px 6px", display:"flex", flexDirection:"column", alignItems:"center", gap:6, cursor:"pointer", transition:"all .15s", position:"relative" },
  bankActive: { border:"2px solid #2e86c1", background:"#eaf4fb" },
  tick:       { position:"absolute", top:5, right:5, background:"#2e86c1", color:"#fff", width:16, height:16, borderRadius:"50%", fontSize:9, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700 },
  bankHeader: { display:"flex", alignItems:"center", gap:14, background:"#f9f9f9", borderRadius:10, padding:"14px", marginBottom:20, border:"1px solid #eee" },
  label:      { display:"block", fontSize:13, fontWeight:600, color:"#444", marginBottom:5 },
  input:      { width:"100%", padding:"11px 14px", borderRadius:8, border:"1.5px solid #ddd", fontSize:14, outline:"none", boxSizing:"border-box" },
  secureNote: { background:"#eafaf1", border:"1px solid #a9dfbf", color:"#1e8449", padding:"10px 14px", borderRadius:8, fontSize:13, marginBottom:16 },
  btn:        { width:"100%", padding:"13px", background:"linear-gradient(135deg,#1a5276,#2e86c1)", color:"#fff", border:"none", borderRadius:9, fontSize:15, fontWeight:600, cursor:"pointer", marginBottom:10 },
  backBtn:    { width:"100%", padding:"10px", background:"transparent", border:"1.5px solid #ddd", color:"#666", borderRadius:9, fontSize:14, cursor:"pointer" },
  err:        { color:"#e74c3c", fontSize:13, marginBottom:12, padding:"8px 12px", background:"#fdecea", borderRadius:7 },
  otpHint:    { color:"#555", fontSize:14, marginBottom:18, background:"#eaf4fb", padding:"10px 14px", borderRadius:8 },
  otpRow:     { display:"flex", gap:10, justifyContent:"center", marginBottom:16 },
  otpBox:     { width:44, height:52, textAlign:"center", fontSize:22, fontWeight:700, border:"2px solid #ddd", borderRadius:9, outline:"none", color:"#1a1a2e" },
  timerRow:   { display:"flex", justifyContent:"space-between", marginBottom:16 },
  resend:     { textAlign:"center", fontSize:13, color:"#888", marginTop:10 },
};

// ─── Card Tab ──────────────────────────────────────────────────────────────
function CardTab({ fee, onSuccess, cardType }) {
  const [form, setForm]     = useState({ number:"", name:"", expiry:"", cvv:"" });
  const [errors, setErrors] = useState({});
  const [flipped, setFlipped] = useState(false);
  const [step, setStep]     = useState("fill"); // fill | processing

  const formatNumber = (v) => v.replace(/\D/g,"").slice(0,16).replace(/(.{4})/g,"$1 ").trim();
  const formatExpiry = (v) => {
    const d = v.replace(/\D/g,"").slice(0,4);
    return d.length > 2 ? d.slice(0,2)+"/"+d.slice(2) : d;
  };

  const detectNetwork = (num) => {
    const d = num.replace(/\s/g,"");
    if (/^4/.test(d)) return { name:"VISA", color:"#1a1f71", gradient:"linear-gradient(135deg,#1a1f71,#4056a1)" };
    if (/^5[1-5]/.test(d)) return { name:"Mastercard", color:"#eb001b", gradient:"linear-gradient(135deg,#2d2d2d,#555)" };
    if (/^6/.test(d)) return { name:"RuPay", color:"#006a4e", gradient:"linear-gradient(135deg,#006a4e,#00a651)" };
    if (/^3[47]/.test(d)) return { name:"Amex", color:"#007bc1", gradient:"linear-gradient(135deg,#007bc1,#0099e6)" };
    return { name:"CARD", color:"#666", gradient:"linear-gradient(135deg,#434343,#222)" };
  };

  const network = detectNetwork(form.number);
  const displayNum = form.number || "•••• •••• •••• ••••";
  const displayName = form.name || "CARD HOLDER NAME";
  const displayExpiry = form.expiry || "MM/YY";

  const validate = () => {
    const e = {};
    const num = form.number.replace(/\s/g,"");
    if (num.length < 16) e.number = "Enter a valid 16-digit card number";
    if (!form.name.trim()) e.name = "Cardholder name required";
    const [m,y] = (form.expiry||"").split("/");
    if (!m||!y||+m>12||+m<1||+("20"+y)<new Date().getFullYear()) e.expiry = "Enter a valid expiry date";
    if (form.cvv.length < 3) e.cvv = "Enter valid CVV";
    return e;
  };

  const pay = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setStep("processing");
    setTimeout(() => {
      const rcpt = (cardType==="credit"?"CC":"DC") + Date.now().toString().slice(-6);
      const masked = "****" + form.number.replace(/\s/g,"").slice(-4);
      onSuccess({ paymentMode: cardType==="credit"?"Credit Card":"Debit Card", receiptNo:rcpt, paidDate:new Date().toISOString().split("T")[0] }, `${cardType==="credit"?"Credit":"Debit"} Card (${network.name} ${masked})`);
    }, 2500);
  };

  if (step === "processing") return (
    <div style={{textAlign:"center",padding:"30px 0"}}>
      <Spinner />
      <p style={{color:"#555",fontSize:15,marginTop:8}}>Authorizing your {cardType} card…</p>
      <p style={{color:"#aaa",fontSize:13}}>Processing {fmt(fee.amount)} securely</p>
    </div>
  );

  return (
    <div>
      {/* Card Preview */}
      <div style={cd.cardScene} onClick={() => setFlipped(!flipped)}>
        <div style={{...cd.cardBody, background:network.gradient, transform:flipped?"rotateY(180deg)":"rotateY(0)", transition:"transform 0.6s", transformStyle:"preserve-3d", position:"relative"}}>
          {/* Front */}
          <div style={{...cd.cardFace, backfaceVisibility:"hidden"}}>
            <div style={cd.cardTop}>
              <div style={cd.chipWrap}><div style={cd.chip}/></div>
              <div style={cd.networkLabel}>{network.name}</div>
            </div>
            <div style={cd.cardNumber}>{displayNum}</div>
            <div style={cd.cardBottom}>
              <div><div style={cd.cardLabel}>Card Holder</div><div style={cd.cardVal}>{displayName}</div></div>
              <div><div style={cd.cardLabel}>Expires</div><div style={cd.cardVal}>{displayExpiry}</div></div>
            </div>
          </div>
          {/* Back */}
          <div style={{...cd.cardFace, ...cd.cardBack, backfaceVisibility:"hidden", transform:"rotateY(180deg)"}}>
            <div style={cd.magStripe}/>
            <div style={cd.cvvStripe}>
              <div style={cd.cvvLabel}>CVV</div>
              <div style={cd.cvvVal}>{form.cvv||"•••"}</div>
            </div>
          </div>
        </div>
      </div>
      <p style={{textAlign:"center",fontSize:12,color:"#aaa",marginBottom:16}}>Click card to flip</p>

      {/* Form */}
      <div style={cd.field}>
        <label style={cd.label}>Card Number</label>
        <input style={{...cd.input,...(errors.number?cd.inputErr:{})}} placeholder="1234 5678 9012 3456" value={form.number}
          onChange={e => { setForm({...form,number:formatNumber(e.target.value)}); setErrors({...errors,number:""}); }} maxLength={19} />
        {errors.number && <span style={cd.err}>{errors.number}</span>}
      </div>
      <div style={cd.field}>
        <label style={cd.label}>Name on Card</label>
        <input style={{...cd.input,...(errors.name?cd.inputErr:{})}} placeholder="RAMESH SHAH" value={form.name}
          onChange={e => { setForm({...form,name:e.target.value.toUpperCase()}); setErrors({...errors,name:""}); }} />
        {errors.name && <span style={cd.err}>{errors.name}</span>}
      </div>
      <div style={cd.row2}>
        <div style={cd.field}>
          <label style={cd.label}>Expiry Date</label>
          <input style={{...cd.input,...(errors.expiry?cd.inputErr:{})}} placeholder="MM/YY" value={form.expiry}
            onChange={e => { setForm({...form,expiry:formatExpiry(e.target.value)}); setErrors({...errors,expiry:""}); }} maxLength={5} />
          {errors.expiry && <span style={cd.err}>{errors.expiry}</span>}
        </div>
        <div style={cd.field}>
          <label style={cd.label}>CVV</label>
          <input style={{...cd.input,...(errors.cvv?cd.inputErr:{})}} placeholder="•••" type="password" maxLength={4} value={form.cvv}
            onFocus={() => setFlipped(true)} onBlur={() => setFlipped(false)}
            onChange={e => { setForm({...form,cvv:e.target.value.replace(/\D/g,"")}); setErrors({...errors,cvv:""}); }} />
          {errors.cvv && <span style={cd.err}>{errors.cvv}</span>}
        </div>
      </div>
      <div style={cd.secureRow}>🔒 Secured by 256-bit SSL Encryption &nbsp;|&nbsp; PCI-DSS Compliant</div>
      <button style={cd.payBtn} onClick={pay}>Pay {fmt(fee.amount)} Securely</button>
    </div>
  );
}

const cd = {
  cardScene:  { perspective:1000, marginBottom:8 },
  cardBody:   { width:"100%", maxWidth:340, margin:"0 auto", height:190, borderRadius:16, padding:"20px 24px", boxShadow:"0 20px 40px rgba(0,0,0,.25)", boxSizing:"border-box", cursor:"pointer" },
  cardFace:   { position:"absolute", inset:0, padding:"20px 24px", borderRadius:16, display:"flex", flexDirection:"column", justifyContent:"space-between" },
  cardBack:   { background:"rgba(0,0,0,0.1)" },
  cardTop:    { display:"flex", justifyContent:"space-between", alignItems:"center" },
  chipWrap:   {},
  chip:       { width:36, height:28, background:"linear-gradient(135deg,#d4a843,#f0d060)", borderRadius:5, border:"1px solid rgba(255,255,255,0.3)" },
  networkLabel:{ color:"rgba(255,255,255,0.9)", fontSize:16, fontWeight:700, letterSpacing:1 },
  cardNumber: { color:"#fff", fontSize:18, fontWeight:600, letterSpacing:3, fontFamily:"monospace" },
  cardBottom: { display:"flex", justifyContent:"space-between" },
  cardLabel:  { color:"rgba(255,255,255,0.6)", fontSize:10, textTransform:"uppercase", letterSpacing:1 },
  cardVal:    { color:"#fff", fontSize:13, fontWeight:600, marginTop:3 },
  magStripe:  { height:44, background:"#333", marginTop:20, borderRadius:4 },
  cvvStripe:  { background:"#f5f5f5", margin:"16px 0", padding:"10px 14px", borderRadius:4, display:"flex", justifyContent:"space-between", alignItems:"center" },
  cvvLabel:   { fontSize:12, color:"#888" },
  cvvVal:     { fontFamily:"monospace", fontSize:18, fontWeight:700, letterSpacing:4, color:"#333" },
  field:      { marginBottom:16 },
  row2:       { display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 },
  label:      { display:"block", fontSize:13, fontWeight:600, color:"#444", marginBottom:5 },
  input:      { width:"100%", padding:"11px 14px", borderRadius:8, border:"1.5px solid #ddd", fontSize:15, outline:"none", boxSizing:"border-box" },
  inputErr:   { borderColor:"#e74c3c" },
  err:        { color:"#e74c3c", fontSize:12, marginTop:3, display:"block" },
  secureRow:  { fontSize:12, color:"#888", textAlign:"center", marginBottom:16, padding:"8px", background:"#f9f9f9", borderRadius:7 },
  payBtn:     { width:"100%", padding:"14px", background:"linear-gradient(135deg,#1a5276,#2e86c1)", color:"#fff", border:"none", borderRadius:9, fontSize:16, fontWeight:700, cursor:"pointer" },
};

// ─── Main PaymentGateway component ─────────────────────────────────────────
const TABS = [
  { id:"upi",     label:"UPI",         icon:"📱" },
  { id:"netbank", label:"Net Banking", icon:"🏦" },
  { id:"credit",  label:"Credit Card", icon:"💳" },
  { id:"debit",   label:"Debit Card",  icon:"🏧" },
];

export default function PaymentGateway({ fee, onSuccess, onCancel }) {
  const [activeTab, setTab] = useState("upi");
  const [done, setDone]     = useState(false);
  const [doneData, setDoneData] = useState(null);

  const handleSuccess = (payData, methodLabel) => {
    setDoneData({ payData, methodLabel });
    setDone(true);
  };

  const handleClose = () => {
    if (doneData) onSuccess(doneData.payData);
    else onCancel();
  };

  return (
    <div style={pg.wrap}>
      {/* Header */}
      <div style={pg.header}>
        <div>
          <div style={pg.amount}>{fmt(fee.amount)}</div>
          <div style={pg.meta}>{fee.studentName} · {fee.type}</div>
        </div>
        <div style={pg.secure}>🔒 Secure Payment</div>
      </div>

      {done ? (
        <SuccessScreen fee={fee} method={doneData.methodLabel} receiptNo={doneData.payData.receiptNo} onClose={handleClose} />
      ) : (
        <>
          {/* Tab bar */}
          <div style={pg.tabs}>
            {TABS.map(t => (
              <button key={t.id} style={{...pg.tab,...(activeTab===t.id?pg.tabActive:{})}} onClick={() => setTab(t.id)}>
                <span style={{fontSize:18}}>{t.icon}</span>
                <span style={{fontSize:12,fontWeight:600}}>{t.label}</span>
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div style={pg.content}>
            {activeTab==="upi"     && <UPITab         fee={fee} onSuccess={handleSuccess} />}
            {activeTab==="netbank" && <NetBankingTab  fee={fee} onSuccess={handleSuccess} />}
            {activeTab==="credit"  && <CardTab        fee={fee} onSuccess={handleSuccess} cardType="credit" />}
            {activeTab==="debit"   && <CardTab        fee={fee} onSuccess={handleSuccess} cardType="debit" />}
          </div>

          {/* Footer */}
          <div style={pg.footer}>
            <button style={pg.cancelBtn} onClick={onCancel}>Cancel Payment</button>
            <div style={pg.powered}>Powered by EduPay Gateway</div>
          </div>
        </>
      )}
    </div>
  );
}

const pg = {
  wrap:      { fontFamily:"'Segoe UI',sans-serif" },
  header:    { display:"flex", justifyContent:"space-between", alignItems:"flex-start", background:"linear-gradient(135deg,#1a5276,#2e86c1)", borderRadius:12, padding:"18px 20px", marginBottom:20, color:"#fff" },
  amount:    { fontSize:28, fontWeight:800, letterSpacing:-0.5 },
  meta:      { fontSize:13, opacity:0.8, marginTop:4 },
  secure:    { fontSize:12, background:"rgba(255,255,255,0.15)", padding:"6px 12px", borderRadius:20, display:"flex", alignItems:"center", gap:4 },
  tabs:      { display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:6, marginBottom:20 },
  tab:       { display:"flex", flexDirection:"column", alignItems:"center", gap:4, padding:"10px 4px", border:"2px solid #eee", borderRadius:10, background:"#fff", cursor:"pointer", transition:"all .15s" },
  tabActive: { border:"2px solid #2e86c1", background:"#eaf4fb", color:"#1a5276" },
  content:   { minHeight:320 },
  footer:    { display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:20, paddingTop:16, borderTop:"1px solid #f0f0f0" },
  cancelBtn: { background:"transparent", border:"1.5px solid #ddd", color:"#888", padding:"8px 18px", borderRadius:8, fontSize:13, cursor:"pointer" },
  powered:   { fontSize:11, color:"#aaa" },
};
