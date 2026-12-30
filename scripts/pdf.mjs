import {mkdirSync,copyFileSync,cpSync} from "node:fs"
const root="node_modules/pdfjs-dist/",target="public/pdfjs/"
mkdirSync(target,{recursive:true})
for(const f of ["pdf.min.mjs","pdf.worker.min.mjs"])copyFileSync(root+"legacy/build/"+f,target+f)
for(const folder of ["cmaps","standard_fonts","wasm","iccs","LICENSE"])cpSync(root+folder,target+folder,{recursive:true})
