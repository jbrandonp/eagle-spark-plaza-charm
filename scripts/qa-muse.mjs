import assert from "node:assert/strict"
import {mkdirSync,writeFileSync} from "node:fs"
import {chromium,webkit} from "playwright"
const engine=process.env.MUSE_QA_ENGINE??"chromium"
const url=process.env.QA_URL??"http://127.0.0.1:8080/"
const out=process.env.QA_ARTIFACTS??"qa-artifacts/muse-"+engine
mkdirSync(out,{recursive:true})
const browser=await (engine==="webkit"?webkit:chromium).launch({headless:true})
const report=[]
const profiles=[["desktop",{width:1366,height:768},false],["portrait",{width:390,height:844},true],["landscape",{width:844,height:390},true]]
async function open(page){
 await page.goto(url)
 if(process.env.MUSE_SPACE==="1")await page.getByRole("button",{name:"Jouer — version légère 2D"}).click()
 await page.locator("main[data-game-ready=true]").waitFor({timeout:30000})
 await page.getByRole("heading",{name:"Ombres de l’Abîme"}).waitFor()
}
const inspect=page=>page.evaluate(()=>window.__controlsTest.inspect())
const moved=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])>.2
async function tap(page,locator,mobile){if(mobile)await locator.tap();else await locator.click()}
async function joystick(page,context){
 const j=page.getByTestId("sota-joystick");await j.waitFor({state:"visible"})
 const b=await j.boundingBox();assert.ok(b)
 const x=b.x+b.width*.76,y=b.y+b.height*.5
 if(engine==="chromium"){
  const c=await context.newCDPSession(page)
  await c.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,id:1}]})
  await page.waitForTimeout(500)
  await c.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]})
  await c.detach()
 }else{
  await page.mouse.move(x,y);await page.mouse.down();await page.waitForTimeout(500);await page.mouse.up()
 }
}
try{
 for(const [name,viewport,mobile] of profiles){
  const context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1})
  const page=await context.newPage();const errors=[];const network=[]
  page.on("pageerror",e=>errors.push(e.message))
  await context.route("**/*",route=>{const u=route.request().url();if(!u.startsWith(url)&&!u.startsWith("data:")&&!u.startsWith("blob:")){network.push(u);return route.abort()}return route.continue()})
  await open(page)
  await page.screenshot({path:out+"/"+name+"-title.png"})
  await page.getByLabel("Graine de l’expédition").waitFor()
  if(name==="portrait"){const b=await page.getByRole("button",{name:"Descendre",exact:true}).boundingBox();assert.ok(b&&b.y+b.height<=viewport.height,"primary action visible without scrolling")}
  for(const name3 of ["Cendrier","Liseuse","Fil-de-nuit","Vigile"])await page.getByRole("button",{name:new RegExp("^"+name3)}).waitFor()
  const selected=name==="portrait"?"vigile":"lector"
  await tap(page,page.getByRole("button",{name:selected==="vigile"?/^Vigile/:/^Liseuse/}),mobile)
  await tap(page,page.getByRole("button",{name:"Descendre",exact:true}),mobile)
  await page.waitForFunction(()=>!!window.__controlsTest)
  const before=await inspect(page)
  if(mobile){await joystick(page,context)}else{await page.keyboard.down("d");await page.waitForTimeout(500);await page.keyboard.up("d")}
  const after=await inspect(page);assert.ok(moved(before.position,after.position),name+" movement")
  await page.waitForTimeout(300)
  assert.ok(await page.evaluate(()=>window.__controlsTest.getSpeed()<.2),name+" input release")
  for(const name2 of ["Sac","Carte","Âme"]){
   await tap(page,page.getByRole("button",{name:name2,exact:true}),mobile)
   await page.waitForFunction(()=>window.__controlsTest.inspect().overlay!=="none")
   await tap(page,page.getByRole("button",{name:"Fermer",exact:true}),mobile)
  }
  await tap(page,page.getByRole("button",{name:"Pause",exact:true}),mobile)
  if(mobile){const cb=await page.getByRole("checkbox").first().boundingBox();assert.ok(cb&&cb.width>=24&&cb.height>=24,"large checkbox")}
  await tap(page,page.getByRole("button",{name:"Sauver",exact:true}),mobile)
  await page.getByText("Exporter la sauvegarde (PC / mobile)",{exact:true}).click()
  await page.getByRole("button",{name:"Générer le code"}).click()
  const code=await page.getByLabel("Sauvegarde exportée").inputValue()
  assert.equal(JSON.parse(code).run.classId,selected)
  assert.equal(JSON.parse(code).run.campaignLength,10)
  await page.screenshot({path:out+"/"+name+"-pause.png"})
  await tap(page,page.getByRole("button",{name:"Titre",exact:true}),mobile)
  await page.getByText("Importer une sauvegarde",{exact:true}).click()
  await page.getByLabel("Code de sauvegarde").fill("{broken")
  await page.getByRole("button",{name:"Importer et jouer"}).click()
  await page.getByText("Code invalide.").waitFor()
  await page.getByLabel("Code de sauvegarde").fill(code)
  await page.getByRole("button",{name:"Importer et jouer"}).click()
  await page.waitForFunction(()=>!!window.__controlsTest)
  const restored=await inspect(page);assert.ok(!moved(restored.position,after.position),name+" portable save position")
  // Wait for actual render dimensions after mounting a restored world.
  await page.waitForFunction(()=>{const c=document.querySelector("canvas");const v=window.__controlsTest.inspect().view;return Math.abs(v[0]-c.clientWidth)<1&&Math.abs(v[1]-c.clientHeight)<1})
  if(!mobile){
   const current=await inspect(page);const canvas=page.locator("canvas");const box=await canvas.boundingBox()
   assert.ok(box)
   await canvas.click({position:{x:box.width*.5+36,y:box.height*.5}})
   await page.waitForFunction(p=>Math.hypot(window.__controlsTest.inspect().position[0]-p[0],window.__controlsTest.inspect().position[1]-p[1])>.2,current.position)
  }
  // The town shortcut is an ordinary pathfinding command, not a teleport or state injection.
  await tap(page,page.getByRole("button",{name:"Trappe",exact:true}),mobile)
  try{await page.waitForFunction(()=>window.__controlsTest.inspect().gateDistance<1.6,undefined,{timeout:20000})}catch(e){console.error("Gate diagnostic",name,await inspect(page));throw e}
  if(mobile)await tap(page,page.getByRole("button",{name:"Main",exact:true}),true)
  else await page.keyboard.press("f")
  await page.waitForFunction(()=>window.__controlsTest.inspect().overlay==="descent")
  await tap(page,page.getByRole("button",{name:"Descendre",exact:true}),mobile)
  await page.waitForFunction(()=>window.__controlsTest.inspect().floor===1)
  const stamina=(await inspect(page)).stamina
  if(mobile)await tap(page,page.getByRole("button",{name:"Esquive",exact:true}),true)
  else await page.keyboard.press("Space")
  await page.waitForFunction(s=>window.__controlsTest.inspect().stamina<s-5,stamina)
  await page.waitForTimeout(700)
  if(mobile)await tap(page,page.getByRole("button",{name:"Sort",exact:true}),true)
  else await page.locator("canvas").click({button:"right",position:{x:viewport.width*.5,y:viewport.height*.5}})
  await page.waitForFunction(()=>window.__controlsTest.inspect().primaryCooldown>0,undefined,{timeout:5000})
  await page.screenshot({path:out+"/"+name+"-play.png"})
  if(mobile){await page.setViewportSize({width:viewport.height,height:viewport.width});await page.waitForFunction(()=>{const c=document.querySelector("canvas");const v=window.__controlsTest.inspect().view;return Math.abs(v[0]-c.clientWidth)<1&&Math.abs(v[1]-c.clientHeight)<1});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);await page.screenshot({path:out+"/"+name+"-rotated.png"})}
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
  assert.deepEqual(network,[],name+" external requests");assert.deepEqual(errors,[],name+" runtime errors")
  report.push({name,engine,movement:true,saveTransfer:true,inventoryMapCharacter:true,dungeon:true,skill:true,dodge:true,touch:mobile,externalRequests:network.length})
  await context.close()
 }
 // Restricted storage host: localStorage throws, game remains usable and can export.
 const context=await browser.newContext()
 await context.addInitScript(()=>{Object.defineProperty(window,"localStorage",{get(){throw new DOMException("blocked","SecurityError")}})})
 const page=await context.newPage();await open(page);await page.getByRole("button",{name:"Descendre",exact:true}).click()
 await page.getByRole("button",{name:"Pause",exact:true}).click();await page.getByRole("button",{name:"Sauver",exact:true}).click()
 await page.getByText("Exporter la sauvegarde (PC / mobile)",{exact:true}).click();await page.getByRole("button",{name:"Générer le code"}).click()
 assert.ok(JSON.parse(await page.getByLabel("Sauvegarde exportée").inputValue()).checksum)
 await page.getByRole("button",{name:"Titre",exact:true}).click();await page.getByRole("button",{name:"Reprendre",exact:true}).click();await page.waitForFunction(()=>!!window.__controlsTest)
 report.push({name:"blocked-storage",engine,sessionResume:true,export:true})
 await context.close()
 writeFileSync(out+"/report.json",JSON.stringify({engine,passed:true,profiles:report},null,2))
 console.log("MUSE_QA_OK",engine,report.length)
}catch(e){for(const context of browser.contexts())for(const page of context.pages()){try{await page.screenshot({path:out+"/failure.png"});console.error((await page.locator("body").innerText()).slice(0,2000))}catch{}}throw e}finally{await browser.close()}
