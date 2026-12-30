import {readFileSync,writeFileSync,mkdirSync} from "node:fs"
import sharp from "sharp"
import {subjects} from "../app/model.ts"
const portal=new URL(process.env.CLUB_URL||"https://luxor-stem-school-clubs.vercel.app")
if(portal.protocol!=="https:"||portal.username||portal.password||portal.pathname!=="/")throw Error("Choose an HTTPS portal")
const data=(mime,buf)=>"data:"+mime+";base64,"+buf.toString("base64")
const asset=(path,w)=>sharp("public/"+path+".webp").resize({width:w}).webp({quality:80}).toBuffer().then(b=>data("image/webp",b))
const records=await Promise.all(subjects.map(async([id,name,about,icon,src])=>[id,name,about,await asset(src,450)]))
const html=readFileSync("clients/hub.html","utf8").replace("@PORTAL@",portal.origin).replace("@CLUBS@",JSON.stringify(records)).replace("@FONT@",data("font/woff2",readFileSync("public/fonts/dm-sans.woff2"))).replace("@VIDEO@",data("video/mp4",readFileSync("public/examples/Light.mp4"))).replace("@SPACE@",await asset("space",960)).replace("@LOGO@",data("image/svg+xml",readFileSync("public/favicon.svg")))
if(Buffer.byteLength(html,"utf16le")>2000000)throw Error("Desktop page is too large")
mkdirSync("clients/windows/dist",{recursive:true})
writeFileSync("clients/windows/dist/index.html",html)
writeFileSync("clients/windows/dist/base.txt",portal.origin)
console.log(html.length,"characters",records.length,"clubs")

const planet=await sharp("public/favicon.svg",{density:900}).resize(384,384).png().toBuffer()
const tile=Buffer.from(`<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="space" cx="48%" cy="20%" r="89%"><stop stop-color="#3c286e"/><stop offset="1" stop-color="#080b24"/></radialGradient></defs><rect x="4" y="4" width="504" height="504" rx="120" fill="url(#space)" stroke="#6551b3" stroke-width="6"/></svg>`)
await sharp(tile).composite([{input:planet}]).png().toFile("clients/windows/dist-icon.png")
