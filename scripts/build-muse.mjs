import {readFileSync,writeFileSync,readdirSync,rmSync} from "node:fs"
import {resolve,dirname} from "node:path"
import {spawnSync} from "node:child_process"
import {createHash} from "node:crypto"
const run=spawnSync(process.execPath,["node_modules/vite/bin/vite.js","build","--config","muse/vite.config.mts"],{stdio:"inherit"})
if(run.status!==0)process.exit(run.status??1)
const path=resolve("dist-muse/index.html"),dir=dirname(path)
let html=readFileSync(path,"utf8")
const asset=p=>readFileSync(resolve(dir,p),"utf8")
let scripts=0,styles=0
html=html.replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>\s*<\/script>/g,(_,p)=>{scripts++;return '<script type="module">'+asset(p).replace(/<\/script/gi,"<\\/script")+'</script>'})
html=html.replace(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/g,(_,p)=>{styles++;return '<style>'+asset(p).replace(/<\/style/gi,"<\\/style")+'</style>'})
if(scripts!==1||styles<1||/<script\b[^>]*\bsrc=|<link\b[^>]*\brel="(?:stylesheet|modulepreload)"/i.test(html))throw new Error("Expected one self-contained script and inline CSS")
if(Buffer.byteLength(html)>2000000)throw new Error("Muse single file exceeds proposed 2 MB budget")
writeFileSync(path,html)
for(const name of readdirSync(dir))if(name!=="index.html")rmSync(resolve(dir,name),{recursive:true,force:true})
const sha=createHash("sha256").update(html).digest("hex")
writeFileSync(resolve(dir,"SHA256SUMS.txt"),sha+"  index.html\n")
console.log("MUSE_HTML",Buffer.byteLength(html),"bytes",sha)
