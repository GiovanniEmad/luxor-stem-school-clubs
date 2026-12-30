import {Client} from "pg"
import {readFileSync} from "node:fs"
const connectionString=process.env.DATABASE_URL||process.env.POSTGRES_URL
if(!connectionString)throw Error("Set DATABASE_URL first")
const client=new Client({connectionString,ssl:{rejectUnauthorized:true}})
await client.connect()
try{
 await client.query("BEGIN")
 await client.query(readFileSync("supabase/migrations/202612300001_clubs.sql","utf-8"))
 await client.query("COMMIT")
 console.log("The school database schema is ready.")
} catch(error){await client.query("ROLLBACK");throw error}finally{await client.end()}
