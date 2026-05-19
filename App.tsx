import { useState, useRef, useCallback } from "react";

// ── Style tokens ─────────────────────────────────────────────────────────────
const S = {
  bg:       "#03050f",
  surface:  "#0a0d1f",
  surface2: "#0f1428",
  border:   "rgba(255,255,255,0.07)",
  accent:   "#4f6ef7",
  accent2:  "#a78bfa",
  accent3:  "#06d6a0",
  text:     "#e8eaf6",
  muted:    "#5a607a",
};
const syne:   React.CSSProperties = { fontFamily: "'Syne', sans-serif" };
const dmSans: React.CSSProperties = { fontFamily: "'DM Sans', sans-serif" };

type Page = "main" | "login" | "signup";

// ── Persistent user store (localStorage) ─────────────────────────────────────
const STORE_KEY = "clarifyai_users";

type UserRecord = { email: string; hash: string };

function getStore(): Record<string, UserRecord> {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || "{}"); } catch { return {}; }
}
function saveStore(store: Record<string, UserRecord>) {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}
function simpleHash(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h.toString(36);
}
function registerUser(username: string, email: string, password: string): { ok: boolean; msg: string } {
  const store = getStore();
  const u = username.trim(), e = email.trim().toLowerCase(), p = password;
  if (!u || !e || !p)                                   return { ok:false, msg:"All fields are required." };
  if (p.length < 6)                                     return { ok:false, msg:"Password must be at least 6 characters." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))           return { ok:false, msg:"Enter a valid email address." };
  if (store[u])                                         return { ok:false, msg:"Username already taken." };
  if (Object.values(store).some(v => v.email === e))    return { ok:false, msg:"Email already registered." };
  store[u] = { email: e, hash: simpleHash(p) };
  saveStore(store);
  return { ok:true, msg:"Account created!" };
}
function loginUser(username: string, password: string): { ok: boolean; msg: string } {
  const store = getStore();
  const rec = store[username.trim()];
  if (!rec || rec.hash !== simpleHash(password)) return { ok:false, msg:"Invalid username or password." };
  return { ok:true, msg:username.trim() };
}

// ── Shared: ambient orbs ─────────────────────────────────────────────────────
function Orbs() {
  return (
    <>
      <div style={{ position:"fixed", width:400, height:400, bottom:-100, right:-100, borderRadius:"50%", filter:"blur(80px)", background:"rgba(167,139,250,0.07)", pointerEvents:"none", zIndex:0 }} />
      <div style={{ position:"fixed", width:300, height:300, top:"40%", left:-100, borderRadius:"50%", filter:"blur(80px)", background:"rgba(6,214,160,0.05)", pointerEvents:"none", zIndex:0 }} />
    </>
  );
}

// ── Shared: footer ───────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer style={{ textAlign:"center", padding:28, borderTop:`1px solid ${S.border}`, color:S.muted, fontSize:"0.78rem", letterSpacing:"0.04em", marginTop:"auto", position:"relative", zIndex:1 }}>
      Built with <strong style={{ color:S.accent2, ...syne }}>ClarifyAI HD</strong>
      {" "}— Richardson-Lucy Deblur &nbsp;·&nbsp; CLAHE &nbsp;·&nbsp; OpenCV &nbsp;·&nbsp; FastAPI
    </footer>
  );
}

