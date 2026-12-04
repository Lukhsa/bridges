import "./style.css";
import {
  graph,
  validate,
  hint,
  solve,
  encode,
  decode,
  hash,
  type Puzzle,
  type Hint,
} from "./engine";
import { Board } from "./board";
import { REGIONS, TITLES, LESSONS, STYLES, UPGRADES } from "./content";
import {
  icon,
  portrait,
  island,
  bridgeArt,
  motes,
  resident,
  islandAsset,
  artURL,
} from "./art";
import {
  load,
  save,
  normalize,
  completed,
  totalStars,
  streak,
  utcDate,
  award,
  time,
  type Progress,
} from "./progress";
import { sound, setAudio } from "./audio";
import puzzles from "./puzzles.json";
const app = document.querySelector<HTMLElement>("#app")!;
const campaign = puzzles.campaign as Puzzle[],
  bank = puzzles.bank as Record<string, Puzzle[]>;
let progress = load();
if (matchMedia("(prefers-reduced-motion: reduce)").matches)
  progress.settings.motion = false;
let page = "home",
  region = Math.min(5, Math.floor(completed(progress) / 10)),
  board: Board | null = null,
  timer: ReturnType<typeof setInterval> | null = null,
  winTimeout: ReturnType<typeof setTimeout> | null = null,
  worker: Worker | null = null;
let session: {
  p: Puzzle;
  mode: string;
  chapter: number;
  region: number;
  values: number[];
  history: number[][];
  future: number[][];
  seconds: number;
  hints: number;
  start: number;
  tick: number;
  done: boolean;
  hint: Hint | null;
} | null = null;
let zoom = 100,
  toastTimer: ReturnType<typeof setTimeout>,
  workIslands: { x: number; y: number; n: number }[] = [];
let kingdomCleanup: (() => void) | null = null;
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
const btn = (label: string, action: string, value = "", cls = "") =>
  `<button class="${cls}" data-action="${action}" data-value="${esc(value)}">${label}</button>`;
const stars = (n: number) =>
  `<span class="stars" aria-label="${n} of 3 stars">${[1, 2, 3].map((i) => `<span class="${i <= n ? "earned" : ""}">${icon("star", 17)}</span>`).join("")}</span>`;
