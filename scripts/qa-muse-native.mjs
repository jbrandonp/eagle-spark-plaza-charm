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
 for(const [name,viewport,mobile] of [["desktop",{width:1280,height:720},false],["mobile-landscape",{width:844,height:390},true]]){
  const context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1})
  const page=await context.newPage();const errors=[]
  page.on("pageerror",e=>errors.push(e.message))
  page.on("console",m=>{if(m.text().includes("SCRIPT ERROR"))errors.push(m.text());if(m.type()==="error")console.error(name,m.text())})
  await page.goto(url+"?qa_native=1",{waitUntil:"domcontentloaded"})
  await page.waitForFunction(()=>window.__sotaNative?.scene==="town",undefined,{timeout:120000})
  await page.screenshot({path:out+"/"+name+"-town.png"})
  const box=await page.locator("canvas").boundingBox();assert.ok(box)
  const [x,y]=(await pos(page)).new_game
  if(mobile)await page.touchscreen.tap(box.x+x*box.width,box.y+y*box.height)
  else {await page.locator("canvas").click({position:{x:box.width*.95,y:box.height*.95}});await page.keyboard.press("n")}
  await page.waitForFunction(()=>window.__sotaNative?.scene==="expedition",undefined,{timeout:30000})
  const a=await pos(page);assert.equal(a.floor,1)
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
  await button(page,context,b.buttons.save,mobile)
  await page.waitForFunction(()=>window.__sotaNative.message.includes("Sauvegarde native écrite"),undefined,{timeout:10000})
  assert.deepEqual(errors,[],name+" script errors")
  await page.screenshot({path:out+"/"+name+"-expedition.png"})
  rows.push({name,boot:true,expedition:true,movement:true,dodge:true,skill:true,save:true,touch:mobile})
  await context.close()
 }
 writeFileSync(out+"/report.json",JSON.stringify({passed:true,rows,note:"Software-rendered browser; not physical devices or Muse."},null,2))
 console.log("MUSE_NATIVE_QA_OK",rows.length)
}finally{await browser.close()}
