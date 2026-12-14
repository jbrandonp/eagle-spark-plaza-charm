import assert from "node:assert/strict"
import {readFileSync,writeFileSync,mkdirSync,cpSync,readdirSync,rmSync,statSync} from "node:fs"
import {resolve,join} from "node:path"
import {createHash} from "node:crypto"
import {execFileSync} from "node:child_process"
const [canvasDir="dist-muse",nativeDir="dist-muse-native",dest="dist-muse-space"]=process.argv.slice(2)
const hash=b=>createHash("sha256").update(b).digest("hex")
const read=(dir,p)=>readFileSync(join(dir,p))
const verify=dir=>{for(const line of read(dir,"SHA256SUMS.txt").toString().trim().split("\n")){const m=line.match(/^([a-f0-9]{64})\s+([^/]+)$/);assert.ok(m,line);assert.equal(hash(read(dir,m[2])),m[1],m[2])}}
verify(canvasDir);verify(nativeDir)
rmSync(dest,{recursive:true,force:true});mkdirSync(join(dest,"assets/full"),{recursive:true})
const put=(path,data)=>writeFileSync(join(dest,path),data)
for(const name of ["index.html","launcher.css","launcher.js"])cpSync(join("muse/space",name),join(dest,name==="index.html"?name:"assets/"+name))
const canvas=read(canvasDir,"index.html").toString()
const js=[...canvas.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)]
const css=[...canvas.matchAll(/<style>([\s\S]*?)<\/style>/g)]
assert.equal(js.length,1);assert.ok(css.length>=1)
assert.ok(!/^\s*(?:import|export)\s/m.test(js[0][1]),"Canvas must be a bundled classic script")
put("assets/canvas-game.js",js[0][1]);put("assets/canvas-game.css",css.map(m=>m[1]).join("\n"))
const shell=read(nativeDir,"index.html").toString()
const config=JSON.parse(shell.match(/const GODOT_CONFIG = (\{[^\n]+\});/)[1])
assert.equal(config.executable,"index");assert.ok(shell.includes("GODOT_THREADS_ENABLED = false"))
const wasm=read(nativeDir,"index.wasm"),pck=read(nativeDir,"index.pck"),parts=[]
assert.equal(wasm.subarray(0,4).toString("hex"),"0061736d")
const chunkSize=5_000_000
for(let offset=0,index=0;offset<wasm.length;offset+=chunkSize,index++){
 const bytes=wasm.subarray(offset,offset+chunkSize),path="assets/full/wasm-"+String(index).padStart(2,"0")+".bin"
 put(path,bytes);parts.push({path,bytes:bytes.length,sha256:hash(bytes)})
}
assert.ok(Buffer.concat(parts.map(p=>read(dest,p.path))).equals(wasm),"chunk roundtrip")
for(const name of ["index.js","index.pck","index.png","index.audio.position.worklet.js","index.audio.worklet.js","GODOT-LICENSE.txt","GODOT-COPYRIGHT.txt"])cpSync(join(nativeDir,name),join(dest,"assets/full",name))
const source=process.env.GITHUB_SHA??execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim()
assert.match(source,/^[a-f0-9]{40}$/,"Exact package revision")
const manifest={schema:1,source,wasm:{bytes:wasm.length,sha256:hash(wasm),parts},pck:{bytes:pck.length,sha256:hash(pck)},godot:config}
put("assets/manifest.js","window.SOTA_MANIFEST = "+JSON.stringify(manifest)+";\n")
const paths=(dir,prefix="")=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?paths(join(dir,e.name),prefix+e.name+"/"):[prefix+e.name]).sort()
const all=paths(dest);for(const path of all)assert.ok(statSync(join(dest,path)).size<=6_000_000,"Host file budget exceeded: "+path)
put("SHA256SUMS.txt",all.map(p=>hash(read(dest,p))+"  "+p).join("\n")+"\n")
console.log("MUSE_SPACE_PACKAGE_OK",all.length,"files",parts.length,"WASM chunks",wasm.length,"bytes")
