import { readdirSync } from "node:fs"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import {compileGame} from "./compile-game.mjs"
const {dir,dispose}=compileGame()
try{
 const tests=readdirSync(dir).filter(name=>name.endsWith(".test.js")).map(name=>join(dir,name))
 if(!tests.length)throw Error("No simulation tests discovered")
 const run=spawnSync(process.execPath,["--test",...tests],{stdio:"inherit"})
 if(run.error)throw run.error
 process.exitCode=run.status??1
}finally{dispose()}
