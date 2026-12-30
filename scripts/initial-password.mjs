import {randomBytes,createHmac,pbkdf2Sync} from "node:crypto"
import {appendFileSync,existsSync,readFileSync} from "node:fs"
import {Writable} from "node:stream"
import {createInterface} from "node:readline/promises"
if(!process.stdin.isTTY)throw Error("Use a private interactive terminal.")
const target=".env.local"
if(existsSync(target)&&/^(?:PASSWORD_PEPPER|PRESIDENT_INITIAL_HASH)=/m.test(readFileSync(target,"utf8")))throw Error("Preserving existing password configuration.")
const rl=createInterface({input:process.stdin,output:new Writable({write(_a,_b,d){d()}}),terminal:true})
const read=async msg=>{process.stdout.write(msg);const x=await rl.question("");console.log();return x}
try{
 const pass=await read("New president password (hidden, 12+ characters): ")
 if(pass.length<12||pass.length>128||pass!==await read("Confirm password: "))throw Error("Check length and confirmation")
 const pepper=randomBytes(32).toString("hex"),salt=randomBytes(16).toString("hex")
 const verifier=salt+"."+pbkdf2Sync(createHmac("sha256",pepper).update(pass).digest(),salt,100000,32,"sha256").toString("hex")
 appendFileSync(target,"\nPASSWORD_PEPPER="+pepper+"\nPRESIDENT_INITIAL_HASH="+verifier+"\n",{mode:0o600})
 console.log("Private settings saved in .env.local. Do not commit it.")
}finally{rl.close()}
