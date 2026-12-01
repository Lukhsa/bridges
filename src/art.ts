declare global {
  var BRIDGES_OFFLINE_ART: Record<string, string> | undefined;
}
export function artURL(name: string): string {
  return globalThis.BRIDGES_OFFLINE_ART?.[name] || `/art/${name}.webp`;
}
/** Resolution-independent articulated residents and environmental overlays. */
export const icon = (name: string, size = 22) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${({ bridge: '<path d="M3 18V6m18 12V6M3 9q9 12 18 0M3 18h18M7 13v5m5-3v3m5-5v5"/>', map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Zm6-3v15m6-12v15"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>', star: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6-5.4-2.8-5.4 2.8 1-6L3.2 9.4l6.1-.9Z"/>', spark: '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/>', undo: '<path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12" transform="translate(0 -2)"/>', redo: '<path d="m15 5 5 5-5 5m5-5H10a6 6 0 0 0 0 12" transform="translate(0 -2)"/>', reset: '<path d="M4 10a8 8 0 1 1 1 7M4 3v7h7"/>', hint: '<path d="M9 18h6m-5 3h4M8 14a6 6 0 1 1 8 0l-1 2H9Z"/>', settings: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="#17383b"/><circle cx="15" cy="17" r="3" fill="#17383b"/>', close: '<path d="m6 6 12 12M6 18 18 6"/>', check: '<path d="m4 12 5 5L20 6"/>', lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>', coin: '<circle cx="12" cy="12" r="9"/><path d="m12 7 3 5-3 5-3-5Z"/>', compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z"/>', pen: '<path d="m4 17 12-12 3 3L7 20l-4 1Zm10-10 3 3M3 21l3-3"/>', home: '<path d="m3 11 9-8 9 8M5 10v11h14V10M9 21v-7h6v7"/>', book: '<path d="M12 5v16M3 3q5-1 9 2 4-3 9-2v16q-5-1-9 2-4-3-9-2Z"/>', flower: '<circle cx="12" cy="10" r="3"/><path d="M12 7c-7-10-14 3-3 5-9 7 5 14 6 2 12 1 7-13-1-7M12 15v7"/>', lantern: '<path d="M8 6h8l3 4-3 10H8L5 10Zm4-4v4m-4 4h8m-4 0v7"/>', flag: '<path d="M5 22V3q7-4 14 0v11q-7-4-14 0"/>', water: '<path d="M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13Zm-4 14q0 3 3 3"/>', sound: '<path d="m3 9 5 0 5-5v16l-5-5H3Zm14-2q7 5 0 10m-1-7q3 2 0 4"/>', trophy: '<path d="M8 3h8v6a4 4 0 0 1-8 0Zm0 2H3v3a5 5 0 0 0 5 5m8-8h5v3a5 5 0 0 1-5 5m-4 0v7m-5 1h10"/>', download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>', heart: '<path d="M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z"/>' } as Record<string, string>)[name] || '<circle cx="12" cy="12" r="8"/>'}</svg>`;
export function resident(kind: number, id: string) {
  const colors = [
    ["#738447", "#d6e99b", "#3c653e"],
    ["#b77935", "#ffe4a1", "#655239"],
    ["#994332", "#f8ba65", "#562e37"],
    ["#5d9caa", "#c5f0d5", "#3b607e"],
    ["#8475af", "#e5dcff", "#594778"],
    ["#bca56d", "#fff0c0", "#758a92"],
  ][kind % 6];
  const [base, light, dark] = colors;
  const eye = `<g class="eyes"><ellipse cx="-11" cy="-13" rx="4.7" ry="6" fill="#152f32"/><ellipse cx="11" cy="-13" rx="4.7" ry="6" fill="#152f32"/><circle cx="-10" cy="-15" r="1.8" fill="white"/><circle cx="12" cy="-15" r="1.8" fill="white"/></g><path d="M-4-4Q0 0 4-4" stroke="${dark}" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="-20" cy="-6" rx="5" ry="2.5" fill="#f8afa1" opacity=".5"/><ellipse cx="20" cy="-6" rx="5" ry="2.5" fill="#f8afa1" opacity=".5"/>`;
  const legs = `<g class="leg leg-a"><path d="M-17 14q-10 8-8 17l13 0" fill="none" stroke="${dark}" stroke-width="8" stroke-linecap="round"/></g><g class="leg leg-b"><path d="M17 14q10 8 8 17l-13 0" fill="none" stroke="${dark}" stroke-width="8" stroke-linecap="round"/></g>`;
  const body = `<path d="M0-40C-31-40-39-10-30 11Q-23 29 0 27Q23 29 30 11C39-10 31-40 0-40" fill="url(#${id}-body)" stroke="${dark}" stroke-width="1.6"/><ellipse cx="-8" cy="-28" rx="12" ry="5" fill="white" opacity=".12"/>`;
  const leaf = (flip = false) =>
    `<g class="ear ${flip ? "right" : "left"}" transform="${flip ? "scale(-1 1)" : ""}"><path d="M-13-33Q-51-32-40-69Q-12-66-13-33" fill="${base}" stroke="${dark}" stroke-width="2"/><path d="M-16-38-36-61m9 11-10 0m14 5-2-13" stroke="${light}" stroke-width="1.5" fill="none"/></g>`;
  let shape = "";
  if (kind === 0)
    shape = `${legs}<g class="tail"><path d="M26 9Q57-6 45-31Q30-22 32-12" fill="${base}" stroke="${dark}" stroke-width="2"/></g>${leaf()}${leaf(true)}${body}<path d="M-23 12Q0-3 23 12L16 23H-16Z" fill="#576b3a"/><path d="m-18 10 7 11 10-16 10 16 8-11" fill="none" stroke="#a7bf70" stroke-width="2"/>${eye}<path d="M0-39q-3-15 9-18" stroke="#596f33" stroke-width="4" fill="none"/><path d="M8-56q-12-13-20-2 7 11 20 2" fill="#b6cd69"/>`;
  if (kind === 1)
    shape = `<g class="wing wing-left"><path d="M-13-12Q-51-70-68-39Q-77-10-30 1Q-70 10-47 33Q-27 44-12 12" fill="url(#${id}-wing)" stroke="${dark}" stroke-width="2"/><path d="M-17-10-55-36m38 29-42-9m40 26-26 14" stroke="${light}" fill="none"/><ellipse cx="-46" cy="-28" rx="8" ry="11" fill="#795a32"/><ellipse cx="-46" cy="-28" rx="4" ry="6" fill="#fff0bf"/></g><g class="wing wing-right"><path d="M13-12Q51-70 68-39Q77-10 30 1Q70 10 47 33Q27 44 12 12" fill="url(#${id}-wing)" stroke="${dark}" stroke-width="2"/><path d="m17-10 38-26M17-7l42-9M19 10l26 14" stroke="${light}" fill="none"/><ellipse cx="46" cy="-28" rx="8" ry="11" fill="#795a32"/><ellipse cx="46" cy="-28" rx="4" ry="6" fill="#fff0bf"/></g>${body}<path d="M-20 5q20 31 40 0" fill="#ffda7d" class="glow-organ"/><path d="M-12-36q-15-25-21-18M12-36q15-25 21-18" fill="none" stroke="${dark}" stroke-width="3"/><circle cx="-33" cy="-54" r="4" fill="${light}"/><circle cx="33" cy="-54" r="4" fill="${light}"/>${eye}`;
  if (kind === 2)
    shape = `<g class="tail"><path d="M20 14Q68 32 62-12Q49-3 40-12Q50 15 22 6" fill="${base}" stroke="${dark}" stroke-width="2"/><path d="M55-12q-10-12 2-23 0 10 8 7 6 15-10 16" fill="#ffc26a" class="flame"/></g>${legs}<path d="M-23-29q-17-4-14-25 15 4 18 19M23-29q17-4 14-25-15 4-18 19" fill="#deb388" stroke="${dark}" stroke-width="2"/>${body}<ellipse cx="0" cy="12" rx="17" ry="12" fill="${light}"/><path d="m-15-38 6-9 9 7 9-7 6 9" fill="#df8f42"/>${eye}<circle cx="-24" cy="3" r="2" fill="#e48e53"/><circle cx="24" cy="3" r="2" fill="#e48e53"/>`;
  if (kind === 3)
    shape = `<g class="tail"><path d="M16 12Q87 40 66-14Q62 6 39-9Q51 16 20 4" fill="${base}" stroke="${dark}" stroke-width="2"/><path d="M63-8q13-18 21-10-1 18-15 27" fill="${light}" stroke="${dark}" stroke-width="1.5"/></g><g class="wing wing-left"><path d="M-22-6q-36-13-40 4 17 20 39 18" fill="${light}" stroke="${dark}" stroke-width="2"/></g><path d="M6-26q-2-46 29-36 29 13 8 42" fill="#c9b3c5" stroke="${dark}" stroke-width="2"/><path d="M29-24q-25-9-11-25 14-12 21 4 2 11-11 8" fill="none" stroke="#876e92" stroke-width="3"/>${body}<path d="M-22 10Q0 36 22 10" fill="${light}"/>${eye}<g class="wing wing-right"><path d="M20 1q34 3 30 22-22 5-30-10" fill="${light}" stroke="${dark}" stroke-width="1.5"/></g>`;
  if (kind === 4)
    shape = `${[-27, -13, 1, 15, 27].map((x, i) => `<g class="tendril t-${i}"><path d="M${x} 1C${x - 20} 24 ${x + 22} 38 ${x - 3} ${56 - (i % 2) * 12}" fill="none" stroke="${i % 2 ? light : base}" stroke-width="${9 - (i % 2) * 2}" stroke-linecap="round"/></g>`).join("")}<path d="M-39-6Q-37-51 0-55Q37-51 39-6Q33 12 20 1Q9 15 0 3Q-9 15-20 1Q-33 12-39-6Z" fill="url(#${id}-body)" stroke="${light}" stroke-width="1.5"/><path d="M-26-19Q-17-43 0-45" stroke="white" opacity=".35" stroke-width="4" fill="none" stroke-linecap="round"/><path d="m0-40 3 6 7 1-5 4 1 7-6-3-6 3 1-7-5-4 7-1Z" fill="#ffe9b4" class="glow-organ"/>${eye}`;
  if (kind === 5)
    shape = `<g class="tail"><path d="M20 12Q65 39 60-4Q49 23 29 3" fill="${base}" stroke="${dark}" stroke-width="2"/></g><g class="wing wing-left"><path d="M-20-5-60-49-56-14-75-6-36 16Z" fill="#b9cbd2" stroke="${dark}" stroke-width="2"/><path d="M-22 1-56-38m33 42-31-17" stroke="#7c9baf" fill="none"/></g><g class="wing wing-right"><path d="M20-5 60-49 56-14 75-6 36 16Z" fill="#b9cbd2" stroke="${dark}" stroke-width="2"/></g>${legs}<path d="M-19-33-22-62-6-39M19-33 22-62 6-39" fill="#d9b578" stroke="${dark}" stroke-width="2"/>${body}<ellipse cx="0" cy="10" rx="18" ry="13" fill="${light}"/>${eye}<path d="m-5-39 5-9 5 9" fill="#ffe7a1"/>`;
  return `<defs><radialGradient id="${id}-body" cx="35%" cy="28%" r="80%"><stop stop-color="${light}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/></radialGradient><linearGradient id="${id}-wing" x2="0" y2="1"><stop stop-color="${light}"/><stop offset="1" stop-color="${base}"/></linearGradient></defs><g class="resident-art kind-${kind}">${shape}</g>`;
}
export function portrait(kind: number, id: string) {
  return `<svg class="resident-portrait" viewBox="-95 -85 190 160" aria-label="Animated fantasy resident">${resident(kind, id)}</svg>`;
}
export function islandAsset(region: number) {
  return (
    [
      "island-green",
      "island-sun",
      "island-ember",
      "island-tide",
      "island-moon",
      "island-crown",
    ][region] || "island-green"
  );
}
export function island(
  x: number,
  y: number,
  r: number,
  region: number,
  variant = 0,
) {
  const width = r * 3.7,
    height = width * 0.8;
  return `<g class="land" transform="translate(${x} ${y})"><ellipse cy="${r * 1.3}" rx="${r * 0.9}" ry="${r * 0.25}" fill="#071d29" opacity=".18"/><image href="${artURL(islandAsset(region))}" x="${-width / 2}" y="${-height * 0.58}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet"/>${variant % 3 === 0 ? `<g transform="translate(${-r * 0.95} ${-r * 0.48}) scale(${r / 48})"><path d="M-4 5 0-22 5 5Z" fill="#eadfb5"/><g class="windmill"><path d="M0-13V-29h4v16ZM0-13H16v4H0ZM0-13V3h-4v-16ZM0-13H-16v-4H0Z" fill="#c5a76c" stroke="#65523d" stroke-width=".6"/></g></g>` : ""}<g class="island-light"><circle cx="${-r * 0.65}" cy="${-r * 0.55}" r="${r * 0.12}" fill="#ffc76b"/><circle cx="${-r * 0.65}" cy="${-r * 0.55}" r="${r * 0.25}" fill="#ffd681" opacity=".15"/></g></g>`;
}
export function bridgeArt(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  count: number,
  color: string,
  rail: string,
  animate = false,
  sky = false,
) {
  const len = Math.hypot(x2 - x1, y2 - y1),
    angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI,
    lines = count === 2 ? [-8, 8] : [0];
  return `<g transform="translate(${x1} ${y1}) rotate(${angle})" class="built-bridge ${animate ? "assembling" : ""} ${sky ? "high-bridge" : ""}">${lines.map((off) => `<g transform="translate(0 ${off})"><path d="M0 7H${len}" stroke="#102126" stroke-width="10" opacity=".3"/>${Array.from({ length: Math.max(1, Math.ceil(len / 9)) }, (_, i) => `<rect class="plank" style="--delay:${Math.min(i * 12, 380)}ms" x="${i * 9}" y="-5" width="${Math.min(8, len - i * 9)}" height="10" rx="1" fill="${color}" stroke="#554b36" stroke-width=".55"/>`).join("")}<path d="M0-6Q${len / 2}-1 ${len}-6M0 6Q${len / 2}11 ${len} 6" stroke="${rail}" stroke-width="1.7" fill="none"/>${Array.from({ length: Math.max(1, Math.floor(len / 32)) }, (_, i) => `<path d="M${i * 32 + 5}-9v18" stroke="${rail}" stroke-width="2"/>`).join("")}</g>`).join("")}</g>`;
}
export function motes() {
  return `<div class="atmosphere" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--x:${(i * 37 + 13) % 100}%;--y:${(i * 23 + 10) % 100}%;--d:${10 + (i % 7)}s;--wait:-${i * 1.9}s"></i>`).join("")}<div class="mist mist-one"></div><div class="mist mist-two"></div></div>`;
}
