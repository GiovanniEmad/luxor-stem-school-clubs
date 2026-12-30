import {readFileSync,writeFileSync,mkdirSync} from "node:fs"
import sharp from "sharp"
import {subjects} from "../app/model.ts"
const portal=new URL(process.env.CLUB_URL||"https://example.invalid")
if(portal.protocol!=="https:")throw Error("Choose an HTTPS portal")
const data=(mime,buf)=>"data:"+mime+";base64,"+buf.toString("base64")
const asset=(path,w)=>sharp("public/"+path+".webp").resize({width:w}).webp({quality:80}).toBuffer().then(b=>data("image/webp",b))
const records=await Promise.all(subjects.map(async([id,name,about,icon,src])=>[id,name,about,await asset(src,450)]))
const html=readFileSync("clients/hub.html","utf8").replace("@PORTAL@",portal.origin).replace("@CLUBS@",JSON.stringify(records)).replace("@FONT@",data("font/woff2",readFileSync("public/fonts/dm-sans.woff2"))).replace("@VIDEO@",data("video/mp4",readFileSync("public/examples/Light.mp4"))).replace("@SPACE@",await asset("space",960)).replace("@LOGO@",data("image/svg+xml",readFileSync("public/favicon.svg")))
if(Buffer.byteLength(html,"utf16le")>2000000)throw Error("Desktop page is too large")
mkdirSync("clients/windows/dist",{recursive:true})
writeFileSync("clients/windows/dist/index.html",html)
writeFileSync("clients/windows/dist/base.txt",portal.origin)
console.log(html.length,"characters",records.length,"clubs")
