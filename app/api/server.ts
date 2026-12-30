import type {services} from "../../lib/db"
import {categories,starters,coverFor,samplePosts,canManage,type Role,type User,type Club,type Post} from "../model"

const admin="luxorstemschoolclubs@presedent"
const utf=new TextEncoder()
const hex=(b:ArrayBuffer)=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,"0")).join("")
const digest=async (s:string)=>hex(await crypto.subtle.digest("SHA-256",utf.encode(s)))
const newId=()=>crypto.randomUUID()
const lifetime=7*24*60*60
class Failure extends Error {constructor(message:string,public status=400){super(message)}}
function check(ok:unknown,msg="invalid",status=400):asserts ok {if(!ok)throw new Failure(msg,status)}
function permit(ok:unknown):asserts ok {check(ok,"forbidden",403)}
async function passwordHash(password:string,pepper:string,salt:string=newId()){
  check(pepper,"config",503)
  const h=await crypto.subtle.importKey("raw",utf.encode(pepper),{name:"HMAC",hash:"SHA-256"},false,["sign"])
  const mac=await crypto.subtle.sign("HMAC",h,utf.encode(password))
  const key=await crypto.subtle.importKey("raw",mac,"PBKDF2",false,["deriveBits"])
  const result=await crypto.subtle.deriveBits({name:"PBKDF2",salt:utf.encode(salt),hash:"SHA-256",iterations:100000},key,256)
  return salt+"."+hex(result)
}
async function matches(pass:string,pepper:string,stored:string){
  const candidate=await passwordHash(pass,pepper,stored.split(".")[0])
  let diff=stored.length ^ candidate.length
  for(let i=0;i<candidate.length;i++)diff |= candidate.charCodeAt(i)^stored.charCodeAt(i)
  return diff===0
}
const fields="id,name,email,school,grade,membership"
const safe=(x:unknown,max:number,min=0)=>{
  check(typeof x==="string" && x.trim().length>=min && x.trim().length<=max)
  return x.trim()
}
function validLink(link:string){
  if(!link)return ""
  try{const url=new URL(link);if(url.protocol==="https:"&&!url.username&&!url.password)return url.href}catch{}
  throw new Failure("link")
}
function cookie(token:string,https:boolean){
  return "luxor_session="+token+"; Path=/; HttpOnly; SameSite=Lax; Max-Age="+(token?lifetime:0)+(https?"; Secure":"")
}
export async function handle(req:Request,env:ReturnType<typeof services>):Promise<Response>{
  const headers=new Headers({"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"})
  const reply=(o:unknown,status=200)=>new Response(JSON.stringify(o),{headers,status})
  try{
    const db=env.DB, url=new URL(req.url),now=Date.now()
    const sql=(q:string,...args:(string|number|null)[])=>args.length?db.prepare(q).bind(...args):db.prepare(q)
    const all=async <T>(q:string,...args:(string|number|null)[])=>(await sql(q,...args).all<T>()).results
    const resource=url.searchParams.get("resource")
    if(resource && req.method==="GET"){
      check(/^file-[a-f0-9-]{36}$/.test(resource),"missing",404)
      const post=await sql("SELECT filename FROM posts WHERE attachment=?",resource).first<{filename:string}>()
      check(post,"missing",404)
      const range=req.headers.get("range")
      check(!range||/^bytes=(?:[0-9]+-[0-9]*|-[0-9]+)$/.test(range),"invalid",416)
      const asset=await env.BUCKET.get(resource,range?{range:req.headers}:undefined)
      check(asset&&"body" in asset,"missing",404)
      const type=asset.httpMetadata?.contentType||"application/octet-stream"
      const view=type==="application/pdf"||type.startsWith("video/")
      const h=new Headers({"Content-Type":type,"Content-Disposition":(view?"inline":"attachment")+"; filename*=UTF-8''"+encodeURIComponent(post.filename),"X-Content-Type-Options":"nosniff","Accept-Ranges":"bytes","Cache-Control":"private,max-age=120","Content-Security-Policy":"default-src 'none'; frame-ancestors 'self'; media-src 'self'"})
      const part=asset.range
      if(range&&part&&"offset" in part&&part.offset!==undefined&&part.length){
        h.set("Content-Range","bytes "+part.offset+"-"+(part.offset+part.length-1)+"/"+asset.size)
        h.set("Content-Length",String(part.length))
        return new Response(asset.body,{headers:h,status:206})
      }
      h.set("Content-Length",String(asset.size))
      return new Response(asset.body,{headers:h})
    }
    const image=url.searchParams.get("image")
    if(image && req.method==="GET"){
      check(/^[0-9a-f-]{36}$/.test(image),"missing",404)
      const asset=await env.BUCKET.get(image)
      check(asset,"missing",404)
      return new Response(asset.body,{headers:{"Content-Type":"image/jpeg","X-Content-Type-Options":"nosniff","Cache-Control":"private,max-age=3600"}})
    }
    const write=req.method==="POST"
    if(write){
      const origin=req.headers.get("origin")
      check(!origin||new URL(origin).host===url.host||new URL(origin).host===req.headers.get("host"),"forbidden",403)
      check(req.headers.get("x-club-action")==="1" && req.headers.get("sec-fetch-site")!=="cross-site","forbidden",403)
      check(Number(req.headers.get("content-length")||0)<4500000,"size",413)
    }
    if(!await sql("SELECT id FROM setup WHERE id='subjects-v2'").first()){
      check(env.PRESIDENT_INITIAL_HASH && env.PASSWORD_PEPPER,"config",503)
      const init=" WHERE NOT EXISTS (SELECT 1 FROM setup WHERE id='subjects-v2')"
      await db.batch([
        sql("INSERT OR IGNORE INTO members(id,name,email,password_hash,school,grade,created) SELECT 'president','School President',?,?,'Luxor STEM','',?"+init,admin,env.PRESIDENT_INITIAL_HASH,now),
        sql("DELETE FROM posts"+init+" AND sample=1 AND id LIKE 'demo-%'"),
        sql("DELETE FROM clubs"+init+" AND sample=1 AND NOT EXISTS(SELECT 1 FROM posts WHERE posts.club=clubs.id) AND NOT EXISTS(SELECT 1 FROM roles WHERE roles.club=clubs.id) AND NOT EXISTS(SELECT 1 FROM members WHERE membership=clubs.id)"),
        ...starters.map(c=>sql("INSERT OR IGNORE INTO clubs(id,name,about,icon,sample) SELECT ?,?,?,?,0"+init,c.id,c.name,c.about,c.icon)),
        ...starters.map(c=>sql("UPDATE clubs SET sample=0,name=?,about=?,icon=? WHERE id=? AND sample=1",c.name,c.about,c.icon,c.id)),
        ...samplePosts.map(p=>sql("INSERT OR IGNORE INTO posts SELECT ?,?,?,?,?,?,?,?,?, 'president',?,1,?,?"+init+" AND EXISTS(SELECT 1 FROM clubs WHERE id=?)",p.id,p.club,p.title,p.body,p.category,p.cover,p.link,p.event_at,p.venue,p.created,p.attachment,p.filename,p.club)),
        sql("INSERT OR IGNORE INTO setup VALUES ('subjects-v2')")
      ])
    }
    let token=await digest((req.headers.get("cookie")||"").match(/(?:^|;\s*)luxor_session=([a-f0-9-]+)/)?.[1]||"")
    const current=()=>sql("SELECT "+fields+" FROM members WHERE id=(SELECT member FROM sessions WHERE token=? AND expires>?)",token,now).first<User>()
    let me=await current()
    const getRoles=(u:User|null)=>u?u.id==="president"?all<Role>("SELECT * FROM roles"):all<Role>("SELECT * FROM roles WHERE member=?",u.id):Promise.resolve([] as Role[])
    let roles=await getRoles(me)
    async function limit(key:string,max:number){
      const bucket=await digest(key+":"+Math.floor(now/900000))
      const row=await sql("INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=limits.attempts+1 RETURNING attempts",bucket,now+900000).first<{attempts:number}>()
      check(row&&row.attempts<=max,"limit",429)
    }
    const setSession=async (id:string,clear=false)=>{
      const key=newId()+"-"+newId()
      const previous=token
      token=await digest(key)
      await db.batch([
        sql("DELETE FROM sessions WHERE expires<=? OR token=? OR (member=? AND ?=1)",now,previous,id,clear?1:0),
        sql("DELETE FROM limits WHERE expires<=?",now),
        sql("INSERT INTO sessions VALUES (?,?,?)",token,id,now+lifetime*1000)
      ])
      headers.set("Set-Cookie",cookie(key,url.protocol==="https:"))
      me=await current()
    }
    if(write){
      const form=await req.formData().catch(()=>{ throw new Failure("invalid") })
      const raw=(k:string)=>String(form.get(k)??"")
      const value=(k:string,max=100,min=0)=>safe(raw(k),max,min)
      const action=value("action",32,1)
      const id=value("id"),club=value("club")
      const password=raw("password")
      const newPassword=async()=>{
        check(password.length>=8&&password.length<=128,"password")
        check(password===raw("confirm"),"mismatch")
        return passwordHash(password,env.PASSWORD_PEPPER)
      }
      if(action==="signin"||action==="signup"){
        const email=value("email",254,3).toLowerCase()
        const ip=process.env.VERCEL?(req.headers.get("x-vercel-forwarded-for")||"edge"):"local"
        await limit("auth:"+ip,60)
        await limit("email:"+email,12)
        if(action==="signup"){
          check(email!==admin&&/^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$/.test(email),"email")
          const name=value("name",80,2),school=value("school",100,2),grade=value("grade")
          check(["10","11","12"].includes(grade),"grade")
          const account=value("account",20)
          check(["reader","member"].includes(account)&&!raw("role")&&!raw("admin"),"account")
          const membership=account==="member"?club:null
          if(account==="member")check(club&&await sql("SELECT id FROM clubs WHERE id=?",club).first(),"subject")
          else check(!club,"subject")
          const hash=await newPassword(),uid=newId()
          const insert=await sql("INSERT OR IGNORE INTO members VALUES(?,?,?,?,?,?,?,?)",uid,name,email,hash,school,grade,now,membership).run()
          check(insert.meta.changes===1,"registered",409)
          await setSession(uid)
        }else{
          check(password.length>0&&password.length<=128,"login",401)
          const u=await sql("SELECT id,password_hash FROM members WHERE email=?",email).first<{id:string,password_hash:string}>()
          const ok=await matches(password,env.PASSWORD_PEPPER,u?.password_hash||env.PRESIDENT_INITIAL_HASH)
          check(u&&ok,"login",401)
          await setSession(u.id)
        }
      }else if(action==="logout"){
        await sql("DELETE FROM sessions WHERE token=?",token).run()
        headers.set("Set-Cookie",cookie("",true))
        me=null
      }else{
        check(me,"signin",401)
        const president=me.id==="president"
        const allowed=(clubId:string)=>canManage({me,roles},clubId)
        if(action==="password"){
          await limit("password:"+me.id,10)
          const u=await sql("SELECT password_hash FROM members WHERE id=?",me.id).first<{password_hash:string}>()
          check(u&&raw("old").length<=128&&await matches(raw("old"),env.PASSWORD_PEPPER,u.password_hash),"login")
          const hash=await newPassword()
          check(password!==raw("old"),"different")
          const change=await sql("UPDATE members SET password_hash=? WHERE id=? AND password_hash=?",hash,me.id,u.password_hash).run()
          check(change.meta.changes===1,"login")
          await setSession(me.id,true)
        }else if(action==="save"){
          check(await sql("SELECT id FROM posts WHERE id=?",id).first(),"missing",404)
          await sql(raw("saved")==="yes"?"INSERT OR IGNORE INTO bookmarks VALUES(?,?)":"DELETE FROM bookmarks WHERE member=? AND post=?",me.id,id).run()
        }else if(action==="assign"||action==="remove"){
          permit(president)
          const role=value("role")
          check(id!=="president" && ["vp","head","vice"].includes(role))
          check(await sql("SELECT id FROM members WHERE id=?",id).first(),"missing")
          const target=role==="vp"?null:club
          if(role!=="vp")check(await sql("SELECT id FROM clubs WHERE id=?",club).first(),"missing")
          if(action==="assign"){
            const res=await sql("INSERT OR IGNORE INTO roles VALUES(?,?,?)",id,role,target).run()
            check(res.meta.changes===1,"occupied",409)
          }else await sql("DELETE FROM roles WHERE member=? AND role=? AND club IS ?",id,role,target).run()
        }else if(action==="club"){
          permit(president)
          const name=value("name",70,2),about=value("about",400,4),icon=Number(value("icon"))
          check(Number.isInteger(icon)&&icon>=0&&icon<18)
          const result=id?await sql("UPDATE OR IGNORE clubs SET name=?,about=?,icon=?,sample=0 WHERE id=?",name,about,icon,id).run():await sql("INSERT OR IGNORE INTO clubs(id,name,about,icon,sample) VALUES(?,?,?,?,0)",newId(),name,about,icon).run()
          check(result.meta.changes===1,"duplicate")
        }else if(action==="removeSamples"){
          permit(president)
          await db.batch([sql("DELETE FROM posts WHERE sample=1"),sql("DELETE FROM clubs WHERE sample=1 AND NOT EXISTS(SELECT 1 FROM posts WHERE posts.club=clubs.id) AND NOT EXISTS(SELECT 1 FROM roles WHERE roles.club=clubs.id)")])
        }else if(action==="deleteClub"){
          permit(president)
          const imgs=await all<{cover:string,attachment:string}>("SELECT cover,attachment FROM posts WHERE club=?",id)
          await sql("DELETE FROM clubs WHERE id=?",id).run()
          for(const img of imgs){if(img.cover.startsWith("/api?image="))await env.BUCKET.delete(img.cover.split("=")[1]);if(img.attachment.startsWith("file-"))await env.BUCKET.delete(img.attachment)}
        }else if(action==="post"||action==="deletePost"){
          const prev=id?await sql("SELECT * FROM posts WHERE id=?",id).first<Post>():null
          if(id)check(prev,"missing",404)
          if(prev)permit(allowed(prev.club))
          const cleanup=async()=>{if(prev?.cover.startsWith("/api?image="))await env.BUCKET.delete(prev.cover.split("=")[1])}
          if(action==="deletePost"){
            check(prev)
            await sql("DELETE FROM posts WHERE id=?",id).run()
            await cleanup()
            if(prev.attachment.startsWith("file-"))await env.BUCKET.delete(prev.attachment)
          }else{
            permit(allowed(club))
            const c=await sql("SELECT * FROM clubs WHERE id=?",club).first<Club>()
            check(c,"missing")
            const title=value("title",140,3),body=value("body",8000,3),category=value("category")
            check(categories.some(k=>k===category))
            const link=validLink(value("link",2048))
            const event=value("event_at"),venue=value("venue",120)
            if(category==="Event"||category==="Workshop")check(event&&venue,"date")
            if(event)check(/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(event)&&!isNaN(Date.parse(event)),"date")
            let cover=prev?.cover||coverFor(c)
            let attachment=prev?.attachment||"",filename=prev?.filename||""
            if(raw("clearAttachment")==="yes")attachment=filename=""
            const document=form.get("resource")
            let attachmentKey="",mime=""
            if(document&&typeof document!=="string"&&document.size){
              check(document.size<=4000000,"attachment")
              const ext=document.name.split(".").at(-1)?.toLowerCase()
              const bytes=new Uint8Array(await document.slice(0,16).arrayBuffer())
              const sig=String.fromCharCode(...bytes)
              if(ext==="pdf"&&sig.startsWith("%PDF-"))mime="application/pdf"
              if(ext==="mp4"&&sig.slice(4,8)==="ftyp")mime="video/mp4"
              if(ext==="webm"&&bytes[0]===26&&bytes[1]===69&&bytes[2]===223&&bytes[3]===163)mime="video/webm"
              if(ext&&["docx","pptx","xlsx"].includes(ext)&&sig.startsWith("PK"))mime="application/octet-stream"
              check(mime&&document.name.length<=160&&!/[\u0000-\u001f\u202e]/.test(document.name),"attachment")
              filename=document.name
              attachment=attachmentKey="file-"+newId()
            }
            const file=form.get("image")
            let key=""
            if(file && typeof file!=="string" && file.size){
              check(file.type==="image/jpeg" && file.size<=3500000,"size")
              const bytes=new Uint8Array(await file.arrayBuffer())
              check(bytes[0]===255&&bytes[1]===216&&bytes[2]===255,"size")
              key=newId()
              await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:"image/jpeg"}})
              cover="/api?image="+key
            }
            try {
              if(attachmentKey&&document&&typeof document!=="string")await env.BUCKET.put(attachmentKey,await document.arrayBuffer(),{httpMetadata:{contentType:mime}})
              const values=[club,title,body,category,cover,link,event,venue]
              if(prev)await sql("UPDATE posts SET club=?,title=?,body=?,category=?,cover=?,link=?,event_at=?,venue=?,sample=0,attachment=?,filename=? WHERE id=?",...values,attachment,filename,id).run()
              else await sql("INSERT INTO posts VALUES(?,?,?,?,?,?,?,?,?,?,?,0,?,?)",newId(),...values,me.id,now,attachment,filename).run()
            }catch(e){if(key)await env.BUCKET.delete(key);if(attachmentKey)await env.BUCKET.delete(attachmentKey);throw e}
            if(key)await cleanup()
            if(prev?.attachment.startsWith("file-")&&prev.attachment!==attachment)await env.BUCKET.delete(prev.attachment)
          }
        }else throw new Failure("invalid")
      }
      roles=await getRoles(me)
    }
    const [clubs,posts,members,saved]=await Promise.all([
      all<Club>("SELECT * FROM clubs ORDER BY rowid"),
      all<Post>("SELECT id,club,title,body,category,cover,link,event_at,venue,created,sample,attachment,filename FROM posts ORDER BY sample ASC,created DESC"),
      me?.id==="president"?all<User>("SELECT "+fields+" FROM members WHERE id<>'president' ORDER BY name"):[],
      me?all<{post:string}>("SELECT post FROM bookmarks WHERE member=?",me.id):[]
    ])
    const rank=(c:Club)=>{const n=starters.findIndex(s=>s.id===c.id);return n<0?99:n}
    clubs.sort((a,b)=>rank(a)-rank(b))
    return reply({me,roles,members,clubs,posts,saved:saved.map(r=>r.post)})
  }catch(err){
    if(err instanceof Failure)return reply({error:err.message},err.status)
    const code=err instanceof Error&&"code" in err?String(err.code):""
    console.error("Club operation failed",/^[A-Z0-9_]{4,55}$/.test(code)?code:"unknown",process.env.NODE_ENV==="test"?(err as Error).message:"")
    return reply({error:"server"},500)
  }
}
