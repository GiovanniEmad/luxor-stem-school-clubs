import {useEffect,useRef,useState} from "react"
import type {PDFDocumentProxy,PDFDocumentLoadingTask,RenderTask} from "pdfjs-dist"
import {ChevronLeft,ChevronRight,ZoomIn,ZoomOut,LoaderCircle} from "lucide-react"
import {useT} from "./ui"

export function Reader({source,title}:{source:string,title:string}){
 const t=useT()
 const [doc,setDoc]=useState<PDFDocumentProxy|null>(null)
 const [number,page]=useState(1),[zoom,scale]=useState(1),[failed,fail]=useState(false)
 const [waiting,wait]=useState(true)
 const canvas=useRef<HTMLCanvasElement>(null)
 const area=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  let active=true,job:PDFDocumentLoadingTask|undefined
  const load=async()=>{
   const path="/pdfjs/pdf.min.mjs"
   const lib:typeof import("pdfjs-dist")=await import(/* webpackIgnore: true */path)
   if(!active)return
   lib.GlobalWorkerOptions.workerSrc="/pdfjs/pdf.worker.min.mjs"
   const base=location.origin+"/pdfjs/"
   job=lib.getDocument({url:source,cMapUrl:base+"cmaps/",cMapPacked:true,standardFontDataUrl:base+"standard_fonts/",wasmUrl:base+"wasm/",iccUrl:base+"iccs/"})
   const result=await job.promise
   if(active)setDoc(result)
  }
  load().catch(()=>{if(active)fail(true)})
  return ()=>{active=false;void job?.destroy()}
 },[source])
 useEffect(()=>{
  if(!doc)return
  let active=true,task:RenderTask|undefined
  wait(true)
  doc.getPage(number).then(async p=>{
   if(!active||!canvas.current)return
   const size=p.getViewport({scale:1})
   const density=Math.min(2.6*zoom,Math.sqrt(10000000/(size.width*size.height)))
   const viewport=p.getViewport({scale:density})
   const c=canvas.current
   c.width=Math.ceil(viewport.width);c.height=Math.ceil(viewport.height)
   task=p.render({canvas:c,viewport})
   await task.promise
   if(active){wait(false);area.current?.scrollTo(0,0)}
  }).catch(()=>{if(active)fail(true)})
  return ()=>{active=false;task?.cancel()}
 },[doc,number,zoom])
 if(failed)return <div className="note">{t("This PDF can’t be previewed. Use Download to save a copy.","تعذّر عرض الملف. استخدم زر التحميل لحفظ نسخة.")}</div>
 return <section className="reader" aria-label={title}>
  <div className="reader-tools" dir="ltr">
   <button className="icon" type="button" aria-label={t("Previous page","الصفحة السابقة")} disabled={number<=1} onClick={()=>page(number-1)}><ChevronLeft/></button>
   <span>{number} / {doc?.numPages||"…"}</span>
   <button className="icon" type="button" aria-label={t("Next page","الصفحة التالية")} disabled={!doc||number>=doc.numPages} onClick={()=>page(number+1)}><ChevronRight/></button>
   <button className="icon" type="button" aria-label={t("Zoom out","تصغير")} disabled={zoom<=1} onClick={()=>scale(zoom-.5)}><ZoomOut/></button>
   <button className="icon" type="button" aria-label={t("Zoom in","تكبير")} disabled={zoom>=3} onClick={()=>scale(zoom+.5)}><ZoomIn/></button>
  </div>
  <div className="paper" ref={area} aria-busy={waiting}>{waiting&&<LoaderCircle className="spin"/>}<canvas ref={canvas} aria-label={title} style={{width:zoom*100+"%"}}/></div>
 </section>
}
