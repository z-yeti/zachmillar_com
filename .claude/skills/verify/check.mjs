// Opens every built page in headless Chrome and checks it. No packages needed.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";

const PAGES = ["/", "/cv", "/playground", "/contact", "/no-such-page"];
const SIZES = { phone: [390, 844], desktop: [1280, 800] };
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 4390;
const SITE = `http://localhost:${PORT}`;

const out = mkdtempSync(join(tmpdir(), "verify-"));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let failures = 0;
const check = (ok, what) => {
  if (!ok) failures++;
  if (!ok || process.argv.includes("-v")) console.log(ok ? "  ok  " : " FAIL ", what);
};

// Serves dist the way Netlify does: /cv is cv.html, and anything unknown is 404.html
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
const server = createServer(({ url }, response) => {
  const path = join("dist", new URL(url, SITE).pathname);
  const found = path === "dist/" ? "dist/index.html" : [path, `${path}.html`].find((f) => extname(f) && existsSync(f));
  const file = found ?? "dist/404.html";
  response.writeHead(found ? 200 : 404, { "content-type": TYPES[extname(file)] });
  response.end(readFileSync(file));
}).listen(PORT);
if (process.argv.includes("--serve")) {
  console.log(SITE);
  await new Promise(() => {});
}
const chrome = spawn(
  CHROME,
  ["--headless=new", "--remote-debugging-port=9390", `--user-data-dir=${join(out, "chrome")}`, "--no-first-run", "--hide-scrollbars", "about:blank"],
  { stdio: "ignore" },
);
const finish = (code) => {
  server.close();
  chrome.kill();
  process.exit(code);
};
process.on("uncaughtException", (error) => {
  console.log(" FAIL ", error);
  finish(1);
});
setTimeout(() => {
  console.log(" FAIL  timed out");
  finish(1);
}, 110_000).unref();

const until = async (run) => {
  for (let i = 0; i < 100; i++) {
    const value = await run().catch(() => null);
    if (value) return value;
    await sleep(150);
  }
  console.log(" FAIL  Chrome or the preview server did not start");
  finish(1);
};
await until(async () => (await fetch(SITE)).ok);
const tab = await until(async () => {
  const tabs = await (await fetch("http://127.0.0.1:9390/json")).json();
  return tabs.find((t) => t.type === "page");
});

const socket = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((done) => (socket.onopen = done));
const waiting = new Map();
let problems = [];
let id = 0;
socket.onmessage = ({ data }) => {
  const { id, result, method, params } = JSON.parse(data);
  if (id) waiting.get(id)(result);
  if (method === "Runtime.exceptionThrown") problems.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
  if (method === "Runtime.consoleAPICalled" && /error|warning/.test(params.type)) problems.push(params.args.map((a) => a.value).join(" "));
  // The missing page itself is meant to be a 404
  if (method === "Log.entryAdded" && params.entry.level === "error" && !params.entry.url?.endsWith("/no-such-page")) problems.push(`${params.entry.text} ${params.entry.url}`);
};
const cdp = (method, params = {}) =>
  new Promise((done) => {
    waiting.set(++id, done);
    socket.send(JSON.stringify({ id, method, params }));
  });
const run = async (expression) => {
  const { result, exceptionDetails } = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (exceptionDetails) problems.push(exceptionDetails.exception?.description ?? exceptionDetails.text);
  return result?.value;
};
const press = async (key, code, text) => {
  await cdp("Input.dispatchKeyEvent", { type: "keyDown", key, code: key, windowsVirtualKeyCode: code, text });
  await cdp("Input.dispatchKeyEvent", { type: "keyUp", key, code: key, windowsVirtualKeyCode: code });
};
const media = (scheme, motion = "no-preference") =>
  cdp("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-color-scheme", value: scheme },
      { name: "prefers-reduced-motion", value: motion },
    ],
  });
const size = ([width, height]) => cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 });
const open = async (path, wait = 700) => {
  await cdp("Page.navigate", { url: SITE + path });
  await until(() => run(`location.pathname === "${path}" && document.readyState === "complete"`));
  await run("document.fonts.ready.then(() => 1)");
  await sleep(wait);
};
const shot = async (name) => {
  const { data } = await cdp("Page.captureScreenshot");
  writeFileSync(join(out, `${name}.png`), Buffer.from(data, "base64"));
};

for (const domain of ["Page", "Runtime", "Log"]) await cdp(`${domain}.enable`);
await cdp("Page.addScriptToEvaluateOnNewDocument", {
  source: `window.draws = 0; const draw = WebGL2RenderingContext.prototype.drawArrays;
    WebGL2RenderingContext.prototype.drawArrays = function (...a) { window.draws++; return draw.apply(this, a); };
    addEventListener("resize", (e) => window.quiet && e.stopImmediatePropagation());`,
});

