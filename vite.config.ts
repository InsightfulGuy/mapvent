import { defineConfig, type Plugin } from "vite"
import react from "@vitejs/plugin-react"
import fs from "node:fs"
import path from "node:path"

// = repo name
const BASE = "/zuri-tonight/"

// writes the hashed file list into dist/sw.js
function serviceWorkerManifest(): Plugin {
  let outDir = "dist"
  return {
    name: "zt-service-worker-manifest",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const swPath = path.join(outDir, "sw.js")
      if (!fs.existsSync(swPath)) return

      const files: string[] = []
      const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name)
          if (entry.isDirectory()) walk(full)
          else files.push(path.relative(outDir, full).split(path.sep).join("/"))
        }
      }
      walk(outDir)

      const precache = files
        .filter((f) => f !== "sw.js" && !f.endsWith(".map"))
        .map((f) => `./${f}`)
      precache.unshift("./")

      const build = { version: new Date().toISOString(), files: precache }
      const source = fs.readFileSync(swPath, "utf8")
      const marker = /\/\*__BUILD__\*\/[^;]*;/
      if (!marker.test(source)) {
        throw new Error("sw.js: could not find the /*__BUILD__*/ marker")
      }
      fs.writeFileSync(swPath, source.replace(marker, `/*__BUILD__*/ ${JSON.stringify(build)};`))
      console.log(`[sw] precache list written: ${precache.length} files`)
    },
  }
}

export default defineConfig({
  base: BASE,
  plugins: [react(), serviceWorkerManifest()],
})
