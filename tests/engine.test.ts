import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  graph,
  solve,
  validate,
  generate,
  hint,
  encode,
  decode,
  connected,
  type Puzzle,
} from "../src/engine.ts";
const catalog = JSON.parse(
  readFileSync(new URL("../src/puzzles.json", import.meta.url), "utf8"),
) as { campaign: Puzzle[]; bank: Record<string, Puzzle[]> };
test("all 252 shipped boards have exactly one legal connected solution", () => {
  const all = [...catalog.campaign, ...Object.values(catalog.bank).flat()];
  assert.equal(all.length, 252);
  const fingerprints = new Set();
  for (const p of all) {
    const r = solve(p);
    assert.equal(r.exhausted, false, p.id);
    assert.equal(r.solutions.length, 1, p.id);
    assert.ok(validate(p, r.solutions[0]).solved, p.id);
    fingerprints.add(JSON.stringify(p.islands));
  }
  assert.equal(fingerprints.size, 252);
});
test("every campaign can be completed through hints without a dead end", () => {
  for (const p of catalog.campaign) {
    const values = graph(p).edges.map(() => 0);
    for (let i = 0; i < 100 && !validate(p, values).solved; i++) {
      const h = hint(p, values);
      assert.notEqual(h.edge, undefined, p.id);
      values[h.edge!] = h.value!;
    }
    assert.ok(validate(p, values).solved, p.id);
  }
});
test("first 20 chapters can be solved by propagation without guessing", () => {
  for (const p of catalog.campaign.slice(0, 20)) {
    const r = solve(p);
    assert.equal(r.nodes, 1, p.id);
    assert.ok(p.islands.length <= 11, p.id);
  }
});
test("straight edges cannot skip an intervening island", () => {
  const p: Puzzle = {
    id: "line",
    islands: [
      { x: 0, y: 0, n: 1 },
      { x: 1, y: 0, n: 2 },
      { x: 2, y: 0, n: 1 },
    ],
  };
  assert.deepEqual(graph(p).edges, [
    { a: 0, b: 1 },
    { a: 1, b: 2 },
  ]);
  assert.ok(validate(p, [1, 1]).solved);
  assert.equal(validate(p, [2, 0]).solved, false);
});
test("matching all clues is not enough when groups are disconnected", () => {
  const p: Puzzle = {
      id: "square",
      islands: [
        { x: 0, y: 0, n: 1 },
        { x: 2, y: 0, n: 1 },
        { x: 0, y: 2, n: 1 },
        { x: 2, y: 2, n: 1 },
      ],
    },
    g = graph(p);
  const values = g.edges.map((e) =>
    p.islands[e.a].y === p.islands[e.b].y ? 1 : 0,
  );
  assert.equal(validate(p, values).matched, 4);
  assert.equal(connected(g, values), false);
  assert.equal(validate(p, values).solved, false);
  assert.equal(solve(p).solutions.length, 0);
});
test("classic crossing edges conflict; skyways allows independent elevations", () => {
  const p: Puzzle = {
    id: "cross",
    islands: [
      { x: 0, y: 1, n: 1 },
      { x: 2, y: 1, n: 1 },
      { x: 1, y: 0, n: 1 },
      { x: 1, y: 2, n: 1 },
    ],
  };
  const g = graph(p);
  assert.deepEqual(g.crossing, [[1], [0]]);
  assert.equal(validate(p, [1, 1]).crossed.length, 2);
  assert.deepEqual(graph({ ...p, sky: true }).crossing, [[], []]);
  assert.equal(
    validate({ ...p, sky: true }, [1, 1]).solved,
    false,
    "Crossings are not junctions",
  );
});
test("hint repairs an incorrect bridge instead of adding a contradiction", () => {
  const p = catalog.campaign[0],
    h = hint(p, [2]);
  assert.equal(h.repair, true);
  assert.equal(h.value, 1);
});
test("shared codes roundtrip and reject unsafe or oversized inputs", () => {
  const p = catalog.campaign[20],
    r = decode(encode(p));
  assert.deepEqual(r.islands, p.islands);
  assert.throws(() => decode("x".repeat(5001)));
  assert.throws(() => decode("this is not a chart"));
  for (const data of [
    {
      v: 1,
      i: [
        [0, 0, 1],
        [0, 0, 2],
      ],
    },
    {
      v: 1,
      i: [
        [0, 0, 9],
        [1, 0, 1],
      ],
    },
    {
      v: 2,
      i: [
        [0, 0, 1],
        [1, 0, 1],
      ],
    },
    {
      v: 1,
      i: [
        [0, -1, 1],
        [1, 0, 1],
      ],
    },
  ])
    assert.throws(() => decode(btoa(JSON.stringify(data))));
});
test("100 additional seeds generate deterministic uniquely solvable voyages", () => {
  for (let i = 0; i < 100; i++) {
    const sky = i % 4 === 0,
      p = generate(90000 + i, i % 3 === 0 ? 7 : 5, i % 3 === 0 ? 23 : 13, sky),
      result = solve(p);
    assert.equal(result.solutions.length, 1);
    assert.equal(result.exhausted, false);
    assert.ok(validate(p, result.solutions[0]).solved);
    if (i < 5)
      assert.deepEqual(
        p,
        generate(90000 + i, i % 3 === 0 ? 7 : 5, i % 3 === 0 ? 23 : 13, sky),
      );
  }
});
test("invalid bridge multiplicities and lengths cannot win", () => {
  const p = catalog.campaign[0];
  for (const values of [[], [3], [-1], [1.5], [NaN], [1, 0]])
    assert.equal(validate(p, values).solved, false);
});
test("every Skyways board contains a crossing used by its solution", () => {
  for (const p of catalog.bank.sky) {
    const answer = solve(p).solutions[0],
      classic = graph({ ...p, sky: false });
    assert.ok(
      classic.crossing.some(
        (cross, i) => answer[i] > 0 && cross.some((j) => answer[j] > 0),
      ),
      p.id,
    );
  }
});