console.log("Every page, phone and desktop, light and dark");
const seen = { title: new Set(), description: new Set() };
for (const path of PAGES) {
  const name = path.slice(1).replaceAll("/", "-") || "home";
  for (const [device, dimensions] of Object.entries(SIZES))
    for (const theme of ["light", "dark"]) {
      const where = `${path} ${device} ${theme}`;
      problems = [];
      await size(dimensions);
      await media(theme);
      await open(path);
      const page = await run(`(() => {
        const get = (s) => document.querySelector(s)?.content;
        return { theme: document.documentElement.dataset.theme, live: document.documentElement.classList.contains("live"),
          wide: document.documentElement.scrollWidth - innerWidth, title: document.title, description: get("meta[name=description]"),
          image: get("meta[property='og:image']"), heading: document.querySelectorAll("h1").length,
          analytics: !!document.querySelector("script[src*=googletagmanager]"),
          names: [...document.querySelectorAll("a, button, input:not([type=hidden]), textarea")].filter((e) => !(e.ariaLabel || e.textContent.trim() || e.labels?.length)).length };
      })()`);
      check(page.theme === theme, `${where} follows the system theme`);
      check(page.live, `${where} draws the scene`);
      check(page.wide <= 0, `${where} has no sideways scroll (${page.wide}px)`);
      check(page.heading === 1, `${where} has one h1`);
      check(page.names === 0, `${where} names every control`);
      check(!page.analytics, `${where} does not load analytics`);
      if (device === "phone" && theme === "light") {
        for (const key of ["title", "description"]) {
          check(page[key] && !seen[key].has(page[key]), `${path} has its own ${key}`);
          seen[key].add(page[key]);
        }
        const image = await fetch(SITE + new URL(page.image).pathname);
        check(image.ok, `${path} share image exists`);
      }
      check(!problems.length, `${where} console: ${problems.join(" | ")}`);
      await shot(`${name}-${device}-${theme}`);
    }
}
check((await fetch(`${SITE}/no-such-page`)).status === 404, "an unknown address answers 404");

console.log("Reduced motion");
await size(SIZES.desktop);
for (const path of PAGES) {
  await media("dark", "reduce");
  await open(path, 500);
  const idle = await run("new Promise((done) => { const n = draws; setTimeout(() => done(draws - n), 700); })");
  check(idle === 0, `${path} is still (${idle} draws)`);
}

console.log("Notes about settings that hold the site back");
const note = () => run(`(() => { const e = document.querySelector("#tip"); return e.hidden ? "" : e.querySelector("span").textContent; })()`);
await open("/");
check((await note()).includes("reduced motion is on"), "reduced motion gets a note");
await run(`document.querySelector("#tip button").click()`);
await open("/");
check((await note()) === "", "OK hides the note for good");
await run(`for (const key of "fore") document.body.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }))`);
check((await note()).includes("You found mini golf"), "finding golf with reduced motion says why it is off");
await run("localStorage.clear()");
await media("dark");
const { identifier } = await cdp("Page.addScriptToEvaluateOnNewDocument", { source: "HTMLCanvasElement.prototype.getContext = () => null;" });
await open("/");
check((await note()).includes("WebGL"), "missing WebGL gets a note");
await shot("home-no-webgl");
await cdp("Page.removeScriptToEvaluateOnNewDocument", { identifier });
await open("/");
check((await note()) === "", "nobody else gets a note");
check((await run("new Promise((done) => { const n = draws; setTimeout(() => done(draws - n), 500); })")) > 10, "/ moves otherwise");

console.log("Keyboard only");
for (const path of PAGES) {
  await open(path);
  const total = await run(`[...document.querySelectorAll("a, button, input:not([type=hidden]), textarea")].filter((e) => e.tabIndex >= 0 && e.checkVisibility()).length`);
  const stops = [];
  for (let i = 0; i < total; i++) {
    await press("Tab", 9);
    stops.push(
      await run(`(() => { const e = document.activeElement, s = getComputedStyle(e), r = e.getBoundingClientRect();
        return { name: e.ariaLabel || e.textContent.trim() || e.id, ring: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2,
          seen: r.bottom > 0 && r.top < innerHeight }; })()`),
    );
  }
  check(new Set(stops.map((s) => s.name)).size > 3 && stops.every((s) => s.ring && s.seen), `${path} shows focus on all ${total}: ${stops.filter((s) => !s.ring || !s.seen).map((s) => s.name)}`);
}
await open("/");
await run(`document.querySelector(".disc.cv").focus()`);
await press("Enter", 13, "\r");
await until(() => run(`location.pathname === "/cv"`));
await run(`document.querySelector("[data-theme-button]").click()`);
await open("/playground");
check((await run("document.documentElement.dataset.theme")) === "light", "the theme button is remembered on the next page");
await run("localStorage.clear()");

