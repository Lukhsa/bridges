/** Pure Hashi rules. No rendering, storage or hidden solution dependencies. */
export type Island = { x: number; y: number; n: number };
export type Puzzle = {
  id: string;
  islands: Island[];
  sky?: boolean;
  givens?: Record<number, number>;
};
export type Edge = { a: number; b: number };
export type Graph = {
  edges: Edge[];
  incident: number[][];
  crossing: number[][];
};
export type SolveResult = {
  solutions: number[][];
  nodes: number;
  exhausted: boolean;
};
export function graph(p: Puzzle): Graph {
  const edges: Edge[] = [];
  p.islands.forEach((a, i) =>
    p.islands.forEach((b, j) => {
      if (j <= i || (a.x !== b.x && a.y !== b.y)) return;
      if (
        p.islands.some(
          (c, k) =>
            k !== i &&
            k !== j &&
            (a.x === b.x
              ? c.x === a.x &&
                c.y > Math.min(a.y, b.y) &&
                c.y < Math.max(a.y, b.y)
              : c.y === a.y &&
                c.x > Math.min(a.x, b.x) &&
                c.x < Math.max(a.x, b.x)),
        )
      )
        return;
      edges.push({ a: i, b: j });
    }),
  );
  const incident = p.islands.map((_, i) =>
    edges.flatMap((e, k) => (e.a === i || e.b === i ? [k] : [])),
  );
  const crossing = edges.map(() => [] as number[]);
  if (!p.sky)
    edges.forEach((e, i) =>
      edges.forEach((f, j) => {
        if (j <= i || [e.a, e.b].some((v) => v === f.a || v === f.b)) return;
        const a = p.islands[e.a],
          b = p.islands[e.b],
          c = p.islands[f.a],
          d = p.islands[f.b];
        const h = a.y === b.y ? [a, b] : [c, d],
          v = a.y === b.y ? [c, d] : [a, b];
        if (h[0].y !== h[1].y || v[0].x !== v[1].x) return;
        if (
          v[0].x > Math.min(h[0].x, h[1].x) &&
          v[0].x < Math.max(h[0].x, h[1].x) &&
          h[0].y > Math.min(v[0].y, v[1].y) &&
          h[0].y < Math.max(v[0].y, v[1].y)
        ) {
          crossing[i].push(j);
          crossing[j].push(i);
        }
      }),
    );
  return { edges, incident, crossing };
}
export function totals(g: Graph, values: number[]): number[] {
  return g.incident.map((es) => es.reduce((s, e) => s + (values[e] || 0), 0));
}
export function connected(g: Graph, values: number[]): boolean {
  const seen = new Set([0]),
    stack = [0];
  while (stack.length) {
    const n = stack.pop()!;
    for (const i of g.incident[n])
      if (values[i] > 0) {
        const e = g.edges[i],
          other = e.a === n ? e.b : e.a;
        if (!seen.has(other)) {
          seen.add(other);
          stack.push(other);
        }
      }
  }
  return seen.size === g.incident.length;
}
export function validate(
  p: Puzzle,
  values: number[],
  g = graph(p),
): {
  solved: boolean;
  over: number[];
  crossed: number[];
  matched: number;
  connected: boolean;
} {
  const sums = totals(g, values),
    over = sums.flatMap((s, i) => (s > p.islands[i].n ? [i] : [])),
    crossed = values.flatMap((v, i) =>
      v > 0 && g.crossing[i].some((j) => values[j] > 0) ? [i] : [],
    ),
    matched = sums.filter((s, i) => s === p.islands[i].n).length;
  const okValues =
    values.length === g.edges.length &&
    values.every((v) => Number.isInteger(v) && v >= 0 && v <= 2) &&
    Object.entries(p.givens || {}).every(([k, v]) => values[Number(k)] === v);
  const isConnected = connected(g, values);
  return {
    solved:
      okValues &&
      matched === p.islands.length &&
      !crossed.length &&
      isConnected,
    over,
    crossed,
    matched,
    connected: isConnected,
  };
}
/** Constraint propagation + bounded search. Connectivity is enforced, including potential component pruning. */
export function solve(
  p: Puzzle,
  options: {
    limit?: number;
    maxNodes?: number;
    fixed?: Record<number, number>;
    minimum?: number[];
  } = {},
): SolveResult {
  const g = graph(p),
    solutions: number[][] = [];
  let nodes = 0,
    exhausted = false;
  const domains = g.edges.map((_, i) => {
    const fixed = options.fixed?.[i] ?? p.givens?.[i];
    return fixed === undefined
      ? [0, 1, 2].filter((v) => v >= (options.minimum?.[i] || 0))
      : [fixed];
  });
  function propagate(d: number[][]): boolean {
    let changed = true;
    while (changed) {
      changed = false;
      for (let n = 0; n < p.islands.length; n++) {
        const es = g.incident[n],
          target = p.islands[n].n;
        const min = es.reduce((s, e) => s + (d[e][0] ?? 99), 0),
          max = es.reduce((s, e) => s + (d[e].at(-1) ?? -99), 0);
        if (min > target || max < target) return false;
        for (const e of es) {
          const lo = target - (max - d[e].at(-1)!),
            hi = target - (min - d[e][0]);
          const next = d[e].filter((v) => v >= lo && v <= hi);
          if (!next.length) return false;
          if (next.length !== d[e].length) {
            d[e] = next;
            changed = true;
          }
        }
      }
      for (let i = 0; i < d.length; i++)
        if (d[i][0] > 0)
          for (const j of g.crossing[i]) {
            if (d[j][0] > 0) return false;
            if (d[j].length > 1) {
              d[j] = [0];
              changed = true;
            }
          }
      if (
        !connected(
          g,
          d.map((a) => a.at(-1)!),
        )
      )
        return false;
    }
    return true;
  }
  function dfs(d: number[][]) {
    if (solutions.length >= (options.limit ?? 2) || exhausted) return;
    if (++nodes > (options.maxNodes ?? 200000)) {
      exhausted = true;
      return;
    }
    if (!propagate(d)) return;
    let pick = -1,
      best = Infinity;
    d.forEach((a, i) => {
      if (a.length > 1) {
        const degree =
          g.incident[g.edges[i].a].length + g.incident[g.edges[i].b].length;
        const priority = a.length * 10 - degree;
        if (priority < best) {
          best = priority;
          pick = i;
        }
      }
    });
    if (pick < 0) {
      const values = d.map((a) => a[0]);
      if (validate(p, values, g).solved) solutions.push(values);
      return;
    }
    for (const value of d[pick]) {
      const next = d.map((a) => a.slice());
      next[pick] = [value];
      dfs(next);
      if (solutions.length >= (options.limit ?? 2) || exhausted) return;
    }
  }
  dfs(domains);
  return { solutions, nodes, exhausted };
}
export function rng(seed: number): () => number {
  let n = seed | 0;
  return () => {
    n |= 0;
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
export function shuffle<T>(arr: T[], random: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/** Generates a connected network first, then accepts its clue set only after uniqueness verification. */
export function generate(
  seed: number,
  size: number,
  count: number,
  sky = false,
): Puzzle {
  const random = rng(seed);
  for (let attempt = 0; attempt < 4000; attempt++) {
    // Connected sets on a grid; sparse boards allow long bridges and meaningful crossing constraints.
    const slots = shuffle(
      Array.from({ length: size * size }, (_, i) => ({
        x: i % size,
        y: Math.floor(i / size),
        n: 0,
      })),
      random,
    );
    const islands = slots
      .slice(0, count)
      .sort((a, b) => a.y - b.y || a.x - b.x);
    const p: Puzzle = {
        id: `seed-${seed}`,
        islands,
        ...(sky ? { sky: true } : {}),
      },
      g = graph(p);
    if (
      !connected(
        g,
        g.edges.map(() => 1),
      )
    )
      continue;
    const values = g.edges.map(() => 0),
      parent = islands.map((_, i) => i);
    const root = (n: number): number =>
      parent[n] === n ? n : (parent[n] = root(parent[n]));
    for (const i of shuffle(
      g.edges.map((_, i) => i),
      random,
    )) {
      const e = g.edges[i];
      if (root(e.a) === root(e.b) || g.crossing[i].some((j) => values[j]))
        continue;
      values[i] = random() < 0.4 ? 2 : 1;
      parent[root(e.a)] = root(e.b);
    }
    if (!connected(g, values)) continue;
    g.edges.forEach((_, i) => {
      if (
        !values[i] &&
        random() < 0.23 &&
        !g.crossing[i].some((j) => values[j])
      )
        values[i] = random() < 0.25 ? 2 : 1;
    });
    const sums = totals(g, values);
    islands.forEach((n, i) => (n.n = sums[i]));
    if (islands.some((n) => !n.n)) continue;
    const result = solve(p, { maxNodes: 12000 });
    if (!result.exhausted && result.solutions.length === 1) {
      if (sky) {
        const classic = graph({ ...p, sky: false });
        if (
          !classic.crossing.some(
            (cross, i) =>
              result.solutions[0][i] > 0 &&
              cross.some((j) => result.solutions[0][j] > 0),
          )
        )
          continue;
      }
      return p;
    }
  }
  throw new Error(`Unable to construct unique puzzle ${seed}`);
}
export type Hint = {
  edge?: number;
  value?: number;
  text: string;
  repair?: boolean;
};
export function hint(p: Puzzle, values: number[]): Hint {
  const g = graph(p),
    answer = solve(p, { limit: 1, maxNodes: 200000 }).solutions[0];
  if (!answer)
    return {
      text: "This board has no valid solution. Return to the workshop to edit it.",
    };
  const bad = values.findIndex((v, i) => v > answer[i]);
  if (bad >= 0)
    return {
      edge: bad,
      value: answer[bad],
      repair: true,
      text: "This connection has too many bridges for the whole kingdom to connect. Remove the highlighted excess first.",
    };
  const sums = totals(g, values);
  for (let i = 0; i < p.islands.length; i++) {
    const room = g.incident[i].filter(
      (e) => values[e] < 2 && !g.crossing[e].some((j) => values[j] > 0),
    );
    const remaining = p.islands[i].n - sums[i];
    if (remaining <= 0) continue;
    const capacity = room.reduce((s, e) => s + 2 - values[e], 0);
    for (const e of room) {
      const others = capacity - (2 - values[e]);
      if (remaining > others && answer[e] > values[e])
        return {
          edge: e,
          value: values[e] + 1,
          text: `At the highlighted connection, an island marked ${p.islands[i].n} still needs ${remaining} ${remaining === 1 ? "bridge" : "bridges"}. Its other directions cannot supply enough, so this connection must have another bridge.`,
        };
    }
  }
  const missing = answer.findIndex((v, i) => v > values[i]);
  if (missing < 0) return { text: "All the bridges are in place." };
  return {
    edge: missing,
    value: values[missing] + 1,
    text: "Think about the entire network: every island must be reachable. This bridge is required in the board’s valid connected solution.",
  };
}
export function encode(p: Puzzle): string {
  return btoa(
    JSON.stringify({
      v: 1,
      i: p.islands.map((n) => [n.x, n.y, n.n]),
      s: !!p.sky,
    }),
  )
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}
export function decode(code: string): Puzzle {
  if (code.length > 5000) throw new Error("That puzzle code is too long.");
  let data;
  try {
    data = JSON.parse(atob(code.replaceAll("-", "+").replaceAll("_", "/")));
  } catch {
    throw new Error("That puzzle code could not be read.");
  }
  if (
    data.v !== 1 ||
    !Array.isArray(data.i) ||
    data.i.length < 2 ||
    data.i.length > 36
  )
    throw new Error("A shared board needs 2–36 islands.");
  const seen = new Set<string>();
  const islands = data.i.map((n: unknown) => {
    if (
      !Array.isArray(n) ||
      n.length !== 3 ||
      !n.every(Number.isInteger) ||
      n[0] < 0 ||
      n[0] > 6 ||
      n[1] < 0 ||
      n[1] > 6 ||
      n[2] < 1 ||
      n[2] > 8
    )
      throw new Error("Invalid island clues.");
    const key = `${n[0]},${n[1]}`;
    if (seen.has(key)) throw new Error("Two islands occupy the same position.");
    seen.add(key);
    return { x: n[0], y: n[1], n: n[2] };
  });
  return { id: `shared-${hash(code)}`, islands, sky: data.s === true };
}
