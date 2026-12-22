// Piece sets, 40x40 per piece. Authors and licences are listed in the settings window (index.html).
// The files in pieces/ are made by art/pieces.mjs; sets without a file are our own drawings.
import classic from "cm-chessboard/assets/pieces/standard.svg"
import celtic from "./pieces/celtic.svg"
import chessnut from "./pieces/chessnut.svg"
import fantasy from "./pieces/fantasy.svg"
import papercut from "./pieces/papercut.svg"
import rhosgfx from "./pieces/rhosgfx.svg"
import gloss3d from "./pieces/3d-gloss.svg"
import wood3d from "./pieces/3d-wood.svg"
import spatial from "./pieces/spatial.svg"

const BASE = `<rect x="8.5" y="30" width="23" height="5.5" rx="2.700"/>`
const SHAPE = {
    p: `<path d="M13 31c0-5 4-6 4.500-12h5c.5 6 4.500 7 4.500 12z"/><circle cx="20" cy="14" r="6.500"/>`,
    r: `<path d="M12 31l2-12h12l2 12z"/><path d="M10 8.500a1 1 0 011-1h3.500a1 1 0 011 1V11h2.500V8.500a1 1 0 011-1h2a1 1 0 011 1V11h2.500V8.500a1 1 0 011-1H29a1 1 0 011 1V17a3 3 0 01-3 3H13a3 3 0 01-3-3z"/>`,
    b: `<path d="M20 8.500c6 4 8.500 8.500 8.500 13 0 4-2 6-3 9.500h-11c-1-3.500-3-5.500-3-9.500 0-4.500 2.500-9 8.500-13z"/><circle cx="20" cy="6.800" r="2.600"/><path class="cut" d="M24.500 11.500l-3 4.500"/>`,
    n: `<path d="M12.500 31c-.5-6 5.500-8 5.500-12.500-2 1.800-4.500 1.800-6 3.300-1.500 1.300-4.500.700-4.500-2C7.500 16 11 13.500 12.500 10l-.5-4.500 4.500 2.700C25 7 31 13.500 31 23c0 3-.5 5.500-1 8z"/>`,
    q: `<path d="M12 31L7.500 14.500l6 4.500L15.500 10l4.500 7.500L24.500 10l2 9 6-4.500L28 31z"/><circle cx="7" cy="12.500" r="2.200"/><circle cx="15" cy="8" r="2.200"/><circle cx="25" cy="8" r="2.200"/><circle cx="33" cy="12.500" r="2.200"/>`,
    k: `<path class="cross" d="M20 4v7.500M16.500 7.200h7"/><path d="M20 14.500c2.500-4.500 12.500-3.500 12.500 3.500 0 5-4.500 7.500-4.500 13H12c0-5.500-4.500-8-4.500-13 0-7 10-8 12.500-3.500z"/>`
}
const FACE = {p: [20, 14, .8], r: [20, 15.500, 1], b: [20, 22, 1], n: [21.500, 15.500, .9], q: [20, 23.500, 1], k: [20, 21.500, 1.100]}

