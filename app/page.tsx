"use client"
import {useEffect,useRef,useState,type FormEvent} from "react"
import {Reader} from "./reader"
import {Apps} from "./apps"
import {House,LibraryBig,Download,CloudOff,ArrowLeft,FileText,Film,Search,MapPin,Bookmark,Compass,CalendarDays,Globe2,Menu,X,SlidersHorizontal,LogOut,LayoutDashboard,Clock3,Plus,PenLine,Link2,RefreshCw,BookmarkCheck,Orbit,LockKeyhole} from "lucide-react"
import {type Data,type Post,coverFor,isPDF,isVideo,resourceUrl,empty,canManage} from "./model"
import {Arabic,Logo,Modal,AuthFields,Mark,Select,Badge,Submit,errors,roleText,resizeCover} from "./ui"
import {Dashboard,ClubForm,PostForm,RoleForm,type Popup} from "./manage"

function Sky(){
 return <div className="sky" aria-hidden="true">{Array.from({length:75},(_,i)=><i key={i} style={{left:((i*1777+7)%101)+"%",top:((i*i*11+i*37+3)%101)+"%",animationDelay:-i%7+"s",animationDuration:3+(i%6)+"s",width:(i%6?1.5:2.5),height:(i%6?1.5:2.5)}}/>)}</div>
}
const formData=(obj:Record<string,string>)=>{const f=new FormData();for(const [k,v] of Object.entries(obj))f.set(k,v);return f}
export default function Home(){
 const [device,setDevice]=useState(""),[reading,readPDF]=useState(false)
 const [d,update]=useState<Data>(empty),[ar,language]=useState(false),[route,setRoute]=useState("home")
 const [loaded,ready]=useState(false),[failed,fail]=useState(false),[busy,setBusy]=useState(false)
 const [popup,setPopup]=useState<Popup|null>(null),[err,error]=useState(""),[notice,notify]=useState("")
 const [q,query]=useState(""),[filter,filterBy]=useState(""),[menu,toggleMenu]=useState(false),[count,more]=useState(9)
 const [kind,chooseKind]=useState("all")
 const [after,saveAfter]=useState(""),[showPast,past]=useState(false)
 const version=useRef(0)
 const t=(a:string,b:string)=>ar?b:a
 const me=d.me,admin=me?.id==="president",staff=!!me&&(admin||d.roles.some(r=>r.member===me.id))
 const clubBy=(id?:string|null)=>d.clubs.find(c=>c.id===id)
 const resources=route==="resources"
 const home=route==="home",events=route==="events",saved=route==="saved",clubs=route==="clubs"
 const focus=route.startsWith("clubs/")?clubBy(route.slice(6)):undefined
 const focusedPost=d.posts.find(p=>p.id===popup?.id)
 function open(p:Popup){readPDF(false);setPopup(p);error("");toggleMenu(false)}
 function close(){if(busy)return;setPopup(null);saveAfter("");error("")}
 function navigate(path:string){
   toggleMenu(false);setPopup(null);query("");filterBy("");more(9);past(false);chooseKind("all");setRoute(path);window.scrollTo({top:0,behavior:"instant"})
 }
 function go(path:string){if(location.hash==="#"+path)navigate(path);else location.hash=path}
 async function reload(silent=false){
   const v=++version.current
   if(!silent)fail(false)
   try{
     const r=await fetch("/api",{cache:"no-store"})
     if(!r.ok)throw Error()
     const data=await r.json() as Data
     if(v!==version.current)return
     update(data);ready(true);fail(false)
     const params=new URL(location.href).searchParams
     if(params.has("post")){
       const id=params.get("post")!
       if(data.posts.some(p=>p.id===id))open({type:"detail",id})
       history.replaceState(null,"",location.pathname+(params.has("app")?"?app="+params.get("app"):"")+location.hash)
     }
   }catch{if(!silent&&v===version.current)fail(true)}
 }
 useEffect(()=>{
   const client=new URLSearchParams(location.search).get("app")
   if(client==="android"||client==="windows")setDevice(client)
   language(localStorage.getItem("luxor-language")==="ar")
   const read=()=>{const p=location.hash.slice(1);navigate(/^(clubs(\/[a-z0-9-]+)?|events|resources|saved|dashboard|home|apps)$/.test(p)?p:"home")}
   read();void reload()
   const onVisible=()=>{if(!document.hidden)void reload(true)}
   window.addEventListener("hashchange",read);document.addEventListener("visibilitychange",onVisible)
   return ()=>{window.removeEventListener("hashchange",read);document.removeEventListener("visibilitychange",onVisible)}
 },[])
 useEffect(()=>{
   if(!loaded||busy||popup)return
   const refresh=setInterval(()=>{if(!document.hidden)void reload(true)},60000)
   return ()=>clearInterval(refresh)
 },[loaded,busy,popup])
 useEffect(()=>{document.documentElement.lang=ar?"ar":"en";document.documentElement.dir=ar?"rtl":"ltr"},[ar])
 useEffect(()=>{if(!notice)return;const id=setTimeout(()=>notify(""),3000);return ()=>clearTimeout(id)},[notice])
 useEffect(()=>{if(!menu)return;const dismiss=(e:KeyboardEvent)=>{if(e.key==="Escape")toggleMenu(false)};addEventListener("keydown",dismiss);return ()=>removeEventListener("keydown",dismiss)},[menu])
 const auth=(up:boolean)=>open({type:up?"signup":"signin"})
 async function run(action:string,form=new FormData()){
    if(busy)return
    setBusy(true);error("");version.current++
    try{
      const post=async(kind:string,f:FormData)=>{
        f.set("action",kind)
        const r=await fetch("/api",{method:"POST",headers:{"X-Club-Action":"1"},body:f})
        const result=await r.json() as Data&{error?:string}
        if(!r.ok)throw Error(result.error||"server")
        update(result);version.current++
        return result as Data
      }
      if(["signup","password"].includes(action)&&form.get("password")!==form.get("confirm"))throw Error("mismatch")
      const file=form.get("image")
      if(file instanceof File && file.size>0)form.set("image",await resizeCover(file),"cover.jpg")
      const resource=form.get("resource"),cover=form.get("image")
      if(action==="post"&&(resource instanceof Blob?resource.size:0)+(cover instanceof Blob?cover.size:0)>4000000)throw Error("attachment")
      const data=await post(action,form)
      if(action==="save"){notify(form.get("saved")==="yes"?t("Post saved","تم حفظ المنشور"):t("Removed from saved","تم إلغاء الحفظ"));return}
      setPopup(null);toggleMenu(false)
      if(action==="logout"){go("home");notify(t("Signed out","تم تسجيل الخروج"));return}
      if(action==="signup"||action==="signin"){
        if(after){await post("save",formData({id:after,saved:"yes"}));saveAfter("");notify(t("Post saved","تم حفظ المنشور"))}
        else notify(t("Welcome, ","أهلًا، ")+data.me?.name)
        if(data.me?.id==="president"&&route==="home"&&!after)go("dashboard")
      }else notify(action==="post"?t("Post published","تم النشر"):t("Changes saved","تم حفظ التغييرات"))
    }catch(e){
      const msg=errors[(e as Error).message]||errors.server
      if(popup)error(msg[+ar]);else notify(msg[+ar])
    }finally{setBusy(false)}
 }
 const submit=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();if(popup)void run(popup.type,new FormData(e.currentTarget))}
 const posts=d.posts.filter(p=>{
   if(focus&&p.club!==focus.id)return false
   if(events&&!p.event_at)return false
   if(resources&&(!p.attachment&&!p.link||kind==="file"&&(!p.attachment||isVideo(p))||kind==="video"&&!isVideo(p)||kind==="links"&&!p.link))return false
   if(saved&&!d.saved.includes(p.id))return false
   if(filter&&p.club!==filter)return false
   return [p.title,p.body,p.category,p.filename,clubBy(p.club)?.name,p.venue].join(" ").toLowerCase().includes(q.trim().toLowerCase())
 })
 let items=posts
 const now=new Date().toLocaleString("sv-SE",{timeZone:"Africa/Cairo"}).replace(" ","T").slice(0,16)
 if(events)items=posts.filter(p=>showPast?p.event_at<now:p.event_at>=now).sort((a,b)=>(showPast?-1:1)*a.event_at.localeCompare(b.event_at))
 const found=d.clubs.filter(c=>(c.name+" "+c.about).toLowerCase().includes(q.toLowerCase().trim()))
 const date=(p:Post,full=false)=>new Date(p.event_at?p.event_at+"Z":p.created).toLocaleDateString(ar?"ar-EG":"en-GB",{timeZone:p.event_at?"UTC":"Africa/Cairo",day:"numeric",month:"short",year:"numeric",...(p.event_at&&full?{hour:"numeric",minute:"2-digit",hour12:true}:{})})
 function bookmark(p:Post,detail=false){
   const on=d.saved.includes(p.id),label=on?t("Remove bookmark","إلغاء الحفظ"):t("Save post","حفظ المنشور")
   return <button type="button" disabled={busy} aria-label={label} aria-pressed={on} title={label} className={(detail?"btn quiet":"save")+(on?" on":"")} onClick={()=>{
     if(!me){saveAfter(p.id);auth(false);return}
     void run("save",formData({id:p.id,saved:on?"no":"yes"}))
   }}><Bookmark size={19} fill={on?"currentColor":"none"}/>{detail&&(on?t("Saved","محفوظ"):t("Save","حفظ"))}</button>
 }
 function card(p:Post){
   const c=clubBy(p.club)
   return <article className="card" key={p.id}>
     <div className="cover"><img src={p.cover} alt="" loading="lazy"/>{resources?<span className="badge">{isVideo(p)?<Film size={16}/>:<FileText size={16}/>}{isVideo(p)?t("Video","فيديو"):p.filename?p.filename.split(".").at(-1)?.toUpperCase():t("Link","رابط")}</span>:<Badge category={p.category}/>}{bookmark(p)}</div>
     <div className="card-content">
       {c&&<div className="by"><Mark index={c.icon}/><span>{c.name}</span>{!!p.sample&&<small>{t("Sample","مثال")}</small>}</div>}
       <h3><button className="stretched" dir="auto" onClick={()=>open({type:"detail",id:p.id})}>{p.title}</button></h3>
       {p.event_at?<div className="meta"><CalendarDays/>{date(p)}<span>·</span><MapPin/>{p.venue}</div>:<div className="meta"><Clock3/>{date(p)}</div>}
     </div>
   </article>
 }
 const apps=route==="apps"&&!device
 const navIcons=[House,Compass,CalendarDays,LibraryBig,Bookmark,LayoutDashboard]
 const nav=[["home",t("Home","الرئيسية")],["clubs",t("Clubs","النوادي")],["events",t("Events","الفعاليات")],["resources",t("Resources","الموارد")],["saved",t("Saved","المحفوظات")],...(staff?[["dashboard",t("Dashboard","الإدارة")]]:[])]
 const langBtn=<button className="lang" title={t("العربية","English")} onClick={()=>{language(!ar);localStorage.setItem("luxor-language",ar?"en":"ar");toggleMenu(false)}}><Globe2 size={18}/>{t("العربية","English")}</button>
 const accounts=me?<button className="profile" aria-label={t("My account","حسابي")} onClick={()=>open({type:"profile"})}>{me.name.split(" ").map(s=>s[0]).slice(0,2).join("").toUpperCase()}</button>:<><button className="signin" onClick={()=>auth(false)}>{t("Sign in","دخول")}</button><button className="btn primary signup" onClick={()=>auth(true)}>{t("Sign up","حساب جديد")}</button></>
 const reset=()=>{query("");filterBy("");more(9)}
 const heading=resources?t("Files & Videos","الملفات والفيديوهات"):home?t("Latest Posts","أحدث المنشورات"):clubs?t("Explore Clubs","استكشف النوادي"):events?t("Events","الفعاليات"):saved?t("Saved Posts","المنشورات المحفوظة"):t("Club Posts","منشورات النادي")
 const modalTitle=popup&&({
   signup:t("Create your account","إنشاء حساب"),signin:t("Welcome back","أهلًا بعودتك"),password:t("Change password","تغيير كلمة المرور"),profile:t("My account","حسابي"),
   detail:clubBy(focusedPost?.club)?.name||"",post:popup.id?t("Edit post","تعديل المنشور"):t("New post","منشور جديد"),
   assign:t("Assign a role","تعيين مسؤول"),remove:t("Remove this role?","إزالة الصلاحية؟"),removeSamples:t("Clear sample content?","مسح الأمثلة؟"),
   deletePost:t("Delete post?","حذف المنشور؟"),deleteClub:t("Delete club?","حذف النادي؟"),club:popup.id?t("Edit club","تعديل النادي"):t("Add a club","إضافة نادي")
 })[popup.type]
 const deletion=popup&&["remove","deletePost","deleteClub","removeSamples"].includes(popup.type)
 const list=clubs?found:items
 return <Arabic.Provider value={ar}><div className={"app"+(device?" installed "+device:"")} dir={ar?"rtl":"ltr"}>
  <header><div className="wrap nav-wrap">
    <Logo/>
    <nav className={menu?"expanded":""} aria-label={t("Main menu","القائمة الرئيسية")}>
      {nav.map(([path,label],index)=>{const Icon=navIcons[index];return <a href={"#"+path} key={path} onClick={()=>{toggleMenu(false);if(route===path){reset();window.scrollTo({top:0,behavior:"smooth"})}}} className={route.split("/")[0]===path?"active":""}>{device&&<Icon size={21}/>}{label}</a>})}
      {!device?<a href="#apps" className={"get-app"+(apps?" active":"")} onClick={()=>toggleMenu(false)}><Download size={17}/>{t("Apps","التطبيقات")}</a>:<a className="offline-link" href="/__offline"><CloudOff size={18}/>{t("Offline library","مكتبة بدون إنترنت")}</a>}
      {langBtn}
    </nav>
    <div className="account">{device&&<a href="/__offline" className="icon offline-icon" aria-label={t("Offline library","مكتبة بدون إنترنت")}><CloudOff size={19}/></a>}{langBtn}{accounts}<button className="hamburger icon" onClick={()=>toggleMenu(!menu)} aria-expanded={menu} aria-label={t("Menu","القائمة")}>{menu?<X/>:<Menu/>}</button></div>
  </div></header>
  {menu&&<div className="scrim" onClick={()=>toggleMenu(false)}/>}
  <main>
  {home&&<section className="hero">
    <div className="artboard"><div className="art"><img src="/space.webp" alt="" width="1774" height="887" fetchPriority="high"/></div><Sky/></div>
    <div className="wrap intro">
      <div className="location"><MapPin size={16}/>{t("Luxor, Egypt","الأقصر، مصر")}</div>
      <h1 dir="ltr">Luxor STEM<br/><span>School Clubs</span></h1>
      <p>{t("Discover student clubs, catch the latest news, and find your next event at Luxor STEM.","اكتشف نوادي الطلاب، وتابع أحدث الفعاليات وكل جديد في مدرسة الأقصر للمتفوقين.")}</p>
      <div className="actions"><a className="btn primary" href="#clubs"><Compass/>{t("Explore clubs","استكشف النوادي")}</a><a className="btn quiet" href="#events"><CalendarDays/>{t("View events","الفعاليات")}</a></div>
    </div>
  </section>}
  {apps?<div className="download-page"><div className="wrap"><a className="link" href="#home"><ArrowLeft size={18}/>{t("Back home","الرجوع للرئيسية")}</a></div><Apps/></div>:route==="dashboard"&&staff?<Dashboard data={d} open={open}/>:route==="dashboard"&&loaded?<section className="wrap section empty"><LockKeyhole/><h2>{t("Leadership access required","الدخول لمسؤولي النوادي")}</h2>{!me&&<button className="btn primary" onClick={()=>auth(false)}>{t("Sign in","تسجيل الدخول")}</button>}</section>:
  <section className={"wrap section feed"+(home?" home":"")} id="feed">
    {focus&&<div className="club-intro"><a className="link" href="#clubs">{t("All clubs","كل النوادي")}</a><h1><Mark index={focus.icon}/>{focus.name}</h1><p>{focus.about}</p>{canManage(d,focus.id)&&<button className="btn primary" onClick={()=>open({type:"post",club:focus.id})}><Plus/>{t("New post","منشور جديد")}</button>}</div>}
    <div className="bar feedbar">
      {home||focus?<h2>{heading}</h2>:<h1>{heading}</h1>}
      {!(saved&&!me)&&<div className="tools">
        <label className="search"><Search size={19}/><input type="search" aria-label={clubs?t("Search clubs","بحث عن نادي"):t("Search posts","بحث في المنشورات")} placeholder={clubs?t("Search clubs...","ابحث عن نادي..."):events?t("Search events...","ابحث عن فعالية..."):t("Search posts...","ابحث في المنشورات...")} value={q} onChange={e=>{query(e.target.value);more(9)}}/></label>
        {!clubs&&!focus&&<div className="filter"><SlidersHorizontal size={17}/><Select value={filter} aria-label={t("Filter by club","تصفية حسب النادي")} onChange={e=>{filterBy(e.target.value);more(9)}}><option value="">{t("All clubs","كل النوادي")}</option>{d.clubs.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>}
      </div>}
    </div>
    {resources&&<div className="tabs resource-tabs">{[["all",t("All","الكل")],["file",t("Files","ملفات")],["video",t("Videos","فيديوهات")],["links",t("Links","روابط")]].map(([id,name])=><button key={id} className={kind===id?"active":""} onClick={()=>{chooseKind(id);more(12)}}>{name}</button>)}</div>}
    {events&&<div className="tabs"><button className={!showPast?"active":""} onClick={()=>past(false)}>{t("Upcoming","القادمة")}</button><button className={showPast?"active":""} onClick={()=>past(true)}>{t("Past events","السابقة")}</button></div>}
    {failed?<div className="empty"><RefreshCw/><p>{errors.server[+ar]}</p><button className="btn quiet" onClick={()=>reload()}>{t("Try again","حاول تاني")}</button></div>:
     !loaded?<div className="grid" aria-busy="true">{[1,2,3].map(i=><div key={i} className="skeleton"/>)}</div>:
     saved&&!me?<div className="empty"><BookmarkCheck/><h2>{t("Keep your favorite posts here","احفظ منشوراتك المفضلة هنا")}</h2><p>{t("Sign in to access bookmarks across your devices.","سجّل الدخول عشان تلاقي منشوراتك المحفوظة على كل أجهزتك.")}</p><button className="btn primary" onClick={()=>auth(false)}>{t("Sign in","تسجيل الدخول")}</button></div>:
     !list.length?<div className="empty"><Orbit/><h3>{q||filter?t("No matches found","مفيش نتائج مطابقة"):saved?t("No saved posts yet","لسه مفيش منشورات محفوظة"):events?t("No events here yet","مفيش فعاليات حاليًا"):clubs?t("No clubs yet","مفيش نوادي حاليًا"):t("No posts yet","لسه مفيش منشورات")}</h3>
       {q||filter?<button className="btn quiet" onClick={reset}>{t("Clear search and filters","مسح البحث والفلاتر")}</button>:saved?<a className="btn primary" href="#home">{t("Explore posts","تصفح المنشورات")}</a>:staff?<a className="link" href="#dashboard">{t("Open dashboard","لوحة الإدارة")}</a>:null}</div>:
    <><div className="grid">{clubs?found.map(c=><a key={c.id} className="card directory" href={"#clubs/"+c.id}>
      <div className="cover"><img alt="" loading="lazy" src={d.posts.find(p=>p.club===c.id)?.cover||coverFor(c)}/></div><div className="card-content"><h3><Mark index={c.icon}/>{c.name}</h3><p dir="auto">{c.about}</p><small>{d.posts.filter(p=>p.club===c.id).length} {t("posts","منشورات")}{!!c.sample&&t(" · Sample club"," · نادي تجريبي")}</small></div></a>):items.slice(0,count).map(card)}</div>
     {!clubs&&list.length>count&&<button className="btn quiet load" onClick={()=>more(count+9)}>{t("Show more","عرض المزيد")}</button>}</>}
  </section>}
  {home&&!device&&<Apps/>}
  </main>
  {device&&<div className="dock" role="navigation" aria-label={t("Quick access","الوصول السريع")}>
   {nav.slice(0,5).map(([path,label],index)=>{const Icon=navIcons[index];return <a key={path} aria-current={route.split("/")[0]===path?"page":undefined} href={"#"+path} onClick={()=>toggleMenu(false)}><Icon size={21}/>{label}</a>})}
  </div>}
  <footer><div className="wrap"><Logo/>{!device&&<a href="#apps" className="link"><Download size={17}/>{t("Download the apps","تحميل التطبيقات")}</a>}<span>{t("Luxor STEM School Clubs","نوادي مدرسة الأقصر للمتفوقين")} © {new Date().getFullYear()}</span></div></footer>
  {popup&&<Modal key={popup.type} close={close} title={modalTitle||""} wide={popup.type==="post"||popup.type==="detail"}>
   {popup.type==="detail"&&focusedPost?<div className="detail">
    {reading&&isPDF(focusedPost)?<Reader source={resourceUrl(focusedPost)} title={focusedPost.title}/>:isVideo(focusedPost)?<video className="movie" aria-label={focusedPost.title} controls playsInline preload="metadata" poster={focusedPost.cover} src={resourceUrl(focusedPost)}/>:<img src={focusedPost.cover} alt=""/>}<div className="between"><Badge category={focusedPost.category}/>{!!focusedPost.sample&&<small>{t("Sample post","منشور تجريبي")}</small>}</div>
    <h2 dir="auto">{focusedPost.title}</h2>
    {focusedPost.event_at&&<div className="event-info"><span><CalendarDays/>{date(focusedPost,true)} {t("(Egypt)","بتوقيت مصر")}</span><span><MapPin/>{focusedPost.venue}</span></div>}
    <p dir="auto">{focusedPost.body}</p>
    {focusedPost.attachment&&<div className="attachment">
     {isVideo(focusedPost)?<Film/>:<FileText/>}<span>{focusedPost.filename}</span>
     {isPDF(focusedPost)&&<a className="link" href={resourceUrl(focusedPost)} onClick={e=>{e.preventDefault();readPDF(!reading);e.currentTarget.closest("dialog")?.scrollTo(0,0)}}>{reading?t("Close PDF","إغلاق الملف"):t("Read","قراءة")}</a>}
     <a className="link" href={resourceUrl(focusedPost)} download={focusedPost.filename}>{t("Download","تحميل")}</a>
    </div>}
    <div className="actions">{focusedPost.link&&<a className="btn primary" href={focusedPost.link} target={device?"_self":"_blank"} rel="noreferrer">{t("Open link","فتح الرابط")}</a>}{bookmark(focusedPost,true)}
      <button className="btn quiet" onClick={async()=>{const url=location.origin+"/?post="+focusedPost.id;try{await navigator.clipboard.writeText(url);notify(t("Link copied","تم نسخ الرابط"))}catch{error(url)}}}><Link2/>{t("Copy link","نسخ الرابط")}</button>
      {canManage(d,focusedPost.club)&&<button className="btn quiet" onClick={()=>open({type:"post",id:focusedPost.id})}><PenLine/>{t("Edit","تعديل")}</button>}</div>
    <button className="link" onClick={()=>go("clubs/"+focusedPost.club)}>{t("View club","صفحة النادي")}</button>
    {err&&<p className="error" role="alert">{err}</p>}
   </div>:popup.type==="profile"&&me?<div className="profilebox">
    <h3>{me.name}</h3><p dir="ltr">{me.email}</p>
    <p>{me.school} {me.grade&&" · "+t("Grade ","الصف ")+me.grade}</p>
    <p>{admin?t("President","رئيس النوادي"):t("Member code · ","كود العضو · ")+me.id.slice(0,8)}</p>
    {!admin&&<p>{me.membership?t("Member · ","عضو · ")+clubBy(me.membership)?.name:!staff?t("Reader","قارئ"):""}</p>}
    {d.roles.filter(r=>r.member===me.id).map(r=><p key={r.role+r.club}>{roleText(r.role,ar)} {r.club&&" · "+clubBy(r.club)?.name}</p>)}
    {staff&&<button className="btn quiet full" onClick={()=>go("dashboard")}><LayoutDashboard/>{t("Dashboard","لوحة الإدارة")}</button>}
    <button className="btn quiet full" onClick={()=>open({type:"password"})}><LockKeyhole/>{t("Change password","تغيير كلمة المرور")}</button>
    <button className="btn quiet full red" disabled={busy} onClick={()=>run("logout")}><LogOut/>{t("Sign out","تسجيل الخروج")}</button>
    {err&&<p role="alert" className="error">{err}</p>}
   </div>:<form className="form" onSubmit={submit}>
    {["signin","signup","password"].includes(popup.type)&&<>
      {after&&<p className="hint">{t("Sign in or create an account to save this post.","سجّل الدخول أو اعمل حساب عشان تحفظ المنشور.")}</p>}
      <AuthFields mode={popup.type} clubs={d.clubs}/>
    </>}
    {popup.type==="club"&&<ClubForm club={clubBy(popup.id)}/>}
    {popup.type==="post"&&<PostForm d={d} p={focusedPost} club={popup.club}/>}
    {popup.type==="assign"&&<RoleForm d={d}/>}
    {popup.type==="remove"&&popup.role&&<>
     <input type="hidden" name="id" value={popup.role.member}/><input type="hidden" name="role" value={popup.role.role}/><input type="hidden" name="club" value={popup.role.club||""}/>
     <p>{d.members.find(m=>m.id===popup.role?.member)?.name} · {roleText(popup.role.role,ar)} {clubBy(popup.role.club)?.name}</p>
    </>}
    {popup.type==="removeSamples"&&<p>{t("This deletes all sample posts and any sample clubs without leaders or real posts. This cannot be undone.","هيتم حذف كل المنشورات التجريبية والنوادي التجريبية اللي مفيهاش مسؤولين أو منشورات حقيقية. مش هتقدر تتراجع.")}</p>}
    {popup.type==="deleteClub"&&<><input type="hidden" name="id" value={popup.id}/><p>{clubBy(popup.id)?.name}</p><p>{t("This permanently deletes the club, all its posts, bookmarks and assigned roles.","هيتم حذف النادي وكل منشوراته والحفظ والصلاحيات المرتبطة بيه نهائيًا.")}</p></>}
    {popup.type==="deletePost"&&<><input type="hidden" name="id" value={popup.id}/><p>{focusedPost?.title}</p><p>{t("The post and its bookmarks will be permanently removed.","هيتم حذف المنشور من الموقع والمحفوظات نهائيًا.")}</p></>}
    {err&&<p role="alert" className="error">{err}</p>}
    <Submit busy={busy} disabled={popup.type==="assign"&&!d.members.length} danger={!!deletion}>{deletion?t("Confirm removal","تأكيد الحذف"):popup.type==="signin"?t("Sign in","تسجيل الدخول"):popup.type==="signup"?t("Create account","إنشاء حساب"):popup.type==="post"?t("Publish post","نشر المنشور"):popup.type==="assign"?t("Assign role","تعيين المسؤول"):t("Save changes","حفظ التغييرات")}</Submit>
    {deletion&&<button className="link" type="button" onClick={close}>{t("Cancel","إلغاء")}</button>}
    {popup.type==="signin"&&<p className="center">{t("New here? ","أول مرة هنا؟ ")}<button type="button" className="link" onClick={()=>auth(true)}>{t("Sign up","إنشاء حساب")}</button></p>}
    {popup.type==="signup"&&<p className="center">{t("Already have an account? ","عندك حساب؟ ")}<button type="button" className="link" onClick={()=>auth(false)}>{t("Sign in","تسجيل الدخول")}</button></p>}
   </form>}
   {notice&&<div role="status" className="toast inside">{notice}</div>}
  </Modal>}
  {notice&&!popup&&<div role="status" className="toast">{notice}</div>}
 </div></Arabic.Provider>
}
