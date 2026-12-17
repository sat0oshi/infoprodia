#!/usr/bin/env node
// Writes a film's sound from its kCue() marks: every effect peaks just after its picture.
//
//   node scripts/sound.mjs <project> [--music bed.mp3 [--music-at 8] [--music-land 3.7|none] [--music-gain 1]] [--sfx-dir mine/] [--dry]
//
// 1. Opens the project through its HyperFrames preview (runtime loaded) and reads window.__kCues in film time.
// 2. Takes each kind's file from --sfx-dir (click.wav, click-2.wav…) else from the library bundled with the
//    HyperFrames CLI (Pixabay Content License: commercial use, no attribution), copied into assets/sfx/ on every
//    run (do not edit the copies there: put an edited take in --sfx-dir, named by its kind).
// 3. Measures each file (peak time, hit level) and writes one <audio> per cue between the
//    <!-- ui-motion:sound --> markers of index.html: start so the peak lands LAG after the cue, a level per
//    kind, takes and pitch rotated so a repeated sound is never the same twice in a row (a pitched take is a
//    file of its own, made with ffmpeg and measured like the others).
// 4. --music: a bed under everything, levelled under the effects, faded in and out. It enters at a point of the
//    track chosen so a downbeat lands on the payoff (the last notify cue, or --music-land <s>; none to skip),
//    not before --music-at seconds into the track (skip a quiet intro with it).
// 5. Writes sound/cues.json, which scripts/sound_report.py reads after the render.
import { open } from "./lib/page.mjs";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { basename, extname, join, resolve } from "node:path";

const MIN_GAP = 0.08;       // two cues of one kind closer than this: keep the first
const BED_DB = -33;         // bed level (RMS dBFS before mastering): a dense track's hits run ~8 dB over its RMS,
                            // so this keeps them under a click (-17) and the keys of a typing burst (-20)
