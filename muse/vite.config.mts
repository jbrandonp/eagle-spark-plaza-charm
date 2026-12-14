import {defineConfig} from "vite"
import react from "@vitejs/plugin-react"
import tailwind from "@tailwindcss/vite"
import {fileURLToPath} from "node:url"
const root=fileURLToPath(new URL(".",import.meta.url))
export default defineConfig({root,base:"./",publicDir:false,plugins:[react(),tailwind()],resolve:{alias:{"@":fileURLToPath(new URL("../src",import.meta.url))}},build:{outDir:fileURLToPath(new URL("../dist-muse",import.meta.url)),emptyOutDir:true,assetsInlineLimit:100000000,modulePreload:false,sourcemap:false,target:"es2022"}})
