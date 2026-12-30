import {JSDOM} from "jsdom"
import {strict as assert} from "node:assert"
import {readFileSync} from "node:fs"
import {starters,samplePosts,empty} from "../app/model.ts"
const dom=new JSDOM("<!doctype html><body></body>",{url:"https://example.org/"})
const {window:w}=dom
w.scrollTo=()=>{}
w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
w.HTMLDialogElement.prototype.close=function(){this.open=false}
for(const k of ["window","document","Element","HTMLElement","HTMLDialogElement","HTMLInputElement","Node","FormData","File","Blob","location","history","localStorage","Event","navigator","MutationObserver"])Object.defineProperty(globalThis,k,{value:w[k],configurable:true})
globalThis.addEventListener=w.addEventListener.bind(w)
globalThis.removeEventListener=w.removeEventListener.bind(w)
globalThis.fetch=async()=>({ok:true,json:async()=>({...empty,clubs:starters,posts:samplePosts})})
const React=await import("react")
const {render,fireEvent,waitFor,cleanup,within}=await import("@testing-library/react")
const {default:Home}=await import("../app/page.tsx")
const ui=render(React.createElement(Home))
try{
 await waitFor(()=>assert.equal(ui.queryAllByRole("article").length,6))
 const builds=Array.from(document.querySelectorAll("a.platform"))
 assert.equal(builds.length,2)
 assert.match(builds[0].href,/downloads\/v2.0.0\/LuxorSTEMClubs-Android\.apk$/)
 assert.match(builds[1].href,/downloads\/v2.0.0\/LuxorSTEMClubs-Windows\.exe$/)
 const button=(name)=>ui.getByRole("button",{name,exact:true})
 fireEvent.click(button("Sign up"))
 const signup=within(ui.getByRole("dialog"))
 assert.deepEqual(signup.getAllByRole("radio").map(n=>n.value),["reader","member"])
 assert.equal(signup.queryByText(/vice|president|head/i),null)
 const form=document.querySelector("form")
 assert.equal(form.elements.club,undefined)
 fireEvent.click(signup.getByRole("radio",{name:"Member"}))
 const selector=form.elements.club
 assert.equal(selector.options.length,13)
 assert.equal(selector.checkValidity(),false)
 fireEvent.change(selector,{target:{value:"biology"}})
 assert.equal(new FormData(form).get("club"),"biology")
 fireEvent.click(signup.getByRole("radio",{name:"Reader"}))
 assert.equal(new FormData(form).get("club"),null)
 fireEvent.click(button("Close"))
 fireEvent.change(ui.getByRole("searchbox"),{target:{value:"crystals"}})
 assert.equal(ui.getAllByRole("article").length,1)
 async function visit(hash,title){w.location.hash=hash;await ui.findByRole("heading",{name:title})}
 await visit("clubs","Explore Clubs")
 assert.equal(document.querySelectorAll(".directory").length,12)
 await visit("resources","Files & Videos")
 fireEvent.click(button("Files"))
 assert.equal(ui.getAllByRole("article").length,1)
 fireEvent.click(button(samplePosts.find(p=>p.filename.endsWith(".pdf")).title))
 assert.ok(ui.getByRole("link",{name:"Read"}).href.endsWith(".pdf"))
 fireEvent.click(button("Close"))
 fireEvent.click(button("Videos"))
 fireEvent.click(button(samplePosts.find(p=>p.filename.endsWith(".mp4")).title))
 assert.ok(document.querySelector("video").controls)
 fireEvent.click(button("Close"))
 await visit("events","Events")
 assert.ok(ui.queryAllByRole("article").length<=3)
 await visit("saved","Saved Posts")
 assert.ok(ui.getByText("Keep your favorite posts here"))
 fireEvent.click(within(document.querySelector(".account")).getByRole("button",{name:"العربية"}))
 assert.equal(w.document.documentElement.dir,"rtl")
 console.log("PASS UI account choices, member-only required subject, all clubs, search, files, video, events, saved and RTL")
}finally{cleanup();w.close()}
