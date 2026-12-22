// Synthetic knocks. A real piece on a board is a very short burst (about 15 ms) of filtered noise
// that makes the body ring in a few damped tones. No recordings are used.
// modes: [Hz, decay ms, level]; noise: [centre Hz, Q, decay ms, level]; loud: peak of the finished sound.
export const KNOCKS = {
    club: {name: "Club", modes: [[615, 4.5, 1], [470, 5, .4], [845, 4, .5], [1080, 3.5, .3], [92, 15, .1]], noise: [950, .8, 3, 1.1], loud: .7},
    board: {name: "Tournament", modes: [[520, 8, 1], [365, 10, .6], [760, 6, .5], [1210, 4, .25], [85, 28, .22]], noise: [750, .7, 4, .8], loud: .7},
    oak: {name: "Oak", modes: [[390, 11, 1], [250, 14, .6], [655, 8, .5], [980, 5, .25], [78, 32, .3]], noise: [600, .7, 5, .7], loud: .7},
    walnut: {name: "Walnut", modes: [[290, 13, 1], [185, 18, .7], [505, 9, .45], [820, 6, .18], [70, 36, .35]], noise: [450, .7, 6, .6], loud: .75},
    boxwood: {name: "Boxwood", modes: [[890, 7, 1], [660, 7, .5], [1330, 5, .5], [1900, 4, .25], [110, 15, .1]], noise: [1500, .7, 3, .8], loud: .6},
    bamboo: {name: "Bamboo", modes: [[740, 18, 1], [1120, 13, .4], [2050, 7, .2], [370, 12, .25]], noise: [1300, .8, 4, .5], loud: .55},
    magnet: {name: "Magnetic", modes: [[1450, 5, 1], [980, 6, .7], [2300, 4, .5], [180, 14, .25]], noise: [2600, .7, 2, 1], loud: .55},
    plastic: {name: "Plastic", modes: [[1180, 6, 1], [1720, 5, .6], [820, 7, .5], [2650, 4, .3]], noise: [2200, .7, 3, .7], loud: .5},
    marble: {name: "Marble", modes: [[1980, 14, 1], [1290, 11, .6], [3150, 9, .4], [560, 9, .4]], noise: [3000, .7, 2.5, .6], loud: .45},
    slate: {name: "Slate", modes: [[1360, 9, 1], [870, 9, .7], [2240, 6, .4], [430, 10, .4]], noise: [2400, .6, 5, .9], loud: .5},
    glass: {name: "Glass", modes: [[2350, 45, 1], [3720, 30, .4], [5300, 18, .2], [1180, 14, .25]], noise: [4200, .8, 2, .35], loud: .32},
    ceramic: {name: "Ceramic", modes: [[1650, 26, 1], [2480, 18, .45], [990, 14, .4], [4100, 9, .2]], noise: [3000, .7, 2.5, .4], loud: .38},
    steel: {name: "Steel", modes: [[1760, 60, 1], [2910, 40, .4], [4480, 22, .2], [640, 12, .4]], noise: [3500, .7, 2, .4], loud: .32},
    coin: {name: "Coin", modes: [[4150, 60, 1], [6020, 42, .5], [2740, 25, .35]], noise: [5000, .8, 2, .35], loud: .25},
    felt: {name: "Felt", modes: [[210, 14, 1], [330, 9, .5], [105, 24, .6]], noise: [380, .6, 9, .8], loud: .75},
    leather: {name: "Leather", modes: [[270, 9, .8], [160, 16, .8], [430, 6, .3]], noise: [900, .5, 9, .9], loud: .7},
    paper: {name: "Paper", modes: [[420, 5, .3]], noise: [2700, .5, 14, 1], loud: .42},
    keyboard: {name: "Keyboard", modes: [[1560, 4, 1], [720, 6, .7], [2900, 3, .5], [230, 9, .3]], noise: [3200, .6, 3, 1], loud: .5}
}
// hits: [start ms, level, pitch] of each kind of move
const HITS = {
    move: [[0, 1, 1]],
    capture: [[0, 1, 1.7], [31, .4, 1.35]],
    castle: [[0, 1, 1], [115, .9, .93]],
    check: [[0, .8, 1.15], [70, 1, 1.45]]
}

export function render(knock, kind, rate) {
    const hits = HITS[kind], longest = Math.max(knock.noise[2], ...knock.modes.map(m => m[1]))
    const out = new Float32Array(Math.ceil(rate * (hits[hits.length - 1][0] + longest * 8 + 5) / 1000))
    let seed = 7
    const random = () => { seed = seed * 16807 % 2147483647; return seed / 1073741823.5 - 1 }
    for (const [at, level, pitch] of hits) {
        const start = Math.round(at * rate / 1000)
        for (const [hz, decay, amp] of knock.modes) {
            const w = 2 * Math.PI * hz * pitch / rate, d = decay * rate / 1000
            if (hz * pitch < rate / 2) for (let i = 0; start + i < out.length; i++) out[start + i] += level * amp * Math.sin(w * i) * Math.exp(-i / d)
        }
        // noise through the same band-pass twice, so little hiss is left
        const [hz, q, decay, amp] = knock.noise
        const w = 2 * Math.PI * Math.min(hz * pitch, rate * .4) / rate, a = Math.sin(w) / (2 * q), d = decay * rate / 1000
        const band = () => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x => {
            const y = (a * (x - x2) + 2 * Math.cos(w) * y1 - (1 - a) * y2) / (1 + a)
            x2 = x1; x1 = x; y2 = y1; y1 = y
            return y
        } }
        const first = band(), second = band()
        for (let i = 0; start + i < out.length; i++) out[start + i] += level * amp * 3 * second(first(random() * Math.exp(-i / d)))
    }
    const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0), fade = rate * .004
    for (let i = 0; i < out.length; i++) out[i] *= knock.loud / peak * Math.min(1, (out.length - i) / fade)
    return out
}
