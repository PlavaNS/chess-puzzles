// Piece sets, 40x40 per piece. "Classic" is the Cburnett set (CC BY-SA 3.0); the others are our own drawings.
import classic from "cm-chessboard/assets/pieces/standard.svg"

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
function draw(colors, withFace) {
    return Object.entries(colors).flatMap(([side, c]) => Object.keys(SHAPE).map(p => {
        const body = (SHAPE[p] + BASE).replace('class="cut"', `fill="none" stroke="${c.line}" stroke-width="1.800"`)
            .replace('class="cross"', `fill="none" stroke="${c.line}" stroke-width="4.600"`)
        const cross = p === "k" ? `<path d="M20 4v7.500M16.500 7.200h7" stroke="${c.fill}" stroke-width="2" fill="none"/>` : ""
        return `<g id="${side}${p}" fill="${c.fill}" stroke="${c.line}" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round">${body}${cross}${withFace ? face(p, c.eye, c.cheek) : ""}</g>`
    })).join("")
}
const svg = inner => `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">${inner}</svg>`

export const PIECES = {
    classic: {name: "Classic", sprite: () => classic},
    cute: {name: "Cute", sprite: () => svg(draw({
        w: {fill: "#fffaf0", line: "#7b6250", eye: "#3b2b2b", cheek: "#ffb3b8"},
        b: {fill: "#6a5a86", line: "#2e2444", eye: "#1c1430", cheek: "#ff8fa8"}}, true))},
    smooth: {name: "Smooth", sprite: () => svg(draw({
        w: {fill: "#fbfbf8", line: "#55524e"}, b: {fill: "#4d4a48", line: "#1f1d1c"}}))},
    candy: {name: "Candy", sprite: () => svg(draw({
        w: {fill: "#ffe3ec", line: "#d81f59"}, b: {fill: "#1b7fa0", line: "#07303f"}}))}
}
