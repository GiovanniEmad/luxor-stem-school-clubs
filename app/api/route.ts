import {runtimeServices} from "../../lib/db"
import {handle} from "./server"
export const dynamic="force-dynamic"
export const runtime="nodejs"
async function route(req:Request){
 try{return await handle(req,runtimeServices())}
 catch{return Response.json({error:"config"},{status:503})}
}
export {route as GET,route as POST}
