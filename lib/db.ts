import {Pool} from "pg"
import {rootCertificates} from "node:tls"
import {supabaseCA} from "./supabase-ca"
type Param=string|number|null
type Query=(query:string,args?:unknown[])=>Promise<{rows:any[],rowCount?:number|null,affectedRows?:number}>
export type Client={query:Query,release?:()=>void}
export type Database=Client&{connect?:()=>Promise<Client>}

// Only server-authored statements reach this adapter. All user input remains bound.
function sql(source:string){
 let i=0
 let q=source.replace(/\?/g,()=>"$"+(++i))
  .replace("club IS $","club IS NOT DISTINCT FROM $")
  .replace("UPDATE OR IGNORE","UPDATE")
  .replace(/\b(FROM|INTO|UPDATE) (members|sessions|limits|roles|clubs|posts|bookmarks|setup)\b/gi,"$1 school.$2")
 if(q.startsWith("INSERT OR IGNORE"))q=q.replace("INSERT OR IGNORE","INSERT")+" ON CONFLICT DO NOTHING"
 return q
}
function rows<T>(data:any[]):T[]{
 return data.map(row=>{for(const key of ["expires","created"])if(key in row)row[key]=Number(row[key]);return row})
}
class QueryStatement{
 constructor(private db:Client,private query:string,private args:Param[]=[]){}
 bind(...values:Param[]){return new QueryStatement(this.db,this.query,values)}
 async execute(db=this.db){return db.query(sql(this.query),this.args)}
 async all<T>(){return {results:rows<T>((await this.execute()).rows)}}
 async first<T>(){return (await this.all<T>()).results[0]||null}
 async run(){
   try{const response=await this.execute();return {meta:{changes:response.rowCount??response.affectedRows??0}}}
   catch(e){if((e as {code:string}).code==="23505"&&this.query.startsWith("UPDATE OR IGNORE"))return {meta:{changes:0}};throw e}
 }
}
export function services(pool:Database,pepper:string,initial:string){
 const DB={prepare:(s:string)=>new QueryStatement(pool,s),
 async batch(queries:QueryStatement[]){
   const c=pool.connect?await pool.connect():pool
   try{
    await c.query("BEGIN")
    for(const q of queries)await q.execute(c)
    await c.query("COMMIT")
   }catch(e){await c.query("ROLLBACK");throw e}finally{c.release?.()}
 }}
 const BUCKET={
 async put(id:string,data:Uint8Array|ArrayBuffer,options:{httpMetadata:{contentType:string}}){
   await pool.query("insert into school.media(id,content,mime) values($1,$2,$3)",[id,Buffer.from(new Uint8Array(data)),options.httpMetadata.contentType])
 },
 async delete(id:string){await pool.query("delete from school.media where id=$1",[id])},
 async get(id:string,options?:{range:Headers}){
   const {rows:[file]}=await pool.query("select content,mime from school.media where id=$1",[id])
   if(!file)return null
   const data=new Uint8Array(file.content)
   const size=data.byteLength
   const match=options?.range.get("range")?.match(/^bytes=(\d*)-(\d*)$/)
   let offset=0,end=size
   if(match){
     offset=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))
     if(match[1]&&match[2])end=Math.min(size,Number(match[2])+1)
     if(offset>=end)return null
   }
   return {body:data.slice(offset,end),size,range:{offset,length:end-offset},httpMetadata:{contentType:file.mime}}
 }}
 return {DB,BUCKET,PASSWORD_PEPPER:pepper,PRESIDENT_INITIAL_HASH:initial}
}
// pg parses sslmode after the provided options and can drop a custom CA.
export function connectionOptions(connectionString:string){
 const url=new URL(connectionString)
 const supabase=url.hostname.endsWith(".pooler.supabase.com")||/^db\.[a-z0-9]+\.supabase\.co$/.test(url.hostname)
 if(supabase){
   for(const key of ["ssl","sslmode","sslrootcert","sslkey","sslcert","uselibpqcompat"]) url.searchParams.delete(key)
   return {connectionString:url.toString(),ssl:{rejectUnauthorized:true,ca:[...rootCertificates,supabaseCA]}}
 }
 return {connectionString,ssl:{rejectUnauthorized:true}}
}
let pool:Pool|undefined
export function runtimeServices(){
 const connectionString=process.env.DATABASE_URL||process.env.POSTGRES_URL
 if(!connectionString||!process.env.PASSWORD_PEPPER||!process.env.PRESIDENT_INITIAL_HASH)throw Error("Missing server configuration")
 pool??=new Pool({...connectionOptions(connectionString),max:3,idleTimeoutMillis:12000,connectionTimeoutMillis:8000})
 return services(pool,process.env.PASSWORD_PEPPER,process.env.PRESIDENT_INITIAL_HASH)
}