// ── Shared: nav ──────────────────────────────────────────────────────────────
function Nav({ currentUser, onLogin, onSignup, onLogout, extra, onLogoClick }: {
  currentUser: string | null;
  onLogin: () => void; onSignup: () => void; onLogout: () => void;
  extra?: React.ReactNode; onLogoClick?: () => void;
}) {
  return (
    <nav style={{ position:"sticky", top:0, zIndex:100, display:"flex", alignItems:"center", justifyContent:"space-between", padding:"18px 48px", background:"rgba(3,5,15,0.88)", backdropFilter:"blur(14px)", borderBottom:`1px solid ${S.border}` }}>
      <div style={{ display:"flex", alignItems:"center", gap:10, cursor:"pointer" }} onClick={onLogoClick}>
        <div style={{ width:32, height:32, borderRadius:8, background:"linear-gradient(135deg,#4f6ef7,#a78bfa)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 }}>✦</div>
        <span style={{ ...syne, fontWeight:800, fontSize:"1.4rem", letterSpacing:"-0.02em", color:S.text }}>Clarify<span style={{ color:S.accent2 }}>AI</span></span>
      </div>
      <span style={{ background:"linear-gradient(135deg,#4f6ef7,#a78bfa)", padding:"3px 10px", borderRadius:20, fontSize:"0.65rem", fontWeight:700, letterSpacing:"0.08em", textTransform:"uppercase", ...syne }}>HD Enhancer</span>
      <div style={{ display:"flex", alignItems:"center", gap:10 }}>
        {extra}
        {currentUser ? (
          <>
            <div style={{ display:"flex", alignItems:"center", gap:8, padding:"7px 14px", borderRadius:10, background:"rgba(79,110,247,0.08)", border:"1px solid rgba(79,110,247,0.25)" }}>
              <span style={{ width:8, height:8, borderRadius:"50%", background:S.accent3, display:"inline-block", boxShadow:`0 0 6px ${S.accent3}`, animation:"pulse 2s infinite" }} />
              <span style={{ fontSize:"0.85rem", color:S.accent2, fontWeight:600, ...syne }}>{currentUser}</span>
            </div>
            <button onClick={onLogout} style={{ padding:"8px 16px", borderRadius:10, border:`1px solid ${S.border}`, background:"transparent", color:S.muted, fontSize:"0.82rem", cursor:"pointer", ...dmSans }}>Log out</button>
          </>
        ) : (
          <>
            <button onClick={onLogin}  style={{ padding:"9px 20px", borderRadius:10, border:"1px solid rgba(79,110,247,0.35)", background:"transparent", color:S.accent2, fontSize:"0.88rem", fontWeight:600, cursor:"pointer", ...dmSans }}>Log in</button>
            <button onClick={onSignup} style={{ padding:"9px 20px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#4f6ef7,#a78bfa)", color:"#fff", fontSize:"0.88rem", fontWeight:600, cursor:"pointer", ...dmSans, boxShadow:"0 4px 18px rgba(79,110,247,0.35)" }}>Sign up</button>
          </>
        )}
      </div>
    </nav>
  );
}

// ── Shared: auth hero ────────────────────────────────────────────────────────
function AuthHero({ badge, title, sub }: { badge: string; title: React.ReactNode; sub: string }) {
  return (
    <div style={{ textAlign:"center", padding:"56px 24px 36px", position:"relative" }}>
      <div style={{ position:"absolute", top:-120, left:"50%", transform:"translateX(-50%)", width:700, height:350, background:"radial-gradient(ellipse,rgba(79,110,247,.12) 0%,transparent 70%)", pointerEvents:"none" }} />
      <div style={{ position:"relative" }}>
        <div style={{ display:"inline-flex", alignItems:"center", gap:8, border:"1px solid rgba(79,110,247,0.3)", background:"rgba(79,110,247,0.07)", padding:"5px 14px", borderRadius:100, fontSize:"0.75rem", letterSpacing:"0.06em", color:S.accent2, marginBottom:18, fontWeight:500 }}>
          <span style={{ width:5, height:5, borderRadius:"50%", background:S.accent3, display:"inline-block", animation:"pulse 2s infinite" }} />
          {badge}
        </div>
        <div style={{ ...syne, fontSize:"2rem", fontWeight:800, letterSpacing:"-0.03em", marginBottom:8, color:S.text }}>{title}</div>
        <p style={{ fontSize:"0.9rem", color:S.muted, fontWeight:300 }}>{sub}</p>
      </div>
    </div>
  );
}

// ── Shared: input field ──────────────────────────────────────────────────────
function Field({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <label style={{ display:"block", fontSize:"0.72rem", fontWeight:500, color:S.muted, letterSpacing:"0.09em", textTransform:"uppercase", marginBottom:8, ...syne }}>{label}</label>
      <input {...props}
        onFocus={e => { setFocused(true); props.onFocus?.(e); }}
        onBlur={e  => { setFocused(false); props.onBlur?.(e); }}
        style={{ width:"100%", padding:"13px 16px", background:S.surface2, borderRadius:12, border: focused ? "1px solid rgba(79,110,247,0.5)" : `1px solid ${S.border}`, boxShadow: focused ? "0 0 0 3px rgba(79,110,247,0.08)" : "none", color:S.text, fontSize:"0.92rem", outline:"none", transition:"all 0.2s", ...dmSans }}
      />
    </div>
  );
}

// ── Shared: alert message ────────────────────────────────────────────────────
function Msg({ type, text }: { type:"error"|"success"; text:string }) {
  const err = type === "error";
  return (
    <div style={{ padding:"11px 14px", borderRadius:10, fontSize:"0.83rem", marginBottom:16, background: err ? "rgba(248,113,113,0.08)" : "rgba(6,214,160,0.08)", border: err ? "1px solid rgba(248,113,113,0.2)" : "1px solid rgba(6,214,160,0.2)", color: err ? "#fca5a5" : "#6ee7b7" }}>
      {err ? "❌" : "✅"} {text}
    </div>
  );
}

// ── Shared: primary auth button ──────────────────────────────────────────────
function AuthBtn({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <button onClick={onClick} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ width:"100%", padding:15, background:"linear-gradient(135deg,#4f6ef7,#a78bfa)", border:"none", borderRadius:12, color:"#fff", fontSize:"0.98rem", fontWeight:700, cursor:"pointer", ...syne, letterSpacing:"0.02em", boxShadow: hov ? "0 8px 32px rgba(79,110,247,0.6)" : "0 4px 24px rgba(79,110,247,0.4)", transform: hov ? "translateY(-2px)" : "none", transition:"all 0.25s" }}>
      {children}
    </button>
  );
}

