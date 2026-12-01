let context: AudioContext | null = null;
let musicTimer: ReturnType<typeof setInterval> | null = null;
let enabled = true;
let phase = 0;
const notes = [174.61, 220, 261.63, 329.63, 349.23, 440, 523.25, 659.25];
function ctx() {
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
}
function tone(
  freq: number,
  length: number,
  volume = 0.045,
  delay = 0,
  type: OscillatorType = "sine",
) {
  if (!enabled || document.hidden) return;
  try {
    const c = ctx(),
      o = c.createOscillator(),
      g = c.createGain(),
      t = c.currentTime + delay;
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, t + length);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + length + 0.04);
  } catch {
    /* Audio unavailable: play silently. */
  }
}
export function sound(
  kind: "bridge" | "remove" | "select" | "win" | "buy" | "error",
) {
  if (kind === "bridge") {
    tone(330, 0.15, 0.025, 0, "triangle");
    tone(660, 0.25, 0.025, 0.05);
  } else if (kind === "select") tone(440, 0.12, 0.018);
  else if (kind === "remove") tone(220, 0.16, 0.025, 0, "triangle");
  else if (kind === "error") tone(146, 0.25, 0.025, 0, "triangle");
  else if (kind === "buy") {
    tone(523, 0.4);
    tone(783, 0.6, 0.04, 0.12);
  } else
    [261.63, 329.63, 392, 523.25, 659.25].forEach((n, i) =>
      tone(n, 1, 0.04, i * 0.14),
    );
}
export function setAudio(soundOn: boolean, music: boolean) {
  enabled = soundOn;
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
  if (music && soundOn) {
    const play = () => {
      tone(notes[phase++ % notes.length], 3, 0.012);
      if (phase % 4 === 0) tone(130.81, 5, 0.009);
    };
    play();
    musicTimer = setInterval(play, 1800);
  }
}
