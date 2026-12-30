import {useT} from "./ui"
import {Download,Smartphone,Monitor,ArrowUpRight} from "lucide-react"

const notes="https://github.com/GiovanniEmad/luxor-stem-school-clubs/blob/main/CHANGELOG.md"
const android="LuxorSTEMClubs-Android.apk",windows="LuxorSTEMClubs-Windows.exe"
export function Apps(){
 const t=useT()
 return <section className="wrap apps" id="get-app">
  <div className="app-copy">
   <div className="edition"><span/> {t("Version 2.0","إصدار ٢٫٠")}</div>
   <h2>{t("Take your clubs with you","نواديك معاك في كل مكان")}</h2>
   <p>{t("Sign in, read a PDF or watch a lesson in the app. The club directory and two practice activities also work offline.","سجّل دخولك، واقرأ ملفات PDF وشاهد الفيديوهات جوّه التطبيق. دليل النوادي ونشاطين للمراجعة متاحين من غير إنترنت.")}</p>
   <div className="platforms">
   {([["Android",Smartphone,android,"Android 8+ · APK"],["Windows",Monitor,windows,"Windows 10/11 · x64 EXE"]] as const).map(([name,Icon,file,requirement])=>
     <a className="platform" key={name} href={"/downloads/v2.0.0/"+file} download={file} aria-label={t("Download for ","تحميل على ")+name}>
      <Icon/><span><b>{name}</b><small dir="ltr">{requirement}</small></span><Download size={17}/>
     </a>)}
   </div>
   <div className="release-info"><a className="link" href={notes}>{t("Release notes","تفاصيل الإصدار")}<ArrowUpRight size={15}/></a>
    <span>{t("Windows requires WebView2.","نسخة ويندوز تحتاج WebView2.")}</span>
   </div>
  </div>
  <div className="devices" aria-hidden="true" dir="ltr">
   <div className="desktop-shot"><div><i/><i/><i/></div><img src="/windows-app.webp" loading="lazy" width="1320" height="910" alt=""/></div>
   <div className="phone-shot"><img src="/android-app.webp" loading="lazy" width="390" height="844" alt=""/></div>
  </div>
 </section>
}