// ── Global keyframes ─────────────────────────────────────────────────────────
const globalStyles = `
  @keyframes pulse  { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(.7)} }
  @keyframes spin   { to { transform: rotate(360deg); } }
  @keyframes fadeIn { from{opacity:0;transform:scale(.97)} to{opacity:1;transform:scale(1)} }
  input[type=range]::-webkit-slider-thumb {
    -webkit-appearance:none; width:18px; height:18px; border-radius:50%;
    background:white; box-shadow:0 0 0 3px #4f6ef7,0 4px 12px rgba(79,110,247,0.4); cursor:pointer;
  }
`;

// ════════════════════════════════════════════════════════════════════════════
//  LOGIN PAGE
// ════════════════════════════════════════════════════════════════════════════
function LoginPage({ onSuccess, onGoSignup, onGoMain }: { onSuccess:(u:string)=>void; onGoSignup:()=>void; onGoMain:()=>void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{type:"error"|"success";text:string}|null>(null);

  const submit = () => {
    setMsg(null);
    if (!username.trim() || !password) { setMsg({type:"error",text:"Please enter your username and password."}); return; }
    const result = loginUser(username.trim(), password);
    if (!result.ok) { setMsg({type:"error", text:result.msg}); return; }
    onSuccess(result.msg);
  };

  return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column", background:S.bg }}>
      <style>{globalStyles}</style>
      <Orbs />
      <Nav currentUser={null} onLogin={()=>{}} onSignup={onGoSignup} onLogout={()=>{}}
        onLogoClick={onGoMain}
        extra={<span style={{fontSize:"0.85rem",color:S.muted}}>No account?</span>}
      />
      <div style={{ position:"relative", zIndex:1, flex:1, display:"flex", flexDirection:"column", alignItems:"center", padding:"0 24px 80px" }}>
        <AuthHero
          badge="Welcome back"
          title={<>Log in to <em style={{fontStyle:"normal",background:"linear-gradient(135deg,#4f6ef7,#a78bfa 50%,#06d6a0)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",backgroundClip:"text"}}>ClarifyAI</em></>}
          sub="Enter your credentials to continue"
        />
        <div style={{ background:S.surface, border:"1px solid rgba(79,110,247,0.15)", borderRadius:24, padding:40, width:"100%", maxWidth:460, boxShadow:"0 32px 80px rgba(0,0,0,0.5)" }}>
          {msg && <Msg type={msg.type} text={msg.text} />}
          <div style={{ display:"flex", flexDirection:"column", gap:16, marginBottom:24 }}>
            <Field label="Username" type="text"     placeholder="Your username" value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username" />
            <Field label="Password" type="password" placeholder="Your password" value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>e.key==="Enter"&&submit()} autoComplete="current-password" />
          </div>
          <AuthBtn onClick={submit}>Log in →</AuthBtn>
          <div style={{ textAlign:"center", marginTop:20, fontSize:"0.85rem", color:S.muted }}>
            Don't have an account?{" "}
            <button onClick={onGoSignup} style={{ background:"none",border:"none",color:S.accent2,fontWeight:600,cursor:"pointer",fontSize:"0.85rem",textDecoration:"underline",textUnderlineOffset:2,...dmSans }}>Sign up</button>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  SIGNUP PAGE
// ════════════════════════════════════════════════════════════════════════════
function SignupPage({ onSuccess, onGoLogin, onGoMain }: { onSuccess:()=>void; onGoLogin:()=>void; onGoMain:()=>void }) {
  const [username, setUsername] = useState("");
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{type:"error"|"success";text:string}|null>(null);

  const submit = () => {
    setMsg(null);
    const result = registerUser(username, email, password);
    if (!result.ok) { setMsg({type:"error", text:result.msg}); return; }
    setMsg({type:"success", text:"Account created! Redirecting to login…"});
    setTimeout(onSuccess, 1400);
  };

  return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column", background:S.bg }}>
      <style>{globalStyles}</style>
      <Orbs />
      <Nav currentUser={null} onLogin={onGoLogin} onSignup={()=>{}} onLogout={()=>{}}
        onLogoClick={onGoMain}
        extra={<span style={{fontSize:"0.85rem",color:S.muted}}>Have an account?</span>}
      />
      <div style={{ position:"relative", zIndex:1, flex:1, display:"flex", flexDirection:"column", alignItems:"center", padding:"0 24px 80px" }}>
        <AuthHero
          badge="Get started free"
          title={<>Create your <em style={{fontStyle:"normal",background:"linear-gradient(135deg,#4f6ef7,#a78bfa 50%,#06d6a0)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",backgroundClip:"text"}}>Account</em></>}
          sub="Fill in your details to get started"
        />
        <div style={{ background:S.surface, border:"1px solid rgba(79,110,247,0.15)", borderRadius:24, padding:40, width:"100%", maxWidth:460, boxShadow:"0 32px 80px rgba(0,0,0,0.5)" }}>
          {msg && <Msg type={msg.type} text={msg.text} />}
          <div style={{ display:"flex", flexDirection:"column", gap:16, marginBottom:24 }}>
            <Field label="Username" type="text"     placeholder="Choose a username"  value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username" />
            <Field label="Email"    type="email"    placeholder="your@email.com"     value={email}    onChange={e=>setEmail(e.target.value)}    autoComplete="email" />
            <Field label="Password" type="password" placeholder="Min. 6 characters"  value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>e.key==="Enter"&&submit()} autoComplete="new-password" />
          </div>
          <AuthBtn onClick={submit}>Create account →</AuthBtn>
          <div style={{ textAlign:"center", marginTop:20, fontSize:"0.85rem", color:S.muted }}>
            Already have an account?{" "}
            <button onClick={onGoLogin} style={{ background:"none",border:"none",color:S.accent2,fontWeight:600,cursor:"pointer",fontSize:"0.85rem",textDecoration:"underline",textUnderlineOffset:2,...dmSans }}>Log in</button>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  MAIN PAGE
// ════════════════════════════════════════════════════════════════════════════
function MainPage({ currentUser, onLogin, onSignup, onLogout }: { currentUser:string|null; onLogin:()=>void; onSignup:()=>void; onLogout:()=>void }) {
  const [file,     setFile]     = useState<File|null>(null);
  const [origSrc,  setOrigSrc]  = useState<string|null>(null);
  const [enhanced, setEnhanced] = useState<string|null>(null);
  const [loading,  setLoading]  = useState(false);
  const [strength, setStrength] = useState(1.0);

  const [dragOver, setDragOver] = useState(false);
  const [errMsg,   setErrMsg]   = useState<string|null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadFile = useCallback((f: File|null) => {
    if (!f||!f.type.startsWith("image/")) return;
    setFile(f); setOrigSrc(URL.createObjectURL(f)); setEnhanced(null); setErrMsg(null);
  }, []);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => loadFile(e.target.files?.[0]??null);
  const onDrop = (e: React.DragEvent) => { e.preventDefault(); setDragOver(false); loadFile(e.dataTransfer.files[0]??null); };

  const enhance = async () => {
    if (!file) { setErrMsg("Please select an image first."); return; }
    setLoading(true); setErrMsg(null);
    try {
      const form = new FormData();
      form.append("file", file); form.append("strength", strength.toString());
      const res = await fetch("http://localhost:8000/enhance", {method:"POST",body:form});
      if (!res.ok) throw new Error();
      setEnhanced(URL.createObjectURL(await res.blob()));
    } catch { setErrMsg("Backend unavailable — make sure the server is running."); }
    finally { setLoading(false); }
  };

  const download = () => { if(!enhanced) return; const a=document.createElement("a"); a.href=enhanced; a.download="clarifyai-hd.png"; a.click(); };
  const pct = ((strength-0.5)/1.5)*100;

  return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column" }}>
      <style>{globalStyles}</style>
      <Orbs />

      <Nav currentUser={currentUser} onLogin={onLogin} onSignup={onSignup} onLogout={onLogout} onLogoClick={()=>{}}
        extra={enhanced ? <button onClick={download} style={{padding:"9px 20px",borderRadius:10,border:"1px solid rgba(79,110,247,0.35)",background:"transparent",color:S.accent2,fontSize:"0.88rem",fontWeight:600,cursor:"pointer",...dmSans}}>⬇ Download</button> : undefined}
      />

      {/* Hero */}
      <section style={{ position:"relative", zIndex:1, textAlign:"center", padding:"76px 24px 56px", overflow:"hidden" }}>
        <div style={{ position:"absolute", top:-160, left:"50%", transform:"translateX(-50%)", width:800, height:400, background:"radial-gradient(ellipse,rgba(79,110,247,.13) 0%,transparent 70%)", pointerEvents:"none" }} />
        <div style={{ position:"relative" }}>
          <div style={{ display:"inline-flex", alignItems:"center", gap:8, border:"1px solid rgba(79,110,247,0.3)", background:"rgba(79,110,247,0.07)", padding:"6px 16px", borderRadius:100, fontSize:"0.78rem", letterSpacing:"0.06em", color:S.accent2, marginBottom:28, fontWeight:500 }}>
            <span style={{ width:6, height:6, borderRadius:"50%", background:S.accent3, display:"inline-block", animation:"pulse 2s infinite" }} />
            Richardson-Lucy · CV2 Deblur · CLAHE
          </div>
          <h1 style={{ ...syne, fontSize:"clamp(2.8rem,6vw,5rem)", fontWeight:800, lineHeight:1.05, letterSpacing:"-0.03em", marginBottom:20, color:S.text }}>
            Bring Images to<br />
            <em style={{ fontStyle:"normal", background:"linear-gradient(135deg,#4f6ef7,#a78bfa 50%,#06d6a0)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", backgroundClip:"text" }}>Stunning Clarity</em>
          </h1>
          <p style={{ fontSize:"1.05rem", color:S.muted, maxWidth:500, margin:"0 auto", lineHeight:1.75, fontWeight:300 }}>
            Upload any photo and let our AI engine sharpen, deblur, and restore it to high definition using Richardson-Lucy deconvolution and CLAHE.
          </p>
          <div style={{ display:"flex", justifyContent:"center", gap:10, flexWrap:"wrap", marginTop:28 }}>
            {["⬡ Salt & Pepper Noise","◎ Soft / Out-of-Focus Blur","✦ Lossless PNG Output"].map(t=>(
              <span key={t} style={{ padding:"6px 14px", borderRadius:100, border:"1px solid rgba(79,110,247,0.25)", background:"rgba(79,110,247,0.06)", color:S.accent2, fontSize:"0.75rem", fontWeight:500 }}>{t}</span>
            ))}
          </div>
        </div>
      </section>
      <div style={{ height:1, background:"linear-gradient(to right,transparent,rgba(79,110,247,0.2),transparent)" }} />

      {/* Card */}
      <div style={{ position:"relative", zIndex:1, maxWidth:1100, margin:"0 auto 80px", padding:"32px 24px 0", width:"100%" }}>
        <div style={{ background:S.surface, border:`1px solid ${S.border}`, borderRadius:24, overflow:"hidden" }}>

          {/* Controls */}
          <div style={{ padding:"36px 40px", borderBottom:`1px solid ${S.border}`, display:"flex", gap:28, alignItems:"flex-end", flexWrap:"wrap" }}>
            {/* Upload */}
            <div style={{ flex:"1 1 240px", minWidth:0, maxWidth:"40%" }}>
              <label style={{ display:"block", fontSize:"0.72rem", fontWeight:500, color:S.muted, letterSpacing:"0.09em", textTransform:"uppercase", marginBottom:10, ...syne }}>Source Image</label>
              <div onClick={()=>fileRef.current?.click()} onDragOver={e=>{e.preventDefault();setDragOver(true);}} onDragLeave={()=>setDragOver(false)} onDrop={onDrop}
                style={{ display:"flex", alignItems:"center", gap:12, padding:"14px 20px", borderRadius:12, cursor:"pointer", background: dragOver?"rgba(6,214,160,0.08)":S.surface2, border: dragOver?`1px dashed ${S.accent3}`:"1px dashed rgba(79,110,247,0.4)", color: dragOver?S.accent3:S.text, fontSize:"0.9rem", transition:"all 0.25s", width:"100%" }}>
                <div style={{ width:36, height:36, borderRadius:8, background:"rgba(79,110,247,0.12)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, flexShrink:0 }}>📂</div>
                <div>
                  <div style={{ fontWeight:500 }}>{file ? file.name : "Click or drag & drop an image"}</div>
                  <div style={{ fontSize:"0.75rem", color:S.muted, marginTop:2 }}>PNG, JPG, WEBP supported</div>
                </div>
              </div>
              <input ref={fileRef} type="file" accept="image/*" onChange={onFileChange} style={{ display:"none" }} />
            </div>
            {/* Strength */}
            <div style={{ flex:"1 1 200px", minWidth:0, maxWidth:"35%" }}>
              <label style={{ display:"block", fontSize:"0.72rem", fontWeight:500, color:S.muted, letterSpacing:"0.09em", textTransform:"uppercase", marginBottom:10, ...syne }}>Enhancement Strength</label>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                <span style={{ fontSize:"0.8rem", color:S.muted }}>Subtle → Intense</span>
                <span style={{ ...syne, fontSize:"1.1rem", fontWeight:700, color:S.accent2 }}>{strength.toFixed(1)}×</span>
              </div>
              <input type="range" min="0.5" max="2" step="0.1" value={strength} onChange={e=>setStrength(parseFloat(e.target.value))}
                style={{ WebkitAppearance:"none", width:"100%", maxWidth:"100%", display:"block", height:4, borderRadius:4, outline:"none", cursor:"pointer", background:`linear-gradient(to right,#4f6ef7 0%,#4f6ef7 ${pct}%,${S.surface2} ${pct}%)` }} />
            </div>
            {/* Button */}
            <div style={{ flexShrink:0, marginLeft:"auto" }}>
              <div style={{ visibility:"hidden", fontSize:"0.72rem", marginBottom:10 }}>Action</div>
              <button onClick={enhance} disabled={loading}
                style={{ padding:"14px 36px", background: loading?"rgba(79,110,247,0.5)":"linear-gradient(135deg,#4f6ef7,#a78bfa)", border:"none", color:"#fff", borderRadius:12, cursor: loading?"not-allowed":"pointer", ...syne, fontWeight:700, fontSize:"0.95rem", letterSpacing:"0.02em", display:"flex", alignItems:"center", gap:10, boxShadow:"0 4px 24px rgba(79,110,247,0.35)", whiteSpace:"nowrap", transition:"all 0.25s", opacity: loading?0.7:1 }}>
                <span style={{ fontSize:18 }}>{loading?"⟳":"✦"}</span>
                {loading ? "Processing…" : "Enhance Now"}
              </button>
            </div>
          </div>

          {errMsg && <div style={{ margin:"16px 40px 0", padding:"11px 14px", borderRadius:10, background:"rgba(248,113,113,0.08)", border:"1px solid rgba(248,113,113,0.2)", color:"#fca5a5", fontSize:"0.83rem" }}>❌ {errMsg}</div>}

          {/* Preview */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", minHeight:420 }}>
            {/* Original panel */}
            <div style={{ padding:32, display:"flex", flexDirection:"column", borderRight:`1px solid ${S.border}` }}>
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:20 }}>
                <div style={{ width:8, height:8, borderRadius:"50%", background:S.muted }} />
                <span style={{ ...syne, fontSize:"0.78rem", fontWeight:600, letterSpacing:"0.1em", textTransform:"uppercase", color:S.muted }}>Original</span>
              </div>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"center", background:S.surface2, borderRadius:16, overflow:"hidden", height:380, border:`1px solid ${S.border}` }}>
                {origSrc
                  ? <img src={origSrc} alt="Original" style={{ width:"100%", height:"100%", objectFit:"contain", borderRadius:12, animation:"fadeIn 0.4s ease" }} />
                  : <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12, color:S.muted, fontSize:"0.85rem" }}>
                      <div style={{ width:64, height:64, borderRadius:16, background:S.surface, border:`1px solid ${S.border}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:28, opacity:0.5 }}>🖼</div>
                      <span>No image selected</span>
                    </div>}
              </div>
            </div>

            {/* Enhanced panel */}
            <div style={{ padding:32, display:"flex", flexDirection:"column" }}>
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:20 }}>
                <div style={{ width:8, height:8, borderRadius:"50%", background:S.accent3, boxShadow:`0 0 8px ${S.accent3}` }} />
                <span style={{ ...syne, fontSize:"0.78rem", fontWeight:600, letterSpacing:"0.1em", textTransform:"uppercase", color:S.muted }}>Enhanced</span>
              </div>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"center", background:S.surface2, borderRadius:16, overflow:"hidden", height:380, border:`1px solid ${S.border}`, position:"relative" }}>
                {loading && (
                  <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:14, background:"rgba(3,5,15,0.7)", zIndex:10 }}>
                    <div style={{ width:40, height:40, border:"3px solid rgba(79,110,247,0.2)", borderTopColor:S.accent, borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />
                    <span style={{ fontSize:"0.85rem", color:S.accent2 }}>Processing…</span>
                  </div>
                )}
                {enhanced
                  ? <img src={enhanced} alt="Enhanced" style={{ width:"100%", height:"100%", objectFit:"contain", borderRadius:12, animation:"fadeIn 0.4s ease" }} />
                  : !loading
                    ? <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12, color:S.muted, fontSize:"0.85rem" }}>
                        <div style={{ width:64, height:64, borderRadius:16, background:S.surface, border:`1px solid ${S.border}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:28, opacity:0.5 }}>✦</div>
                        <span>Result will appear here</span>
                      </div>
                    : null}
              </div>
            </div>
          </div>

          {/* Stats bar */}
          <div style={{ padding:"18px 40px", borderTop:`1px solid ${S.border}`, display:"flex", gap:32, alignItems:"center", background:"rgba(255,255,255,0.01)", flexWrap:"wrap" }}>
            {["AI-Powered Processing","Lossless PNG Output","Real-Time Preview"].map(t=>(
              <div key={t} style={{ display:"flex", alignItems:"center", gap:8, fontSize:"0.8rem", color:S.muted }}>
                <span style={{ width:6, height:6, borderRadius:"50%", background:S.accent3, display:"inline-block" }} />
                {t}
              </div>
            ))}
            <span style={{ fontSize:"0.8rem", color:S.muted, marginLeft:"auto", ...syne, letterSpacing:"0.04em" }}>
              {file ? `${file.name} · ${(file.size/1024).toFixed(0)} KB` : "No file selected"}
            </span>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  ROOT — page router
// ════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [page, setPage]               = useState<Page>("main");
  const [currentUser, setCurrentUser] = useState<string|null>(
    () => localStorage.getItem("clarifyai_session")
  );

  const goMain   = () => { setPage("main");   window.scrollTo(0,0); };
  const goLogin  = () => { setPage("login");  window.scrollTo(0,0); };
  const goSignup = () => { setPage("signup"); window.scrollTo(0,0); };

  const handleLogin = (u: string) => {
    localStorage.setItem("clarifyai_session", u);
    setCurrentUser(u); goMain();
  };
  const handleLogout = () => {
    localStorage.removeItem("clarifyai_session");
    setCurrentUser(null); goMain();
  };

  if (page === "login")
    return <LoginPage onSuccess={handleLogin} onGoSignup={goSignup} onGoMain={goMain} />;
  if (page === "signup")
    return <SignupPage onSuccess={goLogin} onGoLogin={goLogin} onGoMain={goMain} />;
  return (
    <MainPage
      currentUser={currentUser}
      onLogin={goLogin} onSignup={goSignup}
      onLogout={handleLogout}
    />
  );
}