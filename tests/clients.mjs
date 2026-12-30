import {JSDOM} from "jsdom"
import {strict as assert} from "node:assert"
import {readFileSync} from "node:fs"
const doc=readFileSync("clients/windows/dist/index.html","utf-8")
const {window:w}=new JSDOM(doc,{runScripts:"dangerously",url:"https://offline.luxorstem.invalid/"})
const $=id=>w.document.getElementById(id)
assert.equal($("tiles").children.length,12)
let destination=""
w.openClub=s=>destination=s
$("search").value="science"
$("search").dispatchEvent(new w.Event("input"))
assert.equal($("tiles").children.length,1)
$("tiles").querySelector("button").click()
assert.equal(destination,"clubs/coding")
$("lang").click()
assert.equal(w.document.documentElement.dir,"rtl")
$("lessons").click()
assert.ok(!$("resources").hidden)
$("answer").value="19";$("check").click()
assert.match($("result").textContent,/صح/)
assert.ok(w.document.querySelector("video").src.startsWith("data:video/mp4;base64,"))
w.close()
console.log("PASS native client content, filters, routes, switch to Arabic, quiz and embedded video")
