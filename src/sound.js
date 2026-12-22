// Piece sounds: short recorded wood hits (CC0, OpenGameArt "100 CC0 metal and wood SFX" by rubberduck),
// decoded once and played through Web Audio so they start without delay.
let ac = null
const buffers = {}
let loading = null

function load() {
    if (loading) return loading
    ac = new (window.AudioContext || window.webkitAudioContext)()
    loading = Promise.all(["move", "capture", "check"].map(async name => {
        const res = await fetch(`sounds/${name}.wav`)
        buffers[name] = await ac.decodeAudioData(await res.arrayBuffer())
    }))
    return loading
}

function play(name, delay = 0) {
    const src = ac.createBufferSource()
    src.buffer = buffers[name]
    src.connect(ac.destination)
    src.start(ac.currentTime + delay)
}

export async function playSound(kind) {
    try {
        await load()
        if (ac.state === "suspended") await ac.resume()
        if (kind === "castle") { play("move"); play("move", 0.1) }
        else play(buffers[kind] ? kind : "move")
    } catch (e) { console.warn("sound", e) }
}

// start decoding early so the first move already has sound
export function preloadSounds() { try { load() } catch { /* no audio */ } }