console.log("Contact form, without sending it");
problems = [];
await open("/contact");
await run(`(() => { window.sent = []; window.fetch = async (url, { body }) => { sent.push(url + " " + body); return new Response("", { status: sent.length === 1 ? 500 : 200 }); };
  for (const [k, v] of Object.entries({ name: "Test", email: "test@example.com", message: "a & b" })) document.getElementById(k).value = v; })()`);
const send = async () => {
  await run(`document.querySelector("form button").click()`);
  await sleep(200);
  return run(`document.querySelector("[role=status]").textContent + " / " + document.getElementById("message").value`);
};
check((await send()) === "Message not sent. Please try again. / a & b", "a failed message says so and keeps the text");
check((await send()) === "Thanks! I'll be in touch soon. / ", "a sent message says so and clears the form");
const sent = await run("sent[1]");
check(sent === "/ form-name=contact&bot-field=&name=Test&email=test%40example.com&message=a+%26+b", `the form sends every field: ${sent}`);

console.log("Turning a phone");
const balls = () => run(`JSON.stringify([...document.querySelectorAll(".disc")].map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width].map(Math.round); }))`);
await size(SIZES.phone);
await open("/");
const upright = await balls();
// Some iPhone browsers send no resize event once the page has its new size, and the size can come in two steps
await run("window.quiet = true");
const sharp = `(() => { const c = document.querySelector("#scene"); return Math.abs(c.width / c.clientWidth - c.height / c.clientHeight) < 0.02; })()`;
await size([750, 392]);
await sleep(60);
await size([750, 292]);
await sleep(400);
await shot("home-turned");
check(await run(sharp), "the picture is not stretched when turned");
const floor = await run(`document.querySelector("header").getBoundingClientRect().top`);
const turned = JSON.parse(await balls());
check(turned.every(([x, y, d]) => x >= 0 && y >= 0 && x + d <= 750 && y + d <= floor), `the balls fit above the nav when turned: ${turned.join(" | ")}`);
await size(SIZES.phone);
await sleep(400);
check((await balls()) === upright, "turning back restores the layout");
check(await run(sharp), "the picture is not stretched after turning back");
await size(SIZES.desktop);

console.log("Mini golf");
await open("/");
check(!(await run(`performance.getEntriesByType("resource").some((r) => r.name.includes("golf"))`)), "golf is not loaded up front");
await run(`for (const key of "fore") document.body.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }))`);
await until(() => run(`document.querySelector("#golf-intro")?.open`));
await sleep(600);
await shot("golf-intro");
check((await run("document.activeElement.textContent")) === "Play", "golf explains itself, with Play ready");
await press("Escape", 27);
await sleep(300);
check(await run(`document.querySelector("#golf").hidden && !document.querySelector("#golf-intro").open`), "closing the intro does not start a round");
// Three slow clicks from an unsteady hand
for (let i = 0; i < 3; i++) {
  await cdp("Input.dispatchMouseEvent", { type: "mousePressed", x: 460, y: 340, button: "left", buttons: 1, clickCount: 1 });
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 468, y: 340, button: "left", buttons: 1 });
  await cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x: 468, y: 340, button: "left", clickCount: 1 });
  await sleep(900);
}
check(await run(`document.querySelector("#golf-intro").open`), "three slow clicks on the name find golf");
await press("Enter", 13, "\r");
await sleep(4200);
await shot("golf");
check((await run(`document.querySelector("#golf p")?.textContent`)) === "Drag back anywhere, then let go.", "golf starts");
const labels = `[...document.querySelectorAll(".disc.go")].map((a) => getComputedStyle(a).visibility).join()`;
check((await run(labels)) === "hidden,hidden,hidden,hidden", "labels are hidden during golf");
await press("Escape", 27);
await sleep(1000);
check((await run(labels)) === "visible,visible,visible,visible", "labels come back after golf");
check(await run(`document.querySelector("#golf").hidden`), "Escape quits golf");

console.log("Printed CV");
await open("/cv");
const { data } = await cdp("Page.printToPDF", { preferCSSPageSize: true });
const pdf = Buffer.from(data, "base64");
writeFileSync(join(out, "cv.pdf"), pdf);
check(pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g).length === 2, "the CV prints on two pages");

console.log("Without JavaScript");
await cdp("Emulation.setScriptExecutionDisabled", { value: true });
for (const path of ["/", "/cv", "/contact"]) {
  await cdp("Page.navigate", { url: SITE + path });
  await sleep(700);
  await shot(`no-js-${path.slice(1) || "home"}`);
}
check(readFileSync("dist/cv.html", "utf8").includes("LeafTrade (Acquired by Leaf Link)"), "the CV is in the HTML");

console.log(failures ? `\n${failures} failed` : "\nAll passed", `\nScreenshots: ${out}`);
finish(failures ? 1 : 0);
