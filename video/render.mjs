// Draws the film frame by frame in Chrome. Usage: node video/render.mjs OUT LANG [second second ...]
// With seconds it only saves those stills. Needs `pnpm build` (for the app's styles and fonts) and voice.py first.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FPS = 30;
const [folder, lang, ...stills] = process.argv.slice(2);
const out = path.resolve(folder);
const here = path.dirname(fileURLToPath(import.meta.url));
const built = path.join(here, "../.next/static");
const require = createRequire(import.meta.url);
const read = (file) => readFileSync(file, "utf8");

// drizzle-kit already brings esbuild along.
const esbuild = createRequire(require.resolve("drizzle-kit"))("esbuild");
const bundle = path.join(out, `art-${lang}.cjs`);
await esbuild.build({
  entryPoints: [path.join(here, "art.tsx")],
  outfile: bundle,
  bundle: true,
  platform: "node",
  jsx: "automatic",
  logLevel: "error",
});
const { art } = require(bundle);
const time = JSON.parse(read(path.join(out, "timeline.json")))[lang];
const styles = readdirSync(path.join(built, "chunks")).filter((f) => f.endsWith(".css"));
const fonts = ["700 20px Nunito", "600 20px Nunito", "600 20px 'Baloo Da 2'", "700 20px 'Baloo Da 2'", "800 20px 'Baloo Da 2'"];
const page = `<!doctype html><html lang="${lang}"><meta charset="utf-8">
${styles.map((f) => `<link rel="stylesheet" href="/chunks/${f}">`).join("")}<style>${read(path.join(here, "scene.css"))}</style>
<body><script>
const ART = ${JSON.stringify(art)}, LANG = "${lang}", TIME = ${JSON.stringify(time)};
window.ready = (async () => {
  await Promise.all(${JSON.stringify(fonts)}.flatMap((f) => [document.fonts.load(f, "a"), document.fonts.load(f, "ক১৳")]));
  ${read(path.join(here, "scene.js"))}
  return sfx;
})();
</script></body></html>`;

const types = { ".css": "text/css", ".woff2": "font/woff2" };
const server = createServer((req, res) => {
  if (req.url === "/") return res.setHeader("content-type", "text/html").end(page);
  const file = path.join(built, path.normalize(req.url));
  if (!file.startsWith(built) || !existsSync(file)) return res.writeHead(404).end();
  res.setHeader("content-type", types[path.extname(file)] ?? "application/octet-stream").end(readFileSync(file));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));

const chrome = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find(existsSync);
const frames = path.join(out, `frames-${lang}`);
mkdirSync(frames, { recursive: true });

/** Opens one Chrome, saves its share of the frames and returns the list of sound effects. */
async function draw(jobs) {
  const profile = mkdtempSync(path.join(out, "chrome-"));
  const flags = ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars"];
  const child = spawn(chrome, [...flags, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const address = await new Promise((done) => {
    let text = "";
    child.stderr.on("data", (part) => {
      text += part;
      const found = text.match(/ws:\/\/\S+/);
      if (found) done(found[0]);
    });
  });
  const socket = new WebSocket(address);
  await new Promise((done) => (socket.onopen = done));
  let id = 0;
  const waiting = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    const [done, fail] = waiting.get(message.id) ?? [];
    waiting.delete(message.id);
    if (message.error) fail?.(Error(message.error.message));
    else done?.(message.result);
  };
  const call = (method, params = {}, sessionId) =>
    new Promise((done, fail) => {
      waiting.set(++id, [done, fail]);
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  const { targetId } = await call("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await call("Target.attachToTarget", { targetId, flatten: true });
  const run = async (expression) => {
    const { result, exceptionDetails: problem } = await call(
      "Runtime.evaluate",
      { expression, awaitPromise: true, returnByValue: true },
      sessionId,
    );
    if (problem) throw Error(problem.exception?.description ?? problem.text);
    return result.value;
  };
  // 1280 x 720 drawn at 1.5 times makes 1920 x 1080.
  const size = { width: 1280, height: 720, deviceScaleFactor: 1.5, mobile: false };
  await call("Emulation.setDeviceMetricsOverride", size, sessionId);
  await call("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` }, sessionId);
  const sounds = await run(
    "new Promise((done) => { const timer = setInterval(() => { if (window.ready) { clearInterval(timer); done(window.ready); } }, 50); })",
  );
  for (const [name, t] of jobs) {
    await run(`seek(${t}); new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))`);
    const { data } = await call("Page.captureScreenshot", { format: "jpeg", quality: 94 }, sessionId);
    writeFileSync(path.join(frames, name), Buffer.from(data, "base64"));
  }
  await call("Browser.close").catch(() => {});
  return sounds;
}

const jobs = stills.length
  ? stills.map((t) => [`still-${t}.jpg`, Number(t)])
  : Array.from({ length: Math.floor(time.length * FPS) }, (_, i) => [`${String(i).padStart(5, "0")}.jpg`, i / FPS]);
const parts = stills.length ? 1 : 4;
const share = (p) => jobs.slice(Math.floor((p * jobs.length) / parts), Math.floor(((p + 1) * jobs.length) / parts));
const [sounds] = await Promise.all(Array.from({ length: parts }, (_, p) => draw(share(p))));
writeFileSync(path.join(out, `sfx-${lang}.json`), JSON.stringify(sounds));
console.log(lang, jobs.length, "frames");
process.exit(0);
