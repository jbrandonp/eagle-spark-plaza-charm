import {readFileSync,writeFileSync,mkdirSync} from "node:fs"
import assert from "node:assert/strict"
const root=JSON.parse(readFileSync("package-lock.json","utf8"))
const runtime=["react","react-dom"]
const development=["vite","@vitejs/plugin-react","@tailwindcss/vite","tailwindcss","typescript","playwright","tw-animate-css"]
const selected=new Map()
function lookup(path,name){
 for(let p=path;;){
  const k=(p?p+"/":"")+"node_modules/"+name
  if(root.packages[k])return k
  if(!p)return null
  const i=p.lastIndexOf("/node_modules/");p=i<0?"":p.slice(0,i)
 }
}
function visit(path,dev){
 if(selected.get(path)===false||selected.get(path)===dev)return
 selected.set(path,dev)
 const p=root.packages[path];assert.ok(p,"Missing "+path)
 const deps=[...Object.keys(p.dependencies??{}).map(n=>[n,false]),...Object.keys(p.optionalDependencies??{}).map(n=>[n,true]),...Object.keys(p.peerDependencies??{}).map(n=>[n,!!p.peerDependenciesMeta?.[n]?.optional])]
 for(const [name,optional] of deps){
  if(p.bundleDependencies?.includes(name))continue
  const child=lookup(path,name)
  if(child)visit(child,dev)
  else assert.ok(optional,"Missing "+path+" dependency "+name)
 }
}
for(const name of runtime)visit("node_modules/"+name,false)
for(const name of development)visit("node_modules/"+name,true)
const versions=names=>Object.fromEntries(names.map(n=>[n,root.packages["node_modules/"+n].version]))
const manifest={name:"abyss-muse-build",version:"3.8.0",private:true,type:"module",dependencies:versions(runtime),devDependencies:versions(development)}
const packages={"":{name:manifest.name,version:manifest.version,dependencies:manifest.dependencies,devDependencies:manifest.devDependencies}}
for(const [path,dev] of [...selected].sort(([a],[b])=>a.localeCompare(b))){
 const p={...root.packages[path]}
 delete p.dev;delete p.devOptional
 if(dev)p.dev=true
 packages[path]=p
}
mkdirSync(".muse-build-deps",{recursive:true})
writeFileSync(".muse-build-deps/package.json",JSON.stringify(manifest,null,2)+"\n")
writeFileSync(".muse-build-deps/package-lock.json",JSON.stringify({name:manifest.name,version:manifest.version,lockfileVersion:3,requires:true,packages},null,2)+"\n")
console.log("MUSE_DEPENDENCIES",Object.keys(root.packages).length-1,selected.size,[...selected].filter(([,dev])=>!dev).length)
