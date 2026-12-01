import { STYLES, UPGRADES } from "./content.ts";
export type RecordEntry = {
  stars: number;
  seconds: number;
  hints: number;
  score: number;
  date: string;
};
export type SessionSave = {
  id: string;
  values: number[];
  seconds: number;
  hints: number;
  start: number;
  mode: string;
  chapter: number;
  region: number;
  puzzle?: unknown;
};
export type Progress = {
  v: 1;
  records: Record<string, RecordEntry>;
  coins: number;
  styles: string[];
  style: string;
  upgrades: string[];
  hiddenUpgrades: string[];
  resident: number;
  settings: {
    sound: boolean;
    music: boolean;
    motion: boolean;
    contrast: boolean;
  };
  session: SessionSave | null;
  attempts: Record<string, SessionSave>;
  dailyDates: string[];
  voyages: number;
  created: string;
};
export const KEY = "isles-and-bridges-v1";
export function fresh(): Progress {
  return {
    v: 1,
    records: {},
    coins: 0,
    styles: ["wood"],
    style: "wood",
    upgrades: [],
    hiddenUpgrades: [],
    resident: 0,
    settings: { sound: true, music: false, motion: true, contrast: false },
    session: null,
    attempts: {},
    dailyDates: [],
    voyages: 0,
    created: new Date().toISOString(),
  };
}
export function normalize(raw: unknown): Progress {
  const data = raw as Partial<Progress>;
  if (
    !data ||
    data.v !== 1 ||
    typeof data.records !== "object" ||
    !data.records
  )
    throw new Error("This is not an Isles & Bridges save.");
  const p = fresh();
  const bounded = (n: unknown, max: number) =>
    typeof n === "number" && Number.isFinite(n)
      ? Math.max(0, Math.min(max, Math.floor(n)))
      : 0;
  for (const [id, r] of Object.entries(data.records).slice(0, 10000))
    if (
      r &&
      /^(story-\d+|daily-\d{4}-\d{2}-\d{2}-(easy|medium|hard)|voyage-\d+|shared-\d+|sky-\d+)$/.test(
        id,
      )
    )
      p.records[id] = {
        stars: bounded(r.stars, 3),
        seconds: bounded(r.seconds, 1e8),
        hints: bounded(r.hints, 1000),
        score: bounded(r.score, 1e7),
        date: typeof r.date === "string" ? r.date.slice(0, 40) : "",
      };
  p.coins = bounded(data.coins, 1e7);
  p.styles = [
    "wood",
    ...(data.styles || []).filter(
      (id) => id !== "wood" && STYLES.some((s) => s.id === id),
    ),
  ];
  p.style = p.styles.includes(data.style || "") ? data.style! : "wood";
  p.upgrades = (data.upgrades || []).filter((id) =>
    UPGRADES.some((u) => u.id === id),
  );
  p.hiddenUpgrades = (
    Array.isArray(data.hiddenUpgrades) ? data.hiddenUpgrades : []
  ).filter((id) => p.upgrades.includes(id));
  p.resident = Math.min(
    bounded(data.resident, 5),
    Math.min(5, Math.floor(completed(p) / 10)),
  );
  if (data.settings && typeof data.settings === "object")
    for (const k of Object.keys(p.settings) as (keyof Progress["settings"])[])
      if (typeof data.settings[k] === "boolean")
        p.settings[k] = data.settings[k];
  p.dailyDates = [
    ...new Set(
      (data.dailyDates || []).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)),
    ),
  ]
    .sort()
    .slice(-3650);
  p.voyages = bounded(data.voyages, 1e7);
  const safeSession = (candidate: unknown): SessionSave | null => {
    const entry = candidate as SessionSave;
    if (
      !entry ||
      typeof entry.id !== "string" ||
      !/^(story-\d+|daily-\d{4}-\d{2}-\d{2}-(easy|medium|hard)|voyage-\d+|shared-\d+|sky-\d+)$/.test(
        entry.id,
      ) ||
      !["story", "daily", "voyage", "shared"].includes(entry.mode) ||
      !Array.isArray(entry.values) ||
      entry.values.length >= 100 ||
      !entry.values.every((v) => Number.isInteger(v) && v >= 0 && v <= 2)
    )
      return null;
    return {
      ...entry,
      seconds: bounded(entry.seconds, 1e8),
      hints: bounded(entry.hints, 1000),
      start: bounded(entry.start, 1e14),
      chapter: bounded(entry.chapter, 59),
      region: bounded(entry.region, 5),
    };
  };
  p.session = safeSession(data.session);
  if (data.attempts && typeof data.attempts === "object")
    for (const candidate of Object.values(data.attempts).slice(-100)) {
      const entry = safeSession(candidate);
      if (entry) p.attempts[entry.id] = entry;
    }
  if (p.session) p.attempts[p.session.id] = p.session;
  return p;
}
export function load(): Progress {
  try {
    const s = localStorage.getItem(KEY);
    return s ? normalize(JSON.parse(s)) : fresh();
  } catch {
    return fresh();
  }
}
export function save(p: Progress): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
export function completed(p: Progress): number {
  let n = 0;
  while (n < 60 && p.records[`story-${n + 1}`]?.stars) n++;
  return n;
}
export function totalStars(p: Progress): number {
  return Object.entries(p.records)
    .filter(([k]) => k.startsWith("story-"))
    .reduce((n, [, r]) => n + r.stars, 0);
}
export function utcDate(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}
export function streak(p: Progress, today = utcDate()): number {
  const dates = new Set(p.dailyDates);
  let day = new Date(today + "T12:00:00Z");
  if (!dates.has(today)) day = new Date(day.getTime() - 86400000);
  let count = 0;
  while (dates.has(utcDate(day))) {
    count++;
    day = new Date(day.getTime() - 86400000);
  }
  return count;
}
export function award(
  p: Progress,
  id: string,
  seconds: number,
  hints: number,
  target: number,
  mode: string,
): { stars: number; coins: number; score: number; first: boolean } {
  const stars = 1 + (hints === 0 ? 1 : 0) + (seconds <= target ? 1 : 0),
    score = Math.max(
      100,
      Math.round(1500 + stars * 300 - seconds * 2 - hints * 150),
    ),
    old = p.records[id],
    first = !old;
  const coins =
    mode === "story"
      ? first
        ? 30 + stars * 10
        : Math.max(0, stars - old.stars) * 10
      : mode === "daily" && first
        ? 40
        : 0;
  if (!old)
    p.records[id] = {
      stars,
      seconds,
      hints,
      score,
      date: new Date().toISOString(),
    };
  else if (mode === "daily") {
    if (seconds < old.seconds || (seconds === old.seconds && hints < old.hints))
      p.records[id] = {
        stars,
        seconds,
        hints,
        score,
        date: new Date().toISOString(),
      };
  } else
    p.records[id] = {
      ...old,
      stars: Math.max(old.stars, stars),
      seconds: Math.min(old.seconds, seconds),
      hints: Math.min(old.hints, hints),
      score: Math.max(old.score, score),
    };
  p.coins += coins;
  p.session = null;
  delete p.attempts[id];
  if (mode === "daily") {
    const date = id.slice(6, 16);
    if (!p.dailyDates.includes(date)) p.dailyDates.push(date);
  }
  if (mode === "voyage" && first) p.voyages++;
  return { stars, coins, score, first };
}
export function time(s: number): string {
  const n = Math.max(0, Math.floor(s));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
}
