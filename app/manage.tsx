"use client"
import {useContext,useState} from "react"
import {Plus,PenLine,Trash2,Paperclip,UserRoundPlus,ImagePlus,Check,ShieldCheck,Users,BookOpen,Newspaper} from "lucide-react"
import {type Data,type Post,type Club,type Role,categories,canManage} from "./model"
import {Arabic,icons,Mark,Select,roleText,useT,catAr} from "./ui"
export type Popup = {type:"signin"|"signup"|"password"|"profile"|"detail"|"post"|"club"|"assign"|"remove"|"deleteClub"|"deletePost"|"removeSamples",id?:string,role?:Role,club?:string}
export type Open=(p:Popup)=>void
export function Dashboard({data:d,open}:{data:Data,open:Open}){
 const ar=useContext(Arabic),t=useT(),president=d.me?.id==="president"
 const [section,setSection]=useState("posts")
 const [subject,filterSubject]=useState("")
 const c=d.clubs.filter(club=>canManage(d,club.id))
 const posts=d.posts.filter(p=>canManage(d,p.club))
 const names=(id:string|null)=>d.clubs.find(c=>c.id===id)?.name
 const samples=d.posts.some(p=>p.sample)||d.clubs.some(c=>c.sample&&!d.roles.some(r=>r.club===c.id)&&!d.posts.some(p=>p.club===c.id))
 return <section className="wrap section dashboard">
  <h1>{t("Dashboard","لوحة الإدارة")}</h1>
  <p className="muted">{t("Signed in as ","مسجّل باسم ")}{d.me?.name}</p>
  {president&&<div className="tabs">
    <button onClick={()=>setSection("posts")} className={section==="posts"?"active":""}><Newspaper/>{t("Posts","المنشورات")}</button>
    <button onClick={()=>setSection("clubs")} className={section==="clubs"?"active":""}><BookOpen/>{t("Clubs","النوادي")}</button>
    <button onClick={()=>setSection("roles")} className={section==="roles"?"active":""}><Users/>{t("Leadership","المسؤولين")}</button>
  </div>}
  {president&&samples&&<div className="note">{t("Sample posts and clubs let you try the site.","المنشورات والنوادي التجريبية بتساعدك تجرّب الموقع.")}<button className="link" onClick={()=>open({type:"removeSamples"})}>{t("Remove samples","مسح الأمثلة")}</button></div>}
  {section==="posts"&&<>
    <div className="bar"><h2>{t("Manage posts","إدارة المنشورات")}</h2><button className="btn primary" disabled={!c.length} onClick={()=>open({type:"post"})}><Plus/>{t("New post","منشور جديد")}</button></div>
    {!c.length&&<p>{t("Add a club in the Clubs tab before publishing.","أضف نادي من تبويب النوادي الأول.")}</p>}
    {c.length>0&&!posts.length&&<p>{t("Your club posts will appear here.","هنا هتظهر منشورات النادي.")}</p>}
    {posts.map(p=><div className="row" key={p.id}><img className="thumb" src={p.cover} alt=""/><div className="grow"><button className="row-title" dir="auto" onClick={()=>open({type:"detail",id:p.id})}>{p.title}</button><small>{names(p.club)}{p.sample?t(" · Sample"," · مثال"):""}</small></div>
      <button className="icon" aria-label={t("Edit post","تعديل المنشور")} onClick={()=>open({type:"post",id:p.id})}><PenLine/></button>
      <button className="icon red" aria-label={t("Delete post","حذف المنشور")} onClick={()=>open({type:"deletePost",id:p.id})}><Trash2/></button>
    </div>)}
  </>}
  {section==="clubs"&&president&&<>
    <div className="bar"><h2>{t("Manage clubs","إدارة النوادي")}</h2><button className="btn primary" onClick={()=>open({type:"club"})}><Plus/>{t("Add club","إضافة نادي")}</button></div>
    {d.clubs.map(c=><div className="row" key={c.id}><Mark index={c.icon}/><div className="grow"><b>{c.name}</b><small>{c.about}</small></div>
      <button className="icon" aria-label={t("Edit club","تعديل النادي")} onClick={()=>open({type:"club",id:c.id})}><PenLine/></button>
      <button className="icon red" aria-label={t("Delete club","حذف النادي")} onClick={()=>open({type:"deleteClub",id:c.id})}><Trash2/></button>
    </div>)}
  </>}
  {section==="roles"&&president&&<>
    <div className="bar"><h2>{t("Leadership","المسؤولين")}</h2><button className="btn primary" onClick={()=>open({type:"assign"})}><UserRoundPlus/>{t("Assign role","تعيين مسؤول")}</button></div>
    <p className="muted">{t("The Vice President can publish for every club. Heads and vice heads can manage posts only for their club. Only you can change roles.","نائب الرئيس يقدر ينشر لكل النوادي. رئيس النادي ونوابه بيديروا منشورات ناديهم بس. تعيين المسؤولين من صلاحياتك وحدك.")}</p>
    {d.roles.map(r=>{const user=d.members.find(u=>u.id===r.member);return <div className="row" key={r.role+r.club+r.member}><ShieldCheck/><div className="grow"><b>{user?.name}</b><small>{user?.email}</small><small>{roleText(r.role,ar)} {r.club&&" · "+names(r.club)}</small></div>
      <button className="link red" onClick={()=>open({type:"remove",role:r})}>{t("Remove","إزالة")}</button></div>})}
    {!d.roles.length&&<div className="row muted">{t("No roles assigned yet. Students need an account before you can assign them a role.","لسه مفيش مسؤولين. الطالب محتاج يسجّل حساب قبل تعيينه.")}</div>}
    <div className="bar roster"><h2>{t("Accounts","الحسابات")}</h2><Select aria-label={t("By club","حسب النادي")} value={subject} onChange={e=>filterSubject(e.target.value)}><option value="">{t("All accounts","كل الحسابات")}</option><option value="reader">{t("Readers","القراء")}</option>{d.clubs.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
    {d.members.filter(m=>!subject||(subject==="reader"?!m.membership&&!d.roles.some(r=>r.member===m.id):m.membership===subject)).map(m=><div className="row" key={m.id}><div className="grow"><b>{m.name}</b><small>{m.email} · {m.id.slice(0,8)}</small></div><span>{m.membership?t("Member · ","عضو · ")+names(m.membership):d.roles.some(r=>r.member===m.id)?t("Leadership","مسؤول"):t("Reader","قارئ")}</span></div>)}
  </>}
 </section>
}
export function RoleForm({d}:{d:Data}){
 const ar=useContext(Arabic),t=useT()
 const [role,set]=useState("vp"),[search,query]=useState(""),[selected,pick]=useState("")
 const options=d.members.filter(m=>[m.name,m.email,m.id.slice(0,8)].some(s=>s.toLowerCase().includes(search.trim().toLowerCase())))
 return <>
   <label>{t("Role","الدور")}<Select name="role" value={role} onChange={e=>set(e.target.value)}>{(["vp","head","vice"] as const).map(r=><option key={r} value={r}>{roleText(r,ar)}</option>)}</Select></label>
   {role!=="vp"&&<label>{t("Club","النادي")}<Select name="club" required defaultValue=""><option value="" disabled>{t("Choose a club","اختار النادي")}</option>{d.clubs.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</Select></label>}
   <label>{t("Find a registered student","دور على طالب مسجّل")}<input placeholder={t("Name, email or member code","الاسم أو الإيميل أو كود العضو")} value={search} onChange={e=>{query(e.target.value);pick("")}}/></label>
   <p className="hint">{t("Confirm their profile code in person. Email addresses are self-reported.","اتأكد من كود الحساب مع الطالب بنفسك. البريد الإلكتروني بيكتبه الطالب من غير تحقق.")}</p>
   <div className="choices">{options.map(m=><label key={m.id} className="choice"><input type="radio" name="id" value={m.id} required checked={selected===m.id} onChange={()=>pick(m.id)}/><span>{m.name}<small>{m.email}</small><small>{m.school} · {m.grade} · {m.id.slice(0,8)} {m.membership&&" · "+d.clubs.find(c=>c.id===m.membership)?.name}</small></span></label>)}
   {!options.length&&<p>{t("No matching student. Ask them to sign up first.","مفيش حساب مطابق. خلي الطالب يسجّل الأول.")}</p>}</div>
   {!options.length&&<input className="guard" aria-label="Student" required value="" onChange={()=>{}}/>}
 </>
}
export function ClubForm({club:c}:{club?:Club}){
 const t=useT(),[idx,set]=useState(c?.icon||0)
 return <>
   <input type="hidden" name="id" value={c?.id||""}/>
   <label>{t("Club name","اسم النادي")}<input name="name" required minLength={2} maxLength={70} defaultValue={c?.name}/></label>
   <label>{t("Description","وصف النادي")}<textarea name="about" rows={3} required minLength={4} maxLength={400} defaultValue={c?.about}/></label>
   <fieldset><legend>{t("Club icon","أيقونة النادي")}</legend><div className="icon-grid">{icons.map((Icon,i)=><label key={i} className={i===idx?"picked":""}><input type="radio" name="icon" value={i} checked={i===idx} onChange={()=>set(i)} aria-label={Icon.displayName||"Icon "+i}/><Mark index={i}/></label>)}</div></fieldset>
 </>
}
export function PostForm({d,p,club}:{d:Data,p?:Post,club?:string}){
 const t=useT(),ar=useContext(Arabic)
 const [category,set]=useState<string>(p?.category||"Announcement"),[file,choose]=useState(""),[doc,setDoc]=useState("")
 const event=category==="Event"||category==="Workshop"
 return <>
   <input type="hidden" name="id" value={p?.id||""}/>
   <div className="split even"><label>{t("Club","النادي")}<Select name="club" required defaultValue={p?.club||club}>{d.clubs.filter(c=>canManage(d,c.id)).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</Select></label>
   <label>{t("Type","النوع")}<Select name="category" value={category} onChange={e=>set(e.target.value)}>{categories.map((cat,i)=><option key={cat} value={cat}>{ar?catAr[i]:cat}</option>)}</Select></label></div>
   <label>{t("Post title","عنوان المنشور")}<input name="title" dir="auto" required minLength={3} maxLength={140} defaultValue={p?.title}/></label>
   <label>{t("Content","المحتوى")}<textarea name="body" rows={5} dir="auto" required minLength={3} maxLength={8000} defaultValue={p?.body}/></label>
   {event&&<><label>{t("Date and time in Egypt","التاريخ والوقت بتوقيت مصر")}<input type="datetime-local" name="event_at" required min="2000-01-01T00:00" max="2099-12-31T23:59" defaultValue={p?.event_at}/></label><label>{t("Location","المكان")}<input name="venue" required maxLength={120} defaultValue={p?.venue}/></label></>}
   <label>{t("Link (optional)","رابط (اختياري)")}<input type="url" name="link" dir="ltr" placeholder="https://" maxLength={2048} defaultValue={p?.link}/></label>
   <label className="upload"><Paperclip/>{doc||t("Attach a file or video","إرفاق ملف أو فيديو")}<input name="resource" type="file" accept=".pdf,.docx,.pptx,.xlsx,.mp4,.webm" onChange={e=>setDoc(e.target.files?.[0]?.name||"")}/></label>
   {p?.filename&&!doc&&<label className="choice"><input type="checkbox" name="clearAttachment" value="yes"/>{t("Remove","إزالة")} {p.filename}</label>}
   <p className="hint">{t("PDF, DOCX, PPTX, XLSX, MP4 or WebM. Total upload up to 4 MB. For larger files or videos, add a link above.","ملفات PDF وDOCX وPPTX وXLSX وفيديو MP4 أو WebM. الحد الإجمالي ٤ ميجا. استخدم الرابط للملفات والفيديوهات الأكبر.")}</p>
   <label className="upload">{file?<Check/>:<ImagePlus/>}{file||t(p?"Replace cover image":"Add cover image (optional)",p?"تغيير صورة الغلاف":"إضافة صورة غلاف (اختياري)")}<input name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>choose(e.target.files?.[0]?.name||"")}/></label>
 </>
}
