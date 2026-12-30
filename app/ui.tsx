"use client"
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from "react"
import {Mountain,Calculator,Cog,Languages,BookA,Lightbulb,Users,BookOpenCheck,Atom,Mic2,FlaskConical,Code2,Camera,Bot,Telescope,BookOpen,PenTool,Music2,Brain,Leaf,Eye,EyeOff,X,CalendarDays,Layers3,Megaphone,Medal,GraduationCap,ChevronDown,LoaderCircle} from "lucide-react"
import {categories,type Club,type Category,type Role} from "./model"
export const Arabic=createContext(false)
export function useT(){const ar=useContext(Arabic);return (a:string,b:string)=>ar?b:a}
export const icons=[Bot,Telescope,FlaskConical,Code2,Mic2,Camera,Atom,BookOpen,PenTool,Music2,Brain,Leaf,Mountain,Calculator,Cog,Languages,BookA,Lightbulb]
export const colors=["#50c3ff","#b49aff","#ffb764","#5fe1cb","#ff818d","#f695e5","#a699ff","#7edbb5","#ffc475","#89afff","#f69f89","#9cdf91","#ca9dff","#ffce72","#9dd7fe","#eba5ff","#edcb85","#ffe89c"]
export function Mark({index}:{index:number}){
 const Icon=icons[index]||Atom
 return <span className="mark" style={{color:colors[index],background:colors[index]+"1c"}}><Icon size={19}/></span>
}
export const catAr=["إعلان","فعالية","ورشة عمل","مشروع","إنجاز"]
export function Badge({category}:{category:Category}){
 const i=categories.indexOf(category),Icon=[Megaphone,CalendarDays,GraduationCap,Layers3,Medal][i],t=useT()
 return <span className="badge"><Icon size={16} style={{color:["#ffbd79","#ceb3ff","#74d8ff","#7ceada","#ffd077"][i]}}/>{t(category,catAr[i])}</span>
}
export function roleText(r:Role["role"],ar:boolean){
 return ({vp:["Vice President","نائب الرئيس"],head:["Head","رئيس النادي"],vice:["Vice Head","نائب رئيس النادي"]})[r][+ar]
}
export function Logo(){
 return <a href="#home" className="logo" dir="ltr"><img src="/favicon.svg" alt="" width="52" height="52"/><span>Luxor STEM<small>School Clubs</small></span></a>
}
export function Modal({children,title,close,wide=false}:{children:ReactNode,title:string,close:()=>void,wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 const t=useT()
 useEffect(()=>{const d=ref.current!;d.showModal();document.body.style.overflow="hidden";return ()=>{d.close();document.body.style.overflow=""}},[])
 return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}} className={wide?"wide":""}>
   <div className="dialog-inner"><div className="dialog-top"><h2>{title}</h2><button type="button" className="icon" onClick={close} aria-label={t("Close","إغلاق")}><X size={21}/></button></div>{children}</div>
 </dialog>
}
export function Select({children,...props}:React.SelectHTMLAttributes<HTMLSelectElement>){
 return <span className="select"><select {...props}>{children}</select><ChevronDown size={16}/></span>
}
function Secret({name,label,login=false}:{name:string,label:string,login?:boolean}){
 const [show,set]=useState(false),t=useT()
 return <label>{label}<span className="pw"><input name={name} type={show?"text":"password"} autoComplete={login?"current-password":"new-password"} minLength={login?1:8} required maxLength={128} placeholder={login?t("Your password","كلمة المرور"):t("At least 8 characters","٨ أحرف على الأقل")} dir="ltr"/><button className="icon" type="button" onClick={()=>set(!show)} aria-label={show?t("Hide password","إخفاء كلمة المرور"):t("Show password","إظهار كلمة المرور")}>{show?<EyeOff/>:<Eye/>}</button></span></label>
}
export function AuthFields({mode,clubs}:{mode:string,clubs:Club[]}){
 const [account,selectAccount]=useState("reader")
 const t=useT(),up=mode==="signup",change=mode==="password"
 return <>
  {up&&<fieldset><legend>{t("Account type","نوع الحساب")}</legend><div className="accounts">
    {(["reader","member"] as const).map(x=><label key={x} className={account===x?"selected":""}>
     <input name="account" type="radio" value={x} checked={account===x} onChange={()=>selectAccount(x)}/>
     {x==="reader"?<BookOpenCheck size={18}/>:<Users size={18}/>}
     {x==="reader"?t("Reader","قارئ"):t("Member","عضو")}</label>)}
    </div>
    {account==="reader"?<p className="hint">{t("Read files and watch videos from any club.","اقرأ الملفات واتفرج على فيديوهات كل النوادي.")}</p>:<label>{t("Club subject","مادة النادي")}<Select name="club" required defaultValue=""><option value="" disabled>{t("Choose your club","اختار النادي")}</option>{clubs.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</Select></label>}
  </fieldset>}
  {up&&<label>{t("Full name","الاسم بالكامل")}<input name="name" autoComplete="name" required minLength={2} maxLength={80} placeholder={t("First and last name","الاسم الأول والأخير")}/></label>}
  {change?<Secret name="old" label={t("Current password","كلمة المرور الحالية")} login/>:<label>{t("Email","البريد الإلكتروني")}<input name="email" type={up?"email":"text"} dir="ltr" inputMode="email" placeholder="name@example.com" autoComplete="username" required maxLength={254} autoCapitalize="none"/></label>}
  {up&&<div className="split"><label>{t("STEM school","مدرسة STEM")}<input name="school" required minLength={2} maxLength={100} list="schools" placeholder={t("Select or type a school","اختار أو اكتب مدرستك")}/><datalist id="schools">{["Luxor","6th of October","Maadi","Alexandria","Dakahlia","Kafr El Sheikh","Gharbia","Sharqia","Menoufia","Qalyubia","Ismailia","Red Sea","Beni Suef","Minya","Assiut","Sohag","Qena","Fayoum","Sadat"].map(s=><option key={s} value={s+" STEM"}/>)}</datalist></label><label>{t("Grade","الصف")}<Select name="grade" required defaultValue=""><option value="" disabled>{t("Select","اختار")}</option>{[10,11,12].map(n=><option key={n} value={n}>{t("Grade ","الصف ")}{n}</option>)}</Select></label></div>}
  <Secret name="password" label={change?t("New password","كلمة المرور الجديدة"):t("Password","كلمة المرور")} login={!up&&!change}/>
  {(up||change)&&<Secret name="confirm" label={t("Confirm password","تأكيد كلمة المرور")}/>}
 </>
}
export function Submit({busy,children,danger=false,disabled=false}:{busy:boolean,children:ReactNode,danger?:boolean,disabled?:boolean}){
 return <button className={"btn full "+(danger?"danger":"primary")} disabled={busy||disabled} type="submit">{busy?<LoaderCircle className="spin"/>:children}</button>
}
export const errors:Record<string,[string,string]>={
 account:["Choose Reader or Member.","اختار قارئ أو عضو."],
 subject:["Select a club for your membership.","حدّد مادة النادي اللي هتنضم ليه."],
 attachment:["Use PDF, DOCX, PPTX, XLSX, MP4 or WebM. Keep uploads under 4 MB total or add a link.","اختار ملف PDF أو مستند أو فيديو MP4 أو WebM. إجمالي الرفع ٤ ميجا أو استخدم رابط."],
 invalid:["Check the required fields and try again.","راجع البيانات المطلوبة وحاول تاني."],
 forbidden:["You don’t have permission for this action.","معندكش صلاحية للعملية دي."],
 signin:["Please sign in again.","سجّل الدخول تاني."],
 login:["Incorrect email or password.","الإيميل أو كلمة المرور غير صحيحة."],
 email:["Enter a valid student email.","اكتب بريد إلكتروني صحيح."],
 grade:["Choose your grade.","اختار الصف الدراسي."],
 password:["Use between 8 and 128 characters.","استخدم من ٨ إلى ١٢٨ حرف."],
 mismatch:["The passwords don’t match.","كلمتا المرور مش متطابقتين."],
 different:["Choose a different password.","اختار كلمة مرور مختلفة."],
 limit:["Too many attempts. Try again in 15 minutes.","محاولات كتير. حاول تاني بعد ١٥ دقيقة."],
 registered:["This email already has an account. Sign in instead.","الإيميل ده مسجّل بالفعل. سجّل الدخول."],
 occupied:["That position is filled or the student already leads this club. Remove the current role first.","المنصب مشغول أو الطالب عنده دور في النادي. احذف الدور الحالي الأول."],
 duplicate:["This club name is already in use.","اسم النادي مستخدم بالفعل."],
 missing:["This item is no longer available. Refresh the page.","العنصر مش متاح حاليًا. حدّث الصفحة."],
 date:["Add the event date, time and location.","حدّد تاريخ الفعالية والوقت والمكان."],
 link:["Use a full https link.","استخدم رابط كامل بيبدأ بـ https."],
 size:["Choose a smaller JPEG, PNG or WebP image (up to 12 MB).","اختار صورة أصغر بصيغة JPEG أو PNG أو WebP بحد أقصى ١٢ ميجا."],
 config:["Account services are temporarily unavailable.","خدمة الحسابات غير متاحة مؤقتًا."],
 server:["Couldn’t connect to the school hub. Please try again.","تعذّر الاتصال بالموقع. حاول تاني."],
}
export async function resizeCover(file:File){
 if(file.size>12582912 || !["image/png","image/jpeg","image/webp"].includes(file.type))throw Error("size")
 const image=await createImageBitmap(file).catch(()=>{throw Error("size")})
 const scale=Math.min(1,1920/Math.max(image.width,image.height))
 const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale))
 const ctx=canvas.getContext("2d")!
 ctx.fillStyle="#101326";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close()
 return new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b&&b.size<=3500000?resolve(b):reject(Error("size")),"image/jpeg",.88))
}
