import {Chess} from "chess.js"
import {Chessboard, COLOR, INPUT_EVENT_TYPE, BORDER_TYPE} from "cm-chessboard/src/Chessboard.js"
import {Markers} from "cm-chessboard/src/extensions/markers/Markers.js"
import {RightClickAnnotator, MARKER_TYPE as DRAWN} from "cm-chessboard/src/extensions/right-click-annotator/RightClickAnnotator.js"
import {BoardArrows} from "./arrows.js"
import {PromotionDialog, PROMOTION_DIALOG_RESULT_TYPE} from "cm-chessboard/src/extensions/promotion-dialog/PromotionDialog.js"
import {playSound, unlockSound, SOUNDS} from "./sound.js"
import {PIECES} from "./pieces.js"

// Puzzle shards (Lichess puzzle database, CC0) are served from their own GitHub Pages site.
const DATA = window.CHESS_DATA_URL || "https://plavans.github.io/chess-puzzles/"
const STORE = "ilwg-chess-v1"
const $ = id => document.getElementById(id)

// ---------- player state (kept in this browser) ----------
const fresh = () => ({r: 1500, rd: 350, solved: 0, failed: 0, streak: 0, best: 0, hist: [], seen: [], skin2: {board: "walnut", pieces: "classic", sound: "club"}})
let me = load()
if (!SOUNDS[me.skin2.sound]) me.skin2.sound = "club" // the saved set was removed from the game
function load() {
    try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(STORE)) || {}) } catch { return fresh() }
}
function save() {
    try { localStorage.setItem(STORE, JSON.stringify(me)) } catch { /* private mode: play without saving */ }
}

// ---------- Glicko rating (player vs. puzzle) ----------
const Q = Math.LN10 / 400
const g = rd => 1 / Math.sqrt(1 + 3 * Q * Q * rd * rd / (Math.PI * Math.PI))
function rate(puzzleRating, win) {
    const gj = g(80)
    const e = 1 / (1 + Math.pow(10, -gj * (me.r - puzzleRating) / 400))
    const d2 = 1 / (Q * Q * gj * gj * e * (1 - e))
    const inv = 1 / (me.rd * me.rd) + 1 / d2
    const delta = Q / inv * gj * ((win ? 1 : 0) - e)
    me.r = Math.max(400, Math.min(3300, me.r + delta))
    me.rd = Math.max(60, Math.sqrt(1 / inv))
    return Math.round(delta)
}

// ---------- puzzle loading ----------
let index = null
const chunkCache = new Map()
async function getIndex() {
    if (!index) {
        const res = await fetch(DATA + "index.json")
        if (!res.ok) throw new Error("index " + res.status)
        index = await res.json()
        index.keys = Object.keys(index.buckets).map(Number).sort((a, b) => a - b)
    }
    return index
}
async function getChunk(bucket, n) {
    const key = bucket + "/" + n
    if (!chunkCache.has(key)) {
        const res = await fetch(`${DATA}d/${bucket}/${n}.txt?v=${index.v}`)
        if (!res.ok) throw new Error("chunk " + key + " " + res.status)
        chunkCache.set(key, (await res.text()).split("\n"))
    }
    return chunkCache.get(key)
}
function nearestBucket(target) {
    const want = Math.floor(target / index.step) * index.step
    return index.keys.reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a)
}
async function nextPuzzle() {
    await getIndex()
    const seen = new Set(me.seen)
    for (let tries = 0; tries < 6; tries++) {
        const bucket = nearestBucket(me.r + (Math.random() * 200 - 80))
        const lines = await getChunk(bucket, Math.floor(Math.random() * index.buckets[bucket]))
        const fresh = lines.filter(l => l && !seen.has(l.slice(0, l.indexOf("|"))))
        if (fresh.length) {
            const [id, fen, moves, rating, tags] = fresh[Math.floor(Math.random() * fresh.length)].split("|")
            return {id, fen: fen + " 0 1", moves: moves.split(" "), rating: +rating,
                themes: tags.split(".").map(t => index.themes[parseInt(t, 36)])}
        }
    }
    throw new Error("no unseen puzzle found")
}

