import assert from "node:assert/strict"
import { mkdirSync } from "node:fs"
import { chromium } from "playwright"
const url=process.env.QA_URL??"http://127.0.0.1:8080/"
const out=process.env.QA_ARTIFACTS??"qa-artifacts"
mkdirSync(out,{recursive:true})
let online=false
for(let i=0;i<90;i++){try{const r=await fetch(url);if(r.ok){online=true;break}}catch{}await new Promise(r=>setTimeout(r,1000))}
assert.ok(online,"Vite must be reachable")
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]})
const errors=[]
async function saved(page){return page.evaluate(()=>JSON.parse(localStorage.getItem("sota-save-v1")??"null"))}
try{
 for(const [name,viewport,mobile] of [["desktop",{width:1280,height:800},false],["mobile",{width:390,height:844},true]]){
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  page.on("pageerror",e=>{errors.push(name+": "+e.message);console.error("PAGE ERROR",name,e.message)})
  page.on("console",m=>{if(m.type()==="error")console.error("BROWSER CONSOLE",name,m.text())})
  page.on("requestfailed",req=>{if(req.url().startsWith(url))console.error("REQUEST FAILED",req.url(),req.failure()?.errorText)})
  await page.goto(url,{waitUntil:"domcontentloaded"})
  await page.getByRole("heading",{name:"Ombres de l’Abîme"}).waitFor()
  await page.locator("main[data-game-ready=true]").waitFor({timeout:60000})
  await page.screenshot({path:out+"/"+name+"-title.png"})
  await page.getByRole("button",{name:/^Liseuse/}).click()
  await page.getByRole("button",{name:"Descendre",exact:true}).click()
  await page.waitForFunction(()=>!!window.__controlsTest,undefined,{timeout:15000})
  await page.getByRole("button",{name:"Pause",exact:true}).waitFor()
  await page.screenshot({path:out+"/"+name+"-town.png"})
  if(!mobile){
   await page.keyboard.press("F5")
   await page.waitForFunction(()=>!!localStorage.getItem("sota-save-v1"))
   const before=await saved(page);assert.equal(before.run.classId,"lector")
   await page.keyboard.down("d")
   await page.waitForFunction(()=>window.__controlsTest?.getSpeed()>0.5)
   await page.waitForTimeout(300)
   await page.keyboard.up("d")
   await page.keyboard.press("F5")
   const after=await saved(page)
   assert.ok(Math.hypot(after.run.player.x-before.run.player.x,after.run.player.z-before.run.player.z)>0.3)
   assert.ok(await page.evaluate(()=>!!localStorage.getItem("sota-save-v1-backup")))
   await page.evaluate(()=>localStorage.setItem("sota-save-v1","{broken"))
   await page.keyboard.press("F9")
   await page.getByText("Sauvegarde chargée.",{exact:true}).waitFor()
   await page.keyboard.press("F5")
   assert.equal((await saved(page)).run.classId,"lector")
   await page.getByRole("button",{name:"Sac",exact:true}).click()
   await page.getByRole("heading",{name:"Sac",exact:true}).waitFor()
   await page.getByRole("button",{name:"Fermer",exact:true}).click()
  }
  await page.getByRole("button",{name:"Pause",exact:true}).click()
  await page.getByText("Musique d’ambiance",{exact:true}).waitFor()
  await page.screenshot({path:out+"/"+name+"-pause.png"})
  const horizontal=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)
  assert.equal(horizontal,false,name+" horizontal overflow")
  await page.close()
 }
 assert.deepEqual(errors,[],"no unhandled browser errors")
 console.log("Browser QA passed: desktop/mobile entry, movement, save recovery, inventory and settings")
}catch(e){for(const context of browser.contexts())for(const page of context.pages()){try{await page.screenshot({path:out+"/failure.png"});console.error("FAILURE BODY",(await page.locator("body").innerText()).slice(0,2000))}catch{}}throw e}finally{await browser.close()}
