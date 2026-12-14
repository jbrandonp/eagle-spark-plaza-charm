import assert from "node:assert/strict"
import {readFileSync,writeFileSync,mkdirSync,readdirSync,statSync,existsSync} from "node:fs"
import {resolve,dirname,relative,extname} from "node:path"
import {createHash} from "node:crypto"
import {execFileSync} from "node:child_process"
const root=resolve(import.meta.dirname,"..")
const read=p=>readFileSync(resolve(root,p),"utf8")
const sha=p=>createHash("sha256").update(readFileSync(p)).digest("hex")
const out=resolve(root,"qa-artifacts");mkdirSync(out,{recursive:true})
const mode=process.argv[2]??"source"
if(mode==="source"){
 const paths=execFileSync("git",["ls-files","-z"],{cwd:root}).toString().split("\0").filter(Boolean)
 const inventory=paths.map(path=>{const p=resolve(root,path);assert.ok(existsSync(p),"missing tracked "+path);return {path,bytes:statSync(p).size,sha256:sha(p)}})
 const forbidden=paths.filter(p=>/(?:^|\/)\.env(?:$|\.(?!example$|sample$))|\.(?:pem|p12|pfx|key)$|(?:^|\/)id_(?:rsa|ed25519)$/.test(p))
 assert.deepEqual(forbidden,[],"potential private configuration in tracked files")
 const unresolved=[]
 const optional=new Set(["res://tools/catalog.draft.json"])
 let staticReferences=0
 for(const p of paths.filter(p=>p.startsWith("godot/")&&/\.(?:gd|tscn|tres|godot)$/.test(p))){
  for(const match of read(p).matchAll(/["'](res:\/\/[^"'\n]+\.(?:gd|tscn|tres|json|wav|png|svg|glb|gltf|ogg|cfg))["']/g)){
   const ref=match[1]
   if(ref.includes("+")||optional.has(ref))continue
   staticReferences++
   if(!existsSync(resolve(root,"godot",ref.slice(6))))unresolved.push({file:p,ref})
  }
 }
 assert.deepEqual(unresolved,[],"unresolved static Godot asset paths")
 const seen=new Set(),pending=["muse/main.tsx"],edges=[]
 while(pending.length){
  const p=pending.pop();if(seen.has(p))continue;seen.add(p)
  assert.ok(p.startsWith("muse/")||p.startsWith("src/game/")||p==="src/styles.css"||p==="src/components/abyss-game.tsx","unexpected Muse runtime module "+p)
  const code=read(p)
  if(/\.[cm]?[jt]sx?$/.test(p)){
   for(const m of code.matchAll(/(?:\bfrom\s*|\bimport\s*)["']([^"']+)["']/g)){
    const spec=m[1];if(!spec.startsWith(".")&&!spec.startsWith("@/")){assert.ok(["react","react-dom/client"].includes(spec),"unexpected external dependency "+spec);continue}
    const stem=spec.startsWith("@/")?resolve(root,"src",spec.slice(2)):resolve(root,dirname(p),spec)
    const target=[stem,stem+".ts",stem+".tsx",stem+".mts",stem+".css",resolve(stem,"index.ts")].find(x=>existsSync(x)&&statSync(x).isFile())
    assert.ok(target,"unresolved Muse dependency "+p+" -> "+spec)
    const rel=relative(root,target);edges.push([p,rel]);pending.push(rel)
   }
  }
 }
 const source={mode,commit:execFileSync("git",["rev-parse","HEAD"],{cwd:root}).toString().trim(),trackedFiles:paths.length,staticReferences,reachableCanvasModules:[...seen].sort(),edges,inventory,limitations:["Static reference scan does not prove dynamic references, asset rights, host compatibility, or human artistic acceptance."]}
 writeFileSync(resolve(out,"muse-source-audit.json"),JSON.stringify(source,null,2))
 console.log("MUSE_SOURCE_AUDIT_OK",paths.length,staticReferences,seen.size)
}else{
 const dir=resolve(root,mode==="canvas"?"dist-muse":"dist-muse-native")
 const names=readdirSync(dir).sort(),html=readFileSync(resolve(dir,"index.html"),"utf8")
 assert.ok(html.includes("<html"),"missing HTML root")
 const hashes=readFileSync(resolve(dir,"SHA256SUMS.txt"),"utf8").trim().split("\n")
 for(const line of hashes){const m=line.match(/^([a-f0-9]{64})\s+([^/]+)$/);assert.ok(m,"invalid checksum row");assert.equal(sha(resolve(dir,m[2])),m[1],m[2])}
 if(mode==="canvas"){
  assert.deepEqual(names,["SHA256SUMS.txt","index.html"])
  assert.ok(!/<script\b[^>]*\bsrc=|<link\b[^>]*\brel="(?:stylesheet|modulepreload)"/i.test(html),"external runtime file")
  assert.ok(Buffer.byteLength(html)<=2_000_000,"Canvas size budget")
 }else{
  for(const name of ["index.wasm","index.pck","index.js","GODOT-LICENSE.txt","GODOT-COPYRIGHT.txt"])assert.ok(names.includes(name),name)
  assert.equal(readFileSync(resolve(dir,"index.wasm")).subarray(0,4).toString("hex"),"0061736d")
  assert.ok(statSync(resolve(dir,"index.wasm")).size<95_000_000,"WASM GitHub size budget")
  assert.ok(statSync(resolve(dir,"index.pck")).size<25_000_000,"content pack budget")
  assert.ok(names.every(n=>n.startsWith("index.")||["SHA256SUMS.txt","GODOT-LICENSE.txt","GODOT-COPYRIGHT.txt"].includes(n)),"unexpected runtime file")
 }
 const entries=names.map(name=>({name,bytes:statSync(resolve(dir,name)).size,sha256:sha(resolve(dir,name))}))
 writeFileSync(resolve(out,"muse-"+mode+"-audit.json"),JSON.stringify({mode,entries,totalBytes:entries.reduce((a,e)=>a+e.bytes,0)},null,2))
 console.log("MUSE_PACKAGE_AUDIT_OK",mode,entries.length)
}
