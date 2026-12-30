import {PGlite} from "@electric-sql/pglite"
import {readFileSync} from "node:fs"
import {createHmac,pbkdf2Sync,randomUUID} from "node:crypto"
import {handle} from "../app/api/server.ts"
import {services,connectionOptions} from "../lib/db.ts"
import assert from "node:assert/strict"
const cfg=connectionOptions("postgres://user:fake@aws-0-eu-west-1.pooler.supabase.com:6543/postgres?sslmode=require&supa=base")
assert.equal(new URL(cfg.connectionString).searchParams.has("sslmode"),false)
assert.equal(new URL(cfg.connectionString).searchParams.get("supa"),"base")
assert.equal(cfg.ssl.rejectUnauthorized,true)
assert.ok(cfg.ssl.ca.at(-1).includes("BEGIN CERTIFICATE"))
assert.equal(connectionOptions("postgres://localhost:5432/test").ssl.ca,undefined)
const db=new PGlite()
await db.exec(readFileSync("supabase/migrations/202612300001_clubs.sql","utf8"))
const password=randomUUID(),pepper=randomUUID(),salt=randomUUID()
const env=services({query:(...args)=>db.query(...args)},pepper,salt+"."+pbkdf2Sync(createHmac("sha256",pepper).update(password).digest(),salt,100000,32,"sha256").toString("hex"))
try{
function visitor(){
  let cookie=""
  return async (action="",values={},status=200)=>{
    const form=new FormData()
    form.set("action",action)
    for(const [key,value] of Object.entries(values))form.set(key,value)
    const r=await handle(new Request("https://example.org/api",{method:action?"POST":"GET",headers:{cookie,origin:"https://example.org","x-club-action":"1"},body:action?form:null}),env)
    if(r.headers.get("set-cookie"))cookie=r.headers.get("set-cookie").split(";")[0]
    const data=await r.json()
    assert.equal(r.status,status,action+" "+(data.error||"success"))
    assert.ok(!JSON.stringify(data).includes(env.PRESIDENT_INITIAL_HASH))
    return data
  }
}
const admin=visitor(),student=visitor(),another=visitor(),outsider=visitor()
const email="luxorstemschoolclubs@presedent"
assert.equal((await admin()).posts.length,6)
await admin("signin",{email,password:"bad"},401)
assert.equal((await admin("signin",{email,password})).me.id,"president")
const profile={account:"reader",email:"test@example.org",password,confirm:password,grade:"10",name:"Test Student",school:"Luxor STEM"}
await student("signup",{...profile,confirm:"bad"},400)
await student("signup",{...profile,account:"head"},400)
await student("signup",{...profile,role:"vp"},400)
await student("signup",{...profile,account:"member"},400)
await student("signup",{...profile,account:"member",club:"unknown"},400)
const id=(await student("signup",{...profile,account:"member",club:"math"})).me.id
assert.equal((await student()).me.membership,"math")
assert.equal((await student()).clubs.length,12)
await another("signup",profile,409)
const id2=(await another("signup",{...profile,email:"two@example.org"})).me.id
assert.equal((await another()).me.membership,null)
assert.equal((await student()).members.length,0)
const post={club:"mechanics",title:"Activity",body:"A student event",category:"Announcement"}
await outsider("post",post,401)
await student("post",post,403)
await student("assign",{id,role:"vp"},403)
await admin("assign",{id,role:"head",club:"mechanics"})
await admin("assign",{id:id2,role:"head",club:"mechanics"},409)
await admin("assign",{id:id2,role:"vice",club:"mechanics"})
await student("post",{...post,club:"chemistry"},403)
const img=new Blob([Uint8Array.from([255,216,255,10])],{type:"image/jpeg"})
const pid=(await student("post",{...post,image:img})).posts[0].id
const pdf=new File(["%PDF-1.7 test"],"Notes.pdf",{type:"application/pdf"})
const modified=await student("post",{...post,id:pid,resource:pdf})
const attachment=modified.posts.find(p=>p.id===pid).attachment
assert.ok(attachment.startsWith("file-"))
const stream=await handle(new Request("https://example.org/api?resource="+attachment,{headers:{range:"bytes=0-3"}}),env)
assert.equal(stream.status,206);assert.equal(await stream.text(),"%PDF")
assert.equal((await another()).posts.find(p=>p.id===pid).filename,"Notes.pdf")
await student("post",{...post,id:pid,resource:new File(["HTML"],"Bad.pdf")},400)
await student("post",{...post,id:pid,clearAttachment:"yes"})
await another("post",{...post,id:pid,title:"Updated"})
await student("save",{id:pid,saved:"yes"})
assert.ok((await student()).saved.includes(pid))
await admin("remove",{id,role:"head",club:"mechanics"})
await student("deletePost",{id:pid},403)
await admin("assign",{id,role:"vp"})
await student("post",{...post,club:"chemistry"})
await student("assign",{id:id2,role:"vp"},403)
await student("deletePost",{id:pid})
assert.equal((await student()).saved.length,0)
await admin("removeSamples")
assert.equal((await admin()).posts.length,1)
assert.equal((await admin()).clubs.length,12)
const newClub=(await admin("club",{name:"Chess",about:"Play chess",icon:"4"})).clubs.at(-1)
await admin("club",{...newClub,name:"Chess Club"})
await admin("deleteClub",{id:newClub.id})
const otherSession=visitor()
await otherSession("signin",{email,password})
const replacement=randomUUID()
await admin("password",{old:password,password:replacement,confirm:replacement})
assert.equal((await otherSession()).me,null)
await admin("logout")
await admin("signin",{email,password},401)
await admin("signin",{email,password:replacement})
console.log("PASS registration, roles and revocation, publication, storage, saves, cleanup, password rotation and sessions")
}finally{await db.close()}
