import {readdirSync,readFileSync,mkdirSync,writeFileSync} from "node:fs"
import {join,relative} from "node:path"
import {createHash} from "node:crypto"
const root=process.cwd(), output="qa-artifacts"
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?(e.name.startsWith(".")?[]:walk(join(dir,e.name))):[join(dir,e.name)])
const inventory=walk(join(root,"godot")).filter(p=>!p.endsWith(".uid")&&!p.endsWith(".import")).sort().map(p=>{const bytes=readFileSync(p);return {path:relative(root,p),bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")}})
const lock=JSON.parse(readFileSync("package-lock.json","utf8"))
const components=Object.entries(lock.packages??{}).filter(([p])=>p).map(([p,v])=>({path:p,name:v.name??p.split("node_modules/").at(-1),version:v.version??null,license:v.license??null,integrity:v.integrity??null}))
mkdirSync(output,{recursive:true})
writeFileSync(join(output,"production-inventory.json"),JSON.stringify({schema:1,files:inventory,components,notice:"Inventory and declared licenses only; not a legal clearance or vulnerability scan."},null,2))
console.log("Production inventory",inventory.length,"files;",components.length,"dependency entries")
