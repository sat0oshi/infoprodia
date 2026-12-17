// Opens a HyperFrames project in headless Chrome through the project's own preview server, with the
// HyperFrames runtime loaded, so a script can read the timelines and seek the film exactly as the renderer
// does (sub-compositions mounted, clips shown and hidden by their data-start / data-duration).
// Uses the puppeteer-core and the Chrome that the HyperFrames CLI already installed: nothing to add.
import { createRequire } from "node:module";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { homedir } from "node:os";
import net from "node:net";

const hf = (dir, args) => spawnSync("npx", ["--yes", "hyperframes", ...args], { cwd: dir, encoding: "utf8" });
const lastJson = (r) => {
  const out = `${r.stdout || ""}\n${r.stderr || ""}`;
  for (const line of out.trim().split("\n").reverse()) { try { return JSON.parse(line); } catch {} }
  return null;
};

function puppeteer() {
  const roots = [];
  try { roots.push(join(execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim(), "hyperframes")); } catch {}
  const npx = join(homedir(), ".npm/_npx");
  if (existsSync(npx)) for (const d of readdirSync(npx)) roots.push(join(npx, d, "node_modules/hyperframes"));
  for (const r of roots) {
    if (!existsSync(join(r, "package.json"))) continue;
    try { return createRequire(join(r, "package.json"))("puppeteer-core"); } catch {}
  }
  throw new Error("puppeteer-core not found next to the HyperFrames CLI: run `npx hyperframes doctor` (or `npm i -g hyperframes`)");
}

function chromePath(dir) {
  const r = hf(dir, ["browser", "path"]);
  const p = (r.stdout || "").trim().split("\n").pop();
  if (p && existsSync(p)) return p;
  throw new Error("no Chrome for HyperFrames: run `npx hyperframes browser ensure`");
}

const freePort = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)); }); });

/** Root composition size from index.html (data-width / data-height on the first data-composition-id). */
export function rootSize(dir) {
  const html = readFileSync(join(dir, "index.html"), "utf8");
  const tag = html.match(/<[^>]*data-composition-id=[^>]*>/)?.[0] || "";
  const n = (a) => Number(tag.match(new RegExp(`${a}="(\\d+)"`))?.[1]);
  return { width: n("data-width") || 1920, height: n("data-height") || 1080 };
}

/** open(dir) → { page, seek(t), duration, size, close() }. Reuses a running preview of the project, else starts
 *  one on a free port and stops it on close(). */
export async function open(dir) {
  dir = resolve(dir);
  if (!existsSync(join(dir, "index.html"))) throw new Error(`no index.html in ${dir}`);
  let st = lastJson(hf(dir, ["preview", "--status", "--json"]))?.result;
  let started = false;
  if (st?.state !== "running" || (st.projectDir && existsSync(st.projectDir) && realpathSync(st.projectDir) !== realpathSync(dir))) {
    // a free port can still be refused (another process on another interface): then let the CLI pick the next one
    let r = lastJson(hf(dir, ["preview", "--background", "--no-open", "--port", String(await freePort()), "--json"]));
    if (!r?.result?.serverUrl) r = lastJson(hf(dir, ["preview", "--background", "--no-open", "--json"]));
    st = r?.result;
    if (!st?.serverUrl) throw new Error(`could not start \`hyperframes preview\` in ${dir}: ${r?.error?.message || "no reply"}`);
    started = true;
  }
  const size = rootSize(dir);
  const browser = await puppeteer().launch({ executablePath: chromePath(dir), headless: true });
  const stop = async () => { await browser.close().catch(() => {}); if (started) hf(dir, ["preview", "--stop", "--json"]); };
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewport({ width: size.width, height: size.height });
    await page.goto(`${st.serverUrl}/api/projects/${encodeURIComponent(st.projectName)}/preview`, { waitUntil: "networkidle0", timeout: 60000 });
    await page.waitForFunction(() => window.__player?.renderSeek && Object.keys(window.__timelines || {}).length, { timeout: 30000 });
    const duration = await page.evaluate(() => window.__player.getDuration());
    const seek = (t) => page.evaluate(async (t) => { await window.__player.renderSeek(t); await window.__hfWaitForSeekCompletion?.(); }, t);
    return { page, seek, duration, size, errors, close: stop };
  } catch (e) { await stop(); throw e; }
}