function face(p, eye, cheek) {
    const [x, y, s] = FACE[p]
    return `<g transform="translate(${x} ${y}) scale(${s})" stroke="none"><circle cx="-3" r="1.700" fill="${eye}"/><circle cx="3" r="1.700" fill="${eye}"/>
<circle cx="-2.400" cy="-.6" r=".6" fill="#fff"/><circle cx="3.600" cy="-.6" r=".6" fill="#fff"/>
<circle cx="-5" cy="2.400" r="1.100" fill="${cheek}"/><circle cx="5" cy="2.400" r="1.100" fill="${cheek}"/>
<path d="M-1.300 2q1.300 1.500 2.600 0" fill="none" stroke="${eye}" stroke-width=".9" stroke-linecap="round"/></g>`
}
// colours of one side: fill, line, optional shade (right half, gives the pieces volume), eye + cheek for faces
function side(id, c, set) {
    const fill = c.shade ? `url(#${set}-${id})` : c.fill
    const defs = c.shade ? `<linearGradient id="${set}-${id}" gradientUnits="userSpaceOnUse" x1="8" y1="0" x2="32" y2="6"><stop offset=".56" stop-color="${c.fill}"/><stop offset=".6" stop-color="${c.shade}"/></linearGradient>` : ""
    return defs + Object.keys(SHAPE).map(p => {
        const body = (SHAPE[p] + BASE).replace('class="cut"', `fill="none" stroke="${c.line}" stroke-width="1.800"`)
            .replace('class="cross"', `fill="none" stroke="${c.line}" stroke-width="4.600"`)
        const cross = p === "k" ? `<path d="M20 4v7.500M16.500 7.200h7" stroke="${c.fill}" stroke-width="2" fill="none"/>` : ""
        return `<g id="${id}${p}" fill="${fill}" stroke="${c.line}" stroke-width="${c.width || 1.5}" stroke-linejoin="round" stroke-linecap="round">${body}${cross}${c.eye ? face(p, c.eye, c.cheek) : ""}</g>`
    }).join("")
}
const own = (name, w, b) => ({name, sprite: () =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">${side("w", w, name)}${side("b", b, name)}</svg>`})

// a drawn set in other colours: white from/to, black from/to, outline
const tint = (name, svg, w1, w2, b1, b2, line) => ({name, sprite: () => svg.replace(/#fff\b|#bfd3d7|#7f899b|#1c1c2f|#000\b/g,
    c => ({"#fff": w1, "#bfd3d7": w2, "#7f899b": b1, "#1c1c2f": b2, "#000": line})[c])})
const set = (name, svg) => ({name, sprite: () => svg})

export const PIECES = {
    classic: set("Classic", classic),
    gloss3d: set("Door 404 3D", gloss3d), // our own models: art/3d
    wood3d: set("3D Wood", wood3d),
    staunton: set("Staunton", celtic),
    tournament: set("Tournament", chessnut),
    castle: set("Castle", fantasy),
    modern: set("Modern", spatial),
    paper: set("Papercut", papercut),
    terracotta: set("Terracotta", rhosgfx),
    wooden: tint("Wooden", celtic, "#fbe3b6", "#cf9a56", "#99603a", "#40200f", "#2a1408"),
    bronze: tint("Bronze", celtic, "#f8dc95", "#b27a26", "#747982", "#26282e", "#1b150a"),
    gold: tint("Royal", fantasy, "#ffeeb4", "#d9a437", "#9c2944", "#340915", "#22060d"),
    jade: tint("Jade", celtic, "#fffdf3", "#d9cdaf", "#3b8f72", "#0d3529", "#0a1f19"),
    cobalt: tint("Cobalt", spatial, "#ffffff", "#c6d6ec", "#4a7cc4", "#132c5a", "#0a1530"),
    club: own("Club", {fill: "#fbfbf9", shade: "#dcdad4", line: "#55514c", width: 1.2}, {fill: "#5d5a57", shade: "#474441", line: "#211f1d", width: 1.2}),
    neon: own("Neon", {fill: "#d9fcff", line: "#00b4d8", width: 1.9}, {fill: "#2b0f2a", line: "#ff3d9a", width: 1.9}),
    cute: own("Cute", {fill: "#fffaf0", line: "#7b6250", eye: "#3b2b2b", cheek: "#ffb3b8"}, {fill: "#6a5a86", line: "#2e2444", eye: "#1c1430", cheek: "#ff8fa8"}),
    panda: own("Panda", {fill: "#ffffff", line: "#3a3a3a", eye: "#1a1a1a", cheek: "#ffc2cc"}, {fill: "#3d3d42", line: "#121214", eye: "#ffffff", cheek: "#ff8fa8"}),
    candy: own("Candy", {fill: "#ffe3ec", line: "#d81f59"}, {fill: "#1b7fa0", line: "#07303f"}),
    pumpkin: own("Pumpkin", {fill: "#ffb347", line: "#8a4300", eye: "#4a2300", cheek: "#ff7b3d"}, {fill: "#4b3566", line: "#1d1030", eye: "#ffc14d", cheek: "#9d6ad6"})
}