// ---------- engine (Stockfish, loaded only when analysis starts) ----------
let engine = null
function engineMove(fen) {
    if (!engine) {
        engine = new Worker("engine/stockfish-19-lite-single.js")
        engine.postMessage("uci")
    }
    return new Promise(resolve => {
        engine.onmessage = e => {
            const line = String(e.data)
            if (line.startsWith("bestmove")) resolve(line.split(" ")[1])
        }
        engine.postMessage("ucinewgame")
        engine.postMessage("position fen " + fen)
        engine.postMessage("go movetime 700")
    })
}

// ---------- board + square marks (chess.com style) ----------
const MK = {
    last: {class: "mk-last", slice: "markerSquare"},
    sel: {class: "mk-sel", slice: "markerSquare"},
    hint: {class: "mk-hint", slice: "markerSquare"},
    ok: {class: "mk-ok", slice: "markerSquare"},
    bad: {class: "mk-bad", slice: "markerSquare"},
    okBadge: {class: "mk-badge", slice: "badgeOk", position: "above"},
    badBadge: {class: "mk-badge", slice: "badgeBad", position: "above"},
    over: {class: "mk-over", slice: "markerSquare", position: "above"},
    dot: {class: "mk-dot", slice: "markerDot", position: "above"},
    ring: {class: "mk-ring", slice: "markerCircle", position: "above"}
}
// The board draws pieces from the sprite in this element; filling it here lets the set change at any time.
const sprite = document.createElement("div")
sprite.id = "cm-chessboard-sprite"
sprite.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"
sprite.setAttribute("aria-hidden", "true")
document.body.append(sprite)
function applySkin() {
    document.documentElement.dataset.board = me.skin2.board
    sprite.innerHTML = PIECES[me.skin2.pieces].sprite()
}
applySkin()

// right mouse button: drag draws an arrow, a click marks the square; the marks fill the whole square here
for (const t of Object.values(DRAWN)) t.slice = "markerSquare"
const board = new Chessboard($("board"), {
    position: "8/8/8/8/8/8/8/8 w - - 0 1",
    assetsUrl: "./assets/",
    style: {borderType: BORDER_TYPE.none, showCoordinates: false, animationDuration: 180},
    extensions: [{class: Markers, props: {autoMarkers: null}}, {class: PromotionDialog}, {class: BoardArrows}, {class: RightClickAnnotator}]
})
// letters and numbers around the board, turned with it
function drawCoordinates(color) {
    const row = text => [...(color === COLOR.white ? text : [...text].reverse())].map(c => `<span>${c}</span>`).join("")
    $("ranks").innerHTML = row("87654321")
    $("files").innerHTML = row("abcdefgh")
}
drawCoordinates(COLOR.white)
const clearMarks = () => { board.removeMarkers(); board.removeArrows() }
$("board").addEventListener("mousedown", e => { if (e.button === 0) board.setAnnotations({}) }) // a left click wipes the drawing
const clearInputMarks = () => { board.removeMarkers(MK.sel); board.removeMarkers(MK.dot); board.removeMarkers(MK.ring); board.removeMarkers(MK.over) }
function showTargets(square) {
    clearInputMarks()
    board.removeMarkers(MK.hint, square)
    board.addMarker(MK.sel, square)
    for (const m of game.moves({square, verbose: true})) {
        if (m.promotion && m.promotion !== "q") continue
        board.addMarker(m.captured ? MK.ring : MK.dot, m.to)
    }
}
function markLastMove(from, to) {
    board.removeMarkers(MK.last)
    if (from) { board.addMarker(MK.last, from); board.addMarker(MK.last, to) }
}

