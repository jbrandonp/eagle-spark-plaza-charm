import assert from "node:assert/strict"
import {mkdirSync,writeFileSync} from "node:fs"
import {chromium} from "playwright"
const url=process.env.QA_URL??"http://127.0.0.1:8081/"
const out=process.env.QA_ARTIFACTS??"qa-artifacts/muse-native"
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]})
const rows=[]
async function pos(page){return page.evaluate(()=>window.__sotaNative)}
async function touchHold(page,context,point,ms=200){const box=await page.locator("canvas").boundingBox();assert.ok(box);const c=await context.newCDPSession(page);await c.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:box.x+point[0]*box.width,y:box.y+point[1]*box.height,id:1}]});await page.waitForTimeout(ms);await c.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await c.detach()}
async function button(page,context,point,mobile){if(mobile)return touchHold(page,context,point);const box=await page.locator("canvas").boundingBox();await page.mouse.click(box.x+point[0]*box.width,box.y+point[1]*box.height)}
try{
 for(const [name,viewport,mobile] of [["desktop",{width:1280,height:720},false],["mobile-landscape",{width:844,height:390},true],["mobile-portrait",{width:390,height:844},true]]){
  const context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1})
  const page=await context.newPage();const errors=[],external=[]
  await context.route("**/*",route=>{const u=route.request().url();if(!u.startsWith(url)&&!u.startsWith("blob:")&&!u.startsWith("data:")){external.push(u);return route.abort()}return route.continue()})
  page.on("pageerror",e=>errors.push(e.message))
  page.on("console",m=>{if(m.text().includes("SCRIPT ERROR"))errors.push(m.text());if(m.type()==="error")console.error(name,m.text())})
  await page.goto(url+"?qa_native=1",{waitUntil:"domcontentloaded"})
  if(process.env.MUSE_SPACE==="1")await page.getByRole("button",{name:"Jouer — campagne 3D complète"}).click()
  await page.waitForFunction(()=>window.__sotaNative?.scene==="town",undefined,{timeout:120000})
  await page.screenshot({path:out+"/"+name+"-town.png"})
  const box=await page.locator("canvas").boundingBox();assert.ok(box)
  const initial=await pos(page);const selected=name==="mobile-portrait"?"vigile":"ashen"
  await button(page,context,initial.classes[selected],mobile)
  await button(page,context,initial.new_game,mobile)
  await page.waitForFunction(()=>window.__sotaNative?.scene==="expedition",undefined,{timeout:30000})
  const a=await pos(page);assert.equal(a.floor,1);assert.equal(a.class,selected)
  if(mobile){
   assert.ok(a.touch.right,"native touchscreen controls missing")
   const b=await page.locator("canvas").boundingBox()
   const [u,v]=a.touch.right;const c=await context.newCDPSession(page)
   await c.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:b.x+u*b.width,y:b.y+v*b.height,id:1}]})
   await page.waitForTimeout(750);await c.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await c.detach()
  }else{await page.keyboard.down("d");await page.waitForTimeout(750);await page.keyboard.up("d")}
  await page.waitForTimeout(600)
  const b=await pos(page);assert.ok(Math.hypot(a.position[0]-b.position[0],a.position[1]-b.position[1])>.15,name+" movement")
  if(mobile)await touchHold(page,context,b.touch.dodge,100)
  else await page.keyboard.press("Space")
  await page.waitForFunction(d=>window.__sotaNative.dodges>d,b.dodges,{timeout:10000})
  await page.waitForTimeout(1000)
  if(mobile)await touchHold(page,context,b.touch.primary,150)
  else {const c=await page.locator("canvas").boundingBox();await page.mouse.click(c.x+c.width*.5,c.y+c.height*.5,{button:"right"})}
  await page.waitForFunction(()=>window.__sotaNative.primary_cd>0,undefined,{timeout:10000})
  if(mobile){
   await page.waitForFunction(()=>window.__sotaNative.primary_cd<=0,undefined,{timeout:10000})
   const state=await pos(page),rect=await page.locator("canvas").boundingBox(),c=await context.newCDPSession(page)
   const points=[state.touch.right,state.touch.primary].map(([x,y],id)=>({x:rect.x+x*rect.width,y:rect.y+y*rect.height,id:id+1}))
   try{
    await c.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:points})
    await page.waitForFunction(()=>window.__sotaNative.held_inputs.right&&window.__sotaNative.held_inputs.primary,undefined,{timeout:5000})
    await page.screenshot({path:out+"/"+name+"-multitouch.png"})
   }finally{await c.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await c.detach()}
   await page.waitForFunction(()=>!window.__sotaNative.held_inputs.right&&!window.__sotaNative.held_inputs.primary,undefined,{timeout:5000})
  }
  await button(page,context,(await pos(page)).buttons.talents,mobile)
  await page.waitForFunction(()=>window.__sotaNative.talents_open&&window.__sotaNative.talent_rows>0)
  await page.screenshot({path:out+"/"+name+"-talents.png"})
  await button(page,context,(await pos(page)).buttons.talents,mobile)
  await page.waitForFunction(()=>!window.__sotaNative.talents_open)
  await button(page,context,(await pos(page)).buttons.save,mobile)
  await page.waitForFunction(()=>window.__sotaNative.message.includes("Sauvegarde native écrite"),undefined,{timeout:10000})
  await button(page,context,(await pos(page)).buttons.pause,mobile)
  await page.waitForFunction(()=>window.__sotaNative.paused===true&&window.__sotaNative.buttons.transfer?.length===2)
  await page.waitForTimeout(600)
  const paused=await pos(page)
  assert.equal((await pos(page)).seconds,paused.seconds,"simulation paused")
  await page.screenshot({path:out+"/"+name+"-paused.png"})
  await button(page,context,paused.buttons.transfer,mobile)
  await page.waitForFunction(()=>window.__sotaNative.transfer_open&&window.__sotaNative.transfer_length>100)
  await page.screenshot({path:out+"/"+name+"-transfer.png"})
  if(mobile){const modal=await pos(page);assert.equal(modal.transfer_close.length,2);await button(page,context,modal.transfer_close,true)}else await page.keyboard.press("Escape")
  await page.waitForFunction(()=>!window.__sotaNative.transfer_open)
  if(!(await pos(page)).paused){await button(page,context,(await pos(page)).buttons.pause,mobile);await page.waitForFunction(()=>window.__sotaNative.paused)}
  await page.waitForFunction(()=>window.__sotaNative.buttons.title?.length===2)
  await button(page,context,(await pos(page)).buttons.title,mobile)
  await page.waitForFunction(()=>window.__sotaNative.scene==="town"&&window.__sotaNative.resume_available)
  await button(page,context,(await pos(page)).resume,mobile)
  await page.waitForFunction(()=>window.__sotaNative.scene==="expedition")
  assert.equal((await pos(page)).class,selected)
  // Reopen the document, not just the native title scene, to check IndexedDB persistence.
  assert.ok((await pos(page)).persistent,name+" browser save storage unavailable")
  await page.waitForTimeout(6000)
  await page.reload({waitUntil:"domcontentloaded"})
  if(process.env.MUSE_SPACE==="1")await page.getByRole("button",{name:"Jouer — campagne 3D complète"}).click()
  await page.waitForFunction(()=>window.__sotaNative?.scene==="town"&&window.__sotaNative.resume_available,undefined,{timeout:120000})
  await button(page,context,(await pos(page)).resume,mobile)
  await page.waitForFunction(()=>window.__sotaNative?.scene==="expedition")
  assert.equal((await pos(page)).class,selected,name+" persistent save after page reopening")
  if(mobile){
   const portrait=viewport.width>viewport.height
   await page.setViewportSize({width:viewport.height,height:viewport.width})
   await page.waitForFunction(p=>{const s=window.__sotaNative;return !!s?.window&&((s.window[1]>s.window[0])===p)&&Object.values(s.touch).every(x=>x[0]>0&&x[0]<1&&x[1]>0&&x[1]<1)},portrait,{timeout:15000})
   await page.screenshot({path:out+"/"+name+"-rotated.png"})
  }
  assert.deepEqual(errors,[],name+" script errors");assert.deepEqual(external,[],name+" external requests")
  if(process.env.MUSE_SPACE==="1"){const stage=await page.locator("#stage").boundingBox(),bar=await page.locator("#gamebar").boundingBox();assert.ok(stage.y>=bar.y+bar.height-1,"launcher toolbar outside gameplay")}
  await page.screenshot({path:out+"/"+name+"-expedition.png"})
  rows.push({name,boot:true,expedition:true,movement:true,dodge:true,skill:true,save:true,pause:true,transfer:true,resume:true,persistentReload:true,multiTouch:mobile,orientationChange:mobile,externalRequests:external.length,touch:mobile})
  await context.close()
 }
 writeFileSync(out+"/report.json",JSON.stringify({passed:true,rows,note:"Software-rendered browser; not physical devices or Muse."},null,2))
 console.log("MUSE_NATIVE_QA_OK",rows.length)
}catch(e){for(const context of browser.contexts())for(const page of context.pages()){try{console.error("Native failure diagnostic",JSON.stringify(await pos(page)));await page.screenshot({path:out+"/failure.png"})}catch{}}throw e}finally{await browser.close()}
