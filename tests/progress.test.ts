import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  normalize,
  award,
  completed,
  totalStars,
  streak,
  utcDate,
} from "../src/progress.ts";
test("campaign rewards cannot be farmed by replaying completed chapters", () => {
  const p = fresh();
  assert.equal(award(p, "story-1", 40, 0, 90, "story").coins, 60);
  assert.equal(award(p, "story-1", 30, 0, 90, "story").coins, 0);
  assert.equal(p.coins, 60);
  assert.equal(completed(p), 1);
  assert.equal(totalStars(p), 3);
});
test("improving stars rewards only the difference", () => {
  const p = fresh();
  award(p, "story-1", 150, 1, 90, "story");
  assert.equal(p.coins, 40);
  award(p, "story-1", 30, 0, 90, "story");
  assert.equal(p.coins, 60);
});
test("daily rewards are once per difficulty per date", () => {
  const p = fresh();
  award(p, "daily-2026-12-02-easy", 60, 0, 90, "daily");
  award(p, "daily-2026-12-02-easy", 30, 0, 90, "daily");
  award(p, "daily-2026-12-02-hard", 60, 0, 90, "daily");
  assert.equal(p.coins, 80);
  assert.deepEqual(p.dailyDates, ["2026-12-02"]);
});
test("UTC streak spans midnight and gives today a chance to finish", () => {
  const p = fresh();
  p.dailyDates = ["2026-11-30", "2026-12-01", "2026-12-02"];
  assert.equal(streak(p, "2026-12-02"), 3);
  assert.equal(streak(p, "2026-12-03"), 3);
  assert.equal(streak(p, "2026-12-04"), 0);
  assert.equal(utcDate(new Date("2026-12-02T00:30:00+02:00")), "2026-12-01");
});
test("backups preserve legitimate progress and sanitize invalid numbers", () => {
  const p = fresh();
  award(p, "story-1", 50, 0, 90, "story");
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(p))).records, p.records);
  assert.equal(
    normalize({
      ...p,
      coins: -90,
      resident: 999,
      style: "missing",
      upgrades: ["nope"],
    }).coins,
    0,
  );
  assert.equal(normalize({ ...p, resident: 999 }).resident, 0);
  assert.throws(() => normalize({ v: 2, records: {} }));
});
test("daily best result keeps time, hints, and score from the same run", () => {
  const p = fresh();
  award(p, "daily-2026-12-02-easy", 70, 1, 320, "daily");
  const first = { ...p.records["daily-2026-12-02-easy"] };
  award(p, "daily-2026-12-02-easy", 130, 0, 320, "daily");
  assert.deepEqual(p.records["daily-2026-12-02-easy"], first);
});
test("switching modes keeps separate unfinished attempts and validates backup IDs", () => {
  const p = fresh();
  p.attempts["story-1"] = {
    id: "story-1",
    mode: "story",
    values: [0],
    seconds: 20,
    hints: 0,
    start: 1,
    chapter: 0,
    region: 0,
  };
  p.attempts["daily-2026-12-02-easy"] = {
    id: "daily-2026-12-02-easy",
    mode: "daily",
    values: [1],
    seconds: 30,
    hints: 1,
    start: 1000,
    chapter: 0,
    region: 0,
  };
  const restored = normalize(p);
  assert.equal(Object.keys(restored.attempts).length, 2);
  award(restored, "story-1", 30, 0, 90, "story");
  assert.equal(Object.keys(restored.attempts).length, 1);
  assert.equal(restored.attempts["daily-2026-12-02-easy"].hints, 1);
  assert.equal(
    normalize({
      ...p,
      session: { ...p.attempts["story-1"], id: "<img src=x>" },
    }).session,
    null,
  );
});