// ---------- puzzle timer ----------
let tStart = 0, tTick = null
const fmt = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` }
const showTime = () => { $("timer").textContent = fmt(performance.now() - tStart) }
function timerStart() {
    timerStop()
    tStart = performance.now()
    showTime()
    tTick = setInterval(showTime, 250)
}
function timerStop() {
    if (tTick) { clearInterval(tTick); tTick = null; showTime() }
}

// ---------- game state ----------
// mode: "load" | "puzzle" | "busy" | "done" | "analysis" | "thinking"
// line = every position so far, ply = the game position, view = the position on screen (Back / Forward)
let mode = "load", game, pz, step, playerColor, usedHint, line = [], ply = 0, view = 0, retry = false
const wait = ms => new Promise(r => setTimeout(r, ms))
const uci = m => m.from + m.to + (m.promotion || "")
const sideName = c => c === COLOR.white ? "White" : "Black"

function moveSound(m) {
    if (me.mute) return
    playSound(me.skin2.sound, game.isCheck() ? "check" : m.captured ? "capture" : m.flags.includes("k") || m.flags.includes("q") ? "castle" : "move")
}
async function playUci(u, animated = true) {
    const m = game.move({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]})
    line.length = ply + 1
    line.push({fen: game.fen(), from: m.from, to: m.to})
    view = ++ply
    moveSound(m)
    clearMarks()
    markLastMove(m.from, m.to)
    await board.setPosition(game.fen(), animated)
    setButtons()
    return m
}
let sliding = null
async function slide() { // clicks during a slide only change the target, so fast stepping never queues up
    let shown
    do {
        shown = view
        await board.setPosition(line[shown].fen, true)
    } while (shown !== view)
    sliding = null
}
async function showPosition(n) {
    view = Math.max(0, Math.min(line.length - 1, n))
    clearMarks()
    markLastMove(line[view].from, line[view].to)
    setButtons()
    sliding = sliding || slide()
    await sliding
}

function goal() {
    const t = pz.themes, has = x => t.includes(x)
    const mate = t.map(x => /^mateIn(\d)$/.exec(x)).find(Boolean)
    if (mate) return +mate[1] === 1 ? "One move ends the game. Spot the mate." : `Mate in ${mate[1]} is on the board. Find it.`
    if (has("mate")) return "The king has nowhere to run. Finish the game."
    if (has("equality")) return "You are in trouble. Find the move that saves you."
    if (has("crushing")) return "There is a knockout move here. Find it."
    if (has("endgame")) return "Few pieces left. Every move counts."
    return "Find the move that gives you the upper hand."
}

async function setUp() {
    step = 0
    usedHint = 0
    game = new Chess(pz.fen)
    line = [{fen: pz.fen}]
    ply = view = 0
    playerColor = game.turn() === "w" ? COLOR.black : COLOR.white // the first move is the opponent's
    board.disableMoveInput()
    clearMarks()
    drawCoordinates(playerColor)
    await board.setOrientation(playerColor)
    await board.setPosition(game.fen(), false)
    await wait(400)
    await playUci(pz.moves[0])
    step = 1
    mode = "puzzle"
    say(`${sideName(playerColor)} to move`, goal(), "", playerColor)
    setButtons()
    board.enableMoveInput(onInput, playerColor)
}
async function start() {
    mode = "load"
    retry = false
    timerStop()
    $("timer").textContent = "0:00"
    $("pinfo").textContent = ""
    render()
    say("Loading puzzle…", "", "")
    setButtons()
    board.disableMoveInput()
    try {
        pz = await nextPuzzle()
    } catch (e) {
        console.error(e)
        say("No puzzle loaded", "Check your connection, then press Next.", "bad")
        $("acts").inert = false
        for (const b of $("acts").children) b.hidden = b.id !== "next"
        return
    }
    if (location.search.includes("test")) window.__pz = pz
    await setUp()
    timerStart()
}
async function tryAgain() { // practice run of the same puzzle, the rating does not change again
    if (mode !== "done" && mode !== "analysis") return
    mode = "load"
    retry = true
    setButtons()
    await setUp()
}

function onInput(event) {
    const busy = (mode !== "puzzle" && mode !== "analysis") || view !== ply
    switch (event.type) {
        case INPUT_EVENT_TYPE.moveInputStarted: {
            if (busy || !game.moves({square: event.squareFrom}).length) return false
            showTargets(event.squareFrom)
            return true
        }
        case INPUT_EVENT_TYPE.movingOverSquare:
            board.removeMarkers(MK.over)
            if (event.squareTo && event.squareTo !== event.squareFrom) board.addMarker(MK.over, event.squareTo)
            return true
        case INPUT_EVENT_TYPE.moveInputCanceled:
            clearInputMarks()
            return true
        case INPUT_EVENT_TYPE.validateMoveInput: {
            const from = event.squareFrom, to = event.squareTo
            const legal = game.moves({square: from, verbose: true}).filter(m => m.to === to)
            clearInputMarks()
            if (!legal.length) return false
            if (legal.some(m => m.promotion)) {
                board.showPromotionDialog(to, game.turn(), r => {
                    if (r.type === PROMOTION_DIALOG_RESULT_TYPE.pieceSelected) userMove(from + to + r.piece.charAt(1))
                    else board.setPosition(game.fen(), false)
                })
                return true
            }
            userMove(from + to)
            return true
        }
    }
    return true
}
function userMove(u) {
    if (mode === "puzzle") return puzzleMove(u)
    if (mode === "analysis") return analysisMove(u)
}

async function puzzleMove(u) {
    mode = "busy"
    board.disableMoveInput()
    const m = await playUci(u, false)
    const last = step === pz.moves.length - 1
    if (uci(m) === pz.moves[step] || (last && game.isCheckmate())) {
        step++
        if (step >= pz.moves.length) { // the tick only when the whole puzzle is done
            board.addMarker(MK.ok, m.to)
            board.addMarker(MK.okBadge, m.to)
            return finish(true)
        }
        say("Good move!", "Keep going.", "good")
        await wait(500)
        await playUci(pz.moves[step])
        step++
        mode = "puzzle"
        say(`${sideName(playerColor)} to move`, "What comes next?", "", playerColor)
        setButtons()
        board.enableMoveInput(onInput, playerColor)
        return
    }
    board.addMarker(MK.bad, m.to)
    board.addMarker(MK.badBadge, m.to)
    await wait(900)
    game.undo()
    line.length = ply
    ply--
    await showPosition(ply)
    finish(false)
}

function finish(win, gaveUp = false) {
    timerStop()
    const clean = win && !usedHint
    if (!retry) {
        const before = Math.round(me.r)
        rate(pz.rating, clean)
        if (clean) { me.solved++; me.streak++; me.best = Math.max(me.best, me.streak) } else { me.failed++; me.streak = 0 }
        me.hist.push([Date.now(), Math.round(me.r)])
        if (me.hist.length > 3000) me.hist.splice(0, me.hist.length - 3000)
        me.seen.push(pz.id)
        if (me.seen.length > 5000) me.seen.splice(0, me.seen.length - 5000)
        save()
        render(before)
    }
    if (clean) say("Solved!", retry ? "You got it this time." : me.streak > 1 ? `${me.streak} in a row!` : "Nicely done.", "good")
    else if (win) say("Solved with a hint", retry ? "You got it this time." : "With a hint it counts as a miss.", "")
    else if (gaveUp) say("Solution", "Watch the winning line.", "bad")
    else say("Not this one", "Try again, or look at the solution.", "bad")
    $("pinfo").innerHTML = `Puzzle rating <b>${pz.rating}</b>`
    mode = "done"
    setButtons()
}

async function showSolution() {
    if (mode === "puzzle") finish(false, true) // giving up counts as a miss
    if (mode !== "done") return
    mode = "busy"
    board.disableMoveInput()
    setButtons()
    if (view !== ply) await showPosition(ply)
    while (step < pz.moves.length) {
        await wait(500)
        await playUci(pz.moves[step])
        step++
    }
    mode = "done"
    setButtons()
}

async function hint() {
    if (mode !== "puzzle") return
    if (view !== ply) await showPosition(ply)
    const u = pz.moves[step]
    usedHint++
    board.removeMarkers(MK.hint)
    board.addMarker(MK.hint, u.slice(0, 2))
    if (usedHint > 1) board.addMarker(MK.hint, u.slice(2, 4))
    say("Hint", usedHint > 1 ? "Move it to the marked square." : "Move the marked piece.", "", playerColor)
}

// ---------- analysis: play any move from any position, the computer answers ----------
const sayAnalysis = () => say("Analysis", game.isCheckmate() ? "Checkmate." : game.isGameOver() ? "The game is over." :
    "Play any move and the computer answers.", "", game.turn())
async function startAnalysis() {
    if (mode !== "done") return
    mode = "analysis"
    await goTo(view)
}
async function goTo(n) {
    await showPosition(n)
    if (mode !== "analysis") return
    ply = view
    game = new Chess(line[ply].fen)
    sayAnalysis()
    board.disableMoveInput()
    board.enableMoveInput(onInput)
}
async function analysisMove(u) {
    mode = "thinking"
    board.disableMoveInput()
    await playUci(u, false)
    if (!game.isGameOver()) {
        say("Analysis", "Computer is thinking…", "", game.turn())
        const best = await engineMove(game.fen())
        await playUci(best)
    }
    mode = "analysis"
    sayAnalysis()
    setButtons()
    board.enableMoveInput(onInput)
}

// ---------- UI ----------
function setButtons() {
    // while a move plays or a puzzle loads the buttons stay where they are and only stop reacting
    $("acts").inert = mode === "load" || mode === "busy" || mode === "thinking"
    if ($("acts").inert) return
    const show = (id, on) => { $(id).hidden = !on }
    const over = mode === "done" || mode === "analysis"
    show("hint", mode === "puzzle")
    show("solution", mode === "puzzle" || (mode === "done" && step < pz.moves.length))
    show("retry", over)
    show("analyze", mode === "done")
    show("next", over)
    const nav = mode === "puzzle" || over
    $("acts").classList.toggle("done", mode === "done") // the arrows lose their labels to make room
    $("back").disabled = !nav || view === 0
    $("fwd").disabled = !nav || view >= line.length - 1
}
function say(title, text, cls, side) {
    $("status").textContent = title
    $("msg").textContent = text
    $("bubble").className = "bubble " + cls
    $("side").className = "side" + (side ? " " + side : "")
}
function render(before) {
    const r = Math.round(me.r)
    $("rating").textContent = r
    const d = before == null ? null : r - before
    $("delta").textContent = d == null ? "" : (d >= 0 ? "+" : "") + d
    $("delta").className = "delta " + (d >= 0 ? "up" : "down")
    $("solved").textContent = me.solved
    $("failed").textContent = me.failed
    $("streak").textContent = me.streak
    $("best").textContent = me.best
    const total = me.solved + me.failed
    $("acc").textContent = total ? Math.round(me.solved * 100 / total) + "%" : "–"
    drawChart()
}

const SHOWN = 30 // puzzles on the rating graph
function drawChart() {
    const cv = $("chart"), dpr = window.devicePixelRatio || 1
    const w = cv.clientWidth, h = cv.clientHeight
    cv.width = w * dpr; cv.height = h * dpr
    const c = cv.getContext("2d")
    c.scale(dpr, dpr)
    const css = getComputedStyle(document.documentElement)
    const col = n => css.getPropertyValue(n).trim()
    const pts = [1500, ...me.hist.map(p => p[1])].slice(-SHOWN - 1)
    const lo = Math.floor((Math.min(...pts) - 15) / 20) * 20, hi = Math.ceil((Math.max(...pts) + 15) / 20) * 20
    const L = 42, R = 8, T = 9, B = 9
    const x = i => L + 6 + (w - L - R - 6) * i / Math.max(10, pts.length - 1)
    const y = v => T + (h - T - B) * (1 - (v - lo) / (hi - lo))
    c.font = "12px system-ui, sans-serif"
    c.textBaseline = "middle"
    for (const v of [hi, (hi + lo) / 2, lo]) {
        c.fillStyle = col("--muted")
        c.fillText(Math.round(v), 0, y(v))
        c.strokeStyle = col("--line")
        c.beginPath(); c.moveTo(L, y(v)); c.lineTo(w, y(v)); c.stroke()
    }
    c.beginPath()
    pts.forEach((v, i) => i ? c.lineTo(x(i), y(v)) : c.moveTo(x(i), y(v)))
    c.strokeStyle = col("--cyan"); c.lineWidth = 2; c.lineJoin = "round"; c.stroke()
    pts.forEach((v, i) => {
        c.beginPath(); c.arc(x(i), y(v), i === pts.length - 1 ? 4.5 : 3, 0, 7)
        c.fillStyle = !i ? col("--muted") : v >= pts[i - 1] ? col("--good") : col("--bad")
        c.fill()
    })
}

// ---------- buttons + keys ----------
const step1 = d => {
    if (mode === "analysis") goTo(view + d)
    else if (mode === "puzzle" || mode === "done") showPosition(view + d)
}
$("next").onclick = start
$("solution").onclick = showSolution
$("hint").onclick = hint
$("retry").onclick = tryAgain
$("analyze").onclick = startAnalysis
$("back").onclick = () => step1(-1)
$("fwd").onclick = () => step1(1)
document.addEventListener("keydown", e => {
    if ($("settings").open) return
    if (e.key === "ArrowLeft") { e.preventDefault(); step1(-1) }
    if (e.key === "ArrowRight") { e.preventDefault(); step1(1) }
})
$("reset").onclick = () => {
    if (confirm("Reset your rating and statistics?")) { me = {...fresh(), skin2: me.skin2, mute: me.mute}; save(); render() }
}
const drawMute = () => { $("mute").classList.toggle("off", !!me.mute); $("mute").setAttribute("aria-pressed", String(!!me.mute)) }
$("mute").onclick = () => { me.mute = !me.mute; save(); drawMute() }

// ---------- settings: board, pieces, sounds ----------
const BOARDS = {walnut: "Classic", oak: "Oak", rosewood: "Rosewood", ebony: "Ebony", marble: "Marble", emerald: "Emerald", onyx: "Onyx", slate: "Slate", steel: "Steel",
    club: "Club green", forest: "Forest", olive: "Olive", blue: "Blue", ocean: "Ocean", ice: "Ice", night: "Night", graphite: "Graphite", paper: "Paper", coffee: "Coffee",
    burgundy: "Burgundy", cherry: "Cherry", maple: "Maple", sand: "Sand", mint: "Mint", lilac: "Lilac", coral: "Coral", neon: "Neon", candy: "Candy", pumpkin: "Pumpkin"}
const samples = set => { // a white knight and a black king as the button picture
    const all = new DOMParser().parseFromString(PIECES[set].sprite(), "image/svg+xml"), xml = el => new XMLSerializer().serializeToString(el)
    const shared = [...all.querySelectorAll("svg > linearGradient")].map(xml).join("")
    return `<i class="pair">${["wn", "bk"].map(id => `<img alt="" src="data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="2 1 36 38">${shared}${xml(all.getElementById(id))}</svg>`)}">`).join("")}</i>`
}
function options(kind, items, picture) {
    $("set-" + kind).innerHTML = Object.entries(items).map(([id, name]) =>
        `<button data-id="${id}" aria-pressed="${me.skin2[kind] === id}">${picture(id)}<span>${name}</span></button>`).join("")
    $("set-" + kind).onclick = e => {
        const b = e.target.closest("button")
        if (!b) return
        me.skin2[kind] = b.dataset.id
        for (const x of $("set-" + kind).children) x.setAttribute("aria-pressed", String(x === b))
        if (kind === "sound") {
            me.mute = false
            drawMute()
            playSound(me.skin2.sound, "move")
            setTimeout(() => playSound(me.skin2.sound, "capture"), 420)
        } else applySkin()
        save()
    }
}
const names = o => Object.fromEntries(Object.entries(o).map(([id, x]) => [id, x.name]))
options("board", BOARDS, id => `<i class="sw" data-board="${id}"></i>`)
options("pieces", names(PIECES), samples)
options("sound", names(SOUNDS), () => `<svg class="ico" viewBox="0 0 24 24"><path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/></svg>`)
$("gear").onclick = () => $("settings").showModal()
$("settings").onclick = e => { if (e.target === $("settings")) $("settings").close() } // tap outside the panel

$("fs").hidden = !(document.fullscreenEnabled || document.webkitFullscreenEnabled)
$("fs").onclick = () => {
    const el = document.documentElement
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document)
    else (el.requestFullscreen || el.webkitRequestFullscreen).call(el)
}
// inside the portal's player its own close button sits in the top right corner
if (window.self !== window.top) document.body.classList.add("framed")
document.addEventListener("pointerdown", unlockSound, {once: true})
window.addEventListener("resize", drawChart)
drawMute()
start()
