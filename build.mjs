// node build.mjs <outDir> [dataUrl]
// Bundles the game into <outDir>. With dataUrl (e.g. "./") the page reads puzzle shards from there,
// otherwise from https://plavans.github.io/chess-puzzles/.
import {build} from "esbuild"
import fs from "node:fs"
import path from "node:path"
import {createHash} from "node:crypto"
const [out, dataUrl] = process.argv.slice(2)
if (!out) throw new Error("usage: node build.mjs <outDir> [dataUrl]")
const A = "node_modules/cm-chessboard/assets"
const SF = "node_modules/stockfish/bin/stockfish-19-lite-single"
const FONT = process.env.ILWG_FONT || "../../GamePortal/static/assets/fonts/montserrat-900.woff2"
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), {recursive: true}); fs.copyFileSync(from, to) }
await build({entryPoints: ["src/main.js"], bundle: true, minify: true, format: "iife", target: "es2019", loader: {".svg": "text"},
  outfile: path.join(out, "game.js"), logLevel: "warning"})
const coach = fs.readFileSync("src/coach.svg", "utf8")
// app icon: the character with the neutral face on a round background
fs.writeFileSync(path.join(out, "icon.svg"), coach.replace(/^<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 0 124 124"><style>.m1,.m2{display:none}</style><clipPath id="c"><circle cx="60" cy="62" r="62"/></clipPath><g clip-path="url(#c)"><path d="M-2 0h124v124H-2z" fill="#ff3d6e"/>`).replace("</svg>", "</g></svg>"))
const html = fs.readFileSync("src/index.html", "utf8")
  .replace("<!--COACH-->", coach)
  .replace("<!--DATA-->", dataUrl ? `<script>window.CHESS_DATA_URL=${JSON.stringify(dataUrl)}</script>` : "")
// version the script and stylesheet so browsers never mix a new page with an old cached file
const tag = f => createHash("md5").update(fs.readFileSync(f)).digest("hex").slice(0, 8)
fs.writeFileSync(path.join(out, "index.html"), html
  .replace('src="game.js"', `src="game.js?v=${tag(path.join(out, "game.js"))}"`)
  .replace('href="style.css"', `href="style.css?v=${tag("src/style.css")}"`))
copy("src/style.css", path.join(out, "style.css"))
copy(`${A}/chessboard.css`, path.join(out, "assets/chessboard.css"))
copy(`${A}/extensions/markers/markers.css`, path.join(out, "assets/extensions/markers/markers.css"))
copy(`${A}/extensions/markers/markers.svg`, path.join(out, "assets/extensions/markers/markers.svg"))
// the arrows extension loads this file even though src/arrows.js draws its own; without it the site answers with its 404 page
copy(`${A}/extensions/arrows/arrows.svg`, path.join(out, "assets/extensions/arrows/arrows.svg"))
copy(`${A}/extensions/promotion-dialog/promotion-dialog.css`, path.join(out, "assets/extensions/promotion-dialog/promotion-dialog.css"))
copy(`${SF}.js`, path.join(out, "engine/stockfish-19-lite-single.js"))
copy(`${SF}.wasm`, path.join(out, "engine/stockfish-19-lite-single.wasm"))
for (const f of fs.readdirSync("src/boards")) copy(`src/boards/${f}`, path.join(out, "boards", f))
copy("src/licenses.txt", path.join(out, "licenses.txt"))
copy(FONT, path.join(out, "assets/montserrat-900.woff2")) // ILWG heading font
console.log("built", out)
