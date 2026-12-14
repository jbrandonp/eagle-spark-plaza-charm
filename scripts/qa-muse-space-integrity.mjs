import assert from "node:assert/strict"
import {chromium} from "playwright"
const url=process.env.QA_URL??"http://127.0.0.1:8082/"
const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]})
try{
 const page=await browser.newPage()
 const downloads=[]
 await page.route("**/assets/full/**",async route=>{
  downloads.push(route.request().url())
  if(route.request().url().endsWith("wasm-00.bin")){const r=await route.fetch(),b=Buffer.from(await r.body());b[0]^=1;return route.fulfill({response:r,body:b})}
  return route.continue()
 })
 await page.goto(url)
 assert.equal(downloads.length,0,"no engine downloads before choice")
 await page.getByRole("button",{name:"Jouer — campagne 3D complète"}).click()
 await page.getByText("Intégrité incorrecte",{exact:false}).waitFor({timeout:60000})
 assert.equal(downloads.some(x=>x.endsWith("index.pck")),false,"corrupt WASM rejected before game startup")
 await page.getByRole("button",{name:"Retour au lanceur",exact:true}).filter({visible:true}).first().click()
 console.log("MUSE_SPACE_CORRUPTION_REJECTED")
 const packPage=await browser.newPage()
 await packPage.route("**/assets/full/index.pck",async route=>{const response=await route.fetch(),bytes=Buffer.from(await response.body());bytes[0]^=1;return route.fulfill({response,body:bytes})})
 await packPage.goto(url)
 await packPage.getByRole("button",{name:"Jouer — campagne 3D complète"}).click()
 await packPage.getByText("Intégrité incorrecte : assets/full/index.pck",{exact:false}).waitFor({timeout:90000})
 console.log("MUSE_SPACE_PACK_CORRUPTION_REJECTED")
 const host=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const wrapper=new URL("__sandbox_host.html",url).href
 await host.route(wrapper,route=>route.fulfill({contentType:"text/html",body:`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body,iframe{width:100%;height:100%;margin:0;border:0}</style><iframe title="Space" sandbox="allow-scripts allow-same-origin" src="${url}"></iframe>`}))
 let dialogs=0;host.on("dialog",async d=>{dialogs++;await d.dismiss()})
 await host.goto(wrapper)
 const frame=host.frameLocator("iframe")
 await frame.getByRole("button",{name:"Jouer — version légère 2D"}).click()
 await frame.getByRole("button",{name:"Descendre",exact:true}).waitFor()
 await frame.getByRole("button",{name:"Retour au lanceur",exact:true}).click()
 await frame.getByRole("button",{name:"Sauvegardé ? Cliquer encore pour revenir"}).waitFor()
 await frame.getByRole("button",{name:"Sauvegardé ? Cliquer encore pour revenir"}).click()
 await frame.getByRole("button",{name:"Jouer — version légère 2D"}).waitFor()
 assert.equal(dialogs,0,"sandboxed iframe never needs browser modal permissions")
 assert.match(await frame.locator("#build").getAttribute("title"),/^[a-f0-9]{40}$/)
 console.log("MUSE_SANDBOX_RETURN_OK")
}finally{await browser.close()}
