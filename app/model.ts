export const categories = ["Announcement","Event","Workshop","Project","Achievement"] as const
export type Category = typeof categories[number]
export type Club = {id:string,name:string,about:string,icon:number,sample:number}
export type Post = {id:string,club:string,title:string,body:string,category:Category,cover:string,link:string,event_at:string,venue:string,attachment:string,filename:string,created:number,sample:number}
export type Role = {member:string,role:"head"|"vice"|"vp",club:string|null}
export type User = {id:string,name:string,email:string,school:string,grade:string,membership:string|null}
export type Data = {me:User|null,roles:Role[],members:User[],clubs:Club[],posts:Post[],saved:string[]}
export const subjects:[string,string,string,number,string][]=[
 ["geology","Geology Club","Read the history of Earth in rocks, minerals and local landscapes.",12,"subject0"],
 ["biology","Biology Club","Explore the living world, from cells and leaf structures to ecosystems.",11,"subject1"],
 ["math","Math Club","Solve puzzles, compare proofs and find unexpected patterns in numbers.",13,"subject2"],
 ["mechanics","Mechanics Clubs","Study forces and motion by building models and investigating machines.",14,"subject3"],
 ["physics","Physics Club","Explore light, energy and motion through experiments and models.",6,"subject4"],
 ["chemistry","Chemistry Club","Connect classroom concepts to experiments and everyday materials.",2,"club2"],
 ["arabic","Arabic Club","Explore Arabic poetry, storytelling and the art of expression.",8,"subject6"],
 ["english","English Club","Share your writing and practise speaking through discussions and debate.",7,"subject7"],
 ["french","French Club","Build everyday French through conversation, short stories and culture.",15,"subject8"],
 ["german","German Club","Learn vocabulary and practise speaking German with other students.",16,"subject9"],
 ["coding","Computer Science Club","Build apps and tackle programming challenges with fellow students.",3,"club3"],
 ["capstone","Capstone Club","Turn a research question into a prototype, a test plan and a presentation.",17,"subject5"]
]
export const starters:Club[]=subjects.map(([id,name,about,icon])=>({id,name,about,icon,sample:0}))
export function coverFor(c:Club){
 const name=subjects.find(s=>s[0]===c.id)?.[4]||subjects.find(s=>s[3]===c.icon)?.[4]
 return name?"/"+name+".webp":"/space.webp"
}
export const isVideo=(p:Post)=>/\.(mp4|webm)$/i.test(p.filename)
export const isPDF=(p:Post)=>/\.pdf$/i.test(p.filename)
export const resourceUrl=(p:Post)=>p.attachment.startsWith("/examples/")?p.attachment:"/api?resource="+encodeURIComponent(p.attachment)
const examples=[
 ["physics","Project","How a prism separates light","Follow the path of a ray of white light through a prism. Compare the angles of the different colors. Which end of the spectrum bends more?"],
 ["geology","Workshop","A closer look at crystals","Compare crystal shapes in photographs of mineral samples and make a field sketch. Bring a notebook and a pencil.","2027-01-18T16:00","Science lab"],
 ["mechanics","Announcement","The gears behind a machine","Find a pair of meshing gears. Compare the number of teeth on each gear and predict which one turns faster. What changes if the driving gear is smaller?"],
 ["math","Project","Why do odd numbers make squares?","Arrange dots in a square, then add an L-shaped border to make the next square. Count how many dots you add each time. Download the worksheet and try to explain your pattern."],
 ["coding","Event","Campus map design session","Sketch an interactive campus map that helps a new student find their first lab. Bring an idea and compare routes.","2027-01-22T16:00","Computer lab"],
 ["capstone","Workshop","Test one variable at a time","Choose a measurable feature of your prototype. Define what changes, what stays constant and how you will record each trial.","2027-01-25T15:30","School library"],
]
export const samplePosts:Post[]=examples.map(([club,category,title,body,event_at="",venue=""],i)=>{
 const filename=club==="math"?"Squares.pdf":club==="physics"?"Light.mp4":""
 return {id:"example-"+club,club,category:category as Category,title,body,cover:coverFor(starters.find(c=>c.id===club)!),link:"",event_at,venue,filename,attachment:filename?"/examples/"+filename:"",created:Date.UTC(2026,11,29-i,10),sample:1}
})
export const empty:Data={me:null,roles:[],members:[],clubs:[],posts:[],saved:[]}
export function canManage(d:Pick<Data,"me"|"roles">,club?:string){
  if(!d.me) return false
  return d.me.id==="president" || d.roles.some(r=>r.member===d.me!.id && (r.role==="vp" || (club!==undefined && r.club===club)))
}
