// node art/pieces.mjs <dir with <set>/<wP..bK>.svg>
// Turns free piece sets into one sprite per set: src/pieces/<set>.svg, 40x40 per piece, ids wp..bk.
// Styles become attributes and ids get a prefix, so nothing leaks into the page.
import {optimize} from "svgo"
import fs from "node:fs"
const dir = process.argv[2]
for (const set of ["chessnut", "fantasy", "spatial", "celtic", "rhosgfx", "papercut"]) {
  let all = ""
  for (const c of "wb") for (const p of "PNBRQK") {
    const id = c + p.toLowerCase()
    const {data} = optimize(fs.readFileSync(`${dir}/${set}/${c}${p}.svg`, "utf8"), {multipass: true, floatPrecision: 2, plugins: [
      {name: "preset-default", params: {overrides: {inlineStyles: {onlyMatchedOnce: false}, cleanupIds: {minify: true}}}},
      "convertStyleToAttrs", "removeDimensions", {name: "prefixIds", params: {prefix: `${set}-${id}`, delim: "-", prefixClassNames: false}}]})
    if (/<style|class=/.test(data)) throw new Error(`${set} ${id}: style left over`)
    const box = data.match(/viewBox="([^"]+)"/)[1].split(/[ ,]+/).map(Number)
    const attrs = data.match(/<svg([^>]*)>/)[1].replace(/\s(xmlns(:\w+)?|viewBox|style|data-name|id|color-scheme|width|height)="[^"]*"/g, "")
    all += `<g id="${id}"><g transform="scale(${+(40 / box[2]).toFixed(5)}) translate(${-box[0]} ${-box[1]})"${attrs}>${data.replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g></g>`
  }
  fs.writeFileSync(`src/pieces/${set}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="40" height="40" viewBox="0 0 40 40">${all}</svg>`)
  console.log(set, all.length)
}
