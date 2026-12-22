// Renders cover, thumb and the gameplay screens with real puzzle data. Run from game\: node art/render.mjs <outDir>
import {chromium} from "playwright-core"
import http from "node:http"
import fs from "node:fs"
import path from "node:path"
const out = process.argv[2]
const types = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".txt": "text/plain", ".webp": "image/webp"}
const serve = root => http.createServer((q, s) => {
  const f = path.join(root, decodeURIComponent(q.url.split("?")[0]))
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); s.end() } else { s.writeHead(200, {"content-type": types[path.extname(f)] || "application/octet-stream"}); s.end(d) } })
})
fs.copyFileSync("src/coach.svg", "art/coach.svg")
serve("art").listen(8771); serve("../site").listen(8772)
const b = await chromium.launch({channel: "chrome"})
for (const [m, w, h, f] of [["cover", 1280, 720, "chess-puzzles-cover.jpg"], ["thumb", 512, 384, "chess-puzzles-thumb.jpg"]]) {
  const p = await b.newPage({viewport: {width: w, height: h}})
  await p.goto(`http://localhost:8771/cover.html?m=${m}&w=${w}&h=${h}`); await p.waitForTimeout(800)
  await p.screenshot({path: path.join(out, f), type: "jpeg", quality: 88}); await p.close()
}
const hist = [1500,1580,1642,1611,1668,1703,1689,1734,1762,1748,1791,1815,1803,1840,1866].map(r => [0, r])
const state = {r: 1866, rd: 95, solved: 11, failed: 3, streak: 4, best: 6, hist, seen: []}
const D = [1280, 720], M = [540, 960]
for (const [[w, h], name, board, pieces, settings] of [
  [D, "desktop", "walnut", "classic"], [D, "rosewood", "rosewood", "wooden"], [D, "emerald", "emerald", "staunton"], [D, "settings", "walnut", "classic", true],
  [M, "mobile", "walnut", "classic"], [M, "slate", "slate", "bronze"]]) {
  const p = await b.newPage({viewport: {width: w, height: h}})
  await p.addInitScript(s => localStorage.setItem("ilwg-chess-v1", s), JSON.stringify({...state, skin2: {board, pieces, sound: "club"}}))
  await p.goto("http://localhost:8772/index.html")
  await p.waitForFunction(() => document.getElementById("status").textContent.includes("to move"), null, {timeout: 20000})
  await p.waitForTimeout(700)
  if (settings) { await p.click("#gear"); await p.waitForTimeout(400) }
  await p.screenshot({path: path.join(out, `chess-puzzles-${name}.jpg`), type: "jpeg", quality: 88}); await p.close()
}
await b.close()
fs.unlinkSync("art/coach.svg")
console.log("rendered", out); process.exit(0)
