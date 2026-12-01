import { graph, totals, validate, type Puzzle, type Graph } from "./engine";
import { bridgeArt, island, resident } from "./art";
import { STYLES } from "./content";
const NS = "http://www.w3.org/2000/svg";
type Actor = {
  node: number;
  next: number;
  edge: number;
  t: number;
  wait: number;
  el: SVGGElement;
  kind: number;
};
export class Board {
  root: HTMLElement;
  p: Puzzle;
  g: Graph;
  values: number[];
  points: { x: number; y: number }[];
  radius: number;
  svg: SVGSVGElement;
  selected: number | null = null;
  motion: boolean;
  frame = 0;
  last = 0;
  actors: Actor[] = [];
  won = false;
  drag: number | null = null;
  style: (typeof STYLES)[number];
  onMove: (edge: number, reverse: boolean) => void;
  onMessage: (s: string) => void;
  constructor(
    root: HTMLElement,
    p: Puzzle,
    values: number[],
    style: string,
    kind: number,
    motion: boolean,
    onMove: (e: number, r: boolean) => void,
    onMessage: (s: string) => void,
  ) {
    this.root = root;
    this.p = p;
    this.g = graph(p);
    this.values = values.slice();
    this.motion = motion;
    this.style = STYLES.find((s) => s.id === style) || STYLES[0];
    this.onMove = onMove;
    this.onMessage = onMessage;
    const xs = p.islands.map((n) => n.x),
      ys = p.islands.map((n) => n.y),
      minx = Math.min(...xs),
      maxx = Math.max(...xs),
      miny = Math.min(...ys),
      maxy = Math.max(...ys);
    const sx = Math.min(210, 700 / Math.max(1, maxx - minx)),
      sy = Math.min(180, 450 / Math.max(1, maxy - miny));
    this.points = p.islands.map((n) => ({
      x: 450 + (n.x - (minx + maxx) / 2) * sx,
      y: 310 + (n.y - (miny + maxy) / 2) * sy,
    }));
    this.radius = Math.min(
      p.islands.length < 5 ? 64 : 44,
      sx * 0.34,
      sy * 0.35,
    );
    const r = this.radius;
    root.innerHTML = `<svg class="puzzle-board" viewBox="0 0 900 650" aria-label="Bridge puzzle, ${p.islands.length} islands"><defs><radialGradient id="badge-fill"><stop stop-color="#274b49"/><stop offset="1" stop-color="#132f34"/></radialGradient></defs><g class="ghost-layer">${this.g.edges
      .map((e, i) => {
        const a = this.points[e.a],
          b = this.points[e.b];
        return `<path class="ghost" data-guide="${i}" d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`;
      })
      .join(
        "",
      )}</g><g class="bridges-layer">${this.g.edges.map((_, i) => `<g data-bridge="${i}" pointer-events="none"></g>`).join("")}</g><g class="overpasses-layer" pointer-events="none"></g><g class="land-layer">${this.points.map((n, i) => `<g data-land="${i}">${island(n.x, n.y, r, Number(root.dataset.region) || 0, i)}</g>`).join("")}</g><g class="citizens-layer" pointer-events="none"></g><g class="hit-layer">${this.g.edges
      .map((e, i) => {
        const a = this.points[e.a],
          b = this.points[e.b];
        return `<path class="bridge-hit" data-edge="${i}" d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke-width="${Math.max(24, r * 0.6)}"/>`;
      })
      .join("")}</g><g class="node-layer">${p.islands
      .map((n, i) => {
        const q = this.points[i];
        return `<g class="node" data-node="${i}" role="button" tabindex="0" aria-label="Island ${i + 1}: 0 of ${n.n} bridges" transform="translate(${q.x} ${q.y})"><circle class="selection-ring" r="${r * 0.78}"/><circle class="node-face" r="${r * 0.59}" fill="url(#badge-fill)"/><text class="node-number" y="1" font-size="${Math.max(24, r * 0.69)}">${n.n}</text><g class="node-tally" transform="translate(0 ${r * 0.83})"><rect x="-22" y="-9" width="44" height="18" rx="9"/><text y="1">0 / ${n.n}</text></g><circle class="node-touch" r="${Math.max(25, r * 0.76)}" fill="transparent"/></g>`;
      })
      .join(
        "",
      )}</g><g class="celebration-layer" pointer-events="none"></g></svg>`;
    this.svg = root.querySelector("svg")!;
    this.svg.addEventListener("pointerdown", (e) => {
      const n = (e.target as Element).closest("[data-node]");
      if (n) {
        this.drag = Number(n.getAttribute("data-node"));
        e.preventDefault();
      }
    });
    this.svg.addEventListener("pointerup", (e) => {
      const el = document.elementFromPoint(e.clientX, e.clientY),
        n = el?.closest("[data-node]");
      if (n) {
        const target = Number(n.getAttribute("data-node"));
        if (this.drag !== null && this.drag !== target) {
          this.selected = this.drag;
          this.pick(target, e.shiftKey);
        } else this.pick(target, e.shiftKey);
      } else {
        const edge = el?.closest("[data-edge]");
        if (edge && this.values[Number(edge.getAttribute("data-edge"))] > 0) {
          this.onMove(Number(edge.getAttribute("data-edge")), e.shiftKey);
          this.clearSelection();
        } else this.clearSelection();
      }
      this.drag = null;
    });
    this.svg.addEventListener("pointercancel", () => (this.drag = null));
    this.svg.addEventListener("keydown", (e) => {
      const n = (e.target as Element).closest("[data-node]");
      if ((e.key === "Enter" || e.key === " ") && n) {
        e.preventDefault();
        this.pick(Number(n.getAttribute("data-node")), e.shiftKey);
      }
      if (e.key === "Escape") this.clearSelection();
    });
    this.svg.addEventListener("contextmenu", (e) => e.preventDefault());
    const layer = this.svg.querySelector(".citizens-layer")!;
    for (let i = 0; i < Math.min(4, p.islands.length); i++) {
      const el = document.createElementNS(NS, "g");
      el.innerHTML = resident(kind, `actor-${i}`);
      el.classList.add("actor");
      layer.appendChild(el);
      this.actors.push({
        node: i,
        next: i,
        edge: -1,
        t: 0,
        wait: 1 + i * 1.3,
        el,
        kind,
      });
    }
    this.update(values);
    this.frame = requestAnimationFrame((t) => this.tick(t));
  }
  pick(index: number, reverse = false) {
    if (this.won) return;
    if (this.selected === null) {
      this.selected = index;
      this.highlight();
      return;
    }
    if (this.selected === index) {
      this.clearSelection();
      return;
    }
    const edge = this.g.edges.findIndex(
      (e) =>
        (e.a === this.selected && e.b === index) ||
        (e.b === this.selected && e.a === index),
    );
    if (edge < 0) {
      this.onMessage("Choose the nearest island in the same row or column.");
      this.selected = index;
      this.highlight();
      return;
    }
    this.clearSelection();
    this.onMove(edge, reverse);
  }
  clearSelection() {
    this.selected = null;
    this.highlight();
  }
  highlight() {
    this.svg
      .querySelectorAll<SVGGElement>("[data-node]")
      .forEach((el) =>
        el.classList.toggle(
          "selected",
          Number(el.dataset.node) === this.selected,
        ),
      );
    this.svg.querySelectorAll<SVGPathElement>("[data-guide]").forEach((el) => {
      const e = this.g.edges[Number(el.dataset.guide)];
      el.classList.toggle(
        "visible",
        e.a === this.selected || e.b === this.selected,
      );
    });
  }
  highlightEdge(edge: number | null) {
    this.svg
      .querySelectorAll("[data-guide]")
      .forEach((el) =>
        el.classList.toggle(
          "hinted",
          Number(el.getAttribute("data-guide")) === edge,
        ),
      );
  }
  update(values: number[], changed = -1) {
    this.values = values.slice();
    const sums = totals(this.g, values);
    const result = validate(this.p, values, this.g);
    this.g.edges.forEach((e, i) => {
      if (changed >= 0 && changed !== i) return;
      const group = this.svg.querySelector(`[data-bridge="${i}"]`)!;
      const a = this.points[e.a],
        b = this.points[e.b];
      group.innerHTML = values[i]
        ? bridgeArt(
            a.x,
            a.y,
            b.x,
            b.y,
            values[i],
            this.style.color,
            this.style.rail,
            changed === i,
            !!this.p.sky && a.y === b.y,
          )
        : "";
      const hit = this.svg.querySelector<SVGPathElement>(`[data-edge="${i}"]`)!;
      hit.style.pointerEvents = values[i] ? "stroke" : "none";
    });
    if (this.p.sky) {
      const overpasses: string[] = [];
      this.g.edges.forEach((e, i) => {
        if (!values[i]) return;
        const a = this.points[e.a],
          b = this.points[e.b];
        if (a.y !== b.y) return;
        this.g.edges.forEach((f, j) => {
          if (!values[j]) return;
          const c = this.points[f.a],
            d = this.points[f.b];
          if (
            c.x !== d.x ||
            c.x <= Math.min(a.x, b.x) ||
            c.x >= Math.max(a.x, b.x) ||
            a.y <= Math.min(c.y, d.y) ||
            a.y >= Math.max(c.y, d.y)
          )
            return;
          const offsets = values[i] === 2 ? [-8, 8] : [0];
          overpasses.push(
            `<g transform="translate(${c.x} ${a.y})"><rect x="-20" y="-20" width="40" height="40" rx="20" fill="#102d36" opacity=".7"/>${offsets.map((off) => `<path d="M-22 ${off}Q0 ${off - 18} 22 ${off}" fill="none" stroke="${this.style.color}" stroke-width="10"/><path d="M-22 ${off - 6}Q0 ${off - 24} 22 ${off - 6}" fill="none" stroke="${this.style.rail}" stroke-width="2"/>`).join("")}</g>`,
          );
        });
      });
      this.svg.querySelector(".overpasses-layer")!.innerHTML =
        overpasses.join("");
    }
    this.svg.querySelectorAll<SVGGElement>("[data-node]").forEach((el) => {
      const i = Number(el.dataset.node),
        n = this.p.islands[i].n;
      el.classList.toggle("matched", sums[i] === n);
      el.classList.toggle("over", sums[i] > n);
      el.querySelector(".node-tally text")!.textContent = `${sums[i]} / ${n}`;
      el.setAttribute(
        "aria-label",
        `Island ${i + 1}: ${sums[i]} of ${n} bridges${sums[i] === n ? ", complete" : ""}`,
      );
      this.svg
        .querySelector(`[data-land="${i}"]`)!
        .classList.toggle("restored", sums[i] === n);
    });
    this.won = result.solved;
    this.svg.classList.toggle("solved", result.solved);
    this.highlightEdge(null);
    if (this.won) this.celebrate();
  }
  celebrate() {
    const layer = this.svg.querySelector(".celebration-layer")!;
    if (!this.motion || layer.children.length) return;
    layer.innerHTML = Array.from(
      { length: 40 },
      (_, i) =>
        `<circle class="confetti" cx="${100 + ((i * 137) % 700)}" cy="${120 + ((i * 59) % 380)}" r="${2 + (i % 3)}" fill="${["#f6d584", "#94d3a4", "#c8bcfa"][i % 3]}" style="--tx:${(i % 2 ? 1 : -1) * (40 + (i % 80))}px;--ty:${-60 - (i % 120)}px;--wait:${(i % 7) * 0.08}s"/>`,
    ).join("");
  }
  tick(now: number) {
    const dt = Math.min(0.06, (now - this.last) / 1000 || 0);
    this.last = now;
    if (!document.hidden) {
      for (const [i, a] of this.actors.entries()) {
        if (this.motion) {
          a.wait -= dt;
          if (a.edge >= 0 && !this.values[a.edge]) {
            a.edge = -1;
            a.t = 0;
            a.next = a.node;
            a.wait = 1;
          }
          if (a.edge < 0 && a.wait <= 0) {
            const options = this.g.incident[a.node].filter(
              (e) => this.values[e] > 0,
            );
            if (options.length) {
              a.edge = options[Math.floor(Math.random() * options.length)];
              const e = this.g.edges[a.edge];
              a.next = e.a === a.node ? e.b : e.a;
              a.t = 0;
            } else a.wait = 1;
          }
          if (a.edge >= 0) {
            const from = this.points[a.node],
              to = this.points[a.next],
              length = Math.hypot(from.x - to.x, from.y - to.y);
            a.t += (dt * 34) / length;
            if (a.t >= 1) {
              a.node = a.next;
              a.edge = -1;
              a.t = 0;
              a.wait = 1.5 + Math.random() * 4;
            }
          }
        }
        const from = this.points[a.node],
          to = this.points[a.next],
          t = a.edge >= 0 ? a.t : 0,
          x = from.x + (to.x - from.x) * t,
          y = from.y + (to.y - from.y) * t;
        const facing = a.edge >= 0 && to.x < from.x ? -1 : 1,
          scale = Math.min(0.32, this.radius / 115),
          isFly = [1, 3, 4, 5].includes(a.kind),
          lift = isFly ? 12 : 0;
        const bob =
          this.motion && a.edge >= 0
            ? Math.sin(now * (isFly ? 0.004 : 0.012) + i) * 1.5
            : 0;
        a.el.setAttribute(
          "transform",
          `translate(${x + (a.edge < 0 ? this.radius * 0.8 : 0)} ${y - 10 - lift + bob}) scale(${scale * facing} ${scale})`,
        );
        a.el.classList.toggle("walking", a.edge >= 0);
        a.el.classList.toggle("dancing", this.won && a.edge < 0);
      }
    }
    this.frame = requestAnimationFrame((t) => this.tick(t));
  }
  destroy() {
    cancelAnimationFrame(this.frame);
    this.root.innerHTML = "";
  }
}
