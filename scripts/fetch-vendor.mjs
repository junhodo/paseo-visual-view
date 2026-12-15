// Downloads the pinned runtime libraries into vendor/ and verifies their SHA-256.
// Then run scripts/build-vendor.mjs to regenerate client/vendor.generated.ts.
import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname))
export const VENDOR = [
  { file: "vega-vega.min.js", url: "https://cdn.jsdelivr.net/npm/vega@5.33.0/build/vega.min.js", sha256: "a71f14828abacac82fbe8adb07ce65cbb82561d8eef188053c4a1c09e0164dcb" },
  { file: "vega-lite-vega-lite.min.js", url: "https://cdn.jsdelivr.net/npm/vega-lite@5.23.0/build/vega-lite.min.js", sha256: "58c27358e26f2d319cf62f45bc17a4c8362f08645001df2ec8d341eee4097c7f" },
  { file: "vega-embed-vega-embed.min.js", url: "https://cdn.jsdelivr.net/npm/vega-embed@6.29.0/build/vega-embed.min.js", sha256: "12d02acfbe3ec59ef9a37dd4822a2e04e2961b5bbb671bbe661d2221715b99da" },
  { file: "preact-preact.umd.js", url: "https://cdn.jsdelivr.net/npm/preact@10.26.9/dist/preact.umd.js", sha256: "c97a23bef8301eb7bd7c912f4d7cc39df283270f6f4daaedcea7069992408839" },
  { file: "preact-hooks.umd.js", url: "https://cdn.jsdelivr.net/npm/preact@10.26.9/hooks/dist/hooks.umd.js", sha256: "c2a0121123419a0788e7a3e0adde79f9f9dc9d455c918abbfe6f74651b4be054" },
  { file: "htm-htm.umd.js", url: "https://cdn.jsdelivr.net/npm/htm@3.1.1/dist/htm.umd.js", sha256: "7a31776e04bd4afde0d4308177d26f377716fcf7e4bd70be590746d6aa594f08" },
  { file: "mermaid-mermaid.min.js", url: "https://cdn.jsdelivr.net/npm/mermaid@11.12.2/dist/mermaid.min.js", sha256: "d0830a6c05546e9edb8fe20a8f545f3e0dc7c4c3134d584bad9c13a99d7a71e0" },
]

if (process.argv[1] === new URL(import.meta.url).pathname) {
  fs.mkdirSync(path.join(ROOT, "vendor"), { recursive: true })
  for (const lib of VENDOR) {
    const res = await fetch(lib.url)
    if (!res.ok) throw new Error(`${lib.url}: HTTP ${res.status}`)
    const bytes = Buffer.from(await res.arrayBuffer())
    const sha = crypto.createHash("sha256").update(bytes).digest("hex")
    if (sha !== lib.sha256) throw new Error(`${lib.file}: sha256 ${sha} does not match ${lib.sha256}`)
    fs.writeFileSync(path.join(ROOT, "vendor", lib.file), bytes)
    console.log(`ok ${lib.file}`)
  }
}