// kind → library takes, hit level (dBFS RMS over 50 ms around the peak; typing: the median peak of its keys in
// 5 ms windows, about 10 dB under a click's), longest clip in seconds (tap and tick: the press only), and
// what lands on the cue: the attack ("onset", for anything struck) or the loudest point ("peak", for a swell)
const KINDS = {
  click:  { takes: ["click", "click-soft"], db: -17, max: 0.4, on: "onset" },
  tap:    { takes: ["click-soft"], db: -21, max: 0.12, on: "onset" },
  key:    { takes: ["key-press"], db: -25, max: 0.4, on: "onset" },
  type:   { takes: ["typing"], db: -20, max: 1.45, on: "onset" },
  pop:    { takes: ["pop"], db: -19, max: 0.7, on: "onset" },
  tick:   { takes: ["click-soft"], db: -26, max: 0.12, on: "onset" },
  notify: { takes: ["notification"], db: -20, max: 1.6, on: "onset" },
  whoosh: { takes: ["whoosh-short", "whoosh"], db: -20, max: 0.6, on: "peak" },
  impact: { takes: ["impact-bass-1", "impact-bass-2"], db: -15, max: 2.2, on: "onset" },
  riser:  { takes: ["riser"], db: -19, max: 10.1, on: "peak" },
};
const PITCHES = [1, 1.04, 0.96]; // played faster or slower, so higher or lower (a tape speed, not atempo)

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const dir = resolve(args.find((a, i) => !a.startsWith("--") && !(i && args[i - 1].startsWith("--") && args[i - 1] !== "--dry")) || "");
if (!existsSync(join(dir, "index.html"))) { console.error("usage: node scripts/sound.mjs <project> [--music f] [--music-at s] [--music-land s|none] [--music-gain g] [--sfx-dir d] [--fps n] [--dry]"); process.exit(2); }
const dry = args.includes("--dry");
// sound after light: one frame at the render's rate: --fps, else the root's data-fps, else 30 (early reads wrong sooner than late)
const rootTag = (readFileSync(join(dir, "index.html"), "utf8").replace(/<!--[\s\S]*?-->/g, "").match(/<[a-z][^>]*\sdata-composition-id\s*=[^>]*>/i) || [""])[0];
const fpsText = opt("--fps", (rootTag.match(/\sdata-fps\s*=\s*["']?([\d.]+(?:\/[\d.]+)?)/) || [])[1] || "30");
const FPS = fpsText.split("/").map(Number).reduce((a, b) => a / b) || 30;
const LAG = +(1 / FPS).toFixed(3);

function library() {
  const root = join(execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim(), "hyperframes");
  const cands = [join(root, "dist/skills/media-use/audio/assets/sfx")];
  const npx = join(process.env.HOME, ".npm/_npx");
  if (existsSync(npx)) for (const d of readdirSync(npx)) cands.push(join(npx, d, "node_modules/hyperframes/dist/skills/media-use/audio/assets/sfx"));
  return cands.find((c) => existsSync(join(c, "manifest.json")));
}

function pcm(file) {
  const buf = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", "48000", "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  return new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
}

// peak = loudest 5 ms window; onset = first 5 ms window within 20 dB of it (the attack we hear; files often open
// on silence or on a softer first note); level = RMS dBFS over 50 ms around the peak; keys = median of the key
// peaks from the onset on (sound_report.py measures a typing burst in the mix the same way)
function measure(file) {
  const x = pcm(file), sr = 48000, w = 240, e = [];
  for (let i = 0; i + w <= x.length; i += w) { let s = 0; for (let j = i; j < i + w; j++) s += x[j] * x[j]; e.push(s); }
  const top = e.indexOf(Math.max(...e)), first = e.findIndex((v) => v >= e[top] / 100);
  const at = top * w, a = Math.max(0, at - 1200), b = Math.min(x.length, at + 1200); let s = 0;
  for (let j = a; j < b; j++) s += x[j] * x[j];
  let all = 0; for (let j = 0; j < x.length; j++) all += x[j] * x[j];
  const d = e.map((v) => 10 * Math.log10(v / w + 1e-12));
  const k = keys(d, first);
  return { peak: (at + w / 2) / sr, onset: (first * w) / sr, dur: x.length / sr, keys: k.level, keyRate: k.rate,
    db: 10 * Math.log10(s / Math.max(1, b - a) + 1e-12), rms: 10 * Math.log10(all / Math.max(1, x.length) + 1e-12) };
}

// Key peaks of a burst in 5 ms dB windows: local maxima at least 6 dB over the lowest of the 30 ms before them and
// within 25 dB of the loudest; their median (the level a typing burst is heard at). Same rule in sound_report.py.
// Also how many keys a second the file holds: the report keeps that many of the loudest peaks in the mix.
function keys(d, from = 0, to = d.length) {
  const top = Math.max(...d.slice(from, to)), p = [];
  for (let i = from + 1; i < to - 1; i++)
    if (d[i] >= d[i - 1] && d[i] >= d[i + 1] && d[i] > top - 25 && d[i] - Math.min(...d.slice(Math.max(from, i - 6), i)) >= 6) p.push(d[i]);
  p.sort((a, b) => a - b);
  return { level: p.length ? p[Math.floor(p.length / 2)] : top, rate: p.length / Math.max(0.05, (to - from) * 0.005) };
}

function source(kind, sfxDir, lib) {
  if (sfxDir) {
    const own = readdirSync(sfxDir).filter((f) => /\.(wav|mp3|m4a|ogg|flac)$/i.test(f) && basename(f, extname(f)).replace(/-\d+$/, "") === kind).sort();
    if (own.length) return { files: own.map((f) => join(sfxDir, f)), origin: "own" };
  }
  if (!lib) throw new Error("no sound library: pass --sfx-dir, or install the HyperFrames CLI (`npm i -g hyperframes`)");
  // two library names can hold the same bytes (click / click-soft): keep one, so a rotation really alternates
  const seen = new Set(), files = KINDS[kind].takes.map((k) => join(lib, `${k}.mp3`)).filter((f) => {
    const h = createHash("md5").update(readFileSync(f)).digest("hex"); return !seen.has(h) && seen.add(h);
  });
  return { files, origin: "hyperframes bundled sfx (Pixabay Content License)" };
}

const fmt = (v) => String(Math.round(v * 1000) / 1000);

async function readCues() {
  const film = await open(dir);
  try {
    const all = [];
    for (let st = 0; st < film.duration; st += 1) { await film.seek(st); all.push(...(await film.page.evaluate(() => {
      const rootEl = document.querySelector("[data-composition-id]");
      const root = window.__timelines[rootEl.getAttribute("data-composition-id")];
      const ids = new Map(Object.entries(window.__timelines).map(([k, v]) => [v, k]));
      const hostStart = (tl) => { // fallback: a registered sub-timeline not nested in the root one
        const id = ids.get(tl); if (!id) return null;
        let off = 0;
        for (let e = document.querySelector(`[data-composition-id="${id}"]`); e && e !== rootEl; e = e.parentElement) off += parseFloat(e.getAttribute("data-start") || 0);
        return off;
      };
      const film = (tl, t) => {
        let x = t, cur = tl;
        while (cur && cur !== root) {
          if (!cur.parent || cur.parent === gsap.globalTimeline) { const h = hostStart(cur); return h == null ? null : h + x; }
          x = cur.startTime() + x / (cur.timeScale() || 1); cur = cur.parent;
        }
        return x;
      };
      return (window.__kCues || []).map((c) => ({ kind: c.kind, t: film(c.tl, c.t), dur: c.dur, gain: c.gain })).filter((c) => c.t != null);
    }))); }
    const out = all;
    return { cues: out, duration: film.duration, errors: film.errors };
  } finally { await film.close(); }
}

const { cues: raw, duration, errors } = await readCues();
if (errors.length) console.log(`page errors: ${errors.slice(0, 3).join(" | ")}`);
const bad = raw.filter((c) => !KINDS[c.kind] || c.t == null);
for (const c of bad) console.log(`skipped cue ${c.kind}@${c.t}: ${KINDS[c.kind] ? "not on the film's timeline" : "unknown kind"}`);
const seen = new Set();
const cues = raw.filter((c) => KINDS[c.kind] && c.t != null && c.t >= 0 && c.t < duration)
  .filter((c) => { const k = `${c.kind}@${c.t.toFixed(3)}`; if (seen.has(k)) return false; seen.add(k); return true; })
  .sort((a, b) => a.t - b.t);
const kept = [], last = {};
for (const c of cues) {
  if (last[c.kind] != null && c.t - last[c.kind] < MIN_GAP) { console.log(`merged ${c.kind}@${fmt(c.t)} into the one ${fmt(c.t - last[c.kind])} s before`); continue; }
  if (c.kind === "type" && c.dur < 0.15) c.kind = "key";
  kept.push(c); last[c.kind] = c.t;
}
if (!kept.length && !opt("--music")) { console.log("no kCue() marks in this film: add kCue(tl, kind, t) where each sound's cause is on screen"); process.exit(1); }

// a path given relative to the project (its own assets/) works from anywhere
const local = (f) => { const p = resolve(f); if (existsSync(p) || !existsSync(join(dir, f))) return p; return join(dir, f); };
const lib = library(), sfxDir = opt("--sfx-dir") && local(opt("--sfx-dir"));
mkdirSync(join(dir, "assets/sfx"), { recursive: true });
const files = {}, used = {};
// The renderer plays data-playback-rate stretched with the pitch kept: a take at another pitch is a file of its
// own, resampled like a tape played faster (1.04: 4 % shorter, 0.7 semitone higher), then measured as it plays.
const scratch = dry ? mkdtempSync(join(tmpdir(), "ui-motion-sfx-")) : null;
const fileFor = (path, pitch = 1) => {
  const key = `${path}@${pitch}`;
  if (files[key]) return files[key];
  const name = pitch === 1 ? basename(path) : `${basename(path, extname(path))}-p${Math.round(pitch * 100)}.wav`;
  const dst = join(dry ? scratch : join(dir, "assets/sfx"), name);
  if (pitch === 1) { if (!dry) copyFileSync(path, dst); } // always: what plays is what was measured (edited takes belong in --sfx-dir)
  else execFileSync("ffmpeg", ["-v", "error", "-y", "-i", path, "-af", `aresample=48000,asetrate=${Math.round(48000 * pitch)},aresample=48000`, dst]);
  return (files[key] = { src: `assets/sfx/${name}`, ...measure(pitch === 1 && dry ? path : dst) });
};

const clips = [], plan = [];
// Studio lanes: each clip on the lowest track from 41 up that it does not overlap (music on 40), so `check` sees
// no two clips of one track playing at once
const lanes = [];
const lane = (a, b) => {
  let i = lanes.findIndex((l) => l.every(([s, e]) => b <= s + 1e-3 || a >= e - 1e-3));
  if (i < 0) i = lanes.push([]) - 1;
  lanes[i].push([a, b]); return 41 + i;
};
const turn = {};
kept.forEach((c, i) => {
  const k = KINDS[c.kind], { files: takes, origin } = source(c.kind, sfxDir, lib);
  const n = (turn[c.kind] = (turn[c.kind] ?? -1) + 1);
  const pitch = c.kind === "type" ? 1 : takes.length > 1 ? PITCHES[Math.floor(n / takes.length) % PITCHES.length] : PITCHES[n % PITCHES.length];
  const f = fileFor(takes[n % takes.length], pitch);
  const want = Math.pow(10, (k.db - (c.kind === "type" ? f.keys : f.db)) / 20) * (c.gain ?? 1), vol = Math.min(3.98, want);
  if (want > 3.98) console.log(`${c.kind}@${fmt(c.t)}: needs volume ${fmt(want)}, capped at 3.98 (+12 dB): its file is too quiet for the kind, use another take`);
  const pieces = [];
  if (c.kind === "type") { // a burst as long as the typing, from the file's first key; chained if longer than the file
    const from = Math.max(0, f.onset - 0.005), span = f.dur - from - 0.05;
    let at = c.t + LAG, left = c.dur + 0.06, m = 0;
    while (left > 0.05) { const d = Math.min(left, k.max, span); pieces.push({ start: at, mediaStart: from + ((m * 0.37) % Math.max(0.01, span - d)), dur: d, fadeOut: Math.min(0.06, d / 3) }); at += d; left -= d; m++; }
  } else {
    let start = c.t + LAG - (k.on === "peak" ? f.peak : f.onset), mediaStart = 0;
    if (start < 0) { mediaStart = -start; start = 0; }
    const dur = Math.min(k.max, f.dur - mediaStart, duration - start);
    pieces.push({ start, mediaStart, dur, fadeOut: dur < f.dur - 0.02 ? Math.min(0.12, dur / 3) : 0 });
  }
  pieces.forEach((p, j) => {
    const id = `sfx-${i + 1}${pieces.length > 1 ? String.fromCharCode(97 + j) : ""}`;
    clips.push(`<audio id="${id}" class="clip" src="${f.src}" data-start="${fmt(p.start)}" data-duration="${fmt(p.dur)}"` +
      (p.mediaStart ? ` data-media-start="${fmt(p.mediaStart)}"` : "") +
      ` data-volume="${fmt(vol)}"` + (p.fadeOut ? ` data-fade-out="${fmt(p.fadeOut)}"` : "") + ` data-track-index="${lane(p.start, p.start + p.dur)}"></audio>`);
  });
  plan.push({ id: `sfx-${i + 1}`, kind: c.kind, t: +fmt(c.t), dur: +fmt(c.dur || 0), file: f.src, origin, pitch, volume: +fmt(vol),
    lands: +fmt(c.t + LAG), on: k.on, start: +fmt(pieces[0].start), mediaStart: +fmt(pieces[0].mediaStart), end: +fmt(pieces.at(-1).start + pieces.at(-1).dur),
    ...(c.kind === "type" ? { keyRate: +f.keyRate.toFixed(1) } : {}) });
  used[f.src] = origin;
});

// The track's beats (from `hyperframes beats` on a scratch project holding only the track), cached in sound/.
function beats(src) {
  const cache = join(dir, "sound", `beats-${basename(src)}.json`);
  if (existsSync(cache)) return JSON.parse(readFileSync(cache, "utf8"));
  const tmp = mkdtempSync(join(tmpdir(), "ui-motion-beats-"));
  try {
    copyFileSync(src, join(tmp, "track" + extname(src)));
    writeFileSync(join(tmp, "index.html"), `<!doctype html><html><body><div id="root" data-composition-id="main" data-width="1920" data-height="1080" data-duration="1">` +
      `<audio id="music" data-timeline-role="music" class="clip" src="track${extname(src)}" data-start="0" data-duration="1"></audio></div></body></html>`);
    execFileSync("npx", ["--yes", "hyperframes", "beats", tmp, "--json"], { stdio: "pipe" });
    const out = join(tmp, "beats", `track${extname(src)}.json`);
    const b = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")).beats || [] : [];
    if (!dry) { mkdirSync(join(dir, "sound"), { recursive: true }); writeFileSync(cache, JSON.stringify(b) + "\n"); }
    return b;
  } catch { return []; } finally { rmSync(tmp, { recursive: true, force: true }); }
}

let music = null;
if (opt("--music")) {
  const src = local(opt("--music")), g = Number(opt("--music-gain", 1));
  if (!existsSync(src)) { console.error(`no music file ${src} (from here or from the project)`); process.exit(2); }
  let at = Number(opt("--music-at", 0)), landed = null;
  const m = measure(src);
  // Land a downbeat on the payoff: the last notify cue unless --music-land <s> or none.
  const landOpt = opt("--music-land", "auto"), notify = plan.filter((p) => p.kind === "notify").at(-1);
  const land = landOpt === "none" ? null : landOpt === "auto" ? (notify ? notify.lands : null) : Number(landOpt);
  if (land != null) {
    const b = beats(src);
    if (b.length >= 8) {
      const phase = [0, 1, 2, 3].map((k) => { const v = b.filter((_, i) => i % 4 === k).map((x) => x.strength); return v.reduce((x, y) => x + y, 0) / v.length; });
      const p = phase.indexOf(Math.max(...phase));
      const down = b.filter((_, i) => i % 4 === p).map((x) => x.time);
      const hit = down.find((d) => d - land >= at - 1e-6 && d - land + duration <= m.dur);
      if (hit != null) {
        if (Math.abs(hit - land - at) > 0.02) console.log(`music enters at ${fmt(hit - land)} s, not ${fmt(at)}: the first downbeat on the payoff after --music-at (which is the earliest entry; --music-land none enters exactly there)`);
        at = hit - land; landed = { beat: +fmt(hit), film: +fmt(land) };
      }
      else console.log(`no downbeat of the track lands on ${fmt(land)} s with the bed entering after ${fmt(at)} s; kept --music-at`);
    } else console.log("could not read the track's beats (`npx hyperframes beats`); kept --music-at");
  }
  mkdirSync(join(dir, "assets/music"), { recursive: true });
  const name = basename(src), dst = join(dir, "assets/music", name);
  if (!dry && !existsSync(dst)) copyFileSync(src, dst);
  const vol = Math.min(3.98, Math.pow(10, (BED_DB - m.rms) / 20) * g);
  const dur = Math.min(duration, m.dur - at);
  clips.unshift(`<audio id="music" data-timeline-role="music" class="clip" src="assets/music/${name}" data-start="0" data-duration="${fmt(dur)}"` +
    (at ? ` data-media-start="${fmt(at)}"` : "") + ` data-volume="${fmt(vol)}" data-fade-in="0.25" data-fade-out="${fmt(Math.min(1.2, dur / 4))}" data-track-index="40"></audio>`);
  music = { file: `assets/music/${name}`, at: +fmt(at), volume: +fmt(vol), duration: +fmt(dur), downbeatOnPayoff: landed };
}

const page = join(dir, "index.html");
let html = readFileSync(page, "utf8");
const START = "<!-- ui-motion:sound", END = "<!-- /ui-motion:sound -->";
html = html.replace(new RegExp(`\\n?[ \\t]*${START}[\\s\\S]*?${END}`), "");
const tag = html.match(/<[^>]*data-composition-id=[^>]*>/);
if (!tag) { console.error("no data-composition-id element in index.html"); process.exit(1); }
const pos = tag.index + tag[0].length;
const indent = (html.slice(pos).match(/\n([ \t]*)\S/) || [0, "  "])[1];
const block = `\n${indent}${START} (written by scripts/sound.mjs from the kCue marks: change the cues, then run it again) -->\n` +
  clips.map((c) => indent + c).join("\n") + `\n${indent}${END}`;
html = html.slice(0, pos) + block + html.slice(pos);

const counts = plan.reduce((a, p) => ((a[p.kind] = (a[p.kind] || 0) + 1), a), {});
const dense = plan.filter((p) => p.kind !== "type" && plan.filter((q) => q.kind !== "type" && Math.abs(q.t - p.t) < 0.5).length > 3);
const report = { duration: +fmt(duration), lag: LAG, cues: plan, music, licences: [...new Set(Object.values(used))] };
if (scratch) rmSync(scratch, { recursive: true, force: true });
if (!dry) {
  writeFileSync(page, html);
  mkdirSync(join(dir, "sound"), { recursive: true });
  writeFileSync(join(dir, "sound/cues.json"), JSON.stringify(report, null, 1) + "\n");
}
console.log(`${dry ? "(dry) " : ""}${plan.length} effects (${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", ")})` +
  (music ? `, music bed from ${music.at} s into the track at volume ${music.volume}${music.downbeatOnPayoff ? `, a downbeat on the payoff at ${music.downbeatOnPayoff.film} s` : ""}` : ", no music") + ` → index.html, sound/cues.json`);
if (dense.length) console.log(`busy: more than 3 effects within 1 s around ${[...new Set(dense.map((p) => fmt(p.t)))].slice(0, 5).join(", ")} s; drop the least important`);
// a long hit hides a short effect after it: sound_report.py then reads that effect as early, under or not heard
for (const p of plan) {
  const hit = plan.find((q) => (q.kind === "impact" || q.kind === "riser") && p.t > q.t && p.t - q.t < 1.2 && !["type", "impact", "riser"].includes(p.kind));
  const press = p.kind === "pop" && plan.find((q) => (q.kind === "click" || q.kind === "tap") && p.t > q.t && p.t - q.t < 0.25);
  if (hit) console.log(`masked: ${p.kind}@${fmt(p.t)} is ${fmt(p.t - hit.t)} s after ${hit.kind}@${fmt(hit.t)} (its tail lasts ~1.2 s): move it, or drop it`);
  else if (press) console.log(`masked: pop@${fmt(p.t)} is ${fmt(p.t - press.t)} s after ${press.kind}@${fmt(press.t)} (under 0.25 s it reads as part of the press): put it on the payoff, 0.25 s later or more`);
}
