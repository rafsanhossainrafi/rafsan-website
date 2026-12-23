"use client";
import {useEffect,useState} from "react";
import {supabase} from "../lib/supabase";
import {seedCms,demoVideos,profileHighlights,philosophy,vision,experience,education,whyWorkWithMe,journey,workCategories,courseCategories,courseStatuses,proficiencyOptions} from "../lib/data";

// Step 5: ERP-style admin panel + CMS.
// Demo Mode persistence (browser localStorage):
//   rr_cms      — hero/sections/services/courses/posts/media/settings (seeded from lib/data.js)
//   rr_accounts — student accounts, rr_orders — course orders, rr_messages — contact inbox
//   rr_session  — logged-in student email, rr_admin — demo admin login flag
// When Supabase is connected these map to supabase/schema.sql tables.
const store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>localStorage.setItem(k,JSON.stringify(v))};
const slugify=s=>String(s||"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")||"item";
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const money=n=>"৳"+Number(n||0).toLocaleString("en-US");
const TBA="To be announced";
const courseStatus=c=>c.status||(c.launched===false?"Unpublished":Number(c.priceAmount)>0?"Available":"Upcoming");
const isPublicCourse=c=>["Upcoming","Available","Published"].includes(courseStatus(c));
const isEnrollable=c=>["Available","Published"].includes(courseStatus(c));
const finalPrice=c=>Math.round(Number(c.priceAmount||0)*(1-Math.min(100,Math.max(0,Number(c.discountPercent||0)))/100));
const priceLabel=c=>c.accessType==="Free"?"Free":Number(c.priceAmount)>0?money(finalPrice(c)):(c.price||"Price Coming Soon");
const lessonCount=c=>{const n=(c.modules||[]).reduce((a,m)=>a+((m[1]||[]).length),0);return n||c.lessons||0};
const lessonsLabel=c=>c.lessonsLabel||(lessonCount(c)?lessonCount(c)+" lessons":TBA);
const orTba=v=>String(v||"").trim()||TBA;
const statusPillClass=st=>st==="Available"||st==="Published"?"ok":st==="Upcoming"?"warn":"bad";
const modulesToText=mods=>(mods||[]).map(([m,ls])=>"# "+m+"\n"+(ls||[]).map(l=>"- "+l).join("\n")).join("\n\n");
function textToModules(text){
 const mods=[];let cur=null;
 String(text||"").split("\n").forEach(line=>{const t=line.trim();if(!t)return;
  if(t.startsWith("#")){cur=[t.replace(/^#+\s*/,""),[]];mods.push(cur)}
  else{if(!cur){cur=["Module 1",[]];mods.push(cur)}cur[1].push(t.replace(/^[-•*]\s*/,""))}});
 return mods.length?mods:[["Module 1",["Lesson 1"]]];
}
function mergeCms(saved){
 const seed=seedCms();if(!saved||typeof saved!=="object")return seed;
 // Seed-version bumps preserve the visitor's/admin's edits where possible:
 // v2 replaced hero/sections/services copy; v3 adds course statuses/fields,
 // skills and course reviews; v4 fills starting skill %/labels only where
 // the admin had not set them. User/admin data is preserved.
 const old=!(Number(saved.version)>=2);
 const preV3=!(Number(saved.version)>=3);
 const preV4=!(Number(saved.version)>=4);
 const sections=old?seed.sections:{...seed.sections,...(saved.sections||{})};
 if(preV3&&!old){
  if(!sections.coursesTitle||sections.coursesTitle==="Courses")sections.coursesTitle=seed.sections.coursesTitle;
  if(!sections.coursesIntro||sections.coursesIntro.startsWith("Practical courses by Rafsan"))sections.coursesIntro=seed.sections.coursesIntro;
 }
 const seedSlugs=new Set(seed.courses.map(c=>c.slug));
 const catMap={"Marketing":"Meta Marketing","AI":"Generative AI"};
 const courses=(Array.isArray(saved.courses)?saved.courses:seed.courses).map(c=>{
  const isSeedDemo=seedSlugs.has(c.slug)&&String(c.title||"").includes("(Demo)");
  return {...c,
   cat:catMap[c.cat]||c.cat||"Digital Marketing",
   status:c.status||(c.launched===false?"Unpublished":Number(c.priceAmount)>0?"Available":"Upcoming"),
   demo:c.demo!==undefined?c.demo:isSeedDemo,
   instructor:c.instructor||"Rafsan Hossain Rafi",
   accessType:c.accessType||"Premium",
   level:isSeedDemo&&preV3?"":(c.level||""),
   language:c.language||"",duration:c.duration||"",
   lessonsLabel:c.lessonsLabel||(isSeedDemo&&preV3?TBA:""),
   price:Number(c.priceAmount)>0?c.price:(c.price&&c.price!=="Price coming soon"?c.price:"Price Coming Soon"),
   discountPercent:Number(c.discountPercent||0),
   overview:c.overview||"",learn:Array.isArray(c.learn)?c.learn:[],
   requirements:Array.isArray(c.requirements)?c.requirements:[],
   accessInfo:c.accessInfo||"",materials:Array.isArray(c.materials)?c.materials:[]};
 });
 courses.forEach(c=>{c.launched=isPublicCourse(c)});
 return {...seed,...saved,version:seed.version,
  hero:old?seed.hero:{...seed.hero,...(saved.hero||{})},
  sections,
  settings:{...seed.settings,...(saved.settings||{})},
  services:old||!Array.isArray(saved.services)?seed.services:saved.services,
  courses,
  posts:Array.isArray(saved.posts)?saved.posts:seed.posts,
  // v4 adds starting skill %/labels: fill only skills the admin never set
  // (percent null/"" and no label); any admin-set value, edit, hide or
  // deletion is preserved exactly as saved.
  skills:Array.isArray(saved.skills)&&saved.skills.length?saved.skills.map(x=>{
   if(!preV4)return x;
   const seedSkill=seed.skills.find(y=>y.id===x.id||y.name===x.name);
   if(!seedSkill)return x;
   const unset=(x.percent===null||x.percent===undefined||x.percent==="")&&!x.proficiency;
   return unset?{...x,proficiency:seedSkill.proficiency,percent:seedSkill.percent}:x;
  }):seed.skills,
  courseReviews:Array.isArray(saved.courseReviews)?saved.courseReviews:[],
  media:Array.isArray(saved.media)?saved.media:[],
  categories:old||!Array.isArray(saved.categories)||!saved.categories.length?seed.categories:
   [...new Set([...saved.categories,...courseCategories])]};
}
// Service entries are [title, description, items]; old saved 2-element
// [title, items] entries are still accepted.
const normService=entry=>{const [title,second,third]=Array.isArray(entry)?entry:[];
 return Array.isArray(second)?{title:title||"",desc:"",items:second}
  :{title:title||"",desc:second||"",items:Array.isArray(third)?third:[]}};
const normEmail=v=>String(v||"").trim().toLowerCase();
const validEmail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail(v));
const makeCode=()=>String(Math.floor(100000+Math.random()*900000));
const codeExpiry=()=>Date.now()+15*60*1000; // demo codes valid 15 minutes
const codeExpired=exp=>exp&&Date.now()>Number(exp);
// Only internal paths may be used as a post-login return target (no open redirect).
const safeNext=v=>{const t=String(v||"");return /^\/(?![\/\\])/.test(t)&&!/[\\\u0000-\u001f]/.test(t)&&!t.startsWith("/login")?t:""};
const loginHref=next=>"/login"+(safeNext(next)?"?next="+encodeURIComponent(safeNext(next)):"");
const fmtDate=iso=>{try{return new Date(iso).toLocaleString("en-GB",{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"})}catch{return iso||""}};

// Cover image picker for admin post/course forms: upload from device (downscaled
// so Demo Mode browser storage does not overflow) or paste an image URL, with
// instant preview. The chosen value is submitted through the hidden "image" field.
// When Supabase is connected, uploads go to Supabase Storage and the stored URL
// is saved in the posts/courses image column instead of a data URL.
function CoverImageField({initial="",label="Cover Image",name="image"}){
 const [value,setValue]=useState(initial||""),[error,setError]=useState("");
 const onFile=e=>{const file=e.target.files&&e.target.files[0];e.target.value="";if(!file)return;
  if(!file.type.startsWith("image/")){setError("Please choose an image file (JPG, PNG, WebP…).");return}
  const reader=new FileReader();
  reader.onload=()=>{const img=new Image();
   img.onload=()=>{const max=1200,scale=Math.min(1,max/Math.max(img.width,img.height));
    const canvas=document.createElement("canvas");
    canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
    canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
    setValue(canvas.toDataURL("image/jpeg",0.85));setError("")};
   img.onerror=()=>setError("Could not read that image. Please try another file.");
   img.src=reader.result};
  reader.onerror=()=>setError("Could not read that file. Please try again.");
  reader.readAsDataURL(file)};
 return <div className="cover-field"><label>{label}</label>
  <input type="hidden" name={name} value={value}/>
  {value?<img className="cover-preview" src={value} alt="Cover image preview"/>
   :<div className="cover-empty">No cover image yet — upload one from your device or paste an image URL below.</div>}
  <div className="row">
   <label className="btn ghost small cover-upload">📷 Upload Image from Device
    <input type="file" accept="image/*" onChange={onFile} style={{display:"none"}}/></label>
   {value&&<button type="button" className="btn danger small" onClick={()=>{setValue("");setError("")}}>Remove Image</button>}
  </div>
  <label style={{marginTop:10}}>…or paste an image URL</label>
  <input value={value.startsWith("data:")?"":value} placeholder="https://…/image.jpg"
   onChange={e=>{setValue(e.target.value.trim());setError("")}}/>
  {value.startsWith("data:")&&<p className="muted">Uploaded from device (Demo Mode: saved in this browser; with Supabase it uploads to Storage).</p>}
  {error&&<p className="cover-error" role="alert">{error}</p>}
 </div>;
}

const today=()=>new Date().toISOString().slice(0,10);
const fmtDay=iso=>{if(!iso)return "";const d=new Date(iso+"T00:00:00");return isNaN(d)?iso:d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})};
const tagList=kw=>String(kw||"").split(/[\s,]+/).map(t=>t.replace(/^#+/,"").trim()).filter(Boolean);
const TagChips=({keywords})=>{const tags=tagList(keywords);if(!tags.length)return null;
 return <div className="row tag-row">{tags.map(t=><span className="pill tag" key={t}>#{t}</span>)}</div>};
const DateLine=({item})=>{const pub=fmtDay(item.published)||(item.date&&item.date!=="Demo"?item.date:"");
 const upd=fmtDay(item.updated);if(!pub&&!upd)return null;
 return <p className="muted date-line">{pub&&<>Published {pub}</>}{pub&&upd&&upd!==pub?" · ":""}{upd&&upd!==pub&&<>Updated {upd}</>}</p>};

// Learning-materials editor for the admin course form: name + URL, or a small
// file upload in Demo Mode (stored as a data URL in this browser; with
// Supabase the file goes to Storage and its URL is saved instead). Each
// material can be deleted. Submitted through the hidden "materials" field.
function MaterialsField({initial=[]}){
 const [items,setItems]=useState(Array.isArray(initial)?initial:[]);
 const [name,setName]=useState(""),[url,setUrl]=useState(""),[error,setError]=useState("");
 const add=(n,u)=>{if(!n.trim()||!u.trim()){setError("Give the material a name and a URL (or choose a file).");return}
  setItems([...items,{id:uid(),name:n.trim(),url:u.trim()}]);setName("");setUrl("");setError("")};
 const onFile=e=>{const file=e.target.files&&e.target.files[0];e.target.value="";if(!file)return;
  if(file.size>1500000){setError("Demo Mode file limit is about 1.5 MB — paste a URL for larger files (Supabase Storage removes this limit).");return}
  const reader=new FileReader();
  reader.onload=()=>add(name||file.name,String(reader.result));
  reader.onerror=()=>setError("Could not read that file. Please try again.");
  reader.readAsDataURL(file)};
 return <div><label>Learning Materials (shown locked until a student enrols)</label>
  <input type="hidden" name="materials" value={JSON.stringify(items)}/>
  {items.length?items.map(m=><div className="list-row" key={m.id||m.name}>
   <span>📎 <b>{m.name}</b><br/><span className="muted">{String(m.url).startsWith("data:")?"Uploaded file (Demo Mode)":m.url}</span></span>
   <button type="button" className="btn danger small" onClick={()=>setItems(items.filter(x=>x!==m))}>Delete Material</button></div>)
  :<p className="muted">No learning materials yet.</p>}
  <div className="form-grid"><div><label>Material name</label>
   <input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Practice files / Worksheet PDF"/></div>
  <div><label>Material URL</label>
   <input value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://…/file.pdf"/></div></div>
  <div className="row"><button type="button" className="btn ghost small" onClick={()=>add(name,url)}>＋ Add Material by URL</button>
   <label className="btn ghost small cover-upload">📎 Add Material File (Demo upload)
    <input type="file" onChange={onFile} style={{display:"none"}}/></label></div>
  {error&&<p className="cover-error" role="alert">{error}</p>}
 </div>;
}

// Category picker: existing categories dropdown + inline "+ Create New Category".
function CategoryField({categories,initial}){
 const known=categories.includes(initial);
 const [mode,setMode]=useState(known||!initial?"existing":"new");
 const [value,setValue]=useState(initial||categories[0]||"");
 return <div><label>Category</label>
  <input type="hidden" name="cat" value={value}/>
  {mode==="existing"
   ?<select value={value} onChange={e=>{if(e.target.value==="__new"){setMode("new");setValue("")}else setValue(e.target.value)}}>
     {categories.map(c=><option key={c} value={c}>{c}</option>)}
     <option value="__new">＋ Create New Category…</option></select>
   :<><input value={value} onChange={e=>setValue(e.target.value)} placeholder="New category name" autoFocus/>
     <button type="button" className="btn ghost small" onClick={()=>{setMode("existing");setValue(initial&&known?initial:categories[0]||"")}}>← Choose existing category</button></>}
 </div>;
}

export default function Site({view="home",slug}){
 const [theme,setTheme]=useState("dark"),[user,setUser]=useState(null),[msg,setMsg]=useState(""),[show,setShow]=useState(false);
 const [q,setQ]=useState(""),[cat,setCat]=useState("All"),[mode,setMode]=useState("login"),[pending,setPending]=useState("");
 const [bq,setBq]=useState(""),[bcat,setBcat]=useState("All"),[videos,setVideos]=useState(null),[qs,setQs]=useState("");
 const [cms,setCms]=useState(()=>seedCms()),[orders,setOrders]=useState([]),[accounts,setAccounts]=useState([]),[messages,setMessages]=useState([]);
 const [admin,setAdmin]=useState(false),[tab,setTab]=useState("dashboard"),[payMethod,setPayMethod]=useState("bKash");
 const [editPost,setEditPost]=useState(null),[editCourse,setEditCourse]=useState(null),[editSkill,setEditSkill]=useState(null); // null | "new" | slug/id
 const [notice,setNotice]=useState(""),[nextPath,setNextPath]=useState(""),[contactMailto,setContactMailto]=useState("");
 const [menuOpen,setMenuOpen]=useState(false);
 useEffect(()=>{if(!menuOpen)return;const close=e=>{if(e.key==="Escape")setMenuOpen(false)};document.addEventListener("keydown",close);return ()=>document.removeEventListener("keydown",close)},[menuOpen]);

 useEffect(()=>{
  const accs=(store.get("rr_accounts",[])||[]).map(a=>({...a,email:normEmail(a.email)}));
  const em=normEmail(store.get("rr_session",null));
  const acc=accs.find(a=>a.email===em&&a.verified!==false);
  setUser(acc?{name:acc.name,email:acc.email}:null);setAccounts(accs);
  if(em&&!acc)localStorage.removeItem("rr_session");
  setOrders((store.get("rr_orders",[])||[]).map(o=>({...o,email:normEmail(o.email),id:o.id||o.at||uid()})));
  setMessages(store.get("rr_messages",[]));
  setAdmin(store.get("rr_admin",false)===true);
  const saved=store.get("rr_cms",null);if(saved)setCms(mergeCms(saved));
  const t=store.get("rr_theme","dark");setTheme(t);document.documentElement.dataset.theme=t;
  const params=new URLSearchParams(location.search);
  setQs(params.get("course")||"");setNextPath(safeNext(params.get("next")));
  if(params.get("mode")==="signup")setMode("signup");
 },[]);
 useEffect(()=>{if(!supabase)return;let alive=true;
  const apply=session=>{const u=session&&session.user;if(!alive||!u||!u.email)return;
   const email=normEmail(u.email),name=(u.user_metadata&&(u.user_metadata.full_name||u.user_metadata.name))||email.split("@")[0];
   const accs=store.get("rr_accounts",[])||[];
   if(!accs.find(a=>normEmail(a.email)===email)){const next=[...accs,{name,email,verified:true,provider:u.app_metadata&&u.app_metadata.provider,at:new Date().toISOString()}];store.set("rr_accounts",next);setAccounts(next)}
   store.set("rr_session",email);setUser({name,email});
   const params=new URLSearchParams(location.search);
   if(location.pathname==="/login"&&(location.hash.includes("access_token")||params.get("code")))location.href=safeNext(params.get("next"))||"/dashboard"};
  supabase.auth.getSession().then(({data})=>apply(data.session));
  const {data:sub}=supabase.auth.onAuthStateChange((_e,session)=>apply(session));
  return ()=>{alive=false;sub.subscription.unsubscribe()}},[]);
 const channel=cms.settings.youtubeChannelUrl;
 useEffect(()=>{setVideos(null);
  fetch("/api/youtube?channel="+encodeURIComponent(channel||"")).then(r=>r.json())
   .then(j=>setVideos(j.videos&&j.videos.length?j.videos:[])).catch(()=>setVideos([]));
 },[channel]);

 const toggle=()=>{const t=theme==="dark"?"light":"dark";setTheme(t);store.set("rr_theme",t);document.documentElement.dataset.theme=t};
 const saveCms=(next,m)=>{setCms(next);store.set("rr_cms",next);if(m)setMsg(m)};
 const patchCms=(fn,m)=>{const next=JSON.parse(JSON.stringify(cms));fn(next);saveCms(next,m)};
 const saveOrders=(next,m)=>{setOrders(next);store.set("rr_orders",next);if(m)setMsg(m)};
 const saveMessages=(next,m)=>{setMessages(next);store.set("rr_messages",next);if(m)setMsg(m)};
 const saveAccounts=next=>{setAccounts(next);store.set("rr_accounts",next)};

 const S=cms.settings,H=cms.hero,SEC=cms.sections;
 const profilePhoto=theme==="light"?(H.photoLight||H.photoDark||""):(H.photoDark||H.photoLight||"");
 const launchedCourses=cms.courses.filter(isPublicCourse);
 const publishedPosts=cms.posts.filter(p=>p.status!=="draft");
 const allCategories=[...new Set([...(cms.categories||[]),...cms.posts.map(p=>p.cat),...cms.courses.map(c=>c.cat)].filter(Boolean))];
 const ensureCategory=(c,name)=>{if(name&&!(c.categories||[]).includes(name))c.categories=[...(c.categories||[]),name]};
 const course=cms.courses.find(c=>c.slug===(slug||qs))||((slug||qs)?undefined:launchedCourses.find(isEnrollable)||launchedCourses[0]);
 const myOrders=user?orders.filter(o=>o.email===user.email):[];
 const myOrderFor=slug=>myOrders.find(o=>o.slug===slug);
 // amount is authoritative when present (free/pre-enroll = 0); only legacy
 // records without an amount fall back to the course price.
 const orderAmount=o=>o.amount!==undefined&&o.amount!==null?Number(o.amount||0)
  :Number((cms.courses.find(c=>c.slug===o.slug)||{}).priceAmount||0);
 // Insert or update the student's single record for a course (pre-enroll
 // converts into the free/premium enrollment instead of duplicating).
 const upsertOrder=(course,fields,message)=>{
  const existing=orders.find(o=>o.email===user.email&&o.slug===course.slug);
  const record={...(existing||{}),id:existing?existing.id:uid(),course:course.title,slug:course.slug,
   email:user.email,name:user.name,at:existing?existing.at:new Date().toISOString(),
   updatedAt:new Date().toISOString(),...fields};
  saveOrders(existing?orders.map(o=>o===existing?record:o):[...orders,record],message);
  return record};

 const finishLogin=a=>{store.set("rr_session",a.email);setUser({name:a.name,email:a.email});
  location.href=nextPath||"/dashboard"};
 const oauthLogin=async provider=>{
  if(!supabase){setMsg("Demo Mode: Continue with "+(provider==="google"?"Google":"Facebook")+" is ready in code, but it will work for real only after Supabase is connected and the "+(provider==="google"?"Google":"Facebook")+" provider is enabled in Supabase Auth. No account was created.");return}
  const redirectTo=location.origin+"/login"+(nextPath?"?next="+encodeURIComponent(nextPath):"");
  const {error}=await supabase.auth.signInWithOAuth({provider,options:{redirectTo}});
  if(error)setMsg("Could not start "+provider+" login: "+error.message+" — check that this provider is enabled in Supabase Auth.")};
 const logout=async()=>{localStorage.removeItem("rr_session");setUser(null);if(supabase)await supabase.auth.signOut()};
 const copyText=async(text,label)=>{try{await navigator.clipboard.writeText(text);setMsg(label+" copied: "+text)}
  catch(_){setMsg("Copy failed — please copy it manually: "+text)}};
 const submit=async(e,kind)=>{e.preventDefault();const f=new FormData(e.target);
  if(kind==="signup"){const email=normEmail(f.get("email")),name=String(f.get("name")||"").trim();
   const pass=String(f.get("password")||"");
   if(!name||!validEmail(email)){setMsg("Please enter your name and a valid email address.");return}
   if(pass.length<6){setMsg("Password must be at least 6 characters.");return}
   if(pass!==String(f.get("confirmPassword")||"")){setMsg("Passwords do not match. Please type the same password twice.");return}
   const accs=accounts.map(a=>({...a}));const existing=accs.find(a=>a.email===email);
   if(existing&&existing.verified){setMsg("An account with this email already exists. Please log in.");setMode("login");return}
   const code=makeCode();
   if(existing){existing.code=code;existing.codeExpires=codeExpiry()}
   else accs.push({name,email,pass,verified:false,code,codeExpires:codeExpiry(),at:new Date().toISOString()});
   saveAccounts(accs);setPending(email);setMode("verify");
   setMsg((existing?"This email is registered but not verified yet. A new code was sent. ":"")
    +"Demo Mode: your email verification code is "+code+" (valid 15 minutes) — with Supabase Auth connected, this code is emailed to you.")}
  if(kind==="resendVerify"){const accs=accounts.map(a=>({...a}));const a=accs.find(x=>x.email===pending);
   if(!a||a.verified){setMsg("Nothing to verify — please log in or sign up.");setMode("login");return}
   a.code=makeCode();a.codeExpires=codeExpiry();saveAccounts(accs);
   setMsg("Demo Mode: your new verification code is "+a.code+" (valid 15 minutes).")}
  if(kind==="verify"){const accs=accounts.map(a=>({...a}));const a=accs.find(x=>x.email===pending);
   if(!a){setMsg("Account not found. Please sign up again.");setMode("signup")}
   else if(codeExpired(a.codeExpires))setMsg("That code has expired. Tap Resend Code for a new one.")
   else if(String(f.get("code")||"").trim()===a.code){a.verified=true;delete a.code;delete a.codeExpires;
    saveAccounts(accs);finishLogin(a)}
   else setMsg("Wrong verification code. Please try again.")}
  if(kind==="auth"){const email=normEmail(f.get("email"));const a=accounts.find(x=>x.email===email);
   // Password is checked before verification status so the verify step can
   // never be used to bypass the password.
   if(!a||a.pass!==String(f.get("password")||""))
    setMsg("Email or password is wrong. Check both, sign up if you are new, or use Forgot Password.");
   else if(!a.verified){setPending(email);setMode("verify");
    setMsg("Verify your email first. Demo Mode: your code is "+a.code+" — or tap Resend Code for a new one.")}
   else finishLogin(a)}
  if(kind==="forgot"){const email=normEmail(f.get("email"));
   const accs=accounts.map(a=>({...a}));const a=accs.find(x=>x.email===email);
   if(a){a.resetCode=makeCode();a.resetExpires=codeExpiry();saveAccounts(accs);setPending(email);setMode("reset");
    setMsg("Demo Mode: your password reset code is "+a.resetCode+" (valid 15 minutes) — with Supabase Auth connected, a reset link/code is emailed to you.")}
   else setMsg("If an account exists for that email, a reset code has been sent. Check the email spelling and try again if nothing arrives.")}
  if(kind==="reset"){const accs=accounts.map(a=>({...a}));const a=accs.find(x=>x.email===pending);
   const pass=String(f.get("password")||"");
   if(!a){setMsg("Reset session expired. Use Forgot Password again.");setMode("forgot")}
   else if(codeExpired(a.resetExpires))setMsg("That reset code has expired. Use Forgot Password for a new one.")
   else if(String(f.get("code")||"").trim()!==a.resetCode)setMsg("Wrong reset code. Please try again.")
   else if(pass.length<6)setMsg("New password must be at least 6 characters.")
   else if(pass!==String(f.get("confirmPassword")||""))setMsg("Passwords do not match. Please type the same password twice.")
   else{a.pass=pass;delete a.resetCode;delete a.resetExpires;saveAccounts(accs);
    if(user&&user.email===a.email){localStorage.removeItem("rr_session");setUser(null)}
    setMode("login");setMsg("Password changed. Log in with your new password.")}}
  if(kind==="changeEmailRequest"&&user){
   const newEmail=normEmail(f.get("newEmail"));
   const accs=accounts.map(a=>({...a}));const a=accs.find(x=>x.email===user.email);
   if(!a){setMsg("Account not found. Please log in again.");return}
   if(a.pass!==String(f.get("currentPassword")||"")){setMsg("Current password is wrong — email was not changed.");return}
   if(!validEmail(newEmail)){setMsg("Please enter a valid new email address.");return}
   if(newEmail===user.email){setMsg("That is already your account email.");return}
   if(accs.find(x=>x.email===newEmail)){setMsg("Another account already uses that email.");return}
   a.pendingEmail=newEmail;a.emailChangeCode=makeCode();a.emailChangeExpires=codeExpiry();
   saveAccounts(accs);e.target.reset();
   setMsg("Demo Mode: verification code for "+newEmail+" is "+a.emailChangeCode
    +" (valid 15 minutes). Enter it below to confirm — with Supabase Auth the code/link is emailed to the new address.")}
  if(kind==="changeEmailConfirm"&&user){
   const accs=accounts.map(a=>({...a}));const a=accs.find(x=>x.email===user.email);
   if(!a||!a.pendingEmail){setMsg("No email change is waiting. Request a code first.");return}
   if(codeExpired(a.emailChangeExpires)){setMsg("That code has expired. Request a new code.");return}
   if(String(f.get("code")||"").trim()!==a.emailChangeCode){setMsg("Wrong verification code — email was not changed.");return}
   if(accs.find(x=>x.email===a.pendingEmail&&x!==a)){setMsg("Another account now uses that email.");return}
   const oldEmail=a.email;a.email=a.pendingEmail;
   delete a.pendingEmail;delete a.emailChangeCode;delete a.emailChangeExpires;
   saveAccounts(accs);
   // Courses/orders are tied to the account, so move them to the new email.
   saveOrders(orders.map(o=>o.email===oldEmail?{...o,email:a.email}:o));
   store.set("rr_session",a.email);setUser({name:a.name,email:a.email});
   setMsg("Email changed to "+a.email+". Your courses and orders moved with your account.")}
  if(kind==="changeEmailCancel"&&user){
   const accs=accounts.map(a=>({...a}));const a=accs.find(x=>x.email===user.email);
   if(a){delete a.pendingEmail;delete a.emailChangeCode;delete a.emailChangeExpires;saveAccounts(accs)}
   setMsg("Email change cancelled. Your email is still "+user.email+".")}
  if(kind==="changePassword"&&user){
   const accs=accounts.map(a=>({...a}));const a=accs.find(x=>x.email===user.email);
   const next=String(f.get("newPassword")||"");
   if(!a){setMsg("Account not found. Please log in again.");return}
   if(a.pass!==String(f.get("currentPassword")||"")){setMsg("Current password is wrong — password was not changed.");return}
   if(next.length<6){setMsg("New password must be at least 6 characters.");return}
   if(next!==String(f.get("confirmPassword")||"")){setMsg("New passwords do not match.");return}
   if(next===a.pass){setMsg("New password must be different from your current password.");return}
   a.pass=next;saveAccounts(accs);e.target.reset();
   setMsg("Password changed successfully. Use the new password next time you log in.")}
  if(kind==="checkout"&&course){
   if(!user){location.href=loginHref("/checkout?course="+course.slug);return}
   if(!isEnrollable(course)){setMsg("This course is "+courseStatus(course)+" — enrolment is not open yet, so no payment was taken. Pre-enroll from the course page to record your interest.");return}
   const existing=myOrderFor(course.slug);
   if(existing&&existing.status==="Approved"){setMsg("You are already enrolled in this course — it is unlocked in your dashboard.");return}
   if(existing&&existing.status==="Pending"){setMsg("Your order for this course is already Pending admin approval. Please do not pay again.");return}
   const free=course.accessType==="Free";
   if(free){upsertOrder(course,{type:"free",method:"Free",trx:"-",price:"Free",amount:0,status:"Approved"},
     "Enrolled! This free course is now unlocked in your dashboard.");return}
   if(!(Number(course.priceAmount)>0)){setMsg("The price for this course is not set yet, so no payment was taken. Please check back soon.");return}
   const method=String(f.get("method")||"bKash");const payNum=method==="Nagad"?S.nagad:S.bkash;
   if(!payNum){setMsg("The "+method+" payment number is not added yet, so no payment/order was taken. Please contact Rafsan or check back soon.");return}
   const trx=String(f.get("trx")||"").trim().toUpperCase();
   if(!/^[A-Z0-9]{6,}$/.test(trx)){setMsg("Please enter the correct bKash/Nagad TrxID (letters and numbers, at least 6 characters).");return}
   upsertOrder(course,{type:"purchase",method,trx,price:priceLabel(course),
    amount:finalPrice(course),status:"Pending"},
    "Order submitted (Demo). Your course will unlock after admin approval. Track it in your dashboard.");
   e.target.reset()}
  if(kind==="review"&&course){
   const review={id:uid(),slug:course.slug,name:String(f.get("name")||"").trim()||"Student",
    rating:Math.min(5,Math.max(1,Number(f.get("rating")||5))),text:String(f.get("text")||"").trim(),
    status:"pending",at:new Date().toISOString()};
   if(review.text){patchCms(c=>{c.courseReviews=[...(c.courseReviews||[]),review]},
    "Thank you! Your review was submitted and will appear here after admin approval.");e.target.reset()}}
  if(kind==="contact"){
   const entry={name:String(f.get("name")||"").trim(),email:normEmail(f.get("email")),
    subject:String(f.get("subject")||"").trim(),message:String(f.get("message")||"").trim()};
   if(!entry.name||!validEmail(entry.email)||!entry.message){setMsg("Please enter your name, a valid email address and your message.");return}
   const mailto="mailto:"+S.email+"?subject="+encodeURIComponent(entry.subject||"Website message")
    +"&body="+encodeURIComponent(entry.message+"\n\n— "+entry.name+" ("+entry.email+")");
   if(supabase){
    const {error}=await supabase.from("messages").insert(entry);
    if(error){setContactMailto(mailto);setMsg("Your message could not be sent to the website inbox right now. Please use the \u201cSend via Email instead\u201d button below — nothing was lost.");return}
    setContactMailto("");setMsg("Thank you for reaching out! Your message has been received in Rafsan's admin inbox. He will get back to you as soon as possible.");e.target.reset();return}
   saveMessages([...messages,{id:uid(),...entry,read:false,at:new Date().toISOString()}]);
   setContactMailto(mailto);
   setMsg("Demo Mode: your message was saved only in this browser's demo admin inbox — it has NOT reached Rafsan yet. To reach him now, use the \u201cSend via Email instead\u201d button below. Once Supabase is connected, Send Message will deliver straight to his admin inbox.");e.target.reset()}
  if(kind==="admin"){
   if(String(f.get("email")||"").toLowerCase()==="admin@rafsan.local"&&f.get("password")==="admin123"){
    store.set("rr_admin",true);setAdmin(true);setMsg("Welcome, Admin (Demo login). Everything you change here updates the website immediately in this browser.")}
   else setMsg("Wrong admin email or password. Demo admin: admin@rafsan.local / admin123")}};

 // ---------- Public site sections (all content comes from cms) ----------
 const renderServices=()=><section><h2>{SEC.servicesTitle}</h2>{SEC.servicesIntro&&<p className="muted" style={{marginTop:-12,marginBottom:20}}>{SEC.servicesIntro}</p>}
  <div className="grid service-grid">{cms.services.map((entry,i)=>{const svc=normService(entry);
   return <div className="card service-card" key={svc.title+i}><h3>{svc.title}</h3>{svc.desc&&<p>{svc.desc}</p>}
   <ul>{svc.items.map(x=><li key={x}>{x}</li>)}</ul>
   <a className="btn ghost service-btn" href="/contact">Contact Me</a></div>})}</div></section>;

 const renderWhy=()=><section><h2>Why Work With Me</h2>
  <div className="grid">{whyWorkWithMe.map(([title,text])=><div className="card" key={title}>
   <h3>{title}</h3><p>{text}</p></div>)}</div></section>;

 const visibleSkills=(cms.skills||[]).filter(x=>x.visible!==false);
 const skillCats=[...new Set(visibleSkills.map(x=>x.category).filter(Boolean))];
 const skillIcon=x=>x.iconImage?<img className="skill-icon-img" src={x.iconImage} alt=""/>
  :<span className="skill-icon" aria-hidden="true">{x.icon||String(x.name||"?").split(/\s+/).map(w=>w[0]).slice(0,2).join("").toUpperCase()}</span>;
 const skillPercent=x=>x.percent===null||x.percent===undefined||x.percent===""?null
  :Math.min(100,Math.max(0,Number(x.percent)||0));
 const skillBar=x=>{const pct=skillPercent(x);if(pct===null)return null;
  return <><div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100"
   aria-label={x.name+" proficiency "+pct+" percent"}><div style={{width:pct+"%"}}/></div></>};
 const skillLabel=x=>{const pct=skillPercent(x);
  return <span className="muted">{x.proficiency||(pct===null?"Proficiency: not set yet":"")}{pct!==null?<b style={{color:"var(--ink)"}}> {pct}%</b>:null}</span>};
 const renderSkills=(preview=false)=><section id="skills"><span className="pill">Skills</span>
  <h2 style={{marginTop:14}}>{SEC.skillsTitle||"My Skills & Expertise"}</h2>
  <p className="muted" style={{marginTop:-12,marginBottom:20}}>{SEC.skillsIntro||"A growing collection of digital skills, creative abilities, and technologies I work with."}</p>
  {preview
   ?<><div className="grid">{skillCats.map(catName=><div className="card" key={catName}>
     <h3>{catName}</h3>{visibleSkills.filter(x=>x.category===catName).map(x=>
      <div key={x.id||x.name} style={{marginBottom:12}}>
       <div className="row" style={{justifyContent:"space-between"}}><span>{x.name}</span>{skillLabel(x)}</div>
       {skillBar(x)}</div>)}</div>)}</div>
     <p style={{marginTop:16}}><a className="btn ghost" href="/about#skills">View All Skills &amp; Expertise</a></p></>
   :skillCats.map(catName=><div key={catName} style={{marginBottom:26}}><h3>{catName}</h3>
     <div className="grid">{visibleSkills.filter(x=>x.category===catName).map(x=><div className="card skill-card" key={x.id||x.name}>
      <div className="row">{skillIcon(x)}<h3 style={{margin:0}}>{x.name}</h3></div>
      {x.desc&&<p>{x.desc}</p>}
      <div className="card-foot"><div className="row" style={{justifyContent:"space-between",marginBottom:6}}>{skillLabel(x)}</div>
      {skillBar(x)}</div>
     </div>)}</div></div>)}
  {!visibleSkills.length&&<div className="card"><p className="muted">Skills will be listed here soon.</p></div>}
 </section>;

 const renderWork=()=><section><h2>{SEC.workTitle}</h2>
  {SEC.workIntro&&<p className="muted" style={{marginTop:-12,marginBottom:16}}>{SEC.workIntro}</p>}
  <div className="row" style={{marginBottom:20}}>{workCategories.map(c=><span className="pill" key={c}>{c}</span>)}</div>
  <div className="grid">
  <div className="card"><div className="badge-row"><span className="pill">Web Design</span></div><h3>Digitopol</h3>
  <p>An IT &amp; Digital Services initiative — a digital project by Rafsan Hossain Rafi.</p>
  <div className="card-actions"><a className="btn ghost" href={S.digitopol} target="_blank" rel="noreferrer">digitopol.com</a></div></div>
  <div className="card"><div className="badge-row" aria-hidden="true"/><h3>Project Samples Coming Soon</h3><p>{SEC.workDesc}</p>
  <div className="card-actions"><a className="btn ghost" href="/contact">Request Samples</a></div></div></div></section>;

 const enrollButtonLabel=c=>{const mine=user?myOrderFor(c.slug):null;
  if(mine&&mine.status==="Approved")return "Open in Dashboard";
  if(mine&&mine.status==="Pending")return "Pending Approval";
  if(mine&&mine.status==="Pre-enrolled"&&courseStatus(c)==="Upcoming")return "Pre-enrolled ✓";
  if(courseStatus(c)==="Upcoming")return "Pre-Enroll Now";
  if(c.accessType==="Free")return "Enroll Free";
  return "Enroll Now"};
 const enrollAction=c=>{
  const mine=user?myOrderFor(c.slug):null;
  if(mine&&mine.status==="Approved"){location.href="/dashboard";return}
  if(mine&&mine.status==="Pending"){setNotice("Your order for \u201C"+c.title+"\u201D is already Pending admin approval — please do not pay again. Track it in your dashboard.");return}
  if(courseStatus(c)==="Upcoming"){
   if(!user){location.href=loginHref("/courses/"+c.slug);return}
   if(mine&&mine.status==="Pre-enrolled"){location.href="/dashboard";return}
   upsertOrder(c,{type:"pre-enroll",method:"Pre-enroll",trx:"-",price:priceLabel(c),amount:0,status:"Pre-enrolled"});
   setNotice("Pre-enrolled in \u201C"+c.title+"\u201D — recorded in your dashboard. No payment was taken; enrolment opens when the course launches.");return}
  if(!isEnrollable(c)){setNotice("This course is not open for enrolment yet.");return}
  if(c.accessType==="Free"){
   if(!user){location.href=loginHref("/courses/"+c.slug);return}
   upsertOrder(c,{type:"free",method:"Free",trx:"-",price:"Free",amount:0,status:"Approved"});
   setNotice("Enrolled! \u201C"+c.title+"\u201D is free and now unlocked in your dashboard.");return}
  if(!user){location.href=loginHref("/checkout?course="+c.slug);return}
  location.href="/checkout?course="+c.slug};
 const courseMeta=c=><div className="course-meta">
  <span>👤 Instructor: {c.instructor||"Rafsan Hossain Rafi"}</span>
  <span>📊 Level: {orTba(c.level)}</span>
  <span>🌐 Language: {orTba(c.language)}</span>
  <span>⏱ Duration: {orTba(c.duration)}</span>
  <span>🎬 Lessons: {lessonsLabel(c)}</span>
  <span>{c.accessType==="Free"?"🆓 Free":"⭐ Premium"}</span></div>;
 const priceBlock=c=><p className="course-price"><b>{priceLabel(c)}</b>
  {Number(c.priceAmount)>0&&Number(c.discountPercent)>0&&<> <s className="muted">{money(c.priceAmount)}</s>
   <span className="pill ok" style={{marginLeft:8}}>{Number(c.discountPercent)}% off</span></>}</p>;
 const renderCourses=()=>{const extra=[...new Set(launchedCourses.map(c=>c.cat).filter(x=>x&&!courseCategories.includes(x)))];
  const cats=["All",...courseCategories,...extra];
  const list=launchedCourses.filter(c=>(cat==="All"||c.cat===cat)&&(c.title+" "+c.cat+" "+(c.keywords||"")).toLowerCase().includes(q.toLowerCase().replace(/^#/, "")));
  return <section><span className="pill">Courses</span><h2 style={{marginTop:14}}>{SEC.coursesTitle}</h2>
  <p className="muted">{SEC.coursesIntro}</p>
  {notice&&<div className="demo" role="status">{notice}</div>}
  <div className="row"><input placeholder="Search courses…" value={q} onChange={e=>setQ(e.target.value)} style={{maxWidth:320}}/>
  {cats.map(c=><button key={c} className={"btn "+(cat===c?"red shine":"ghost")} aria-pressed={cat===c} onClick={()=>setCat(c)}>{c}</button>)}</div>
  <div className="grid" style={{marginTop:18}}>{list.map(c=><div className="card" key={c.slug}>
   {c.image?<img className="card-img" src={c.image} alt={c.title+" thumbnail"}/>
    :<div className="thumb" aria-hidden="true">🎓</div>}
   <div className="row badge-row tall"><span className="pill">{c.cat}</span>
    <span className={"pill "+statusPillClass(courseStatus(c))}>{courseStatus(c)}</span>
    {c.demo&&<span className="pill warn">Demo</span>}
    <span className="pill">{c.accessType==="Free"?"Free":"Premium"}</span></div>
   <h3>{c.title}</h3><p>{c.desc}</p>
   {courseMeta(c)}{priceBlock(c)}<DateLine item={c}/><TagChips keywords={c.keywords}/>
   <div className="card-actions"><a className="btn ghost" href={`/courses/${c.slug}`}>View Course</a>
   <button className="btn red shine" onClick={()=>enrollAction(c)}>{enrollButtonLabel(c)}</button></div></div>)}</div>
  {!list.length&&<div className="card" style={{marginTop:18}}><p className="muted">No courses found in this category yet.</p>
  <div className="card-actions"><button className="btn ghost" onClick={()=>{setQ("");setCat("All")}}>Clear Search</button></div></div>}</section>};

 const renderCourseDetail=()=>{if(!course||!isPublicCourse(course))return <section><h2>Course not found</h2>
   <p className="muted">This course may be a draft, unpublished, or removed by the admin.</p>
   <a className="btn ghost" href="/courses">← All Courses</a></section>;
  const mine=myOrderFor(course.slug);
  const owned=mine&&mine.status==="Approved";
  const preEnrolled=mine&&mine.status==="Pre-enrolled";
  const pendingOrder=mine&&mine.status==="Pending";
  const reviews=(cms.courseReviews||[]).filter(r=>r.slug===course.slug&&r.status==="approved");
  const stars=n=>"★★★★★".slice(0,n)+"☆☆☆☆☆".slice(0,5-n);
  return <section><a className="muted" href="/courses">← All Courses</a>
  <div style={{marginTop:16}} className="row"><span className="pill">{course.cat}</span>
  <span className={"pill "+statusPillClass(courseStatus(course))}>{courseStatus(course)}</span>
  {course.demo&&<span className="pill warn">Demo</span>}
  <span className="pill">{course.accessType==="Free"?"Free":"Premium"}</span>
  {owned&&<span className="pill ok">✓ Unlocked for your account</span>}
  {preEnrolled&&courseStatus(course)==="Upcoming"&&<span className="pill warn">✓ Pre-enrolled — recorded in your dashboard</span>}
  {pendingOrder&&<span className="pill warn">Order pending admin approval</span>}</div>
  <h2 style={{marginTop:16}}>{course.title}</h2><p className="muted">{course.desc}</p>
  {courseMeta(course)}<DateLine item={course}/><TagChips keywords={course.keywords}/>
  {notice&&<div className="demo" role="status">{notice}</div>}
  {course.image?<img className="card-img" style={{maxWidth:760}} src={course.image} alt={course.title+" thumbnail"}/>
   :<div className="thumb" style={{maxWidth:760}} aria-hidden="true">🎓</div>}
  <div className="course-layout"><div>
   <div className="card"><h3>Overview</h3>
    <p>{course.overview||course.desc||TBA}</p>
    {course.demo&&<p className="muted">This is a demo listing. The real overview, curriculum and price will be published when the course is ready.</p>}</div>
   <div className="card" style={{marginTop:16}}><h3>What You Will Learn</h3>
    {(course.learn||[]).length?<ul>{course.learn.map(x=><li key={x}>{x}</li>)}</ul>
     :<p className="muted">{TBA} — detailed learning outcomes will be added before this course opens for enrolment.</p>}</div>
   <div className="card" style={{marginTop:16}}><h3>Curriculum</h3>
    {(course.modules||[]).length?(course.modules||[]).map(([m,lessons],i)=><details key={m+i} open><summary><b>{m}</b></summary>
     <ul>{(lessons||[]).map(l=><li key={l}>{owned?"▶ ":"🔒 "}{l}</li>)}</ul></details>)
     :<p className="muted">{TBA}</p>}
    <h4>Learning Materials</h4>
    {(course.materials||[]).length?(course.materials||[]).map(m=><p key={m.id||m.name}>
      {owned?<a href={m.url} target="_blank" rel="noreferrer">📎 {m.name} — Open / Download</a>
       :<>🔒 {m.name} <span className="muted">(locked — unlocks after enrolment)</span></>}</p>)
     :<p className="muted">No learning materials added yet.</p>}</div>
   <div className="card" style={{marginTop:16}}><h3>Requirements</h3>
    {(course.requirements||[]).length?<ul>{course.requirements.map(x=><li key={x}>{x}</li>)}</ul>
     :<p className="muted">{TBA}</p>}
    <h3 style={{marginTop:20}}>Duration</h3><p>{orTba(course.duration)} · Lessons: {lessonsLabel(course)}</p>
    <h3 style={{marginTop:20}}>Access Information</h3>
    <p>{course.accessInfo||TBA}</p>
    <p className="muted">Access stays tied to your account: logging out hides your courses, and logging back in restores them.</p></div>
   <div className="card" style={{marginTop:16}}><h3>Instructor Information</h3>
    <p><b>{course.instructor||"Rafsan Hossain Rafi"}</b></p>
    <p>Digital Professional working across web design, digital marketing, Meta marketing, video editing, graphic design, and generative AI.</p>
    <div className="card-actions"><a className="btn ghost" href="/about">About the Instructor</a></div></div>
   <div className="card" style={{marginTop:16}}><h3>Student Reviews</h3>
    {reviews.length?reviews.map(r=><div className="list-row" key={r.id}><span>
      <span aria-label={r.rating+" out of 5 stars"}>{stars(r.rating)}</span> <b>{r.name}</b>
      <br/><span className="muted">{r.text}</span></span></div>)
     :<p className="muted">No student reviews yet. Reviews appear here after admin approval.</p>}
    <form onSubmit={e=>submit(e,"review")} style={{marginTop:16}}>
     <label>Your name</label><input name="name" required placeholder="Your name"/>
     <label>Rating</label><select name="rating" defaultValue="5">
      <option value="5">★★★★★ (5)</option><option value="4">★★★★☆ (4)</option>
      <option value="3">★★★☆☆ (3)</option><option value="2">★★☆☆☆ (2)</option><option value="1">★☆☆☆☆ (1)</option></select>
     <label>Your review</label><textarea name="text" required rows="3" placeholder="Share your experience with this course…"/>
     <button className="btn ghost">Submit Review</button>
     <p className="muted">Submitted reviews are pending until the admin approves them.</p></form></div>
  </div>
  <div className="card sticky-card"><h3>Pricing</h3>{priceBlock(course)}
   {courseMeta(course)}
   <p>{owned?"You are enrolled — this course is unlocked for your account."
     :pendingOrder?"Your payment order is Pending admin approval. Please do not pay again."
     :courseStatus(course)==="Upcoming"?(preEnrolled
       ?"You are pre-enrolled. No payment was taken — when this course launches, enrolment will open and your pre-enrollment is already recorded in your dashboard."
       :"This course is Upcoming. Pre-enroll free to record your interest in your dashboard — no payment is taken now.")
     :preEnrolled?"You pre-enrolled earlier — complete enrolment now to unlock this course."
     :course.accessType==="Free"?"Free course — enrol with your account to unlock it instantly."
     :"Manual bKash/Nagad payment. Your course unlocks after admin approval."}</p>
   <div className="card-actions"><button className="btn red shine" onClick={()=>enrollAction(course)}>{enrollButtonLabel(course)}</button>
   <a className="btn ghost" href="/courses">← All Courses</a></div>
  </div></div></section>};

 const renderBlog=preview=>{const cats=["All",...new Set(publishedPosts.map(p=>p.cat).filter(Boolean))];
  const list=publishedPosts.filter(x=>(bcat==="All"||x.cat===bcat)&&(x.title+" "+x.desc+" "+(x.keywords||"")).toLowerCase().includes(bq.toLowerCase().replace(/^#/, "")));
  const shown=preview?list.slice(0,3):list;
  return <section><span className="pill">Tutorials</span><h2 style={{marginTop:14}}>{SEC.blogTitle}</h2>
  <p className="muted">{SEC.blogIntro}</p>
  {!preview&&<div className="row"><input placeholder="Search tutorials…" value={bq} onChange={e=>setBq(e.target.value)} style={{maxWidth:320}}/>
  {cats.map(c=><button key={c} className={"btn "+(bcat===c?"red shine":"ghost")} aria-pressed={bcat===c} onClick={()=>setBcat(c)}>{c}</button>)}</div>}
  <div className="grid" style={{marginTop:18}}>{shown.map(x=><div className="card" key={x.slug}>
   {x.image&&<img className="card-img" src={x.image} alt=""/>}
   <div className="badge-row"><span className="pill">{x.cat}</span></div><h3>{x.title}</h3><p>{x.desc}</p>
   <p className="muted">{x.read}</p><DateLine item={x}/><TagChips keywords={x.keywords}/>
   <div className="card-actions"><a className="btn red shine" href={`/blog/${x.slug}`}>Read Article</a></div></div>)}</div>
  {!shown.length&&<div className="card" style={{marginTop:18}}><p className="muted">No tutorials found.</p>
  <div className="card-actions"><button className="btn ghost" onClick={()=>{setBq("");setBcat("All")}}>Clear Search</button></div></div>}
  {preview&&<p style={{marginTop:16}}><a className="btn ghost" href="/tutorials">View All Tutorials</a></p>}</section>};

 const renderPost=()=>{const post=publishedPosts.find(x=>x.slug===slug);
  if(!post)return <section className="article"><a className="muted" href="/tutorials">← All Tutorials</a>
   <h2 style={{marginTop:16}}>Tutorial not found</h2><p className="muted">This post may be unpublished (draft) or removed by the admin.</p></section>;
  return <section className="article"><a className="muted" href="/tutorials">← All Tutorials</a>
  <div style={{marginTop:16}}><span className="pill">{post.cat}</span> <span className="pill">{post.read}</span>
  </div>
  <h2 style={{marginTop:16}}>{post.title}</h2><p className="muted">{post.desc}</p><DateLine item={post}/><TagChips keywords={post.keywords}/>
  {post.image&&<img className="card-img" src={post.image} alt=""/>}
  {(post.body||[]).map((para,i)=><p key={i} className="article-p">{para}</p>)}
  <div className="card" style={{marginTop:24}}><h3>Watch Tutorials on YouTube</h3>
  <p>New tutorial videos appear automatically in the YouTube section.</p>
  <div className="row"><a className="btn red shine" href={S.youtubeChannelUrl} target="_blank" rel="noreferrer">Visit My YouTube Channel</a>
  <a className="btn ghost" href="/courses">View Courses</a></div></div></section>};

 const renderYouTube=()=>{const live=videos&&videos.length>0;
  return <section><span className="pill">YouTube · {S.youtubeHandle}</span><h2 style={{marginTop:14}}>YouTube Tutorials</h2>
  <p className="muted">Connected to my real YouTube channel. When I publish a new tutorial video, it shows here automatically — no website editing needed.</p>
  <div className="row" style={{marginBottom:18}}><a className="btn red shine" href={channel} target="_blank" rel="noreferrer">▶ Visit Channel</a>
  <a className="btn ghost" href={channel+"?sub_confirmation=1"} target="_blank" rel="noreferrer">Subscribe</a>
  <span className="pill">{videos===null?"Loading latest videos…":live?"Latest videos loaded automatically":"Live feed loads on the deployed site"}</span></div>
  <div className="grid">{live?videos.slice(0,6).map(v=><a className="card video-card" key={v.id} href={v.url} target="_blank" rel="noreferrer">
   {v.thumbnail&&<img src={v.thumbnail} alt="" loading="lazy"/>}<div className="badge-row" aria-hidden="true"/><h3>{v.title}</h3>
   <p className="muted card-foot">{v.published?new Date(v.published).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}):""} · Watch on YouTube ▶</p></a>)
  :demoVideos.map((v,i)=><div className="card video-card" key={i}><div className="thumb">▶</div><div className="badge-row"><span className="pill">Demo</span></div>
   <h3>{v.title}</h3><p className="muted card-foot">{v.note}. On the live site, real latest videos from {S.youtubeHandle} replace these cards automatically.</p></div>)}</div></section>};

 const renderAbout=()=><><section><span className="pill">About</span><h2 style={{marginTop:14}}>{SEC.aboutTitle}</h2>
  {SEC.aboutIntro&&<p className="muted" style={{marginTop:-12,marginBottom:20}}>{SEC.aboutIntro}</p>}
  <div className="course-layout"><div>
  {String(SEC.aboutBody||"").split(/\n\s*\n/).map((para,i)=><p key={i} className="article-p">{para}</p>)}
  <div className="row"><a className="btn red shine" href="/services">View My Services</a><a className="btn ghost" href="/work">Explore My Work</a>
  <a className="btn ghost" href="/contact">Let's Connect</a>{cvButton()}</div></div>
  <div><div className="card">{profilePhoto?<img className="about-photo" src={profilePhoto} alt="Rafsan Hossain Rafi — professional portrait"/>:<div className="thumb" style={{minHeight:220}}>Photo placeholder — Rafsan's photo will be added here</div>}
  <h3>Profile Highlights</h3>
  {profileHighlights.map(([k,v])=><p key={k}><b>{k}</b><br/><span className="muted">{v}</span></p>)}</div>
  <div className="card" style={{marginTop:16}}><h3>{philosophy.title}</h3><p>{philosophy.text}</p></div>
  <div className="card" style={{marginTop:16}}><h3>{vision.title}</h3><p>{vision.text}</p></div></div></div></section>
  {renderSkills()}
  <section><h2>Professional Experience</h2><div className="card">
   <span className="pill">{experience.duration} · {experience.location}</span>
   <h3>{experience.role} — {experience.company}</h3><p>{experience.desc}</p>
   <h4>Responsibilities</h4><ul>{experience.responsibilities.map(r=><li key={r}>{r}</li>)}</ul></div></section>
  <section><h2>Education &amp; Learning</h2><div className="grid">
   <div className="card"><h3>{education.qualification}</h3>
   <p>{education.field}<br/>{education.institution}</p></div>
   <div className="card"><h3>Training &amp; Learning Areas</h3>
   <p className="muted">Areas of training and continuous learning:</p>
   <div className="row card-foot">{education.trainingAreas.map(t=><span className="pill" key={t}>{t}</span>)}</div></div></div></section>
  {renderWhy()}
  <section><h2>My Journey in the Digital World</h2>
   <div className="timeline">{journey.map((step,i)=><div className="timeline-item" key={step}>
    <span className="timeline-dot">{i+1}</span><div className="card"><h3 style={{margin:0}}>{step}</h3></div></div>)}</div></section>
  {renderServices()}</>;

 const socialLinks=[["Facebook",S.facebook],["Instagram",S.instagram],["YouTube",S.youtubeChannelUrl],["LinkedIn",S.linkedin],["TikTok",S.tiktok||"https://www.tiktok.com/@iamrafsanrafi"]].filter(([,href])=>href);
 const socialIcon=label=>{
  const common={width:20,height:20,viewBox:"0 0 24 24","aria-hidden":true,focusable:false};
  if(label==="Facebook")return <svg {...common} fill="currentColor"><path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.6-.1-1.4-.2-2.2-.2-2.2 0-3.7 1.3-3.7 3.8V11H8v3h2.5v7h3z"/></svg>;
  if(label==="Instagram")return <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/></svg>;
  if(label==="YouTube")return <svg {...common} fill="currentColor"><path d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.9 4.8 12 4.8 12 4.8s-5.9 0-7.6.4a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 4.8 2.8 2.8 0 0 0 2 2c1.7.4 7.6.4 7.6.4s5.9 0 7.6-.4a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-4.8zM10 15.2V8.8L15.5 12z"/></svg>;
  if(label==="LinkedIn")return <svg {...common} fill="currentColor"><circle cx="6.8" cy="6.8" r="1.9"/><path d="M5.2 9.8h3.2V20H5.2zM10.6 20v-10.2h3v1.4c.6-1 1.7-1.7 3.1-1.7 2.3 0 3.9 1.5 3.9 4.4V20h-3.2v-5.4c0-1.2-.5-1.9-1.5-1.9s-1.7.7-1.7 1.9V20z"/></svg>;
  return <svg {...common} fill="currentColor"><path d="M16.6 3c.4 2 1.7 3.4 3.9 3.7v3c-1.5 0-2.8-.5-3.9-1.3v6.4c0 3.4-2.4 5.7-5.6 5.7A5.4 5.4 0 0 1 5.5 15c0-3.2 2.7-5.6 6-5.3v3.1c-1.6-.4-3 .7-3 2.2 0 1.3 1 2.3 2.3 2.3 1.5 0 2.6-1.1 2.6-2.9V3h3.2z"/></svg>};
 const socialIcons=(cls="")=><div className={"social-icons "+cls}>{socialLinks.map(([label,href])=>
  <a key={label} className="social-icon" href={href} target="_blank" rel="noreferrer" aria-label={label} title={label}>{socialIcon(label)}</a>)}</div>;
 const cvButton=(cls="btn ghost")=><a className={cls} href="/Rafsan_Hossain_CV.pdf" download>⬇ Download CV</a>;
 const renderContact=()=><section><span className="pill">Contact</span><h2 style={{marginTop:14}}>{SEC.contactTitle}</h2>
  {SEC.contactIntro&&<p className="muted" style={{marginTop:-12,marginBottom:20}}>{SEC.contactIntro}</p>}
  <div className="grid"><div className="card"><h3>Get in Touch</h3>
  <p><b>Email Address</b><br/>{S.email}</p>
  <div className="row"><a className="btn red shine" href={"mailto:"+S.email}>Send Email</a>
  <button className="btn ghost" onClick={()=>copyText(S.email,"Email address")}>Copy Email</button></div>
  <p style={{marginTop:18}}><b>WhatsApp</b><br/>{S.whatsapp?<a href={"https://wa.me/"+String(S.whatsapp).replace(/[^0-9]/g,"")}>{S.whatsapp}</a>
   :<span className="muted">Number placeholder — will be added from admin settings.</span>}</p>
  <h3 style={{marginTop:4}}>Connect With Me</h3>
  <p>Follow my journey, explore my work, and stay connected through my social platforms.</p>
  <div className="card-actions">{socialIcons()}{cvButton()}</div></div>
  <form className="card" onSubmit={e=>submit(e,"contact")}>
  <label>Full Name</label><input name="name" required placeholder="Your name"/>
  <label>Email Address</label><input name="email" type="email" required placeholder="you@example.com"/>
  <label>Subject</label><select name="subject"><option>Digital Marketing / Meta Ads</option><option>Video Editing</option><option>Web Design</option><option>Graphic Design</option><option>Course Question</option><option>Other</option></select>
  <label>Message</label><textarea name="message" required rows="5" placeholder="Tell me about your project…"/>
  <div className="card-foot"><button className="btn red shine" style={{width:"100%"}}>Send Message</button>
  <p className="muted">{supabase?"Your message arrives in the admin panel Messages inbox.":"Demo Mode: until Supabase is connected, this form saves only in this browser — use Send Email to reach Rafsan directly."}</p>
  {contactMailto&&<a className="btn ghost" style={{width:"100%",marginTop:10}} href={contactMailto}>Send via Email instead</a>}</div></form></div>
  <div className="card" style={{marginTop:16,textAlign:"center"}}>
  <h3>Let's Create Something Meaningful Together.</h3>
  <a className="btn red shine" href={"mailto:"+S.email}>Let's Connect</a></div></section>;


 const renderLegal=kind=>{const privacy=kind==="privacy";return <section><div style={{maxWidth:860,margin:"0 auto"}}>
  <span className="pill">Legal</span><h2 style={{marginTop:14}}>{privacy?"Privacy Policy":"Terms & Conditions"}</h2>
  <p className="muted">Last updated: December 23, 2026 · Questions: <a href={"mailto:"+S.email}>{S.email}</a></p>
  <div className="card legal">
  {privacy?<>
  <h3>What this policy covers</h3><p>This Privacy Policy explains what information this website (rafsanhossainrafi.vercel.app), operated by Rafsan Hossain Rafi, collects and how it is used. By using the website you agree to this policy.</p>
  <h3>Information you provide</h3><p>When you create an account we store your name and email address. When you send a message through the Contact page we receive your name, email, subject and message. When you enrol in or buy a course we store your enrolment, order and payment reference (such as the bKash/Nagad sender number and transaction ID you submit for verification). If you write a course review, we store the review with your account.</p>
  <h3>Google and Facebook sign-in</h3><p>If you choose Continue with Google or Continue with Facebook, the provider shares your basic profile information (name and email address) with us so we can create and recognise your account. We never receive or store your Google or Facebook password.</p>
  <h3>How information is used</h3><p>Your information is used only to operate the website: managing your account, giving you access to courses you enrol in, verifying course payments, replying to your messages, and improving the website. We do not sell your personal information to anyone.</p>
  <h3>Where information is stored</h3><p>Account, course, order and message data is stored with Supabase, our database and authentication provider. The website itself is hosted on Vercel. These providers process data on our behalf under their own security practices.</p>
  <h3>Cookies and browser storage</h3><p>The website uses essential cookies/storage to keep you signed in and to remember choices such as dark or light mode. Tutorial videos are loaded from YouTube, which may set its own cookies when a video plays.</p>
  <h3>Your choices</h3><p>You may ask us to correct or delete your account information at any time by emailing rafirafsanhossain@gmail.com. Deleting an account also removes access to courses tied to that account.</p>
  <h3>Changes to this policy</h3><p>This policy may be updated as the website grows (for example when new payment methods are added). The latest version will always be on this page.</p>
  </>:<>
  <h3>Using this website</h3><p>These Terms govern your use of this website, operated by Rafsan Hossain Rafi. By browsing the website, creating an account or enrolling in a course, you agree to these Terms.</p>
  <h3>Accounts</h3><p>You are responsible for keeping your account login details safe and for activity under your account. Course access is tied to the account that enrolled or paid; logging out removes access until you log back in with the same account. Do not share your account with others.</p>
  <h3>Courses</h3><p>Course details, prices and availability are shown on each course page. Courses marked Upcoming are not yet available, and pre-enrolling does not guarantee a launch date. Course content is for your personal learning only — do not copy, redistribute or resell it.</p>
  <h3>Payments</h3><p>Paid courses are currently paid manually by bKash or Nagad: you send payment to the number shown at checkout and submit your sender number and transaction ID. Access is unlocked after the payment is verified and approved. Submitting false payment information may result in the order being rejected and the account being restricted.</p>
  <h3>Refunds</h3><p>If a payment was made by mistake or a paid course cannot be provided, contact rafirafsanhossain@gmail.com and the case will be reviewed fairly. Refunds are not guaranteed once course access has been granted and used.</p>
  <h3>Services</h3><p>Service descriptions on this website are general information, not a contract. Any project work, pricing and timelines are agreed separately in writing before work begins. Marketing and SEO results depend on many factors and are never guaranteed.</p>
  <h3>Content and intellectual property</h3><p>Text, design, photos, videos and course materials on this website belong to Rafsan Hossain Rafi unless stated otherwise. You may not reuse them commercially without permission.</p>
  <h3>Acceptable use</h3><p>Do not misuse the website: no attempts to break security, access other users' accounts or data, submit spam or false information, or disrupt the service.</p>
  <h3>Limitation of liability</h3><p>The website is provided as-is. We work to keep information accurate and the site available, but we are not liable for losses arising from downtime, errors, or decisions made based on website content.</p>
  <h3>Changes to these Terms</h3><p>These Terms may be updated as the website and courses develop. Continued use of the website after changes means you accept the updated Terms.</p>
  </>}
  </div>
  <div className="row" style={{justifyContent:"center",marginTop:18}}><a className="btn ghost" href={privacy?"/terms":"/privacy"}>{privacy?"Read Terms & Conditions":"Read Privacy Policy"}</a><a className="btn red shine" href="/contact">Contact</a></div>
 </div></section>};

 // ---------- Admin panel (Step 5) ----------
 const statusPill=s=><span className={"pill "+(s==="Approved"?"ok":s==="Rejected"?"bad":"warn")}>{s}</span>;
 const setOrderStatus=(id,status)=>{
  const target=orders.find(o=>(o.id||o.at)===id);
  if(target&&target.status==="Pre-enrolled"&&status==="Approved"){
   setMsg("Pre-enrollments cannot be approved into access — the student completes free/premium enrolment when the course launches.");return}
  saveOrders(orders.map(o=>(o.id||o.at)===id?{...o,status,updatedAt:new Date().toISOString()}:o),
  status==="Approved"?"Order approved — the course is now unlocked in the student's dashboard."
  :status==="Rejected"?"Order rejected — the course stays locked for the student.":"Order moved back to Pending.")};

 const renderAdminDashboard=()=>{
  const pending=orders.filter(o=>o.status==="Pending"),approved=orders.filter(o=>o.status==="Approved"),
   rejected=orders.filter(o=>o.status==="Rejected"),preEnrolled=orders.filter(o=>o.status==="Pre-enrolled");
  const revenue=approved.reduce((a,o)=>a+orderAmount(o),0),pendingAmount=pending.reduce((a,o)=>a+orderAmount(o),0);
  const unread=messages.filter(m=>!m.read).length;
  const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));
   const key=d.toDateString();const dayOrders=orders.filter(o=>o.at&&new Date(o.at).toDateString()===key);
   return {label:d.toLocaleDateString("en-GB",{weekday:"short"}),count:dayOrders.length,amount:dayOrders.filter(o=>o.status==="Approved").reduce((a,o)=>a+orderAmount(o),0)}});
  const max=Math.max(1,...days.map(d=>d.count));
  const stats=[["Total Orders",orders.length],["Revenue (Approved)",money(revenue)],["Pending Orders",pending.length+" · "+money(pendingAmount)],
   ["Approved Orders",approved.length],["Rejected Orders",rejected.length],["Pre-enrollments",preEnrolled.length],["Students",accounts.length],
   ["Courses",launchedCourses.length+" visible / "+cms.courses.length],["Skills",(cms.skills||[]).filter(x=>x.visible!==false).length+" visible / "+(cms.skills||[]).length],["Pending Reviews",(cms.courseReviews||[]).filter(r=>r.status==="pending").length],["Posts",publishedPosts.length+" published / "+cms.posts.length],
   ["Messages",unread+" unread / "+messages.length]];
  return <div>
   <div className="row" style={{marginBottom:16}}>
    <button className="btn red shine" onClick={()=>{setTab("posts");setEditPost("new")}}>＋ New Post</button>
    <button className="btn ghost" onClick={()=>{setTab("courses");setEditCourse("new")}}>＋ New Course</button>
    <button className="btn ghost" onClick={()=>setTab("orders")}>Review Orders{pending.length?" ("+pending.length+" pending)":""}</button>
    <a className="btn ghost" href="/">View Website</a></div>
   <div className="stat-grid">{stats.map(([label,value])=><div className="card stat" key={label}><span className="muted">{label}</span><b>{value}</b></div>)}</div>
   <div className="grid" style={{marginTop:16}}>
    <div className="card"><h3>Orders — Last 7 Days</h3>
     <div className="chart">{days.map((d,i)=><div className="bar-wrap" key={i} title={d.count+" order(s) · "+money(d.amount)+" approved"}>
      <span className="bar-value">{d.count||""}</span>
      <div className="bar" style={{height:Math.max(4,Math.round(d.count/max*120))+"px"}}/>
      <span className="muted">{d.label}</span></div>)}</div>
     <p className="muted">Approved revenue (7 days): {money(days.reduce((a,d)=>a+d.amount,0))}</p></div>
    <div className="card"><h3>Recent Orders</h3>
     {orders.length?[...orders].reverse().slice(0,5).map(o=><div className="list-row" key={o.id||o.at}>
      <span><b>{o.course}</b><br/><span className="muted">{o.email} · {o.method} · TrxID {o.trx} · {money(orderAmount(o))}</span></span>{statusPill(o.status)}</div>)
     :<p className="muted">No orders yet. When a student checks out, the order appears here for approval.</p>}
     <div className="card-actions"><button className="btn ghost" onClick={()=>setTab("orders")}>All Orders</button></div></div>
   </div></div>};

 const uniqueSlug=(base,list,except)=>{let s=slugify(base),n=2;const taken=x=>list.some(i=>i.slug===x&&i.slug!==except);
  while(taken(s)){s=slugify(base)+"-"+n;n++}return s};

 const savePost=e=>{e.preventDefault();const f=new FormData(e.target);const title=String(f.get("title")||"").trim();if(!title)return;
  const body=String(f.get("body")||"").split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);
  const words=body.join(" ").split(/\s+/).filter(Boolean).length;
  const post={slug:uniqueSlug(f.get("slug")||title,cms.posts,editPost==="new"?null:editPost),title,
   cat:String(f.get("cat")||"Tutorials").trim()||"Tutorials",published:String(f.get("published")||"")||today(),updated:String(f.get("updated")||"")||today(),
   keywords:String(f.get("keywords")||"").trim(),date:"",
   read:Math.max(1,Math.round(words/180))+" min read",status:f.get("status")==="draft"?"draft":"published",
   image:String(f.get("image")||"").trim(),desc:String(f.get("desc")||"").trim(),body:body.length?body:[""]};
  patchCms(c=>{ensureCategory(c,post.cat);const i=c.posts.findIndex(p=>p.slug===editPost);if(i>=0)c.posts[i]=post;else c.posts.unshift(post)},
   post.status==="published"?"Post published — it is now live on the Tutorials page.":"Post saved as draft — visitors cannot see it yet.");
  setEditPost(null)};

 const renderAdminPosts=()=>{const editing=editPost==="new"?null:cms.posts.find(p=>p.slug===editPost);
  return <div><div className="row" style={{justifyContent:"space-between"}}><h3 style={{margin:0}}>Blog Posts / Tutorials</h3>
   <button className="btn red shine" onClick={()=>setEditPost("new")}>＋ Add New Post</button></div>
  {editPost!==null&&<form key={editPost} className="card admin-form" onSubmit={savePost} style={{marginTop:16}}>
   <h3>{editing?"Edit Post":"Add New Post"}</h3>
   <label>Title</label><input name="title" required defaultValue={editing?editing.title:""} placeholder="Post title"/>
   <div className="form-grid"><div><label>Slug (URL, blank = auto)</label><input name="slug" defaultValue={editing?editing.slug:""} placeholder="my-post-slug"/></div>
   <CategoryField key={"postcat-"+editPost} categories={allCategories} initial={editing?editing.cat:"Tutorials"}/>
   <div><label>Publish Date</label><input name="published" type="date" defaultValue={editing?editing.published||"":today()}/></div>
   <div><label>Updated Date</label><input name="updated" type="date" defaultValue={editing?editing.updated||today():today()}/></div>
   <div><label>Keywords / Hashtags</label><input name="keywords" defaultValue={editing?editing.keywords||"":""} placeholder="#MetaAds #Marketing #Tutorial"/></div>
   <div><label>Status</label><select name="status" defaultValue={editing?editing.status:"published"}>
    <option value="published">Published (live on website)</option><option value="draft">Draft (hidden)</option></select></div></div>
   <CoverImageField key={"post-"+editPost} initial={editing?editing.image||"":""} label="Post Cover Image"/>
   <label>Short description</label><textarea name="desc" rows="2" defaultValue={editing?editing.desc:""} placeholder="Shown on the post card"/>
   <label>Body (separate paragraphs with a blank line)</label>
   <textarea name="body" rows="10" defaultValue={editing?(editing.body||[]).join("\n\n"):""} placeholder={"First paragraph…\n\nSecond paragraph…"}/>
   <div className="row"><button className="btn red shine">{editing?"Save Changes":"Add Post"}</button>
   <button type="button" className="btn ghost" onClick={()=>setEditPost(null)}>Cancel</button></div></form>}
  <div className="card" style={{marginTop:16}}>{cms.posts.length?cms.posts.map(p=><div className="list-row" key={p.slug}>
   <span className="row">{p.image&&<img className="list-thumb" src={p.image} alt=""/>}<span><b>{p.title}</b><br/><span className="muted">/{p.slug} · {p.cat}{fmtDay(p.published)?" · Published "+fmtDay(p.published):""}{p.keywords?" · "+tagList(p.keywords).map(t=>"#"+t).join(" "):""}</span></span></span>
   <span className="row"><span className={"pill "+(p.status==="draft"?"warn":"ok")}>{p.status==="draft"?"Draft":"Published"}</span>
   <button className="btn ghost small" onClick={()=>patchCms(c=>{const x=c.posts.find(y=>y.slug===p.slug);x.status=x.status==="draft"?"published":"draft"},
     p.status==="draft"?"Post published — now live on Tutorials.":"Post moved to draft — hidden from visitors.")}>{p.status==="draft"?"Publish":"Unpublish"}</button>
   <button className="btn ghost small" onClick={()=>setEditPost(p.slug)}>Edit</button>
   {p.status!=="draft"&&<a className="btn ghost small" href={"/blog/"+p.slug}>View</a>}
   <button className="btn danger small" onClick={()=>{if(confirm("Delete this post permanently?"))patchCms(c=>{c.posts=c.posts.filter(y=>y.slug!==p.slug)},"Post deleted.")}}>Delete</button>
   </span></div>):<p className="muted">No posts yet.</p>}</div></div>};

 const saveCourse=e=>{e.preventDefault();const f=new FormData(e.target);const title=String(f.get("title")||"").trim();if(!title)return;
  const modules=textToModules(f.get("modules"));const amount=Number(f.get("priceAmount")||0);
  const lines=k=>String(f.get(k)||"").split("\n").map(x=>x.trim()).filter(Boolean);
  let materials=[];try{materials=JSON.parse(f.get("materials")||"[]")}catch{materials=[]}
  const status=courseStatuses.includes(f.get("status"))?f.get("status"):"Upcoming";
  const course={slug:uniqueSlug(f.get("slug")||title,cms.courses,editCourse==="new"?null:editCourse),title,
   cat:String(f.get("cat")||"Digital Marketing").trim()||"Digital Marketing",
   status,launched:["Upcoming","Available","Published"].includes(status),
   demo:f.get("demo")==="yes",instructor:String(f.get("instructor")||"").trim()||"Rafsan Hossain Rafi",
   accessType:f.get("accessType")==="Free"?"Free":"Premium",
   level:String(f.get("level")||""),language:String(f.get("language")||"").trim(),
   duration:String(f.get("duration")||"").trim(),lessonsLabel:String(f.get("lessonsLabel")||"").trim(),
   price:String(f.get("price")||"").trim()||"Price Coming Soon",priceAmount:isNaN(amount)?0:amount,
   discountPercent:Math.min(100,Math.max(0,Number(f.get("discountPercent")||0)||0)),
   image:String(f.get("image")||"").trim(),
   published:String(f.get("published")||"")||today(),updated:String(f.get("updated")||"")||today(),
   keywords:String(f.get("keywords")||"").trim(),
   desc:String(f.get("desc")||"").trim(),overview:String(f.get("overview")||"").trim(),
   learn:lines("learn"),requirements:lines("requirements"),
   accessInfo:String(f.get("accessInfo")||"").trim(),materials,
   modules,lessons:modules.reduce((a,m)=>a+m[1].length,0)};
  patchCms(c=>{ensureCategory(c,course.cat);const i=c.courses.findIndex(x=>x.slug===editCourse);if(i>=0)c.courses[i]=course;else c.courses.unshift(course)},
   course.launched?"Course saved ("+status+") — it is visible on the Courses page."
    :"Course saved as "+status+" — visitors cannot see it.");
  setEditCourse(null)};

 const renderAdminCourses=()=>{const editing=editCourse==="new"?null:cms.courses.find(c=>c.slug===editCourse);
  const enrollments=orders.filter(o=>o.status==="Approved"),pendingEnroll=orders.filter(o=>o.status==="Pending"),
   preEnrollments=orders.filter(o=>o.status==="Pre-enrolled");
  return <div><div className="row" style={{justifyContent:"space-between"}}><h3 style={{margin:0}}>Courses</h3>
   <button className="btn red shine" onClick={()=>setEditCourse("new")}>＋ Add New Course</button></div>
  <p className="muted">Statuses: Upcoming / Available / Published are visible to visitors; Draft / Unpublished are hidden.
   Upcoming courses cannot be bought — Pre-Enroll Now only records the student's interest in their dashboard, no payment is taken.</p>
  {editCourse!==null&&<form key={editCourse} className="card admin-form" onSubmit={saveCourse} style={{marginTop:16}}>
   <h3>{editing?"Edit Course":"Add New Course"}</h3>
   <label>Course title</label><input name="title" required defaultValue={editing?editing.title:""} placeholder="Course title"/>
   <div className="form-grid"><div><label>Slug (URL, blank = auto)</label><input name="slug" defaultValue={editing?editing.slug:""} placeholder="my-course"/></div>
   <CategoryField key={"coursecat-"+editCourse} categories={[...courseCategories,...allCategories.filter(c=>!courseCategories.includes(c))]} initial={editing?editing.cat:"Digital Marketing"}/>
   <div><label>Status</label><select name="status" defaultValue={editing?courseStatus(editing):"Upcoming"}>
    {courseStatuses.map(st=><option key={st} value={st}>{st}{st==="Draft"||st==="Unpublished"?" (hidden)":""}</option>)}</select></div>
   <div><label>Demo course?</label><select name="demo" defaultValue={editing&&editing.demo?"yes":"no"}>
    <option value="no">No — real course</option><option value="yes">Yes — show Demo badge</option></select></div>
   <div><label>Instructor</label><input name="instructor" defaultValue={editing?editing.instructor||"Rafsan Hossain Rafi":"Rafsan Hossain Rafi"}/></div>
   <div><label>Free / Premium</label><select name="accessType" defaultValue={editing?editing.accessType||"Premium":"Premium"}>
    <option value="Premium">Premium (paid)</option><option value="Free">Free</option></select></div>
   <div><label>Level (blank = To be announced)</label><select name="level" defaultValue={editing?editing.level||"":""}>
    <option value="">To be announced</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>All Levels</option></select></div>
   <div><label>Language (blank = To be announced)</label><input name="language" defaultValue={editing?editing.language||"":""} placeholder="e.g. Bangla"/></div>
   <div><label>Duration (blank = To be announced)</label><input name="duration" defaultValue={editing?editing.duration||"":""} placeholder="e.g. 6 hours / 4 weeks"/></div>
   <div><label>Lessons label (blank = auto count)</label><input name="lessonsLabel" defaultValue={editing?editing.lessonsLabel||"":""} placeholder="e.g. 24 lessons or To be announced"/></div>
   <div><label>Price amount (BDT, 0 = not set)</label><input name="priceAmount" type="number" min="0" step="1" defaultValue={editing?editing.priceAmount||0:0}/></div>
   <div><label>Discount % (0 = no discount)</label><input name="discountPercent" type="number" min="0" max="100" step="1" defaultValue={editing?editing.discountPercent||0:0}/></div>
   <div><label>Price label (shown when amount is 0)</label><input name="price" defaultValue={editing?editing.price:"Price Coming Soon"}/></div>
   <div><label>Publish Date</label><input name="published" type="date" defaultValue={editing?editing.published||"":today()}/></div>
   <div><label>Updated Date</label><input name="updated" type="date" defaultValue={editing?editing.updated||today():today()}/></div>
   <div><label>Keywords / Hashtags</label><input name="keywords" defaultValue={editing?editing.keywords||"":""} placeholder="#VideoEditing #AI #Course"/></div></div>
   <CoverImageField key={"course-"+editCourse} initial={editing?editing.image||"":""} label="Course Thumbnail (upload or URL)"/>
   <label>Short description (course card)</label><textarea name="desc" rows="2" defaultValue={editing?editing.desc:""}/>
   <label>Overview (course details page)</label><textarea name="overview" rows="4" defaultValue={editing?editing.overview||"":""}/>
   <label>What You Will Learn (one point per line)</label>
   <textarea name="learn" rows="4" defaultValue={editing?(editing.learn||[]).join("\n"):""}/>
   <label>Requirements (one per line)</label>
   <textarea name="requirements" rows="3" defaultValue={editing?(editing.requirements||[]).join("\n"):""}/>
   <label>Access Information (blank = To be announced)</label>
   <textarea name="accessInfo" rows="2" defaultValue={editing?editing.accessInfo||"":""} placeholder="e.g. Lifetime access from your account dashboard"/>
   <label>Modules &amp; lessons (Curriculum)</label>
   <textarea name="modules" rows="10" defaultValue={editing?modulesToText(editing.modules):"# Module 1: Getting Started\n- Introduction\n- Setup\n\n# Module 2: Next Steps\n- Lesson one"}/>
   <p className="muted">Format: a line starting with <b>#</b> is a module title; lines starting with <b>-</b> are lessons under it.</p>
   <MaterialsField key={"materials-"+editCourse} initial={editing?editing.materials||[]:[]}/>
   <div className="row" style={{marginTop:14}}><button className="btn red shine">{editing?"Save Changes":"Add Course"}</button>
   <button type="button" className="btn ghost" onClick={()=>setEditCourse(null)}>Cancel</button></div></form>}
  <div className="card" style={{marginTop:16}}>{cms.courses.length?cms.courses.map(c=><div className="list-row" key={c.slug}>
   <span className="row">{c.image&&<img className="list-thumb" src={c.image} alt=""/>}<span><b>{c.title}</b><br/>
   <span className="muted">/{c.slug} · {c.cat} · {c.accessType==="Free"?"Free":"Premium"} · {priceLabel(c)}
   {Number(c.discountPercent)>0?" ("+Number(c.discountPercent)+"% off)":""} · Level {orTba(c.level)} · {lessonsLabel(c)}</span></span></span>
   <span className="row"><span className={"pill "+statusPillClass(courseStatus(c))}>{courseStatus(c)}</span>
   {c.demo&&<span className="pill warn">Demo</span>}
   <select aria-label={"Change status of "+c.title} value={courseStatus(c)} style={{width:"auto",margin:0}}
    onChange={e=>{const st=e.target.value;patchCms(x=>{const y=x.courses.find(z=>z.slug===c.slug);
      y.status=st;y.launched=["Upcoming","Available","Published"].includes(st)},
      "Course status changed to "+st+(["Draft","Unpublished"].includes(st)?" — hidden from visitors.":" — visible on the Courses page."))}}>
    {courseStatuses.map(st=><option key={st} value={st}>{st}</option>)}</select>
   <button className="btn ghost small" onClick={()=>setEditCourse(c.slug)}>Edit</button>
   {isPublicCourse(c)&&<a className="btn ghost small" href={"/courses/"+c.slug}>View</a>}
   <button className="btn danger small" onClick={()=>{if(confirm("Delete this course permanently? Existing orders stay in Orders."))
    patchCms(x=>{x.courses=x.courses.filter(z=>z.slug!==c.slug)},"Course deleted.")}}>Delete</button>
   </span></div>):<p className="muted">No courses yet.</p>}</div>
  <div className="card" style={{marginTop:16}}><h3>Enrollments Management</h3>
   <p className="muted">Approved orders = active enrollments. Approve a pending order to enrol the student,
    or revoke an enrollment to lock the course again. (Same controls as the Orders &amp; Enrollments tab.)</p>
   {pendingEnroll.map(o=><div className="list-row" key={o.id||o.at}><span><b>{o.course}</b><br/>
    <span className="muted">{o.name?o.name+" · ":""}{o.email} · {o.method} · TrxID {o.trx}</span></span>
    <span className="row">{statusPill(o.status)}
    <button className="btn red small" onClick={()=>setOrderStatus(o.id||o.at,"Approved")}>Approve Enrollment</button>
    <button className="btn danger small" onClick={()=>setOrderStatus(o.id||o.at,"Rejected")}>Reject</button></span></div>)}
   {enrollments.map(o=><div className="list-row" key={o.id||o.at}><span><b>{o.course}</b><br/>
    <span className="muted">{o.name?o.name+" · ":""}{o.email} · enrolled{o.at?" "+fmtDate(o.at):""}</span></span>
    <span className="row"><span className="pill ok">Enrolled</span>
    <button className="btn danger small" onClick={()=>setOrderStatus(o.id||o.at,"Rejected")}>Revoke Access</button></span></div>)}
   {preEnrollments.map(o=><div className="list-row" key={o.id||o.at}><span><b>{o.course}</b><br/>
    <span className="muted">{o.name?o.name+" · ":""}{o.email} · pre-enrolled{o.at?" "+fmtDate(o.at):""} · no payment taken</span></span>
    <span className="pill warn">Pre-enrolled</span></div>)}
   {!enrollments.length&&!pendingEnroll.length&&!preEnrollments.length&&<p className="muted">No enrollments, pending orders or pre-enrollments yet.</p>}
  </div></div>};

 const renderAdminReviews=()=>{const reviews=cms.courseReviews||[];
  const setReview=(id,status)=>patchCms(c=>{const r=(c.courseReviews||[]).find(x=>x.id===id);if(r)r.status=status},
   status==="approved"?"Review approved — it is now visible on the course page."
   :status==="rejected"?"Review rejected — visitors cannot see it.":"Review moved back to pending.");
  return <div><h3 style={{marginTop:0}}>Course Reviews ({reviews.filter(r=>r.status==="pending").length} pending)</h3>
  <p className="muted">Student reviews submitted on course pages stay pending until you approve them. Only approved reviews are public.</p>
  <div className="card">{reviews.length?[...reviews].reverse().map(r=>{const c=cms.courses.find(x=>x.slug===r.slug);
   return <div className="list-row" key={r.id}><span>
    <span aria-label={r.rating+" out of 5 stars"}>{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</span> <b>{r.name}</b>
    <br/><span className="muted">{c?c.title:r.slug}{r.at?" · "+fmtDate(r.at):""}</span><br/>{r.text}</span>
   <span className="row"><span className={"pill "+(r.status==="approved"?"ok":r.status==="rejected"?"bad":"warn")}>{r.status}</span>
   {r.status!=="approved"&&<button className="btn red small" onClick={()=>setReview(r.id,"approved")}>Approve</button>}
   {r.status!=="rejected"&&<button className="btn danger small" onClick={()=>setReview(r.id,"rejected")}>Reject</button>}
   {r.status!=="pending"&&<button className="btn ghost small" onClick={()=>setReview(r.id,"pending")}>Back to Pending</button>}
   <button className="btn ghost small" onClick={()=>{if(confirm("Delete this review permanently?"))
    patchCms(c=>{c.courseReviews=(c.courseReviews||[]).filter(x=>x.id!==r.id)},"Review deleted.")}}>Delete</button>
   </span></div>})
  :<p className="muted">No reviews yet. When a student submits a review on a course page, it appears here for approval.</p>}</div></div>};

 const skillIconOptions=["","💻","🎨","🎬","📣","🤖","🌐","📱","✍️","📊","🔍","⚙️","📄","🎥","🖌️","📈","🧠"];
 const renderAdminSkills=()=>{const editing=editSkill==="new"?null:(cms.skills||[]).find(x=>x.id===editSkill);
  const cats=[...new Set((cms.skills||[]).map(x=>x.category).filter(Boolean))];
  const saveSkill=e=>{e.preventDefault();const f=new FormData(e.target);
   const name=String(f.get("name")||"").trim();if(!name)return;
   const pctRaw=String(f.get("percent")||"").trim();
   const skill={id:editing?editing.id:uid(),name,
    category:String(f.get("category")||"").trim()||"General",
    proficiency:String(f.get("proficiency")||""),
    percent:pctRaw===""?null:Math.min(100,Math.max(0,Number(pctRaw)||0)),
    desc:String(f.get("desc")||"").trim(),icon:String(f.get("icon")||""),
    iconImage:String(f.get("image")||"").trim(),visible:f.get("visible")==="yes"};
   patchCms(c=>{const i=(c.skills||[]).findIndex(x=>x.id===skill.id);
    if(i>=0)c.skills[i]=skill;else c.skills=[...(c.skills||[]),skill]},
    "Skill saved — the Skills section on Home and About now shows the update.");
   setEditSkill(null)};
  return <div><div className="row" style={{justifyContent:"space-between"}}><h3 style={{margin:0}}>Skills &amp; Expertise</h3>
   <button className="btn red shine" onClick={()=>setEditSkill("new")}>＋ Add Skill</button></div>
  <p className="muted">Starting proficiency labels and percentages are set for every skill — edit any of them here and
   Home + About update immediately. Clear the percentage field to hide that skill's progress bar.</p>
  {editSkill!==null&&<form key={editSkill} className="card admin-form" onSubmit={saveSkill} style={{marginTop:16}}>
   <h3>{editing?"Edit Skill":"Add Skill"}</h3>
   <div className="form-grid"><div><label>Skill name</label>
    <input name="name" required defaultValue={editing?editing.name:""} placeholder="e.g. Adobe Premiere Pro"/></div>
   <div><label>Category (choose or type a new one)</label>
    <input name="category" list="skill-categories" required defaultValue={editing?editing.category:""} placeholder="e.g. Video Editing"/>
    <datalist id="skill-categories">{cats.map(c=><option key={c} value={c}/>)}</datalist></div>
   <div><label>Proficiency (blank = not set)</label>
    <select name="proficiency" defaultValue={editing?editing.proficiency||"":""}>
     <option value="">Not set yet</option>
     {proficiencyOptions.map(o=><option key={o} value={o}>{o}</option>)}</select></div>
   <div><label>Percentage 0–100 (editable; blank = no progress bar)</label>
    <input name="percent" type="number" min="0" max="100" step="1"
     defaultValue={editing&&editing.percent!==null&&editing.percent!==undefined?editing.percent:""} placeholder="Leave blank to hide bar"/></div>
   <div><label>Icon (blank = monogram from name)</label>
    <select name="icon" defaultValue={editing?editing.icon||"":""}>
     {skillIconOptions.map(o=><option key={o||"none"} value={o}>{o||"Monogram (initials)"}</option>)}</select></div>
   <div><label>Visible on website?</label>
    <select name="visible" defaultValue={editing&&editing.visible===false?"no":"yes"}>
     <option value="yes">Visible</option><option value="no">Hidden</option></select></div></div>
   <CoverImageField key={"skill-icon-"+editSkill} initial={editing?editing.iconImage||"":""} label="Custom Skill Icon (upload or URL, optional)"/>
   <label>Short description</label>
   <textarea name="desc" rows="2" defaultValue={editing?editing.desc||"":""} placeholder="Honest one-line description of this skill"/>
   <div className="row"><button className="btn red shine">{editing?"Save Changes":"Add Skill"}</button>
   <button type="button" className="btn ghost" onClick={()=>setEditSkill(null)}>Cancel</button></div></form>}
  {cats.map(catName=><div className="card" key={catName} style={{marginTop:16}}><h3>{catName}</h3>
   {(cms.skills||[]).filter(x=>x.category===catName).map(x=><div className="list-row" key={x.id}>
    <span className="row">{skillIcon(x)}<span><b>{x.name}</b><br/>
    <span className="muted">{x.proficiency||"Proficiency not set"}
     {x.percent!==null&&x.percent!==undefined?" · "+x.percent+"%":" · no progress bar"}
     {x.desc?" — "+x.desc:""}</span>{skillPercent(x)!==null&&<span style={{display:"block",width:180,marginTop:6}}>{skillBar(x)}</span>}</span></span>
    <span className="row"><span className={"pill "+(x.visible===false?"warn":"ok")}>{x.visible===false?"Hidden":"Visible"}</span>
    <button className="btn ghost small" onClick={()=>patchCms(c=>{const y=c.skills.find(z=>z.id===x.id);y.visible=y.visible===false},
     x.visible===false?"Skill is now visible on the website.":"Skill hidden from the website.")}>{x.visible===false?"Show":"Hide"}</button>
    <button className="btn ghost small" onClick={()=>setEditSkill(x.id)}>Edit</button>
    <button className="btn danger small" onClick={()=>{if(confirm("Delete this skill permanently?"))
     patchCms(c=>{c.skills=c.skills.filter(z=>z.id!==x.id)},"Skill deleted.")}}>Delete</button>
    </span></div>)}</div>)}
  {!(cms.skills||[]).length&&<div className="card" style={{marginTop:16}}><p className="muted">No skills yet — add your first skill above.</p></div>}
 </div>};

 const renderAdminCategories=()=><div><h3 style={{marginTop:0}}>Category Management</h3>
  <p className="muted">Categories are shared by posts and courses. Renaming updates every post and course using it; deleting moves its posts/courses to Uncategorized. You can also create a category inline from the post/course form (＋ Create New Category).</p>
  <form className="card admin-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.target);
   const name=String(f.get("name")||"").trim();if(!name)return;
   if(allCategories.some(c=>c.toLowerCase()===name.toLowerCase())){setMsg("Category already exists: "+name);return}
   patchCms(c=>ensureCategory(c,name),"Category created: "+name);e.target.reset()}}>
   <div className="row"><input name="name" required placeholder="New category name" style={{flex:1,margin:0}}/>
   <button className="btn red shine">＋ Add Category</button></div></form>
  <div className="card" style={{marginTop:16}}>{allCategories.map(catName=>{
   const postCount=cms.posts.filter(p=>p.cat===catName).length,courseCount=cms.courses.filter(c=>c.cat===catName).length;
   return <div className="list-row" key={catName}>
    <span><b>{catName}</b><br/><span className="muted">{postCount} post(s) · {courseCount} course(s)</span></span>
    <span className="row">
    <button className="btn ghost small" onClick={()=>{const name=prompt("Rename category",catName);if(!name||!name.trim()||name.trim()===catName)return;
     const next=name.trim();
     if(allCategories.some(c=>c.toLowerCase()===next.toLowerCase())){setMsg("Category already exists: "+next);return}
     patchCms(c=>{c.categories=(c.categories||[]).map(x=>x===catName?next:x);ensureCategory(c,next);
      c.posts.forEach(p=>{if(p.cat===catName)p.cat=next});c.courses.forEach(x=>{if(x.cat===catName)x.cat=next})},
      "Category renamed to "+next+" — all its posts and courses updated.")}}>Rename</button>
    <button className="btn danger small" onClick={()=>{if(confirm("Delete category \""+catName+"\"? Its posts/courses move to Uncategorized."))
     patchCms(c=>{c.categories=(c.categories||[]).filter(x=>x!==catName);ensureCategory(c,"Uncategorized");
      c.posts.forEach(p=>{if(p.cat===catName)p.cat="Uncategorized"});c.courses.forEach(x=>{if(x.cat===catName)x.cat="Uncategorized"})},
      "Category deleted — its posts/courses moved to Uncategorized.")}}>Delete</button>
    </span></div>})}</div></div>;

 const renderAdminOrders=()=><div><h3 style={{marginTop:0}}>Orders &amp; Enrollments — Approve to Unlock, Revoke to Lock</h3>
  <p className="muted">Check the bKash/Nagad TrxID, then Approve: the course unlocks in that student's dashboard. Reject keeps it locked.
   Pre-enrollments (Upcoming courses, no payment) are listed for launch follow-up and cannot be approved into access.</p>
  <div className="card">{orders.length?[...orders].reverse().map(o=><div className="list-row" key={o.id||o.at}>
   <span><b>{o.course}</b> · {money(orderAmount(o))}<br/>
   <span className="muted">{o.name?o.name+" · ":""}{o.email} · {o.method} · TrxID {o.trx}{o.at?" · "+fmtDate(o.at):""}</span></span>
   <span className="row">{statusPill(o.status)}
   {o.status==="Pending"&&<button className="btn red small" onClick={()=>setOrderStatus(o.id||o.at,"Approved")}>Approve &amp; Unlock</button>}
   {o.status==="Rejected"&&<button className="btn red small" onClick={()=>setOrderStatus(o.id||o.at,"Approved")}>Approve &amp; Unlock</button>}
   {o.status==="Approved"?<button className="btn danger small" onClick={()=>setOrderStatus(o.id||o.at,"Rejected")}>Revoke Access</button>
    :o.status==="Pending"&&<button className="btn danger small" onClick={()=>setOrderStatus(o.id||o.at,"Rejected")}>Reject</button>}
   {(o.status==="Approved"||o.status==="Rejected")&&o.method!=="Free"&&<button className="btn ghost small" onClick={()=>setOrderStatus(o.id||o.at,"Pending")}>Back to Pending</button>}
   <button className="btn ghost small" onClick={()=>{if(confirm("Delete this order record?"))saveOrders(orders.filter(x=>(x.id||x.at)!==(o.id||o.at)),"Order deleted.")}}>Delete</button>
   </span></div>):<p className="muted">No orders yet.</p>}</div></div>;

 const renderAdminStudents=()=><div><h3 style={{marginTop:0}}>Students ({accounts.length})</h3>
  <div className="card">{accounts.length?accounts.map(a=>{const mine=orders.filter(o=>o.email===a.email);
   const unlocked=mine.filter(o=>o.status==="Approved");
   return <div className="list-row" key={a.email}><span><b>{a.name}</b><br/>
   <span className="muted">{a.email}{a.at?" · joined "+fmtDate(a.at):""}</span>
   {mine.length>0&&<><br/><span className="muted">Orders: {mine.map(o=>o.course+" ("+o.status+")").join(", ")}</span></>}</span>
   <span className="row"><span className={"pill "+(a.verified?"ok":"warn")}>{a.verified?"Email verified":"Not verified"}</span>
   <span className="pill">{unlocked.length} course(s) unlocked</span></span></div>})
  :<p className="muted">No student accounts yet. Accounts created on the Login/Sign Up page appear here.</p>}</div></div>;

 const renderAdminSections=()=><div><h3 style={{marginTop:0}}>Hero, Sections &amp; Services</h3>
  <form className="card admin-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.target);
   patchCms(c=>{["badge","name","positioning","tagline","title","subtitle","subtitle2","primaryLabel","primaryHref","secondaryLabel","secondaryHref","marquee","photoDark","photoLight"]
    .forEach(k=>c.hero[k]=String(f.get("hero_"+k)||""));
    ["servicesTitle","servicesIntro","coursesTitle","coursesIntro","skillsTitle","skillsIntro","blogTitle","blogIntro","workTitle","workIntro","workDesc","aboutTitle","aboutIntro","aboutBody","contactTitle","contactIntro","footerText"]
    .forEach(k=>c.sections[k]=String(f.get("sec_"+k)||""))},
   "Hero and section text saved — the homepage and pages now show the new text.")}}>
   <h3>Homepage Hero</h3>
   <div className="form-grid"><div><label>Badge</label><input name="hero_badge" defaultValue={H.badge}/></div>
   <div><label>Name</label><input name="hero_name" defaultValue={H.name||""}/></div></div>
   <label>Positioning line</label><input name="hero_positioning" defaultValue={H.positioning||""}/>
   <label>Tagline</label><input name="hero_tagline" defaultValue={H.tagline||""}/>
   <label>Main heading (H1)</label><input name="hero_title" defaultValue={H.title}/>
   <label>Supporting text</label><textarea name="hero_subtitle" rows="2" defaultValue={H.subtitle}/>
   <label>Extra line</label><textarea name="hero_subtitle2" rows="2" defaultValue={H.subtitle2}/>
   <div className="form-grid"><div><label>Primary button label</label><input name="hero_primaryLabel" defaultValue={H.primaryLabel}/></div>
   <div><label>Primary button link</label><input name="hero_primaryHref" defaultValue={H.primaryHref}/></div>
   <div><label>Secondary button label</label><input name="hero_secondaryLabel" defaultValue={H.secondaryLabel}/></div>
   <div><label>Secondary button link</label><input name="hero_secondaryHref" defaultValue={H.secondaryHref}/></div></div>
   <label>Scrolling marquee text</label><input name="hero_marquee" defaultValue={H.marquee}/>
   <div className="form-grid"><CoverImageField key={"photo-dark-"+(H.photoDark||"")} initial={H.photoDark||"/rafsan-dark.webp"} label="Profile Photo — Dark Mode (upload or URL)" name="hero_photoDark"/>
   <CoverImageField key={"photo-light-"+(H.photoLight||"")} initial={H.photoLight||"/rafsan-light.webp"} label="Profile Photo — Light Mode (upload or URL)" name="hero_photoLight"/></div>
   <p className="muted">These photos show in the homepage hero and About section, and switch automatically with the Dark/Light theme. Upload a new photo or paste an image URL, then Save — after deploy you can change them here any time (Demo Mode saves in this browser; with Supabase they upload to Storage).</p>
   <h3 style={{marginTop:24}}>Section Headings &amp; Text</h3>
   <div className="form-grid"><div><label>Services title</label><input name="sec_servicesTitle" defaultValue={SEC.servicesTitle}/></div>
   <div><label>Courses title</label><input name="sec_coursesTitle" defaultValue={SEC.coursesTitle}/></div>
   <div><label>Blog/Tutorials title</label><input name="sec_blogTitle" defaultValue={SEC.blogTitle}/></div>
   <div><label>Work title</label><input name="sec_workTitle" defaultValue={SEC.workTitle}/></div>
   <div><label>About title</label><input name="sec_aboutTitle" defaultValue={SEC.aboutTitle}/></div>
   <div><label>Contact title</label><input name="sec_contactTitle" defaultValue={SEC.contactTitle}/></div></div>
   <label>Services intro</label><textarea name="sec_servicesIntro" rows="2" defaultValue={SEC.servicesIntro}/>
   <label>Courses intro</label><textarea name="sec_coursesIntro" rows="2" defaultValue={SEC.coursesIntro}/>
   <div className="form-grid"><div><label>Skills title</label><input name="sec_skillsTitle" defaultValue={SEC.skillsTitle||"My Skills & Expertise"}/></div></div>
   <label>Skills intro</label><textarea name="sec_skillsIntro" rows="2" defaultValue={SEC.skillsIntro||""}/>
   <label>Blog intro</label><textarea name="sec_blogIntro" rows="2" defaultValue={SEC.blogIntro}/>
   <label>Work intro</label><textarea name="sec_workIntro" rows="2" defaultValue={SEC.workIntro||""}/>
   <label>Work placeholder-card text</label><textarea name="sec_workDesc" rows="2" defaultValue={SEC.workDesc}/>
   <label>About intro</label><input name="sec_aboutIntro" defaultValue={SEC.aboutIntro||""}/>
   <label>About text (blank line = new paragraph)</label><textarea name="sec_aboutBody" rows="9" defaultValue={SEC.aboutBody}/>
   <label>Contact intro</label><textarea name="sec_contactIntro" rows="2" defaultValue={SEC.contactIntro||""}/>
   <label>Footer description</label><textarea name="sec_footerText" rows="2" defaultValue={SEC.footerText}/>
   <button className="btn red shine">Save Hero &amp; Sections</button></form>

  <div className="row" style={{justifyContent:"space-between",marginTop:24}}><h3 style={{margin:0}}>Services</h3>
   <button className="btn red shine" onClick={()=>patchCms(c=>c.services.push(["New Service","",["New service item"]]),"Service added — edit it below, then Save.")}>＋ Add Service</button></div>
  {cms.services.map((entry,i)=>{const svc=normService(entry);
   return <form key={i} className="card admin-form" style={{marginTop:14}}
   onSubmit={e=>{e.preventDefault();const f=new FormData(e.target);
    patchCms(c=>{c.services[i]=[String(f.get("group")||"Service"),String(f.get("desc")||""),
     String(f.get("items")||"").split("\n").map(x=>x.trim()).filter(Boolean)]},
    "Services saved — the Services section now shows the update.")}}>
   <label>Service title</label><input name="group" defaultValue={svc.title}/>
   <label>Description</label><textarea name="desc" rows="2" defaultValue={svc.desc}/>
   <label>Included items (one per line)</label><textarea name="items" rows={Math.max(2,svc.items.length)} defaultValue={svc.items.join("\n")}/>
   <div className="row"><button className="btn red small">Save Service</button>
   <button type="button" className="btn danger small" onClick={()=>{if(confirm("Delete this service?"))
    patchCms(c=>{c.services.splice(i,1)},"Service deleted.")}}>Delete Service</button></div></form>})}
 </div>;

 const renderAdminMedia=()=><div><h3 style={{marginTop:0}}>Media Library</h3>
  <p className="muted">Add an image by URL (upload the file to your hosting/Supabase Storage later and paste its link). Post and course forms can upload a cover image directly from your device, or paste a URL from here.</p>
  <form className="card admin-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.target);
   const url=String(f.get("url")||"").trim();if(!url)return;
   patchCms(c=>c.media.unshift({id:uid(),name:String(f.get("name")||"Image").trim(),url,at:new Date().toISOString()}),"Image added to the media library.");
   e.target.reset()}}>
   <div className="form-grid"><div><label>Image name</label><input name="name" required placeholder="e.g. Course cover"/></div>
   <div><label>Image URL</label><input name="url" required placeholder="https://…/image.jpg"/></div></div>
   <button className="btn red shine">Add Image</button></form>
  <div className="grid" style={{marginTop:16}}>{cms.media.length?cms.media.map(m=><div className="card" key={m.id}>
   <img className="card-img" src={m.url} alt={m.name}/><h3>{m.name}</h3>
   <p className="muted" style={{wordBreak:"break-all"}}>{m.url}</p>
   <div className="card-actions"><button className="btn ghost small" onClick={()=>copyText(m.url,"Image URL")}>Copy URL</button>
   <button className="btn danger small" onClick={()=>{if(confirm("Delete this image from the library?"))
    patchCms(c=>{c.media=c.media.filter(x=>x.id!==m.id)},"Image deleted from the library.")}}>Delete</button></div></div>)
  :<div className="card"><p className="muted">No images yet. Add your first image URL above.</p></div>}</div></div>;

 const renderAdminMessages=()=><div><h3 style={{marginTop:0}}>Messages Inbox ({messages.filter(m=>!m.read).length} unread)</h3>
  <div className="card">{messages.length?[...messages].reverse().map(m=><div className="list-row" key={m.id||m.at}>
   <span><b>{m.subject||"Message"}</b> {!m.read&&<span className="pill warn">Unread</span>}<br/>
   <span className="muted">{m.name} · {m.email}{m.at?" · "+fmtDate(m.at):""}</span><br/>{m.message}</span>
   <span className="row"><a className="btn ghost small" href={"mailto:"+m.email}>Reply by Email</a>
   <button className="btn ghost small" onClick={()=>saveMessages(messages.map(x=>(x.id||x.at)===(m.id||m.at)?{...x,read:!x.read}:x))}>{m.read?"Mark Unread":"Mark Read"}</button>
   <button className="btn danger small" onClick={()=>{if(confirm("Delete this message?"))
    saveMessages(messages.filter(x=>(x.id||x.at)!==(m.id||m.at)),"Message deleted.")}}>Delete</button></span></div>)
  :<p className="muted">No messages yet. Contact-form messages arrive here.</p>}</div></div>;

 const renderAdminSettings=()=><div><h3 style={{marginTop:0}}>Settings</h3>
  <form className="card admin-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.target);
   patchCms(c=>{["email","whatsapp","bkash","nagad","youtubeChannelUrl","youtubeHandle","linkedin","facebook","instagram","tiktok","digitopol"]
    .forEach(k=>c.settings[k]=String(f.get(k)||"").trim())},
   "Settings saved — contact page, checkout payment numbers, footer and YouTube section now use them.")}}>
   <h3>Contact</h3>
   <div className="form-grid"><div><label>Email</label><input name="email" type="email" defaultValue={S.email}/></div>
   <div><label>WhatsApp number</label><input name="whatsapp" defaultValue={S.whatsapp} placeholder="e.g. 8801XXXXXXXXX"/></div></div>
   <h3 style={{marginTop:20}}>Course Payment Numbers</h3>
   <div className="form-grid"><div><label>bKash number (shown at checkout)</label><input name="bkash" defaultValue={S.bkash} placeholder="01XXXXXXXXX"/></div>
   <div><label>Nagad number (shown at checkout)</label><input name="nagad" defaultValue={S.nagad} placeholder="01XXXXXXXXX"/></div></div>
   <h3 style={{marginTop:20}}>YouTube &amp; Social Links</h3>
   <label>YouTube channel URL</label><input name="youtubeChannelUrl" defaultValue={S.youtubeChannelUrl}/>
   <label>YouTube handle</label><input name="youtubeHandle" defaultValue={S.youtubeHandle}/>
   <div className="form-grid"><div><label>LinkedIn URL</label><input name="linkedin" defaultValue={S.linkedin}/></div>
   <div><label>Facebook URL</label><input name="facebook" defaultValue={S.facebook}/></div>
   <div><label>Instagram URL</label><input name="instagram" defaultValue={S.instagram}/></div>
   <div><label>TikTok URL</label><input name="tiktok" defaultValue={S.tiktok||"https://www.tiktok.com/@iamrafsanrafi"}/></div>
   <div><label>Digitopol URL</label><input name="digitopol" defaultValue={S.digitopol}/></div></div>
   <button className="btn red shine">Save Settings</button></form>
  <div className="card" style={{marginTop:16}}><h3>Demo Data</h3>
   <p className="muted">Demo admin login: <b>admin@rafsan.local / admin123</b> — change this before going live (real admin login comes with Supabase Auth).
   In Demo Mode all changes are saved in this browser only (localStorage <b>rr_cms</b>).</p>
   <button className="btn danger" onClick={()=>{if(confirm("Reset all website content (hero, services, courses, posts, media, settings) back to the original demo seed? Orders, students and messages are kept."))
    saveCms(seedCms(),"Website content reset to the original demo seed.")}}>Reset Website Content to Demo Seed</button></div></div>;

 const adminTabs=[["dashboard","Dashboard"],["posts","Posts"],["courses","Courses"],["reviews","Reviews"],["skills","Skills"],["orders","Orders & Enrollments"],
  ["students","Students"],["categories","Categories"],["sections","Services & Sections"],["media","Media"],["messages","Messages"],["settings","Settings"]];
 const renderAdmin=()=>{
  if(!admin)return <section className="admin-login"><span className="pill warn">Demo Admin</span><h2>Admin Panel</h2>
   <form className="card form admin-login-card" onSubmit={e=>submit(e,"admin")}>
   <label>Admin email</label><input name="email" type="email" required placeholder="admin@rafsan.local"/>
   <label>Password</label><input name="password" type="password" required placeholder="••••••••"/>
   <button className="btn red shine" style={{width:"100%"}}>Admin Login</button>
   <p className="muted">Demo login: <b>admin@rafsan.local / admin123</b> — labelled Demo; change it before going live.</p></form></section>;
  const unread=messages.filter(m=>!m.read).length,pendingCount=orders.filter(o=>o.status==="Pending").length,pendingReviews=(cms.courseReviews||[]).filter(r=>r.status==="pending").length;
  return <section><div className="row" style={{justifyContent:"space-between"}}>
   <div><span className="pill warn">Demo Admin</span><h2 style={{margin:"10px 0 0"}}>Admin Panel</h2>
   <p className="muted">One panel for the whole website: posts, courses, reviews, skills, orders & enrollments, students, services, media, messages and settings. Changes update the site immediately (Demo Mode: saved in this browser).</p></div>
   <button className="btn ghost" onClick={()=>{localStorage.removeItem("rr_admin");setAdmin(false);setMsg("Admin logged out.")}}>Admin Logout</button></div>
  <div className="side" style={{marginTop:10}}>
   <div className="admin-nav">{adminTabs.map(([k,label])=><button key={k} className={tab===k?"active":""} onClick={()=>setTab(k)}>
    {label}{k==="orders"&&pendingCount?" ("+pendingCount+")":""}{k==="reviews"&&pendingReviews?" ("+pendingReviews+")":""}{k==="messages"&&unread?" ("+unread+")":""}</button>)}</div>
   <div>{tab==="dashboard"&&renderAdminDashboard()}{tab==="posts"&&renderAdminPosts()}
   {tab==="courses"&&renderAdminCourses()}{tab==="reviews"&&renderAdminReviews()}{tab==="skills"&&renderAdminSkills()}{tab==="orders"&&renderAdminOrders()}
   {tab==="students"&&renderAdminStudents()}{tab==="categories"&&renderAdminCategories()}{tab==="sections"&&renderAdminSections()}
   {tab==="media"&&renderAdminMedia()}{tab==="messages"&&renderAdminMessages()}
   {tab==="settings"&&renderAdminSettings()}</div>
  </div></section>};

 // ---------- Page shell ----------
 const navLinks=[["home","/","Home"],["services","/services","Services"],["work","/work","Work"],
  ["courses","/courses","Courses"],["tutorials","/tutorials","Tutorials"],["about","/about","About"],["contact","/contact","Contact"]];
 const activeNav=view==="course"?"courses":(view==="blog"||view==="post")?"tutorials":view;
 const payNumber=payMethod==="Nagad"?S.nagad:S.bkash;

 return <><header><div className="wrap nav"><a className="logo" href="/" style={{fontSize:15,letterSpacing:.4,whiteSpace:"nowrap"}}>RAFSAN HOSSAIN <b>RAFI.</b></a>
 <button type="button" className={"menu-btn"+(menuOpen?" open":"")} aria-label={menuOpen?"Close menu":"Open menu"} aria-expanded={menuOpen} aria-controls="main-nav" onClick={()=>setMenuOpen(!menuOpen)}><span></span><span></span><span></span></button>
 <nav id="main-nav" className={menuOpen?"open":""}>{navLinks.map(([k,href,label])=><a key={k} href={href} className={activeNav===k?"active":""} onClick={()=>setMenuOpen(false)}
  aria-current={activeNav===k?"page":undefined}>{label}</a>)}</nav>
 <div className="header-actions"><button className="btn ghost" onClick={toggle}>{theme==="dark"?"☀ Light":"🌙 Dark"}</button>
 <a className="btn ghost" href={user?"/dashboard":"/login"}>{user?user.name:"Login"}</a>
 <a className="btn red shine" href="/contact">Let's Talk</a></div></div></header>

 <main className="wrap">
 {!supabase&&<div className="demo">Demo Mode — connect Supabase to enable real login and database. Admin changes are saved in this browser (rr_cms) until then.</div>}
 {msg&&<div className="demo" role="status">{msg}</div>}

 {view==="home"&&<><div className="hero"><div className="hero-grid"><div className="hero-copy"><span className="pill">{H.badge}</span>
  {H.name&&<p className="hero-name">{H.name}</p>}
  {H.positioning&&<p className="hero-roles">{H.positioning}</p>}{socialIcons("hero-social")}
  <h1>{H.title}</h1>
  <p className="hero-lead">{H.subtitle}</p><p className="hero-line">{H.subtitle2}</p>
  {H.tagline&&<p className="hero-tagline">{H.tagline}</p>}
  <div className="row hero-cta"><a className="btn red shine" href={H.primaryHref}>{H.primaryLabel}</a>
  <a className="btn ghost" href={H.secondaryHref}>{H.secondaryLabel}</a>{cvButton()}</div>
</div>
  {profilePhoto&&<figure className="hero-photo"><img src={profilePhoto} alt="Rafsan Hossain Rafi — professional portrait"/></figure>}
  </div></div>
  <div className="marquee"><div>{H.marquee} {H.marquee}&nbsp;</div></div>
  {renderServices()}{renderSkills(true)}{renderWhy()}{renderCourses()}{renderWork()}{renderBlog(true)}{renderYouTube()}{renderContact()}</>}

 {view==="services"&&renderServices()}{view==="work"&&renderWork()}
 {view==="courses"&&renderCourses()}{view==="course"&&renderCourseDetail()}
 {(view==="blog"||view==="tutorials")&&<>{renderBlog(false)}{renderYouTube()}</>}
 {view==="post"&&renderPost()}{view==="contact"&&renderContact()}{(view==="privacy"||view==="terms")&&renderLegal(view)}{view==="about"&&renderAbout()}
 {view==="admin"&&renderAdmin()}{view==="notfound"&&<section className="form"><h2>404 — Page Not Found</h2><p className="muted">The page you are looking for does not exist or has moved.</p><div className="row"><a className="btn red shine" href="/">Go to Home</a><a className="btn ghost" href="/courses">View Courses</a></div></section>}

 {view==="login"&&<section className="form"><h2>{user?"You Are Logged In":mode==="signup"?"Create Account":mode==="verify"?"Verify Your Email":mode==="forgot"?"Forgot Password":mode==="reset"?"Reset Password":"Login"}</h2>
  {nextPath&&!user&&<p className="muted">After login you will return to <b>{nextPath}</b> to continue where you left off.</p>}
  {user?<div className="card"><p>Logged in as <b>{user.name}</b> ({user.email}).</p>
   <div className="row"><a className="btn red shine" href={nextPath||"/dashboard"}>{nextPath?"Continue":"Go to Dashboard"}</a>
   <button className="btn ghost" onClick={async()=>{await logout();setMsg("Logged out.")}}>Logout</button></div></div>
  :<><div className="row">{[["login","Login"],["signup","Sign Up"]].map(([m,l])=><button key={m} type="button"
   className={"btn "+(mode===m?"red shine":"ghost")} onClick={()=>setMode(m)}>{l}</button>)}</div>
  {(mode==="login"||mode==="signup")&&<><div className="oauth-buttons">
   <button type="button" className="btn oauth google" onClick={()=>oauthLogin("google")}><span className="oauth-mark" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg></span>Continue with Google</button>
   <button type="button" className="btn oauth facebook" onClick={()=>oauthLogin("facebook")}><span className="oauth-mark facebook-mark" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path fill="#fff" d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg></span>Continue with Facebook</button></div>
   <p className="muted oauth-note">{supabase?"Google/Facebook login works after each provider is enabled in Supabase Auth.":"Demo Mode — Google/Facebook buttons are ready, but real login starts after Supabase is connected and each provider is enabled."}</p>
   <div className="oauth-divider"><span>or use email</span></div></>}
  {mode==="signup"&&<form onSubmit={e=>submit(e,"signup")}><label>Full Name</label><input name="name" required placeholder="Your name" autoComplete="name"/>
   <label>Email</label><input name="email" type="email" required placeholder="you@example.com" autoComplete="email"/>
   <label>Password</label><div className="row"><input name="password" type={show?"text":"password"} required minLength={6} autoComplete="new-password" style={{flex:1}}/>
   <button type="button" className="btn ghost" onClick={()=>setShow(!show)}>{show?"Hide":"👁 Show"}</button></div>
   <label>Confirm Password</label><input name="confirmPassword" type={show?"text":"password"} required minLength={6} autoComplete="new-password"/>
   <button className="btn red shine" style={{width:"100%"}}>Create Account</button>
   <p className="muted">A verification code will be sent to your email (Demo Mode shows it on screen; Supabase Auth emails it for real). After verifying you are logged in and returned to where you were.</p></form>}
  {mode==="verify"&&<><form onSubmit={e=>submit(e,"verify")}><p className="muted">Enter the 6-digit code sent to {pending}. The code is valid for 15 minutes.</p>
   <label>Verification Code</label><input name="code" required inputMode="numeric" autoComplete="one-time-code" placeholder="123456"/>
   <button className="btn red shine" style={{width:"100%"}}>Verify Email &amp; Continue</button></form>
   <form onSubmit={e=>submit(e,"resendVerify")} style={{marginTop:10}}>
   <button className="btn ghost" style={{width:"100%"}}>Resend Code</button></form></>}
  {mode==="login"&&<form onSubmit={e=>submit(e,"auth")}><label>Email</label><input name="email" type="email" required placeholder="you@example.com" autoComplete="email" defaultValue={pending||""}/>
   <label>Password</label><div className="row"><input name="password" type={show?"text":"password"} required autoComplete="current-password" style={{flex:1}}/>
   <button type="button" className="btn ghost" onClick={()=>setShow(!show)}>{show?"Hide":"👁 Show"}</button></div>
   <button className="btn red shine" style={{width:"100%"}}>Login</button>
   <p className="muted"><a href="#" onClick={e=>{e.preventDefault();setMode("forgot")}}>Forgot password?</a>
   {" · "}New here? <a href="#" onClick={e=>{e.preventDefault();setMode("signup")}}>Create an account</a></p></form>}
  {mode==="forgot"&&<form onSubmit={e=>submit(e,"forgot")}><label>Account Email</label><input name="email" type="email" required placeholder="you@example.com" autoComplete="email"/>
   <button className="btn red shine" style={{width:"100%"}}>Send Reset Code</button>
   <p className="muted"><a href="#" onClick={e=>{e.preventDefault();setMode("login")}}>← Back to Login</a></p></form>}
  {mode==="reset"&&<form onSubmit={e=>submit(e,"reset")}><p className="muted">Enter the reset code for {pending} (valid 15 minutes) and choose a new password.</p>
   <label>Reset Code</label><input name="code" required inputMode="numeric" autoComplete="one-time-code" placeholder="123456"/>
   <label>New Password</label><div className="row"><input name="password" type={show?"text":"password"} required minLength={6} autoComplete="new-password" style={{flex:1}}/>
   <button type="button" className="btn ghost" onClick={()=>setShow(!show)}>{show?"Hide":"👁 Show"}</button></div>
   <label>Confirm New Password</label><input name="confirmPassword" type={show?"text":"password"} required minLength={6} autoComplete="new-password"/>
   <button className="btn red shine" style={{width:"100%"}}>Change Password</button></form>}
  </>}
 </section>}

 {view==="checkout"&&<section className="form"><h2>Checkout</h2>
  {!course?<p className="muted">No course selected. <a href="/courses">View Courses</a></p>
  :!isEnrollable(course)?<><p className="muted">This course is {courseStatus(course)} — enrolment is not open yet, so no payment is taken. Price: {priceLabel(course)}.
   {courseStatus(course)==="Upcoming"?" You can pre-enroll free from the course page.":""}</p>
   <a className="btn ghost" href={"/courses/"+course.slug}>← Back to Course</a></>
  :!user?<><p className="muted">Please log in or create an account first — your purchased course is tied to your account. After login you will return to this checkout.</p>
   <a className="btn red shine" href={loginHref("/checkout?course="+course.slug)}>Login / Create Account</a></>
  :(myOrderFor(course.slug)&&myOrderFor(course.slug).status==="Approved")
   ?<><p className="muted">You are already enrolled in <b>{course.title}</b> — it is unlocked in your dashboard.</p>
     <a className="btn red shine" href="/dashboard">Go to Dashboard</a></>
  :(myOrderFor(course.slug)&&myOrderFor(course.slug).status==="Pending")
   ?<><p className="muted">Your order for <b>{course.title}</b> is already <b>Pending</b> admin approval. Please do not pay again.</p>
     <a className="btn red shine" href="/dashboard">Track in Dashboard</a></>
  :<><p className="muted">{course.title} — <b>{priceLabel(course)}</b>
    {myOrderFor(course.slug)&&myOrderFor(course.slug).status==="Pre-enrolled"?" · You pre-enrolled earlier; complete enrolment below.":""}</p>
   <form onSubmit={e=>submit(e,"checkout")}>{course.accessType==="Free"
    ?<><p>This is a <b>free</b> course — no payment needed. Enrolment unlocks instantly.</p>
      <button className="btn red shine" style={{width:"100%"}}>Enroll Free &amp; Unlock</button></>
    :!(Number(course.priceAmount)>0)
    ?<p className="muted">The price for this course is not set yet, so no payment is taken. Please check back soon.</p>
    :<><label>Payment method</label>
   <select name="method" value={payMethod} onChange={e=>setPayMethod(e.target.value)}><option>bKash</option><option>Nagad</option></select>
   {payNumber?<p>Send <b>{priceLabel(course)}</b> to this {payMethod} number: <b>{payNumber}</b>
     <button type="button" className="btn ghost small" style={{marginLeft:10}}
      onClick={()=>copyText(payNumber,payMethod+" number")}>Copy Number</button></p>
    :<p className="muted">{payMethod} number: to be added from the admin panel Settings (placeholder for now). Send payment, then enter your TrxID.</p>}
   <label>TrxID</label><input name="trx" required placeholder="e.g. 9HX7K2LMNP" autoComplete="off"/>
   <button className="btn red shine" style={{width:"100%"}}>Submit Order</button>
   <p className="muted">After admin approval, the course unlocks in your student dashboard.</p></>}</form></>}
 </section>}

 {view==="dashboard"&&<section><h2>Student Dashboard</h2>
  {user?(()=>{const account=accounts.find(a=>a.email===user.email)||{};
   const purchases=myOrders.filter(o=>o.status!=="Pre-enrolled");
   const statusText=o=>o.status==="Approved"?"Unlocked — happy learning!"
    :o.status==="Pre-enrolled"?"Pre-enrolled — no payment taken. Enrolment opens when the course launches."
    :o.status==="Rejected"?"Rejected — contact Rafsan if you already paid.":"Pending admin approval";
   return <><p className="muted">Welcome, {user.name} ({user.email})</p>
   <div className="grid">
   <div className="card"><h3>My Courses</h3>
    {myOrders.length?myOrders.map(o=><div className="list-row" key={o.id||o.at}><span><b>{o.course}</b><br/>
     <span className="muted">{statusText(o)}</span></span>
     {o.status==="Approved"?<a className="btn red small" href={"/courses/"+o.slug}>Open Course</a>
      :<span className="row">{statusPill(o.status)}<a className="btn ghost small" href={"/courses/"+o.slug}>View Course</a></span>}</div>)
    :<p>No courses yet. Pre-enroll in an Upcoming course, enrol in a free course, or purchase a premium course — it will appear here.</p>}
    <div className="card-actions"><a className="btn ghost" href="/courses">View Courses</a></div></div>
   <div className="card"><h3>Purchase History</h3>
    {purchases.length?purchases.map(o=><p key={o.id||o.at}>{o.course} — {o.method} — {money(orderAmount(o))} — {o.status}</p>)
     :<p>No purchases yet.{myOrders.length?" Pre-enrollments are free and listed under My Courses.":""}</p>}</div>
   <div className="card"><h3>Profile</h3><p>{user.name}<br/><span className="muted">{user.email}</span></p>
    <p className="muted">Your courses stay tied to this account: logout hides them, logging back in restores access.</p>
    <div className="card-actions"><button className="btn ghost" onClick={async()=>{await logout();
     setMsg("Logged out. Your courses are hidden until you log in again.")}}>Logout</button></div></div>
   </div>
   <div className="grid" style={{marginTop:16}}>
   <div className="card"><h3>Change Email</h3>
    {account.pendingEmail?<>
     <p className="muted">A verification code was sent to <b>{account.pendingEmail}</b> (Demo Mode shows the code in the message above; valid 15 minutes). Your email changes only after you confirm the code, and your courses move with your account.</p>
     <form className="card-form" onSubmit={e=>submit(e,"changeEmailConfirm")}>
      <label>Verification Code</label><input name="code" required inputMode="numeric" autoComplete="one-time-code" placeholder="123456"/>
      <button className="btn red shine" style={{width:"100%"}}>Confirm New Email</button></form>
     <form onSubmit={e=>submit(e,"changeEmailCancel")} style={{marginTop:10}}>
      <button className="btn ghost" style={{width:"100%"}}>Cancel Email Change</button></form></>
    :<form className="card-form" onSubmit={e=>submit(e,"changeEmailRequest")}>
      <label>New Email</label><input name="newEmail" type="email" required placeholder="new@example.com" autoComplete="email"/>
      <label>Current Password</label><input name="currentPassword" type="password" required autoComplete="current-password"/>
      <button className="btn red shine" style={{width:"100%"}}>Send Verification Code</button>
      <p className="muted">We verify the new email with a code before switching your account to it.</p></form>}
   </div>
   <div className="card"><h3>Change Password</h3>
    <form className="card-form" onSubmit={e=>submit(e,"changePassword")}>
     <label>Current Password</label><input name="currentPassword" type="password" required autoComplete="current-password"/>
     <label>New Password</label><input name="newPassword" type="password" required minLength={6} autoComplete="new-password"/>
     <label>Confirm New Password</label><input name="confirmPassword" type="password" required minLength={6} autoComplete="new-password"/>
     <button className="btn red shine" style={{width:"100%"}}>Change Password</button>
     <p className="muted">Your current password is checked before the change is accepted.</p></form>
   </div>
   </div></>})()
  :<><p className="muted">Please log in first. Your purchased courses are tied to your account — log in to restore access.</p>
   <a className="btn red shine" href={loginHref("/dashboard")}>Login</a></>}
 </section>}
 </main>

 <footer><div className="wrap">
  <div className="footer-grid">
   <div className="footer-brand"><p className="logo" style={{fontSize:16,letterSpacing:.4,margin:"0 0 8px",color:"var(--ink)"}}>RAFSAN HOSSAIN <b>RAFI.</b></p>
   <p style={{margin:"0 0 8px"}}>Digital Professional | Web Designer | Digital Marketer</p>
   <p style={{margin:0}}>{SEC.footerText}</p>{socialIcons("footer-social")}</div>
   <div className="footer-quick"><h4 className="footer-h">Quick Links</h4><div className="footer-links">
   {[["Home","/"],["About","/about"],["Services","/services"],["Courses","/courses"],["Tutorials","/tutorials"],["Work","/work"],["Contact","/contact"]]
    .map(([label,href])=><a key={label} href={href}>{label}</a>)}</div></div>
   <div className="footer-services"><h4 className="footer-h">Services</h4><div className="footer-links">
   {["Web Design","Digital Marketing","Meta Marketing","Social Media Management","Video Editing","Graphic Design","Generative AI"]
    .map(label=><a key={label} href="/services">{label}</a>)}</div></div>
   <div className="footer-connect"><h4 className="footer-h">Connect</h4><div className="footer-links">
   <a href="/login">Login</a><a href="/dashboard">Dashboard</a><a href="/courses">Courses</a>
   <a href="/tutorials">Tutorials</a><a href="/Rafsan_Hossain_CV.pdf" download>Download CV</a>
   <a href={"mailto:"+S.email}>Email</a></div></div>
  </div>
  <div className="footer-bottom">
   <span>© {new Date().getFullYear()} Rafsan Hossain Rafi. All Rights Reserved.</span>
   <span>Designed with creativity and built with passion.</span>
   <span className="footer-tagline">{H.tagline||"Building Digital Experiences. Creating Meaningful Impact."}</span>
   <span className="footer-legal"><a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms & Conditions</a></span>
  </div>
 </div></footer></>;
}
