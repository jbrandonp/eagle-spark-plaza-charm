import { mkdtempSync, readdirSync, readFileSync, writeFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"
import ts from "typescript"

// Compile the standalone simulation to CommonJS so extensionless TS imports
// work on Node without a custom loader or browser environment.
const dir = mkdtempSync(join(tmpdir(), "abyss-tests-"))
try {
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
  const tests = readdirSync(dir).filter(name => name.endsWith(".test.js")).map(name => join(dir, name))
  if (!tests.length) throw new Error("No simulation tests discovered")
  const run = spawnSync(process.execPath, ["--test", ...tests], { stdio: "inherit" })
  if (run.error) throw run.error
  process.exitCode = run.status ?? 1
} finally {
  rmSync(dir, { recursive: true, force: true })
}
