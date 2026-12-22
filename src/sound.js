// Piece sounds, made live with Web Audio: soft sine notes with short decays, so nothing clicks or hisses.
import moveMp3 from "./sfx/move.mp3"
import captureMp3 from "./sfx/capture.mp3"
import checkMp3 from "./sfx/check.mp3"
let ac = null
// recorded set: SFX by Enigmahack, AGPLv3+ (see licenses.txt)
const recorded = {}
const sample = name => (c, t) => {
    if (!recorded[name]) return // still decoding in the first moments after the first tap
    const s = c.createBufferSource(), g = c.createGain()
    s.buffer = recorded[name]
    g.gain.value = 0.7
    s.connect(g).connect(c.destination)
    s.start(t)
}

// one note: pitch glides from f1 to f2 while the volume rises for `up` seconds and fades out over `len`
function note(ctx, t, f1, f2, len, vol, up = 0.005, type = "sine") {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(f1, t)
    o.frequency.exponentialRampToValueAtTime(f2, t + len * 0.55)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + up)
    g.gain.exponentialRampToValueAtTime(0.0008, t + len)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + len + 0.02)
}
const pop = (c, t, f, v = 0.3) => note(c, t, f, f * 1.7, 0.11, v, 0.008)
const bar = (c, t, f, v = 0.28) => { note(c, t, f, f, 0.32, v); note(c, t, f * 4, f * 4, 0.07, v * 0.22) }
const bell = (c, t, f, v = 0.2) => { note(c, t, f, f, 0.7, v); note(c, t, f * 2, f * 2, 0.4, v * 0.35); note(c, t, f * 5.4, f * 5.4, 0.09, v * 0.12) }

// a wooden piece on a wooden board: a tiny bright tick, a short knock and a low body, all without noise
const tock = (c, t, f = 1, v = 1) => {
    note(c, t, 1150 * f, 820 * f, 0.022, 0.1 * v, 0.001)
    note(c, t, 520 * f, 410 * f, 0.05, 0.21 * v, 0.0015, "triangle")
    note(c, t, 205 * f, 160 * f, 0.085, 0.19 * v, 0.002)
}

export const SOUNDS = {
    sfx: {name: "SFX", move: sample("move"), capture: sample("capture"), castle: sample("move"), check: sample("check")},
    club: {name: "Club", move: (c, t) => tock(c, t), capture: (c, t) => { tock(c, t, 1.35, 1.1); tock(c, t + 0.045, 0.85, 0.8) },
        castle: (c, t) => { tock(c, t); tock(c, t + 0.11, 0.94) }, check: (c, t) => { tock(c, t, 1.25); note(c, t + 0.03, 988, 988, 0.2, 0.14) }},
    bubble: {name: "Bubble", move: (c, t) => pop(c, t, 380), capture: (c, t) => { pop(c, t, 520); pop(c, t + 0.075, 330) },
        castle: (c, t) => { pop(c, t, 380); pop(c, t + 0.1, 450) }, check: (c, t) => { pop(c, t, 480); pop(c, t + 0.09, 700) }},
    marimba: {name: "Marimba", move: (c, t) => bar(c, t, 392), capture: (c, t) => { bar(c, t, 523); bar(c, t + 0.08, 392) },
        castle: (c, t) => { bar(c, t, 392); bar(c, t + 0.1, 494) }, check: (c, t) => { bar(c, t, 587); bar(c, t + 0.1, 784) }},
    musicbox: {name: "Music box", move: (c, t) => bell(c, t, 1047), capture: (c, t) => { bell(c, t, 1319); bell(c, t + 0.09, 1047) },
        castle: (c, t) => { bell(c, t, 1047); bell(c, t + 0.1, 1175) }, check: (c, t) => { bell(c, t, 1319); bell(c, t + 0.1, 1568) }},
    drops: {name: "Drops", move: (c, t) => note(c, t, 900, 420, 0.13, 0.26), capture: (c, t) => { note(c, t, 1100, 520, 0.11, 0.26); note(c, t + 0.08, 760, 340, 0.14, 0.26) },
        castle: (c, t) => { note(c, t, 900, 420, 0.13, 0.26); note(c, t + 0.11, 1000, 470, 0.13, 0.26) }, check: (c, t) => { note(c, t, 700, 1300, 0.12, 0.22); note(c, t + 0.1, 900, 1600, 0.13, 0.22) }},
    arcade: {name: "Arcade", move: (c, t) => note(c, t, 330, 440, 0.08, 0.14, 0.003, "triangle"), capture: (c, t) => { note(c, t, 660, 330, 0.08, 0.16, 0.003, "triangle"); note(c, t + 0.07, 440, 220, 0.1, 0.16, 0.003, "triangle") },
        castle: (c, t) => { note(c, t, 330, 440, 0.08, 0.14, 0.003, "triangle"); note(c, t + 0.09, 440, 587, 0.09, 0.14, 0.003, "triangle") }, check: (c, t) => { note(c, t, 659, 659, 0.09, 0.15, 0.003, "triangle"); note(c, t + 0.09, 988, 988, 0.14, 0.15, 0.003, "triangle") }},
    guitar: {name: "Guitar", move: (c, t) => { note(c, t, 196, 196, 0.45, 0.26, 0.004, "triangle"); note(c, t, 392, 392, 0.2, 0.1) }, capture: (c, t) => { note(c, t, 294, 294, 0.4, 0.22, 0.004, "triangle"); note(c, t + 0.07, 196, 196, 0.5, 0.24, 0.004, "triangle") },
        castle: (c, t) => { note(c, t, 196, 196, 0.4, 0.22, 0.004, "triangle"); note(c, t + 0.1, 247, 247, 0.45, 0.22, 0.004, "triangle") }, check: (c, t) => { note(c, t, 294, 294, 0.4, 0.22, 0.004, "triangle"); note(c, t + 0.09, 392, 392, 0.5, 0.22, 0.004, "triangle") }},
    soft: {name: "Soft tap", move: (c, t) => note(c, t, 240, 150, 0.09, 0.42), capture: (c, t) => { note(c, t, 300, 170, 0.09, 0.42); note(c, t + 0.06, 200, 120, 0.1, 0.36) },
        castle: (c, t) => { note(c, t, 240, 150, 0.09, 0.42); note(c, t + 0.1, 240, 150, 0.09, 0.42) }, check: (c, t) => { note(c, t, 330, 260, 0.1, 0.38); note(c, t + 0.08, 440, 350, 0.12, 0.34) }}
}

// browsers allow sound only after the first tap, so the audio starts there
export function unlockSound() {
    if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)()
        for (const [name, bytes] of Object.entries({move: moveMp3, capture: captureMp3, check: checkMp3}))
            ac.decodeAudioData(bytes.slice().buffer).then(b => { recorded[name] = b })
    }
    if (ac.state !== "running") ac.resume()
}
export function playSound(set, kind) {
    if (!ac) return
    if (ac.state !== "running") ac.resume()
    SOUNDS[set][kind](ac, ac.currentTime + 0.01)
}
