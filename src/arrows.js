// Arrows for the right mouse button: they start at the edge of the piece and end in the middle of the target.
// Knight moves are drawn as an L, long side first.
import {Arrows} from "cm-chessboard/src/extensions/arrows/Arrows.js"
import {Svg} from "cm-chessboard/src/lib/Svg.js"

export class BoardArrows extends Arrows {
    drawArrow(arrow) {
        const view = this.chessboard.view, s = view.squareWidth
        const middle = square => { const p = view.squareToPoint(square); return [p.x + s / 2, p.y + s / 2] }
        const a = middle(arrow.from), b = middle(arrow.to)
        const wide = Math.round(Math.abs(b[0] - a[0]) / s), high = Math.round(Math.abs(b[1] - a[1]) / s)
        const corner = wide * high === 2 ? [high > wide ? [a[0], b[1]] : [b[0], a[1]]] : []
        const points = [a, ...corner, b]
        // move `by` from p towards q
        const towards = (p, q, by) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) / d * by, p[1] + (q[1] - p[1]) / d * by] }
        const last = points[points.length - 2], neck = towards(b, last, s * .36)
        const side = [(b[1] - neck[1]) * .7, (neck[0] - b[0]) * .7]
        const line = [towards(a, points[1], s * .36), ...corner, neck]
        const g = Svg.addElement(this.arrowGroup, "g", {class: "arrow " + arrow.type.class, "data-arrow": arrow.from + arrow.to})
        Svg.addElement(g, "polyline", {points: line.join(" "), class: "arrow-line", "stroke-width": s * .21})
        Svg.addElement(g, "polygon", {points: [b, [neck[0] + side[0], neck[1] + side[1]], [neck[0] - side[0], neck[1] - side[1]]].join(" "), class: "arrow-head"})
    }
}
