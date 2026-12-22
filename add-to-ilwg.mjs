// Adds (or updates) the Chess Puzzles entry in GamePortal/data/our-games.json.
import fs from "node:fs"
const f = "../../GamePortal/data/our-games.json"
const games = JSON.parse(fs.readFileSync(f, "utf8"))
const entry = {
  slug: "chess-puzzles",
  title: "Chess Puzzles",
  studio: "Door 404",
  studioUrl: "https://www.escaperoom.co.rs/",
  short: "Over 6 million rated chess puzzles from real games. Find the best move, raise your rating and watch your progress graph climb.",
  description: "Chess Puzzles puts more than 6 million rated tactics in your browser, every one taken from a real game and checked by an engine. Each puzzle starts right after your opponent's move: find the best reply and play the whole winning line, from a quick mate in one to long combinations with sacrifices, forks, pins, skewers and endgame tricks. You start at a rating of 1500 and it moves after every puzzle, up when you solve it and down when you miss, so the next puzzle always fits your level. Keep a streak going, check your accuracy and follow your rating on the progress graph as it grows. Your rating, statistics and graph are saved in your browser, so you can come back any time and pick up where you left off. Pick your look in the settings: 29 boards in wood, marble, slate and plain colours, 20 piece sets, two of them in 3D, and 25 move sounds.",
  instructions: "Your opponent makes the first move, then it is your turn. Drag a piece or click it and then click the square to move. Play the best move; in longer puzzles the opponent answers and you keep going until the line is finished. After a wrong move press Try again to play the puzzle once more, Solution to see the right line or Analysis to play any move against the computer. Hint marks the piece to move, but the puzzle then counts as a miss. Solved puzzles raise your rating, missed ones lower it, and the next puzzle is picked close to your rating.",
  category: "puzzle",
  tags: ["Chess", "Board", "Logic", "Brain", "Puzzle"],
  embed: "/play/chess-puzzles/",
  gmEmbedUrl: null,
  thumb: "/assets/our/chess-puzzles-thumb.jpg?v=5",
  cover: "/assets/our/chess-puzzles-cover.jpg?v=5",
  screens: ["desktop", "rosewood", "emerald", "settings", "mobile", "slate"].map(n => `/assets/our/chess-puzzles-${n}.jpg?v=5`),
  orientation: "landscape"
}
const i = games.findIndex(g => g.slug === entry.slug)
if (i >= 0) games[i] = entry; else games.push(entry)
fs.writeFileSync(f, JSON.stringify(games, null, 2) + "\n")
console.log(i >= 0 ? "updated" : "added", games.length, "games")
