// Piece sounds, made live with Web Audio: soft sine notes with short decays, so nothing clicks or hisses.
let ac = null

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

export const SOUNDS = {
    bubble: {name: "Bubble", move: (c, t) => pop(c, t, 380), capture: (c, t) => { pop(c, t, 520); pop(c, t + 0.075, 330) },
        castle: (c, t) => { pop(c, t, 380); pop(c, t + 0.1, 450) }, check: (c, t) => { pop(c, t, 480); pop(c, t + 0.09, 700) }},
    marimba: {name: "Marimba", move: (c, t) => bar(c, t, 392), capture: (c, t) => { bar(c, t, 523); bar(c, t + 0.08, 392) },
        castle: (c, t) => { bar(c, t, 392); bar(c, t + 0.1, 494) }, check: (c, t) => { bar(c, t, 587); bar(c, t + 0.1, 784) }},
    musicbox: {name: "Music box", move: (c, t) => bell(c, t, 1047), capture: (c, t) => { bell(c, t, 1319); bell(c, t + 0.09, 1047) },
        castle: (c, t) => { bell(c, t, 1047); bell(c, t + 0.1, 1175) }, check: (c, t) => { bell(c, t, 1319); bell(c, t + 0.1, 1568) }},
    soft: {name: "Soft tap", move: (c, t) => note(c, t, 240, 150, 0.09, 0.42), capture: (c, t) => { note(c, t, 300, 170, 0.09, 0.42); note(c, t + 0.06, 200, 120, 0.1, 0.36) },
        castle: (c, t) => { note(c, t, 240, 150, 0.09, 0.42); note(c, t + 0.1, 240, 150, 0.09, 0.42) }, check: (c, t) => { note(c, t, 330, 260, 0.1, 0.38); note(c, t + 0.08, 440, 350, 0.12, 0.34) }}
}

// browsers allow sound only after the first tap, so the audio starts there
export function unlockSound() {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)()
    if (ac.state !== "running") ac.resume()
}
export function playSound(set, kind) {
    if (!ac) return
    if (ac.state !== "running") ac.resume()
    SOUNDS[set][kind](ac, ac.currentTime + 0.01)
}