function persist() {
  if (!save(progress))
    toast(
      "Your browser could not save progress. Export a backup from Settings.",
    );
}
function applySettings() {
  document.body.classList.toggle("reduced-motion", !progress.settings.motion);
  document.body.classList.toggle("force-motion", progress.settings.motion);
  document.body.classList.toggle("high-contrast", progress.settings.contrast);
  setAudio(progress.settings.sound, progress.settings.music);
}
function toast(message: string) {
  let el = document.querySelector<HTMLElement>("#toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.setAttribute("role", "status");
    document.body.append(el);
  }
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el!.classList.remove("show"), 4200);
}
function closeModal() {
  document.querySelector<HTMLDialogElement>("dialog")?.close();
  document.querySelector("dialog")?.remove();
}
function modal(title: string, body: string, cls = "") {
  closeModal();
  const dialog = document.createElement("dialog");
  dialog.className = `panel modal ${cls}`;
  dialog.setAttribute("aria-labelledby", "modal-title");
  dialog.innerHTML = `<button class="icon-button close-modal" data-action="close" aria-label="Close">${icon("close")}</button><h2 id="modal-title">${title}</h2>${body}`;
  document.body.append(dialog);
  dialog.showModal();
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        closeModal();
    }
  });
  dialog.addEventListener("close", () => dialog.remove());
}
function elapsed() {
  if (!session) return 0;
  if (session.done) return session.seconds;
  if (session.mode === "daily")
    return Math.max(0, (Date.now() - session.start) / 1000);
  return (
    session.seconds + (document.hidden ? 0 : (Date.now() - session.tick) / 1000)
  );
}
function storeSession() {
  if (!session || session.done) return;
  progress.session = {
    id: session.p.id,
    puzzle: session.p,
    mode: session.mode,
    chapter: session.chapter,
    region: session.region,
    values: session.values.slice(),
    seconds: elapsed(),
    hints: session.hints,
    start: session.start,
  };
  progress.attempts[session.p.id] = progress.session;
  const ids = Object.keys(progress.attempts);
  if (ids.length > 100) delete progress.attempts[ids[0]];
  persist();
}
function cleanup() {
  storeSession();
  board?.destroy();
  board = null;
  if (timer) clearInterval(timer);
  timer = null;
  if (winTimeout) clearTimeout(winTimeout);
  winTimeout = null;
  worker?.terminate();
  worker = null;
  kingdomCleanup?.();
  kingdomCleanup = null;
  session = null;
  closeModal();
}
function shell(content: string, active = "home", art = REGIONS[region].art) {
  document.body.style.setProperty("--scene", `url('${artURL(art)}')`);
  document.body.dataset.page = active;
  app.innerHTML = `<div class="scene-backdrop" aria-hidden="true"></div>${motes()}<header class="topbar"><button class="brand" data-action="home" aria-label="Isles and Bridges home"><img class="brand-logo" src="${artURL("brand-logo")}" width="48" height="48" alt="" /><span>ISLES <small>& BRIDGES</small></span></button><nav aria-label="Main navigation">${[
    ["story", "map", "Journey"],
    ["daily", "sun", "Daily"],
    ["voyages", "compass", "Voyages"],
    ["kingdom", "home", "Kingdom"],
    ["workshop", "pen", "Workshop"],
  ]
    .map(
      ([a, i, t]) =>
        `<button data-action="${a}" ${active === a ? 'aria-current="page"' : ""}>${icon(i, 18)}<span>${t}</span></button>`,
    )
    .join(
      "",
    )}</nav><div class="top-actions"><span class="coin-count" title="Coins earned by playing">${icon("coin", 19)}<b>${progress.coins}</b></span><button class="icon-button" data-action="settings" aria-label="Settings">${icon("settings")}</button></div></header>${content}<footer class="site-footer"><span>A little closer, one bridge at a time.</span>${btn("How to play", "rules", "", "text-button")}<span>Guest · Saved on this device</span></footer>`;
}
function navigate(next: string) {
  cleanup();
  page = next;
  if (next === "home") renderHome();
  if (next === "story") renderStory();
  if (next === "daily") renderDaily();
  if (next === "voyages") renderVoyages();
  if (next === "kingdom") renderKingdom();
  if (next === "workshop") renderWorkshop();
  window.scrollTo({ top: 0, behavior: "instant" });
}
function renderHome() {
  const n = completed(progress),
    next = Math.min(n, 59),
    r = REGIONS[Math.min(5, Math.floor(next / 10))];
  shell(
    `<main class="home-layout"><section class="home-copy"><p class="eyebrow">A puzzle adventure in the clouds</p><h1>A way back<br><em>to each other.</em></h1><p class="home-intro">A scattered kingdom. A handful of hopeful creatures.<br> And the bridges only you can build.</p><div class="ornament"><span></span>✧<span></span></div><div class="journey-ticket panel"><p class="eyebrow">${n === 60 ? "Your kingdom is home" : `Your next crossing · Chapter ${next + 1}`}</p><h2>${TITLES[Math.floor(next / 10)][next % 10]}</h2><p>${r.name} · ${campaign[next].islands.length} islands</p>${btn(n ? "Continue the journey" : "Build your first bridge", "chapter", String(next), "primary wide")}${progress.session ? btn("Resume unfinished puzzle", "resume", "", "text-button resume") : ""}</div><div class="home-progress"><span>${icon("map", 18)} ${n} / 60 chapters</span><span>${icon("star", 18)} ${totalStars(progress)} stars</span><span>${icon("heart", 18)} ${Math.min(6, 1 + Math.floor(n / 10))} ${n < 10 ? "resident" : "residents"}</span></div></section><section class="home-world" aria-label="A living floating village"><div id="home-diorama"></div><div class="scene-caption"><span class="eyebrow">Fernwood Reach</span><p>There’s a light on for you.</p></div></section><section class="mode-ribbon" aria-label="More ways to play">${[
      [
        "daily",
        "sun",
        "The daily crossing",
        "Three fresh challenges. One shared day.",
      ],
      [
        "voyages",
        "compass",
        "Uncharted skies",
        "Endless seeds, and bridges above bridges.",
      ],
      [
        "kingdom",
        "home",
        "Your little kingdom",
        "Meet your residents. Make yourself at home.",
      ],
      [
        "workshop",
        "pen",
        "The cartographer’s desk",
        "Make a puzzle. Send it to a friend.",
      ],
    ]
      .map(
        ([a, i, t, d]) =>
          `<button data-action="${a}">${icon(i, 27)}<span><strong>${t}</strong><small>${d}</small></span></button>`,
      )
      .join("")}</section></main>`,
    "home",
    "fernwood",
  );
  mountDiorama(document.querySelector("#home-diorama")!, false);
}
function renderStory() {
  const r = REGIONS[region],
    n = completed(progress),
    unlocked = Math.floor(n / 10),
    regionDone = campaign
      .slice(region * 10, region * 10 + 10)
      .filter((p) => progress.records[p.id]).length;
  shell(
    `<main class="journey-page"><div class="region-tabs" role="group" aria-label="Regions">${REGIONS.map((r, i) => btn(`${i > unlocked ? icon("lock", 14) : ""}${r.name}`, "region", String(i), i === region ? "active" : "")).join("")}</div><section class="region-heading"><p class="eyebrow">${regionDone === 10 ? "Restored" : "The journey"} · Region ${region + 1} of 6</p><h1>${r.name}</h1><p>${r.story}</p></section><div class="chapter-map" aria-label="Ten chapters in ${r.name}"><svg class="map-paths" viewBox="0 0 1000 420" preserveAspectRatio="none" aria-hidden="true"><path d="M85 125 280 245 465 120 650 245 840 110 915 295 730 365 540 300 345 365 155 300"/></svg>${Array.from(
      { length: 10 },
      (_, i) => {
        const c = region * 10 + i,
          p = campaign[c],
          done = progress.records[p.id],
          locked = c > n;
        const positions = [
          [8.5, 26],
          [28, 54],
          [46.5, 25],
          [65, 54],
          [84, 23],
          [91.5, 71],
          [73, 83],
          [54, 68],
          [34.5, 83],
          [15.5, 70],
        ];
        return `<button class="chapter-stop ${locked ? "locked" : ""} ${c === n ? "current" : ""} ${done ? "cleared" : ""}" style="--x:${positions[i][0]}%;--y:${positions[i][1]}%" data-action="chapter" data-value="${c}" aria-label="Chapter ${c + 1}: ${TITLES[region][i]}${locked ? ", locked" : done ? ", complete" : ""}"><img src="${artURL(islandAsset(region))}" alt=""/><span class="chapter-medal">${locked ? icon("lock", 22) : c + 1}</span><strong>${TITLES[region][i]}</strong>${stars(done?.stars || 0)}</button>`;
      },
    ).join(
      "",
    )}</div><div class="region-reward panel"><div class="reward-portrait">${portrait(Math.min(5, region + 1), "region-reward")}</div><div><p class="eyebrow">${region === 5 ? "The end of the journey" : "At the end of this region"}</p><h3>${region === 5 ? "A place for everyone" : `Meet ${REGIONS[Math.min(5, region + 1)].resident}`}</h3><p>${regionDone} of 10 crossings restored · ${region === 5 ? "Finish the kingdom’s story" : "A new friend joins your kingdom"}</p></div>${btn("Visit kingdom", "kingdom", "", "secondary")}</div></main>`,
    "story",
  );
}
function renderDaily() {
  const date = utcDate(),
    items = ["easy", "medium", "hard"];
  shell(
    `<main class="content-page daily-page"><section class="page-heading"><p class="eyebrow">${date} · A new sky every day</p><h1>The daily crossing</h1><p>Three boards. Take your time, or chase your best finish.<br>Every hint adds 60 seconds to your scored time.</p><div class="daily-meta"><span>${icon("sun", 19)} Resets in <b id="countdown"></b> UTC</span><span>${icon("spark", 19)} ${streak(progress)} day streak</span></div></section><section class="daily-grid">${items
      .map((d, i) => {
        const p = dailyPuzzle(d, date),
          record = progress.records[p.id];
        return `<article class="daily-card panel"><span class="eyebrow">${["A gentle morning", "A thoughtful afternoon", "A serious undertaking"][i]}</span><div class="daily-island"><img src="${artURL(["island-green", "island-ember", "island-moon"][i])}" alt=""/><span>${["I", "II", "III"][i]}</span></div><h2>${["Easy", "Medium", "Hard"][i]}</h2><p>${p.islands.length} islands · ${["Warm up", "Find the connections", "See the whole network"][i]}</p><div class="daily-record">${record ? `${stars(record.stars)}<strong>${time(record.seconds)}</strong><small>Best scored time · ${record.score} points</small>` : "<strong>A fresh page</strong><small>Your first clear earns 40 coins</small>"}</div>${btn(record ? "Play again" : "Begin crossing", "daily-play", d, "primary wide")}</article>`;
      })
      .join(
        "",
      )}</section><p class="quiet-note">Personal records are saved on this device. Same date and difficulty, same puzzle for everyone.</p></main>`,
    "daily",
    "moonwater",
  );
  const update = () => {
    const now = new Date(),
      left =
        (Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate() + 1,
        ) -
          now.getTime()) /
        1000;
    const el = document.querySelector("#countdown");
    if (el)
      el.textContent = `${String(Math.floor(left / 3600)).padStart(2, "0")}:${String(Math.floor(left / 60) % 60).padStart(2, "0")}:${String(Math.floor(left) % 60).padStart(2, "0")}`;
    if (utcDate() !== date) navigate("daily");
  };
  update();
  timer = setInterval(update, 1000);
}
function dailyPuzzle(difficulty: string, date = utcDate()): Puzzle {
  const list = bank[difficulty],
    p = structuredClone(list[hash(date + ":" + difficulty) % list.length]);
  p.id = `daily-${date}-${difficulty}`;
  const transform = hash(date) % 8,
    max = Math.max(...p.islands.flatMap((n) => [n.x, n.y]));
  p.islands = p.islands.map((n) => {
    let x = n.x,
      y = n.y;
    if (transform & 1) x = max - x;
    if (transform & 2) y = max - y;
    if (transform & 4) [x, y] = [y, x];
    return { x, y, n: n.n };
  });
  return p;
}
function renderVoyages() {
  shell(
    `<main class="content-page"><section class="page-heading"><p class="eyebrow">No schedule. No finish line.</p><h1>Uncharted skies</h1><p>Choose a chart and set off. Every seed creates a new, uniquely solvable puzzle.</p></section><div class="voyage-layout"><section class="panel voyage-form"><h2>Chart a new voyage</h2><label for="difficulty">Waters ahead</label><select id="difficulty"><option value="easy">Calm · 8 islands</option><option value="medium" selected>Winding · 13 islands</option><option value="hard">Wild · 23 islands</option><option value="sky">Skyways · 15 islands, crossings allowed</option></select><label for="seed">Chart name</label><div class="seed-row"><input id="seed" maxlength="64" value="${esc(randomSeed())}" autocomplete="off"/><button class="icon-button" data-action="random-seed" aria-label="New random chart name">${icon("reset")}</button></div><label for="voyage-region">Scenery</label><select id="voyage-region">${REGIONS.map((r, i) => `<option value="${i}" ${i === region ? "selected" : ""}>${r.name}</option>`).join("")}</select>${btn("Set sail", "generate", "", "primary wide")}<p id="generation-status" class="quiet-note" role="status">Share the same chart name and difficulty to play the same board.</p></section><section class="skyways-feature panel"><div class="sky-illustration"><svg viewBox="0 0 400 230" aria-hidden="true">${bridgeArt(55, 115, 345, 115, 2, "#b99762", "#f2d48d", false, true)}${bridgeArt(200, 20, 200, 210, 1, "#7e9fa5", "#cce2da")}<path d="M170 108Q200 76 230 108M170 124Q200 92 230 124" stroke="#e4c384" stroke-width="9" fill="none"/><circle cx="200" cy="115" r="35" fill="none" stroke="#ffe1a0" stroke-dasharray="3 6"/></svg></div><p class="eyebrow">A different way to think</p><h2>Take the high bridge.</h2><p>In Skyways, east–west bridges pass <em>above</em> north–south bridges. They may cross, but a crossing is never a junction.</p><p>Every island’s number must still match. The whole network still needs to connect.</p>${btn("Try a Skyways board", "sky-quick", "", "secondary")}</section></div><p class="quiet-note">${progress.voyages} voyages completed · Journey progress and daily records stay separate.</p></main>`,
    "voyages",
    "sunharbor",
  );
}
function randomSeed() {
  return (
    ["willow", "starlight", "quiet", "copper", "little", "silver"][
      Math.floor(Math.random() * 6)
    ] +
    "-" +
    ["harbor", "valley", "supper", "lantern", "cloud", "letter"][
      Math.floor(Math.random() * 6)
    ] +
    "-" +
    Math.floor(Math.random() * 1000)
  );
}
function generateVoyage() {
  const seed = (
      document.querySelector<HTMLInputElement>("#seed")?.value || randomSeed()
    ).trim(),
    difficulty =
      document.querySelector<HTMLSelectElement>("#difficulty")!.value,
    scenery = Number(
      document.querySelector<HTMLSelectElement>("#voyage-region")!.value,
    );
  if (!seed) {
    toast("Give your chart a name first.");
    return;
  }
  const status = document.querySelector("#generation-status")!,
    button = document.querySelector<HTMLButtonElement>(
      '[data-action="generate"]',
    )!;
  button.disabled = true;
  status.textContent = "Charting the islands and checking their solution…";
  worker?.terminate();
  worker = new Worker(new URL("./generator.worker.ts", import.meta.url), {
    type: "module",
  });
  worker.onmessage = (e) => {
    worker?.terminate();
    worker = null;
    if (e.data.error) {
      button.disabled = false;
      status.textContent = e.data.error;
      return;
    }
    startGame(e.data.puzzle, "voyage", 0, scenery);
    toast(`Chart: ${seed} · ${difficulty}`);
  };
  worker.onerror = () => {
    button.disabled = false;
    status.textContent =
      "The chart could not be generated. Please try another seed.";
    worker?.terminate();
    worker = null;
  };
  worker.postMessage({ seed, difficulty });
}
function renderKingdom() {
  const n = completed(progress),
    unlocked = Math.min(6, 1 + Math.floor(n / 10));
  shell(
    `<main class="kingdom-page"><section class="kingdom-heading"><div><p class="eyebrow">Built one crossing at a time</p><h1>Your little kingdom</h1><p>${n} crossings restored · ${unlocked} ${unlocked === 1 ? "resident" : "residents"} · ${totalStars(progress)} stars</p></div><div class="kingdom-controls">${btn(`${icon("heart", 18)} Greet everyone`, "greet", "", "secondary")}${btn(`${icon("spark", 18)} Celebrate`, "dance", "", "secondary")}</div></section><section class="kingdom-view" aria-label="Your growing kingdom"><div id="kingdom-diorama"></div><div class="kingdom-note panel"><p class="eyebrow">${n < 10 ? "Fernwood is waking up" : "The kingdom is growing"}</p><p>${n === 60 ? REGIONS[5].ending : n < 10 ? "Restore ten crossings to welcome Bellwing and open Sunharbor." : `${REGIONS[Math.min(5, Math.floor(n / 10))].resident} has found a place here. More bridges mean more friends.`}</p></div></section><div class="kingdom-tabs"><h2>The people who stayed</h2><span>Choose a resident to travel with you</span></div><section class="residents-grid">${REGIONS.map((r, i) => `<article class="resident-card panel ${i >= unlocked ? "locked" : ""}"><div class="resident-artwork">${portrait(i, `collection-${i}`)}</div><h3>${r.resident}</h3><p>${r.trait}</p>${i < unlocked ? btn(progress.resident === i ? "Traveling with you" : "Travel together", "resident", String(i), progress.resident === i ? "secondary active" : "secondary") : `<span class="locked-label">${icon("lock", 15)} Complete chapter ${i * 10}</span>`}</article>`).join("")}</section><div class="kingdom-tabs"><h2>A touch of home</h2><span>${progress.coins} coins to make it yours</span></div><section class="upgrades-grid">${UPGRADES.map((u) => `<article class="upgrade-card panel">${icon(u.icon, 32)}<div><h3>${u.name}</h3><p>${u.desc}</p></div>${btn(progress.upgrades.includes(u.id) ? (progress.hiddenUpgrades.includes(u.id) ? "Place" : "Hide") : `${icon("coin", 15)} ${u.price}`, "upgrade", u.id, progress.upgrades.includes(u.id) ? "secondary active" : "secondary")}</article>`).join("")}</section><div class="kingdom-tabs"><h2>The bridges you leave behind</h2><span>Cosmetics earned through play</span></div><section class="styles-grid">${STYLES.map((s) => `<article class="bridge-style panel"><svg viewBox="0 0 220 50" aria-hidden="true">${bridgeArt(20, 25, 200, 25, 2, s.color, s.rail)}</svg><h3>${s.name}</h3><p>${s.description}</p>${btn(progress.style === s.id ? "Equipped" : progress.styles.includes(s.id) ? "Equip" : `${icon("coin", 15)} ${s.price}`, "style", s.id, progress.style === s.id ? "secondary active" : "secondary")}</article>`).join("")}</section></main>`,
    "kingdom",
  );
  mountDiorama(document.querySelector("#kingdom-diorama")!, true);
}
function hasDecoration(id: string) {
  return (
    progress.upgrades.includes(id) && !progress.hiddenUpgrades.includes(id)
  );
}
function mountDiorama(root: HTMLElement, full: boolean) {
  const unlocked = Math.min(6, 1 + Math.floor(completed(progress) / 10)),
    n = full ? Math.max(3, unlocked) : 3;
  const points = [
    { x: 220, y: 280 },
    { x: 480, y: 180 },
    { x: 730, y: 300 },
    { x: 500, y: 460 },
    { x: 180, y: 490 },
    { x: 790, y: 480 },
  ];
  const edges = [
    [0, 1],
    [1, 2],
    [0, 3],
    [3, 2],
    [0, 4],
    [3, 4],
    [2, 5],
    [3, 5],
  ].filter(([a, b]) => a < n && b < n);
  root.innerHTML = `<svg viewBox="0 0 1000 650" class="diorama" aria-label="Animated floating village"><g>${edges.map(([a, b]) => bridgeArt(points[a].x, points[a].y, points[b].x, points[b].y, 1, "#aa824f", "#efcf91")).join("")}</g><g>${points
    .slice(0, n)
    .map(
      (p, i) =>
        `<g class="${i < unlocked ? "restored" : "unrestored"}">${island(p.x, p.y, 72, i < unlocked ? i : 0, i)}${full && hasDecoration("flowers") ? Array.from({ length: 9 }, (_, j) => `<circle cx="${p.x - 40 + j * 10}" cy="${p.y + 18 + Math.sin(j) * 4}" r="3" fill="${j % 2 ? "#eeb9c7" : "#f4d789"}"/>`).join("") : ""}${full && hasDecoration("lanterns") ? `<g class="hanging-lantern"><path d="M${p.x + 60} ${p.y}v-50" stroke="#62533c" stroke-width="3"/><rect x="${p.x + 52}" y="${p.y - 45}" width="16" height="21" rx="4" fill="#edbd61"/><circle cx="${p.x + 60}" cy="${p.y - 34}" r="23" fill="#f9ce70" opacity=".16"/></g>` : ""}${full && hasDecoration("bunting") ? `<path d="M${p.x - 45} ${p.y + 6}h90" stroke="#f4d78d"/><path d="m${p.x - 35} ${p.y + 6} 8 12 8-12m16 0 8 12 8-12" fill="#c97d75"/>` : ""}${full && i === 0 && hasDecoration("fountain") ? `<g transform="translate(${p.x + 35} ${p.y + 5})"><ellipse cy="8" rx="18" ry="7" fill="#abc3c1"/><path class="fountain-water" d="M0 6Q-12-28-16-7M0 6Q12-28 16-7M0 6V-27" stroke="#bde8e6" stroke-width="3" fill="none"/></g>` : ""}</g>`,
    )
    .join(
      "",
    )}</g><g class="village-residents"></g>${full && hasDecoration("balloons") ? Array.from({ length: 5 }, (_, i) => `<g class="sky-lantern" style="--wait:-${i * 3}s" transform="translate(${150 + i * 160} ${90 + (i % 2) * 45})"><rect x="-7" y="-12" width="14" height="21" rx="5" fill="#ffc97e"/><path d="M-4 9h8" stroke="#684c36"/></g>`).join("") : ""}${full && hasDecoration("stargarden") ? Array.from({ length: 22 }, (_, i) => `<circle class="starflower" cx="${100 + i * 37}" cy="${80 + ((i * 73) % 460)}" r="2" fill="#ddccff" style="--wait:-${i}s"/>`).join("") : ""}</svg>`;
  const actors = Array.from({ length: full ? unlocked : 2 }, (_, i) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", "g");
    el.innerHTML = resident(full ? i : 0, `village-${i}`);
    el.classList.add("actor", "walking");
    root.querySelector(".village-residents")!.append(el);
    return { el, node: i % n, next: i % n, t: 0, wait: i * 0.5 };
  });
  let frame = 0,
    last = 0;
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (progress.settings.motion && !document.hidden) {
      for (const [i, a] of actors.entries()) {
        a.wait -= dt;
        if (
          a.el.classList.contains("dancing") ||
          a.el.classList.contains("greeting")
        )
          continue;
        if (a.node === a.next && a.wait <= 0) {
          const options = edges.filter((e) => e.includes(a.node));
          const e = options[Math.floor(Math.random() * options.length)];
          a.next = e[0] === a.node ? e[1] : e[0];
          a.t = 0;
        }
        let p = points[a.node],
          q = points[a.next];
        if (a.next !== a.node) {
          a.t += (dt * 30) / Math.hypot(p.x - q.x, p.y - q.y);
          if (a.t >= 1) {
            a.node = a.next;
            a.t = 0;
            a.wait = 1.5 + Math.random() * 3;
            p = points[a.node];
            q = p;
          }
        }
        const x = p.x + (q.x - p.x) * a.t,
          y = p.y + (q.y - p.y) * a.t,
          bob = a.node === a.next ? 0 : Math.sin(now * 0.01 + i) * 1.5;
        a.el.classList.toggle("walking", a.node !== a.next);
        a.el.setAttribute(
          "transform",
          `translate(${x} ${y - 18 + bob}) scale(${q.x < p.x ? -0.52 : 0.52} .52)`,
        );
      }
    } else
      actors.forEach((a, i) =>
        a.el.setAttribute(
          "transform",
          `translate(${points[i % n].x + 40} ${points[i % n].y - 20}) scale(.52)`,
        ),
      );
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  kingdomCleanup = () => cancelAnimationFrame(frame);
}
function renderWorkshop() {
  shell(
    `<main class="content-page workshop-page"><section class="page-heading"><p class="eyebrow">The cartographer’s desk</p><h1>A little world of your own</h1><p>Place islands, set their numbers, and let the solver check your design.<br>A good chart has exactly one connected solution.</p></section><div class="workshop-layout"><section class="panel editor-panel"><div class="editor-tools"><label>Brush <select id="brush"><option value="1">1 bridge</option>${Array.from({ length: 7 }, (_, i) => `<option value="${i + 2}">${i + 2} bridges</option>`).join("")}<option value="0">Erase island</option></select></label><label class="check-label"><input type="checkbox" id="editor-sky"/> Skyways rules</label></div><div class="editor-grid" role="group" aria-label="Seven by seven island editor">${Array.from(
      { length: 49 },
      (_, i) => {
        const n = workIslands.find(
          (n) => n.x === i % 7 && n.y === Math.floor(i / 7),
        );
        return `<button data-action="paint" data-value="${i}" class="${n ? "painted" : ""}" aria-label="Row ${Math.floor(i / 7) + 1}, column ${(i % 7) + 1}${n ? `, ${n.n} bridges` : `, empty`}">${n?.n || "+"}</button>`;
      },
    ).join(
      "",
    )}</div><div class="button-row">${btn("Check & play", "check-workshop", "", "primary")}${btn("Load an example", "editor-example", "", "secondary")}${btn("Clear", "editor-clear", "", "text-button")}</div><p id="editor-status" class="quiet-note" role="status">Use the brush to add or change an island. Select Erase to remove one.</p></section><aside class="panel workshop-aside"><h2>Share a crossing</h2><p>Charts travel as a small code. They don’t need an account or a server.</p><label for="share-code">Paste a puzzle code or shared link</label><textarea id="share-code" rows="5" spellcheck="false" placeholder="Paste your friend’s chart here…"></textarea>${btn("Open shared puzzle", "import-puzzle", "", "primary wide")}<div class="rule-divider"></div><h3>A good first design</h3><p>Try four islands in a square. Give them clues 1, 3, 1, 3. Check the design and see which connections it forces.</p><p>Islands must be in straight rows or columns. Long bridges can jump over empty spaces.</p></aside></div></main>`,
    "workshop",
    "emberfall",
  );
}
function paint(index: number) {
  const brush = Number(
      document.querySelector<HTMLSelectElement>("#brush")!.value,
    ),
    x = index % 7,
    y = Math.floor(index / 7);
  workIslands = workIslands.filter((n) => n.x !== x || n.y !== y);
  if (brush) workIslands.push({ x, y, n: brush });
  const el = document.querySelector<HTMLButtonElement>(
    `[data-action="paint"][data-value="${index}"]`,
  )!;
  el.textContent = brush ? String(brush) : "+";
  el.classList.toggle("painted", !!brush);
  el.setAttribute(
    "aria-label",
    `Row ${y + 1}, column ${x + 1}${brush ? `, ${brush} bridges` : `, empty`}`,
  );
}
function checkWorkshop() {
  const p: Puzzle = {
    id: "draft",
    islands: workIslands.slice().sort((a, b) => a.y - b.y || a.x - b.x),
    sky: document.querySelector<HTMLInputElement>("#editor-sky")!.checked,
  };
  const status = document.querySelector("#editor-status")!;
  if (p.islands.length < 2 || p.islands.length > 36) {
    status.textContent = "Use between 2 and 36 islands.";
    return;
  }
  const result = solve(p, { maxNodes: 80000 });
  if (result.exhausted) {
    status.textContent =
      "This chart is too complicated to verify quickly. Try fewer islands or stronger clues.";
    return;
  }
  if (!result.solutions.length) {
    status.textContent =
      "This chart cannot be solved. Check the clues, straight connections, and whether every island can be reached.";
    return;
  }
  if (result.solutions.length > 1) {
    status.textContent =
      "More than one solution fits. Adjust a clue or island position to make the puzzle unique.";
    return;
  }
  const code = encode(p);
  p.id = `shared-${hash(code)}`;
  modal(
    "Your chart is ready",
    `<p>One solution. ${p.islands.length} islands. A new crossing waiting for someone.</p><label for="export-code">Puzzle code</label><textarea id="export-code" rows="3" readonly>${code}</textarea><div class="button-row">${btn("Copy chart code", "copy-code", "", "secondary")}${btn("Play your chart", "play-code", "", "primary")}</div><p class="quiet-note">The code contains the clues, never the solution.</p>`,
  );
}
function openShared(code: string) {
  try {
    const input = code.trim(),
      part = input.includes("#puzzle=")
        ? input.split("#puzzle=")[1].split("&")[0]
        : input;
    const p = decode(part);
    const result = solve(p, { maxNodes: 80000 });
    if (result.exhausted)
      throw new Error("This chart is too complex to verify.");
    if (result.solutions.length !== 1)
      throw new Error(
        result.solutions.length
          ? "This shared chart has multiple solutions."
          : "This shared chart has no solution.",
      );
    startGame(p, "shared", 0, region);
  } catch (e) {
    toast((e as Error).message);
  }
}
function startGame(
  p: Puzzle,
  mode: string,
  chapter = 0,
  scenery = 0,
  resume = true,
) {
  const previous = resume
    ? structuredClone(
        progress.attempts[p.id] ||
          (progress.session?.id === p.id ? progress.session : null),
      )
    : null;
  cleanup();
  page = "game";
  region = scenery;
  zoom = 100;
  const g = graph(p),
    values =
      previous?.values.length === g.edges.length
        ? previous.values
        : g.edges.map(() => 0);
  session = {
    p,
    mode,
    chapter,
    region: scenery,
    values,
    history: [],
    future: [],
    seconds: previous?.seconds || 0,
    hints: previous?.hints || 0,
    start: previous?.start || Date.now(),
    tick: Date.now(),
    done: false,
    hint: null,
  };
  const title =
    mode === "story"
      ? TITLES[scenery][chapter % 10]
      : mode === "daily"
        ? `The ${p.id.split("-").at(-1)} daily crossing`
        : p.sky
          ? "Above the ordinary"
          : mode === "shared"
            ? "A friend’s crossing"
            : "An uncharted crossing";
  const note =
    mode === "story" && chapter < LESSONS.length
      ? LESSONS[chapter]
      : p.sky
        ? "Skyways: east–west bridges pass above north–south bridges. Crossings are not junctions."
        : "Match every island’s number. One connected network. Straight bridges, no crossings.";
  shell(
    `<main class="game-page"><header class="game-heading"><button class="back-button" data-action="leave-game">${icon(mode === "daily" ? "sun" : "map", 18)}<span>${mode === "story" ? "Journey" : mode === "daily" ? "Daily" : mode === "shared" ? "Workshop" : "Voyages"}</span></button><div class="game-title"><p class="eyebrow">${mode === "story" ? `Chapter ${chapter + 1} · ${REGIONS[scenery].name}` : mode === "daily" ? `${p.id.slice(6, 16)} · Daily challenge` : p.sky ? "Skyways · Experimental voyage" : `${REGIONS[scenery].name} · ${mode === "shared" ? "Shared chart" : "Free voyage"}`}</p><h1>${title}</h1></div><div class="game-clock"><span id="game-time">${time(elapsed() + (mode === "daily" ? session.hints * 60 : 0))}</span><small>${mode === "daily" ? "Scored time" : "No time limit"}</small></div></header><section class="game-tip panel"><span>${icon(p.sky ? "spark" : "book", 22)}</span><p>${note}</p>${btn("Rules", "rules", "", "text-button")}</section><div class="game-arena"><div class="board-scroll"><div id="board-root" data-region="${scenery}"></div></div><div class="board-zoom"><button data-action="zoom-out" class="icon-button" aria-label="Zoom out">−</button><span id="zoom-label">100%</span><button data-action="zoom-in" class="icon-button" aria-label="Zoom in">+</button></div><div id="hint-panel" class="hint-panel panel" hidden></div></div><div class="game-bottom panel"><div class="board-status"><span class="progress-ring" id="board-progress">0/${p.islands.length}</span><div><strong id="status-heading">A kingdom waiting</strong><span id="status-detail">Tap two islands to build a bridge.</span></div></div><div class="game-toolbar"><button data-action="undo" id="undo" title="Undo (Z)" disabled>${icon("undo")}<span>Undo</span></button><button data-action="redo" id="redo" title="Redo (Y)" disabled>${icon("redo")}<span>Redo</span></button><button data-action="restart">${icon("reset")}<span>Restart</span></button><button data-action="hint" class="hint-button">${icon("hint")}<span>Hint${mode === "daily" ? " +60s" : ""}</span></button></div></div><p class="game-help">Tap a connection again for two bridges; once more to remove it. Shift-tap cycles backward. <span>Drag also works.</span></p></main>`,
    "game",
    REGIONS[scenery].art,
  );
  board = new Board(
    document.querySelector("#board-root")!,
    p,
    values,
    progress.style,
    progress.resident,
    progress.settings.motion,
    move,
    toast,
  );
  updateGameStatus();
  timer = setInterval(() => {
    if (!session || session.done) return;
    const clock = document.querySelector("#game-time");
    if (clock)
      clock.textContent = time(
        elapsed() + (session.mode === "daily" ? session.hints * 60 : 0),
      );
    storeSession();
  }, 1000);
  storeSession();
  window.scrollTo({ top: 0, behavior: "instant" });
  if (validate(p, values).solved) finishGame();
}
function move(edge: number, reverse = false, explicit?: number) {
  if (!session || session.done || !board) return;
  const old = session.values[edge],
    next = explicit ?? (old + (reverse ? 2 : 1)) % 3;
  if (next > 0 && board.g.crossing[edge].some((i) => session!.values[i] > 0)) {
    sound("error");
    toast("These bridges would cross. Remove the crossing connection first.");
    return;
  }
  if (session.p.givens?.[edge] !== undefined) {
    toast("That bridge is fixed in place.");
    return;
  }
  session.history.push(session.values.slice());
  if (session.history.length > 200) session.history.shift();
  session.future = [];
  session.values[edge] = next;
  session.hint = null;
  document.querySelector<HTMLElement>("#hint-panel")!.hidden = true;
  board.update(session.values, edge);
  sound(next > old ? "bridge" : "remove");
  updateGameStatus();
  storeSession();
  if (validate(session.p, session.values, board.g).solved) finishGame();
}
function updateGameStatus() {
  if (!session || !board) return;
  const result = validate(session.p, session.values, board.g),
    heading = document.querySelector("#status-heading")!,
    detail = document.querySelector("#status-detail")!;
  document.querySelector("#board-progress")!.textContent =
    `${result.matched}/${session.p.islands.length}`;
  if (result.solved) {
    heading.textContent = "Every island, together.";
    detail.textContent = "The kingdom is a little less scattered.";
  } else if (result.over.length) {
    heading.textContent = "A few too many bridges";
    detail.textContent = "Red islands have more bridges than their number.";
  } else if (result.matched === session.p.islands.length) {
    heading.textContent = "The numbers fit. The islands don’t connect.";
    detail.textContent = "Join every group into one connected network.";
  } else {
    heading.textContent = result.matched
      ? `${result.matched} ${result.matched === 1 ? "island" : "islands"} restored`
      : "A kingdom waiting";
    detail.textContent =
      board.selected !== null
        ? "Choose a neighbour in the same row or column."
        : "Build straight bridges. Bring everyone together.";
  }
  document.querySelector<HTMLButtonElement>("#undo")!.disabled =
    !session.history.length || session.done;
  document.querySelector<HTMLButtonElement>("#redo")!.disabled =
    !session.future.length || session.done;
}
function historyMove(redo = false) {
  if (!session || session.done || !board) return;
  const from = redo ? session.future : session.history,
    to = redo ? session.history : session.future;
  if (!from.length) return;
  to.push(session.values.slice());
  session.values = from.pop()!;
  session.hint = null;
  document.querySelector<HTMLElement>("#hint-panel")!.hidden = true;
  board.update(session.values);
  updateGameStatus();
  storeSession();
  sound("remove");
}
function showHint() {
  if (!session || session.done || !board) return;
  if (session.hint) {
    document.querySelector<HTMLElement>("#hint-panel")!.hidden = false;
    return;
  }
  const h = hint(session.p, session.values);
  session.hint = h;
  if (h.edge !== undefined) {
    session.hints++;
    board.highlightEdge(h.edge);
    document.querySelector("#game-time")!.textContent = time(
      elapsed() + (session.mode === "daily" ? session.hints * 60 : 0),
    );
  }
  const el = document.querySelector<HTMLElement>("#hint-panel")!;
  el.hidden = false;
  el.innerHTML = `<div><p class="eyebrow">${session.mode === "daily" ? "+60 seconds added" : "A nudge in the right direction"}</p><p>${h.text}</p></div><div class="button-row">${h.edge !== undefined ? btn(h.repair ? "Fix connection" : "Place bridge", "apply-hint", "", "primary") : ""}${btn("Got it", "hide-hint", "", "secondary")}</div>`;
  storeSession();
}
function finishGame() {
  if (!session || session.done) return;
  session.seconds = elapsed();
  session.done = true;
  const scored =
      session.seconds + (session.mode === "daily" ? session.hints * 60 : 0),
    target = Math.max(90, session.p.islands.length * 40),
    awardResult = award(
      progress,
      session.p.id,
      Math.ceil(scored),
      session.hints,
      target,
      session.mode,
    );
  persist();
  updateGameStatus();
  document.querySelector("#game-time")!.textContent = time(Math.ceil(scored));
  document.querySelector(".coin-count b")!.textContent = String(progress.coins);
  document.querySelector(".game-toolbar")!.innerHTML =
    `${session.mode === "story" && session.chapter < 59 ? btn("Next crossing", "chapter", String(session.chapter + 1), "primary") : btn("More crossings", session.mode === "daily" ? "daily" : "voyages", "", "primary")}${btn("Visit kingdom", "kingdom", "", "secondary")}`;
  sound("win");
  const mode = session.mode,
    chapter = session.chapter,
    currentRegion = session.region,
    hints = session.hints,
    daily = mode === "daily",
    newRegion =
      mode === "story" && (chapter + 1) % 10 === 0 && awardResult.first;
  winTimeout = setTimeout(() => {
    modal(
      newRegion
        ? chapter === 59
          ? "A place called home"
          : `${REGIONS[currentRegion].name} is whole again`
        : "A little closer, together.",
      `<div class="win-portrait">${portrait(newRegion ? Math.min(5, currentRegion + 1) : progress.resident, "win-resident")}</div><div class="win-stars">${stars(awardResult.stars)}</div><p>${newRegion ? REGIONS[currentRegion].ending : mode === "story" ? "The lanterns are lit. The path is open. Someone is already on their way home." : "Every island connected. Every bridge in its place."}</p><div class="result-stats"><div><strong>${time(scored)}</strong><span>${daily ? "Scored time" : "Time"}</span></div><div><strong>${hints}</strong><span>Hints</span></div><div><strong>${awardResult.score}</strong><span>Points</span></div>${awardResult.coins ? `<div><strong>+${awardResult.coins}</strong><span>Coins</span></div>` : ""}</div>${daily && hints ? `<p class="quiet-note">${time(session?.seconds || 0)} playing time + ${hints * 60} seconds for hints.</p>` : ""}<p class="star-explanation">${icon("star", 14)} Finish · ${icon("star", 14)} No hints · ${icon("star", 14)} Under ${time(target)}${daily ? " (including penalties)" : ""}</p>${newRegion && chapter < 59 ? `<p class="unlock-line">${REGIONS[Math.min(5, currentRegion + 1)].resident} has joined your kingdom.</p>` : ""}<div class="button-row">${mode === "story" && chapter < 59 ? btn("Next crossing", "chapter", String(chapter + 1), "primary") : btn(mode === "daily" ? "Daily crossings" : "More voyages", mode === "daily" ? "daily" : "voyages", "", "primary")}${btn(newRegion ? "Meet your new friend" : "Visit kingdom", "kingdom", "", "secondary")}${daily ? btn("Copy result", "share-result", "", "secondary") : ""}</div>`,
      "victory",
    );
  }, 1200);
}
function showRules() {
  modal(
    "A bridge builder’s field guide",
    `<div class="rules-list"><div><b>1</b><p><strong>Read the islands.</strong> A number is the total bridges that island needs. A double connection counts as two.</p></div><div><b>2</b><p><strong>Build straight.</strong> Connect the nearest island in a row or column. Bridges never bend, pass through islands, or cross in classic mode.</p></div><div><b>3</b><p><strong>One kingdom.</strong> Every island must be reachable from every other island. Separate groups do not count as a solution.</p></div><div><b>4</b><p><strong>Tap, tap, undo.</strong> Tap two islands: one bridge. Again: two bridges. Again: remove. Dragging works too. Undo and redo are free.</p></div></div><div class="rule-divider"></div><p><strong>Skyways:</strong> horizontal bridges run above vertical ones. Crossings are allowed, but they do not connect the two routes.</p><p><strong>Hints:</strong> unlimited in Journey and Voyages. In Daily, each new hint adds 60 seconds to your scored time. Hints remove the no-hint star.</p><p class="quiet-note">Keyboard: Tab to an island, Enter to select. Z undo · Y redo · H hint · Escape cancel selection. Time is a bonus, never a failure condition.</p>${btn("Ready to build", "close", "", "primary wide")}`,
  );
}
function showSettings() {
  modal(
    "Make yourself at home",
    `<div class="setting-list">${[
      ["sound", "Sound effects", "Soft bridge taps and little celebrations"],
      ["music", "Ambient melody", "A quiet, generated music box"],
      [
        "motion",
        "Living world",
        "Resident movement, weather, and celebrations",
      ],
      [
        "contrast",
        "Clearer clues",
        "Stronger island numbers and bridge contrast",
      ],
    ]
      .map(
        ([key, label, desc]) =>
          `<label class="setting"><span><strong>${label}</strong><small>${desc}</small></span><input type="checkbox" data-setting="${key}" ${(progress.settings as unknown as Record<string, boolean>)[key] ? "checked" : ""}/></label>`,
      )
      .join(
        "",
      )}</div><div class="rule-divider"></div><h3>Keep your kingdom</h3><p>Progress lives in this browser. Export a backup to move it to another device or keep it safe.</p><div class="button-row">${btn(`${icon("download", 17)} Export save`, "export-save", "", "secondary")}<label class="button secondary file-button">Import save<input type="file" id="import-save" accept=".json,application/json" hidden/></label></div><p class="quiet-note">No login, purchases, ads, or server connection are required for this local edition.</p>`,
  );
}
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied.");
  } catch {
    modal(
      "Copy this text",
      `<textarea rows="6" readonly>${esc(text)}</textarea><p>Your browser blocked automatic copying. Select the text and copy it manually.</p>`,
    );
  }
}
function exportSave() {
  storeSession();
  const blob = new Blob([JSON.stringify(progress, null, 2)], {
      type: "application/json",
    }),
    url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = `Isles-and-Bridges-save-${utcDate()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function resumeGame() {
  const s = progress.session;
  if (!s) {
    toast("There is no unfinished crossing.");
    return;
  }
  try {
    const p = s.puzzle as Puzzle;
    const valid = decode(encode(p));
    valid.id = s.id;
    startGame(valid, s.mode, s.chapter, s.region);
  } catch {
    progress.session = null;
    persist();
    toast(
      "That unfinished chart could not be restored. Your completed chapters are safe.",
    );
  }
}
document.addEventListener("click", (event) => {
  const target = (event.target as Element).closest<HTMLButtonElement>(
    "[data-action]",
  );
  if (!target || target.disabled) return;
  const action = target.dataset.action!,
    value = target.dataset.value || "";
  if (
    ["home", "story", "daily", "voyages", "kingdom", "workshop"].includes(
      action,
    )
  ) {
    navigate(action);
    return;
  }
  if (action === "close") {
    closeModal();
    return;
  }
  if (action === "settings") {
    showSettings();
    return;
  }
  if (action === "rules") {
    showRules();
    return;
  }
  if (action === "region") {
    region = Number(value);
    navigate("story");
    return;
  }
  if (action === "chapter") {
    const c = Number(value);
    if (c > completed(progress)) {
      toast(`Complete chapter ${c} to open this crossing.`);
      return;
    }
    startGame(campaign[c], "story", c, Math.floor(c / 10));
    return;
  }
  if (action === "resume") {
    resumeGame();
    return;
  }
  if (action === "daily-play") {
    startGame(
      dailyPuzzle(value),
      "daily",
      0,
      value === "hard" ? 4 : value === "medium" ? 2 : 0,
    );
    return;
  }
  if (action === "leave-game") {
    navigate(
      session?.mode === "story"
        ? "story"
        : session?.mode === "daily"
          ? "daily"
          : session?.mode === "shared"
            ? "workshop"
            : "voyages",
    );
    return;
  }
  if (action === "undo") {
    historyMove();
    return;
  }
  if (action === "redo") {
    historyMove(true);
    return;
  }
  if (action === "restart") {
    if (!session) return;
    modal(
      "Start this crossing again?",
      `<p>Your bridges will be cleared. ${session.mode === "daily" ? "Your daily clock and hint penalties keep running." : "Your chapter records stay safe."}</p><div class="button-row">${btn("Keep building", "close", "", "secondary")}${btn("Restart board", "confirm-restart", "", "primary")}</div>`,
    );
    return;
  }
  if (action === "confirm-restart") {
    if (!session) return;
    const { p, mode, chapter, region } = session;
    let oldStart = session.start,
      oldHints = session.hints;
    session.done = true;
    progress.session = null;
    delete progress.attempts[p.id];
    startGame(p, mode, chapter, region, false);
    if (mode === "daily" && session) {
      session.start = oldStart;
      session.hints = oldHints;
    }
    return;
  }
  if (action === "hint") {
    showHint();
    return;
  }
  if (action === "apply-hint") {
    const h = session?.hint;
    if (h?.edge !== undefined) move(h.edge, false, h.value);
    return;
  }
  if (action === "hide-hint") {
    document.querySelector<HTMLElement>("#hint-panel")!.hidden = true;
    return;
  }
  if (action === "zoom-in" || action === "zoom-out") {
    zoom = Math.max(
      100,
      Math.min(200, zoom + (action === "zoom-in" ? 25 : -25)),
    );
    const el = document.querySelector<HTMLElement>("#board-root")!,
      svg = el.querySelector("svg")!;
    const initial =
      Number(el.dataset.baseHeight) || svg.getBoundingClientRect().height;
    el.dataset.baseHeight = String(initial);
    el.style.width = zoom + "%";
    svg.style.maxHeight = zoom > 100 ? "none" : "";
    svg.style.height = zoom > 100 ? `${(initial * zoom) / 100}px` : "";
    document.querySelector("#zoom-label")!.textContent = zoom + "%";
    return;
  }
  if (action === "random-seed") {
    document.querySelector<HTMLInputElement>("#seed")!.value = randomSeed();
    return;
  }
  if (action === "generate") {
    generateVoyage();
    return;
  }
  if (action === "sky-quick") {
    const p = structuredClone(
      bank.sky[Math.floor(Math.random() * bank.sky.length)],
    );
    startGame(p, "voyage", 0, 1);
    return;
  }
  if (action === "resident") {
    const i = Number(value);
    if (i <= Math.floor(completed(progress) / 10)) {
      progress.resident = i;
      persist();
      sound("select");
      navigate("kingdom");
    }
    return;
  }
  if (action === "greet" || action === "dance") {
    const actors = document.querySelectorAll(".village-residents .actor");
    actors.forEach((a) =>
      a.classList.add(action === "dance" ? "dancing" : "greeting"),
    );
    sound("buy");
    toast(
      action === "dance"
        ? "A very small, very enthusiastic festival."
        : `${REGIONS[progress.resident].resident} is happy you’re here.`,
    );
    setTimeout(
      () => actors.forEach((a) => a.classList.remove("dancing", "greeting")),
      5000,
    );
    return;
  }
  if (action === "upgrade") {
    const u = UPGRADES.find((u) => u.id === value);
    if (!u) return;
    if (progress.upgrades.includes(value)) {
      progress.hiddenUpgrades = progress.hiddenUpgrades.includes(value)
        ? progress.hiddenUpgrades.filter((id) => id !== value)
        : [...progress.hiddenUpgrades, value];
      persist();
      navigate("kingdom");
      return;
    }
    if (progress.coins < u.price) {
      toast("Restore more crossings to earn the remaining coins.");
      return;
    }
    progress.coins -= u.price;
    progress.upgrades.push(value);
    persist();
    sound("buy");
    navigate("kingdom");
    return;
  }
  if (action === "style") {
    const s = STYLES.find((s) => s.id === value);
    if (!s) return;
    if (!progress.styles.includes(value)) {
      if (progress.coins < s.price) {
        toast("Restore more crossings to earn the remaining coins.");
        return;
      }
      progress.coins -= s.price;
      progress.styles.push(value);
    }
    progress.style = value;
    persist();
    sound("buy");
    navigate("kingdom");
    return;
  }
  if (action === "paint") {
    paint(Number(value));
    return;
  }
  if (action === "editor-clear") {
    workIslands = [];
    renderWorkshop();
    return;
  }
  if (action === "editor-example") {
    workIslands = structuredClone(campaign[6].islands);
    renderWorkshop();
    return;
  }
  if (action === "check-workshop") {
    checkWorkshop();
    return;
  }
  if (action === "copy-code") {
    void copy(
      document.querySelector<HTMLTextAreaElement>("#export-code")!.value,
    );
    return;
  }
  if (action === "play-code") {
    openShared(
      document.querySelector<HTMLTextAreaElement>("#export-code")!.value,
    );
    return;
  }
  if (action === "import-puzzle") {
    openShared(
      document.querySelector<HTMLTextAreaElement>("#share-code")!.value,
    );
    return;
  }
  if (action === "export-save") {
    exportSave();
    return;
  }
  if (action === "share-result") {
    if (session) {
      const r = progress.records[session.p.id];
      void copy(
        `Isles & Bridges · ${session.p.id.slice(6, 16)} · ${session.p.id.split("-").at(-1)}\n${"★".repeat(r.stars)}${"☆".repeat(3 - r.stars)} ${time(r.seconds)} · ${r.score} points\n${r.hints} hints · All islands connected`,
      );
    }
    return;
  }
});
document.addEventListener("change", async (event) => {
  const el = event.target as HTMLInputElement;
  if (el.dataset.setting) {
    const key = el.dataset.setting as keyof Progress["settings"];
    progress.settings[key] = el.checked;
    applySettings();
    if (board) board.motion = progress.settings.motion;
    persist();
  }
  if (el.id === "import-save" && el.files?.[0]) {
    try {
      if (el.files[0].size > 2e6) throw new Error("That save is too large.");
      const imported = normalize(JSON.parse(await el.files[0].text()));
      modal(
        "Restore this kingdom?",
        `<p>This backup contains ${completed(imported)} completed chapters and ${imported.coins} coins. It will replace this browser’s current progress.</p><div class="button-row">${btn("Cancel", "close", "", "secondary")}<button id="confirm-import" class="primary">Restore backup</button></div>`,
      );
      document
        .querySelector("#confirm-import")!
        .addEventListener("click", () => {
          cleanup();
          progress = imported;
          persist();
          applySettings();
          navigate("home");
          toast("Your kingdom has been restored.");
        });
    } catch (e) {
      toast((e as Error).message);
    }
  }
});
document.addEventListener("keydown", (event) => {
  if (
    document.querySelector("dialog") ||
    /INPUT|TEXTAREA|SELECT/.test((event.target as HTMLElement).tagName) ||
    event.ctrlKey ||
    event.metaKey
  )
    return;
  if (page === "game") {
    if (event.key.toLowerCase() === "z") {
      event.preventDefault();
      historyMove();
    }
    if (event.key.toLowerCase() === "y") {
      event.preventDefault();
      historyMove(true);
    }
    if (event.key.toLowerCase() === "h") {
      event.preventDefault();
      showHint();
    }
  }
});
document.addEventListener("visibilitychange", () => {
  if (session && !session.done && session.mode !== "daily") {
    if (document.hidden) {
      session.seconds += (Date.now() - session.tick) / 1000;
      storeSession();
    }
    session.tick = Date.now();
  }
});
window.addEventListener("pagehide", storeSession);
window.addEventListener("storage", (event) => {
  if (event.key === "isles-and-bridges-v1") {
    progress = load();
    const coins = document.querySelector(".coin-count b");
    if (coins) coins.textContent = String(progress.coins);
  }
});
applySettings();
if (location.hash.startsWith("#puzzle=")) {
  renderHome();
  openShared(location.hash.slice(8));
} else navigate("home");
