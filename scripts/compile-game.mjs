import { mkdtempSync, readdirSync, readFileSync, writeFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import ts from "typescript"
// Shared simulation compiler for unit tests and the independent action-only runner.
export function compileGame(){
 const dir=mkdtempSync(join(tmpdir(),"abyss-sim-"))
 try{
  writeFileSync(join(dir, "package.json"), '{"type":"commonjs"}')
  for (const name of readdirSync(new URL("../src/game/", import.meta.url))) {
    if (!name.endsWith(".ts")) continue
    const source = readFileSync(new URL("../src/game/" + name, import.meta.url), "utf8")
    const result = ts.transpileModule(source, {
      fileName: name,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
      reportDiagnostics: true,
    })
    if (result.diagnostics?.some(d => d.category === ts.DiagnosticCategory.Error)) throw new Error("Cannot transpile " + name+"\n"+ts.formatDiagnosticsWithColorAndContext(result.diagnostics,{getCanonicalFileName:f=>f,getCurrentDirectory:()=>process.cwd(),getNewLine:()=>"\n"}))
    writeFileSync(join(dir, name.replace(/\.ts$/, ".js")), result.outputText)
  }

  return {dir,dispose:()=>rmSync(dir,{recursive:true,force:true})}
 }catch(error){rmSync(dir,{recursive:true,force:true});throw error}
}
