"use strict";
(()=>{
 const $=id=>document.getElementById(id), manifest=window.SOTA_MANIFEST;
 const realFetch=window.fetch.bind(window);
 const base=new URL("./",document.baseURI);
 const url=path=>new URL(path,base).href;
 const secure=window.isSecureContext&&!!globalThis.crypto?.subtle;
 if(manifest?.source){$("build").textContent="Compilation "+manifest.source.slice(0,12);$("build").title=manifest.source}
 const diagnostics=[["WebAssembly",typeof WebAssembly==="object"],["WebGL 2",(()=>{try{const gl=document.createElement("canvas").getContext("webgl2");if(gl)gl.getExtension("WEBGL_lose_context")?.loseContext();return !!gl}catch{return false}})()],["Vérification SHA-256",secure],["AudioWorklet",!!window.AudioContext&&"audioWorklet" in AudioContext.prototype],["IndexedDB",(()=>{try{return !!window.indexedDB}catch{return false}})()],["Stockage local",(()=>{try{const k="sota-diagnostic";localStorage.setItem(k,"1");localStorage.removeItem(k);return true}catch{return false}})()]];
 for(const [name,ok] of diagnostics){const li=document.createElement("li");li.textContent=name+" : "+(ok?"disponible":"indisponible");$("diagnostics").append(li)}
 let busy=false,engine=null,watchdog=null,resize=null,lastProgress=0;
 const setProgress=(value,total,message)=>{lastProgress=Date.now();$("message").textContent=message;if(total>0){$("progress").max=total;$("progress").value=value}else $("progress").removeAttribute("value")};
 const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",data)),b=>b.toString(16).padStart(2,"0")).join("");
 // Inactivity timeout, not a deadline on a slow but progressing download.
 const fetchPart=async part=>{
  for(let attempt=0;attempt<2;attempt++){
   const ctrl=new AbortController();let timer;
   const renew=()=>{clearTimeout(timer);timer=setTimeout(()=>ctrl.abort(),120000);lastProgress=Date.now()};
   try{
    renew();const response=await realFetch(url(part.path),{signal:ctrl.signal,credentials:"same-origin",cache:attempt?"reload":"default"});
    if(!response.ok)throw Error("Ressource indisponible : "+part.path);
    const length=response.headers.get("content-length");if(length&&!response.headers.get("content-encoding")&&Number(length)!==part.bytes)throw Error("Taille inattendue : "+part.path);
    let bytes;
    if(response.body?.getReader){
     bytes=new Uint8Array(part.bytes);const reader=response.body.getReader();let offset=0;
     try{for(;;){const {done,value}=await reader.read();if(done)break;renew();if(offset+value.length>bytes.length)throw Error("Taille inattendue : "+part.path);bytes.set(value,offset);offset+=value.length;
      setProgress(offset,bytes.length,"Vérification : "+part.path.split("/").pop()+" · "+(offset/1e6).toFixed(1)+" / "+(bytes.length/1e6).toFixed(1)+" Mo")}
      if(offset!==bytes.length)throw Error("Taille inattendue : "+part.path);
     }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
    }else bytes=new Uint8Array(await response.arrayBuffer());
    if(bytes.byteLength!==part.bytes||await digest(bytes)!==part.sha256)throw Error("Intégrité incorrecte : "+part.path);
    return bytes;
   }catch(error){
    if(attempt||!(error instanceof TypeError||error?.name==="AbortError"))throw error;
    setProgress(0,0,"Connexion interrompue, nouvelle tentative…");
   }finally{clearTimeout(timer)}
  }
 };
 async function assemble(){
  if(!secure)throw Error("Contexte sécurisé HTTPS requis pour vérifier le moteur.");
  const output=new Uint8Array(manifest.wasm.bytes);let offset=0;
  for(const part of manifest.wasm.parts){
   setProgress(offset,output.length,"Moteur 3D : "+(offset/1e6).toFixed(1)+" / "+(output.length/1e6).toFixed(1)+" Mo");
   const bytes=await fetchPart(part);output.set(bytes,offset);offset+=bytes.length;
  }
  if(offset!==output.length||await digest(output)!==manifest.wasm.sha256)throw Error("Le moteur réassemblé ne correspond pas au paquet vérifié.");
  setProgress(offset,output.length,"Moteur vérifié. Initialisation du jeu…");
  return new Blob([output],{type:"application/wasm"});
 }
 function script(path){return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=url(path);s.onload=resolve;s.onerror=()=>reject(Error("Impossible de charger "+path));document.head.append(s)})}
 function style(path){return new Promise((resolve,reject)=>{const s=document.createElement("link");s.rel="stylesheet";s.href=url(path);s.onload=resolve;s.onerror=()=>reject(Error("Impossible de charger "+path));document.head.append(s)})}
 function setup(mode){
  busy=true;$("launcher").hidden=true;$("loading").hidden=false;$("game").hidden=false;$("mode").textContent=mode;$("retry").hidden=true;$("fallback").hidden=true;
  setProgress(0,0,"Préparation…");watchdog=setInterval(()=>{if(Date.now()-lastProgress>120000){$("message").textContent="Chargement sans progression depuis deux minutes. Tu peux revenir au lanceur."; $("retry").hidden=false;$("fallback").hidden=false}},2000);
 }
 function success(){clearInterval(watchdog);$("loading").hidden=true;busy=false}
 function failure(error){clearInterval(watchdog);$("message").textContent=error instanceof Error?error.message:String(error);$("retry").hidden=false;$("fallback").hidden=false;busy=false}
 function back(){location.reload()}
 $("retry").onclick=back;$("fallback").onclick=back;
 let armedUntil=0,leaveTimer=null;
 $("leave").onclick=()=>{
  if(Date.now()<armedUntil){back();return}
  armedUntil=Date.now()+4000;$("leave").textContent="Sauvegardé ? Cliquer encore";$("leave").setAttribute("aria-label","Sauvegardé ? Cliquer encore pour revenir");
  clearTimeout(leaveTimer);leaveTimer=setTimeout(()=>{armedUntil=0;$("leave").textContent="Retour au lanceur";$("leave").removeAttribute("aria-label")},4000)
 };
 $("full").onclick=async()=>{
  if(busy)return;setup("Campagne 3D");$("canvas").hidden=false;
  try{
   if(!manifest||!diagnostics[0][1]||!diagnostics[1][1])throw Error("WebAssembly ou WebGL 2 indisponible. Choisis la version 2D.");
   await script("assets/full/index.js");const missing=Engine.getMissingFeatures({threads:false});if(missing.length)throw Error(missing.join(" ; "));
   const wasm=await assemble();const expected=url("assets/full/index.wasm");
   setProgress(0,manifest.pck.bytes,"Vérification des ressources du jeu…");
   const pckBytes=await fetchPart({path:"assets/full/index.pck",bytes:manifest.pck.bytes,sha256:manifest.pck.sha256});
   const pck=new Blob([pckBytes]);const expectedPack=url("assets/full/index.pck");
   const intercepted=(input,init)=>{const address=new URL(input instanceof Request?input.url:String(input),document.baseURI).href;return address===expected?Promise.resolve(new Response(wasm,{headers:{"Content-Type":"application/wasm","Content-Length":String(wasm.size)}})):address===expectedPack?Promise.resolve(new Response(pck,{headers:{"Content-Type":"application/octet-stream","Content-Length":String(pck.size)}})):realFetch(input,init)};
   window.fetch=intercepted;
   const canvas=$("canvas");
   const fit=()=>{const r=$("stage").getBoundingClientRect();const dpr=Math.min(devicePixelRatio||1,matchMedia("(pointer:coarse)").matches?1.5:2,Math.sqrt(2300000/Math.max(1,r.width*r.height)));const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h};
   fit();resize=new ResizeObserver(fit);resize.observe($("stage"));
   const executable="assets/full/index",config={...manifest.godot,executable,canvas,canvasResizePolicy:0,ensureCrossOriginIsolationHeaders:false,fileSizes:{[executable+".wasm"]:manifest.wasm.bytes,[executable+".pck"]:manifest.pck.bytes}};
   engine=new Engine(config);
   try{await engine.startGame({onProgress:(current,total)=>{if(current>0&&total>0)setProgress(current,total,"Initialisation du moteur 3D…")}})}finally{if(window.fetch===intercepted)window.fetch=realFetch}
   canvas.focus();success()
  }catch(error){failure(error)}
 };
 $("lite").onclick=async()=>{
  if(busy)return;setup("Campagne 2D");$("canvas").remove();$("root").hidden=false;
  try{await style("assets/canvas-game.css");await script("assets/canvas-game.js");success()}catch(error){failure(error)}
 };
})();
