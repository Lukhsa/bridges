import {
  generate,
  graph,
  solve,
  validate,
  hash,
  type Puzzle,
} from "../src/engine.ts";
import { writeFileSync } from "node:fs";
const handcrafted: Puzzle[] = [
  {
    id: "story-1",
    islands: [
      { x: 0, y: 0, n: 1 },
      { x: 2, y: 0, n: 1 },
    ],
  },
  {
    id: "story-2",
    islands: [
      { x: 0, y: 0, n: 2 },
      { x: 2, y: 0, n: 3 },
      { x: 2, y: 2, n: 1 },
    ],
  },
  {
    id: "story-3",
    islands: [
      { x: 0, y: 0, n: 1 },
      { x: 2, y: 0, n: 3 },
      { x: 2, y: 2, n: 3 },
      { x: 0, y: 2, n: 1 },
    ],
  },
];
const campaign: Puzzle[] = [...handcrafted],
  bank: Record<string, Puzzle[]> = { easy: [], medium: [], hard: [], sky: [] };
const seen = new Set<string>();
for (let i = 3; i < 60; i++) {
  const size = i < 10 ? 3 : i < 20 ? 4 : i < 35 ? 5 : i < 50 ? 6 : 7;
  const count =
    i < 10
      ? 5 + Math.floor((i - 3) / 3)
      : i < 20
        ? 8 + Math.floor((i - 10) / 3)
        : i < 35
          ? 11 + Math.floor((i - 20) / 4)
          : i < 50
            ? 15 + Math.floor((i - 35) / 4)
            : 20 + Math.floor((i - 50) / 2);
  let p = generate(4900 + i * 37, size, count);
  let tries = 0;
  while ((i < 20 && solve(p).nodes !== 1) || (i >= 50 && solve(p).nodes < 3)) {
    p = generate(4900 + i * 37 + ++tries * 10007, size, count);
    if (tries > 200) throw new Error("Difficulty selection failed");
  }
  p.id = `story-${i + 1}`;
  campaign.push(p);
}
for (const [diff, size, count] of [
  ["easy", 4, 8],
  ["medium", 5, 13],
  ["hard", 7, 23],
  ["sky", 5, 15],
] as const) {
  for (let i = 0; i < 48; i++) {
    const p = generate(hash(`${diff}:${i}:v1`), size, count, diff === "sky");
    p.id = `${diff}-${i + 1}`;
    bank[diff].push(p);
  }
  console.log(`${diff}: 48 unique-solution puzzles generated`);
}
for (const p of [...campaign, ...Object.values(bank).flat()]) {
  const s = solve(p);
  if (
    s.exhausted ||
    s.solutions.length !== 1 ||
    !validate(p, s.solutions[0]).solved
  )
    throw new Error(`Bad puzzle ${p.id}`);
  const fingerprint = JSON.stringify(p.islands);
  if (seen.has(fingerprint)) throw new Error(`Duplicate ${p.id}`);
  seen.add(fingerprint);
}
writeFileSync("src/puzzles.json", JSON.stringify({ campaign, bank }));
console.log(
  `Verified ${seen.size} distinct boards, all uniquely solvable. Final chapter: ${campaign.at(-1)!.islands.length} islands, ${graph(campaign.at(-1)!).edges.length} connections.`,
);
