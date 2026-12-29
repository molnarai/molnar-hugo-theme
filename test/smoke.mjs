// Browser test of the example site: node test/smoke.mjs   (Node 22+, Chrome; writes test/screenshots/)
import { execFile, execFileSync, spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const work = mkdtempSync(join(tmpdir(), "theme-test-")), site = join(work, "site"), shots = join(root, "test/screenshots");
mkdirSync(shots, { recursive: true });
execFileSync("hugo", ["--source", join(root, "exampleSite"), "--destination", site, "--baseURL", "/", "--panicOnWarning"], { stdio: "inherit" });

// a site-wide default organization (params.org), as a class site sets it
execFileSync("hugo", ["--source", join(root, "exampleSite"), "--destination", join(work, "gsu"), "--quiet"], { env: { ...process.env, HUGO_PARAMS_ORG: "gsu" }, stdio: "inherit" });
// a modules site: pictures and files come from the module's own folder, for lessons too
execFileSync("hugo", ["--source", join(root, "test/modules"), "--destination", join(work, "modules"), "--quiet", "--panicOnWarning"], { stdio: "inherit" });
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".wav": "audio/wav", ".png": "image/png", ".woff2": "font/woff2" };
const server = createServer((q, r) => {
  let f = join(site, decodeURIComponent(new URL(q.url, "http://x").pathname));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, "index.html");
  if (!existsSync(f)) { r.writeHead(404, { "content-type": "text/html" }).end(readFileSync(join(site, "404.html"))); return; }   // as GitHub Pages does
  const answer = () => r.writeHead(200, { "content-type": types[extname(f)] ?? "application/octet-stream" }).end(readFileSync(f));
  if (q.url.includes("slow")) setTimeout(answer, 1200); else answer();
});
await new Promise(ok => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;

const chrome = process.env.CHROME ?? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(existsSync);
const proc = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${join(work, "profile")}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const wsUrl = await new Promise(ok => { let s = ""; proc.stderr.on("data", d => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); });
const ws = new WebSocket(wsUrl); await new Promise(ok => (ws.onopen = ok));
let id = 0; const waiting = new Map(), listeners = new Map();
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id) { const [ok, no] = waiting.get(m.id); waiting.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); }
  else listeners.get(m.sessionId)?.(m);
};
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { waiting.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params, sessionId })); });

const failures = []; let passed = 0;
const check = (name, ok, got = "") => { if (ok) passed++; else { failures.push(name); console.log("FAIL", name, String(got).slice(0, 300)); } };

// Go drops folders named "vendor" from modules, so such files would be missing on every site that loads the theme from GitHub
const dropped = execFileSync("git", ["-C", root, "ls-files"], { encoding: "utf8" }).split("\n").filter(f => /(^|\/)vendor\//.test(f));
check("no folder named vendor", dropped.length === 0, dropped[0]);

async function tab(name, fn, size = [1280, 800]) {
  const { browserContextId } = await send("Target.createBrowserContext");
  const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  listeners.set(sessionId, m => {
    if (m.method === "Runtime.exceptionThrown") check(`${name}: no script error`, false, m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") check(`${name}: no console error`, false, m.params.args.map(a => a.description ?? a.value).join(" "));
    if (m.method === "Network.responseReceived" && m.params.response.status >= 400 && m.params.type !== "Document") check(`${name}: no missing file`, false, m.params.response.url);
    if (m.method === "Network.requestWillBeSent" && !/^(data|blob|about)/.test(m.params.request.url) && !m.params.request.url.startsWith(base)) check(`${name}: no third-party request`, false, m.params.request.url);
  });
  await Promise.all([s("Page.enable"), s("Runtime.enable"), s("Network.enable")]);
  await s("Emulation.setDeviceMetricsOverride", { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false });
  const js = async e => { const r = await s("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  const until = async (e, what = e) => { for (let i = 0; i < 100; i++) { if (await js(e)) return; await new Promise(ok => setTimeout(ok, 100)); } throw new Error("timeout: " + what); };
  const open = async path => { await s("Page.navigate", { url: base + path }); await until(`location.href.startsWith(${JSON.stringify(base + path.split("#")[0])}) && document.readyState === "complete"`); };
  const deck = async path => { await open(path); await until(`document.documentElement.dataset.deck === "ready"`); };
  const shot = async n => writeFileSync(join(shots, n + ".png"), Buffer.from((await s("Page.captureScreenshot", { format: "png" })).data, "base64"));
  try { await fn({ js, open, deck, shot, until, s }); } catch (e) { check(`${name}: runs`, false, e.message); }
  listeners.delete(sessionId); await send("Target.disposeBrowserContext", { browserContextId });
}

const D = "/slides/shorthands/";
const org = `document.documentElement.dataset.org`;
const seen = t => `[...document.querySelectorAll("p,h2")].some(e => e.textContent.includes("${t}") && getComputedStyle(e).display !== "none" && !e.closest("[data-org-only],[data-org-not]")?.matches("[style*=none]") && (e.closest("[data-org-only],[data-org-not]") ? getComputedStyle(e.closest("[data-org-only],[data-org-not]")).display !== "none" : true))`;
const heading = `getComputedStyle(document.querySelector(".reveal h1")).color`;
const mark = `[...document.querySelectorAll(".reveal > .slide-footer .footer-left > *")].filter(e => getComputedStyle(e).display !== "none").map(e => e.dataset.orgOnly).join()`;

check("site default org", ["features", "slides/shorthands"].every(p => readFileSync(join(work, "gsu", p, "index.html"), "utf8").includes('data-org="gsu"')));
{
  // the assistant on a course: the example site with chat = true and a schedule
  const extra = join(work, "chat.toml"), out = join(work, "chat");
  mkdirSync(join(work, "chat-data"));
  writeFileSync(join(work, "chat-data/schedule.json"), JSON.stringify({ records: [{ Session: "1", Date: "2026-01-12", Topic: "Start", Assignment: "HW01" }] }));
  writeFileSync(extra, `params.chat = true\noutputs.home = ["html", "json"]\n[[module.mounts]]\nsource = "content"\ntarget = "content"\n[[module.mounts]]\nsource = "${join(work, "chat-data")}"\ntarget = "data"\n[[module.mounts]]\nsource = "data"\ntarget = "data"`);
  execFileSync("hugo", ["--source", join(root, "exampleSite"), "--config", `${join(root, "exampleSite/hugo.toml")},${extra}`, "--destination", out, "--quiet"], { stdio: "inherit" });
  const pages = Object.fromEntries(JSON.parse(readFileSync(join(out, "index.json"), "utf8")).pages.map(p => [p.url, p.markdown])), has = f => readFileSync(join(out, f), "utf8").includes("chat.molnar.ai/embed.js");
  check("course chat: button on pages, not on decks", has("index.html") && has("assignments/assignment-01/index.html") && !has("slides/shorthands/index.html"));
  check("course chat: schedule and due dates", pages["/"].includes("Date: 2026-01-12; Topic: Start; Assignment: HW01") && pages["/assignments/assignment-01/"].includes("Due: Tuesday, January 20, 2026 at 23:59"), pages["/"]);
  const deck = pages["/slides/shorthands/"] ?? "";
  check("course chat: decks as text, without speaker notes", deck.includes("This appears on the next click") && !deck.includes("Speaker notes: press") && !/<div|\{\{/.test(deck), deck);
  check("course chat: link to a module", pages["/blog/moved/"].includes("https://modules.molnar.ai/docker-desktop/"));
}
{
  const page = f => readFileSync(join(work, "modules", f), "utf8"), first = page("sample/01-first/index.html"), sample = page("sample/index.html"), home = page("index.html");
  check("modules: home by topic", home.includes('<h2 id="tools">') && home.includes('href="/sample/"') && home.includes("3 lessons") === false && home.includes("2 lessons"), home.match(/\d lessons?/));
  check("modules: files of the module", (first.match(/src="\/sample\/assets\/dot[^"]*\.webp"/g) ?? []).length === 2 && first.includes('href="/sample/assets/data.csv"') && existsSync(join(work, "modules/sample/assets/data.csv")));
  check("modules: lessons and exercises", sample.indexOf("Second") < sample.indexOf("Exercises") && sample.indexOf("Exercises") < sample.indexOf("Practice") && sample.includes('href="https://c1.example/"'));
  check("modules: next lesson", first.includes('href="/sample/02-second/">Next: Second'));
  const chat = JSON.parse(page("index.json")).pages, heads = m => (m.replace(/^```[\s\S]*?^```/gm, "").match(/^#{1,6}\s/gm) ?? []).length;
  check("modules: chat finds modules and lessons", sample.includes("https://chat.molnar.ai/embed.js") && ["/sample/", "/sample/01-first/", "/single/"].every(u => chat.some(p => p.url === u)) && chat.find(p => p.url === "/sample/01-first/").title.startsWith("Sample: ") && chat.every(p => p.headings.length === heads(p.markdown) && !p.markdown.includes("note of the author")), JSON.stringify(chat));
  const catalog = JSON.parse(page("catalog.json")).modules;
  check("modules: catalog", catalog.length === 2 && catalog[0].id === "sample" && catalog[0].used_in[0] === "c1", JSON.stringify(catalog));
}
{
  // the Learn page of the hub collects catalog.json and the pictures of the modules site and of a tutorial while it is built
  const files = createServer((q, r) => { const f = join(work, q.url); existsSync(f) ? r.writeHead(200, { "content-type": { ".json": "application/json", ".webp": "image/webp" }[extname(f)] ?? "text/html" }).end(readFileSync(f)) : r.writeHead(404).end(); });
  await new Promise(ok => files.listen(0, "127.0.0.1", ok));
  const at = `http://127.0.0.1:${files.address().port}`;
  const build = (name, to, ...more) => new Promise(ok => execFile("hugo", ["--source", join(root, "test", name), "--destination", join(work, to), "--baseURL", `${to.startsWith("site/") ? base + to.slice(4) : `${at}/${to}`}/`, "--panicOnWarning", ...more], (e, out, err) => ok(e ? out + err : "")));
  const made = (await Promise.all([build("modules", "catalog-modules"), build("tutorial", "catalog-tutorial")])).join("");
  const sites = (...n) => { const f = join(work, n.join("+") + ".toml"); writeFileSync(f, `params.catalogs = ${JSON.stringify(n.map(x => `${at}/${x}/`))}`); return ["--config", `${join(root, "test/hub/hugo.toml")},${f}`]; };
  const failed = await build("hub", "site/hub", ...sites("catalog-tutorial", "catalog-modules")), gone = await build("hub", "hub-gone", ...sites("catalog-tutorial", "nowhere"));
  check("learn: builds", !made && !failed, made + failed);
  const learn = failed ? "" : readFileSync(join(site, "hub/learn/index.html"), "utf8"), pics = [...learn.matchAll(/class="?picture"? src="?([^" >]+)/g)].map(m => m[1]);
  check("learn: one list, newest first, tutorials with a ribbon", [...learn.matchAll(/data-title="?(\w+)/g)].map(m => m[1]).join() === "Single,Tutorial,Sample" && (learn.match(/class="?ribbon/g) ?? []).length === 1 && learn.includes(`href="${at}/catalog-modules/sample/"`) && learn.includes(`href="${at}/catalog-tutorial/"`), learn);
  check("learn: own pictures and the topic's, served by the hub", pics.length === 3 && new Set(pics).size === 3 && pics.every(p => p.startsWith("/hub/") && existsSync(join(site, p))), pics);
  check("learn: related modules", !failed && readFileSync(join(site, "hub/post/index.html"), "utf8").includes(`href="${at}/catalog-modules/single/"`));
  check("learn: a missing catalog stops the build", gone.includes("nowhere/catalog.json: not found"), gone);
  files.close();
  const shown = `[...document.querySelectorAll(".learn-list > li")].filter(e => e.offsetParent).map(e => e.dataset.title).join()`, pill = v => `document.querySelector('.drawer button[value="${v}"]').click()`;
  const edge = `Math.round(document.querySelector(".page").getBoundingClientRect().left)`, panel = `Math.round(document.querySelector(".drawer-panel").getBoundingClientRect().left)`;
  // the home page: whatever the window, the topics' pictures stay between 4:3 and 3:4
  await tab("hub home", async ({ open, js, s, shot }) => {
    await open("/hub/");
    for (const [w, h, columns] of [[390, 844, 1], [768, 1024, 2], [820, 1279, 2], [900, 1000, 4], [1134, 815, 4], [1280, 700, 4], [1280, 1000, 4], [1280, 1100, 2], [1280, 1590, 2], [1200, 1920, 2], [1920, 1005, 4], [820, 1920, 2]]) {
      await s("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await new Promise(ok => setTimeout(ok, 60));
      const now = await js(`(() => { const box = q => [...document.querySelectorAll(q)].map(e => e.getBoundingClientRect()); return { columns: new Set(box(".topics > li").map(b => Math.round(b.left))).size,
        shapes: box(".topics .picture").map(b => b.width / b.height), cut: [...document.querySelectorAll(".topic")].some(e => e.scrollHeight > e.clientHeight + 1) }; })()`);
      check(`hub home at ${w} x ${h}: ${columns} column(s), pictures between 4:3 and 3:4`, now.columns === columns && now.shapes.length === 4 && now.shapes.every(x => x > .74 && x < 1.345) && !now.cut, JSON.stringify(now));
      if (h === 1100) await shot("hub-home-2x2");
    }
  });
  await tab("learn", async ({ js, open, shot, until }) => {
    await open("/hub/learn/");
    check("learn: tags by type", await js(`[...document.querySelectorAll(".drawer .typed")].map(u => [...u.querySelectorAll("button")].map(b => b.value).join("+")).join()`) === "SQL,data-science+git,C1");
    check("learn: drawer closed at first", await js(`document.querySelector(".drawer-panel").inert && ${panel} >= ${edge}`), await js(`${panel} + " " + ${edge}`));
    await js(`document.querySelector(".drawer-tab").click()`); await until(`${panel} >= 0 && ${panel} + 272 <= ${edge} + 1 && document.getAnimations().length === 0`, "drawer opens beside the content");
    check("learn: no sideways scrolling", await js(`document.documentElement.scrollWidth <= innerWidth`));
    await js(`document.querySelector('.drawer [data-sort="title"]').click()`);
    check("learn: by title", await js(shown) === "Sample,Single,Tutorial", await js(shown));
    await js(pill("SQL")); check("learn: one tag", await js(shown) === "Sample,Tutorial", await js(shown));
    await js(pill("C1")); check("learn: tags of two types", await js(shown) === "Sample" && await js(`document.querySelector(".drawer [role=status]").textContent`) === "1 of 3", await js(shown));
    await shot("learn");
    check("learn: choice in the address", await js("location.search") === "?tag=SQL&tag=C1&sort=title", await js("location.search"));
    await open("/hub/learn/?tag=git&tag=C1"); check("learn: nothing matches", await js(shown) === "" && await js(`!document.querySelector(".learn-none").hidden`));
    await js(`document.querySelector(".drawer [data-clear]").click()`); check("learn: clear", await js(shown) === "Single,Tutorial,Sample" && await js("location.search") === "");
  });
  await tab("learn phone", async ({ js, open, until }) => {
    await open("/hub/learn/"); await js(`document.querySelector(".drawer-open").click()`);
    await until(`${panel} === 0 && document.getAnimations().length === 0`, "drawer opens over the content"); check("learn phone: no sideways scrolling", await js(`document.documentElement.scrollWidth <= innerWidth`));
    await js(`document.querySelector(".drawer-close").click()`); await until(`document.querySelector(".drawer-panel").getBoundingClientRect().right <= 0`, "drawer closes");
  }, [390, 800]);
}
{
  const moved = readFileSync(join(site, "blog/moved/index.html"), "utf8"), list = readFileSync(join(site, "blog/index.html"), "utf8"), to = "https://modules.molnar.ai/docker-desktop/";
  check("module link: forwards", moved.includes(`url=${to}`) && !moved.includes("app-header") && existsSync(join(site, "resources/docker/index.html")), moved);
  check("module link: list", list.includes(`href="${to}"`) && list.includes("Now a module.") && !list.includes('href="/blog/moved/"'));
}
const features = readFileSync(join(site, "features/index.html"), "utf8");
check("notebook names are links", ["01-intro", "02-next"].every(n => features.includes(`<a href="https://github.com/OWNER/REPO/blob/main/notebooks/${n}.ipynb"><code>notebooks/${n}.ipynb</code></a>`)));
const milestone = readFileSync(join(site, "project/m01/index.html"), "utf8");
check("milestone shows due date and description", milestone.includes("Due:") && milestone.includes("<p>Team roster and plan.</p>"));
await Promise.all([
  tab("not found", async ({ js, open, shot }) => {
    await open("/no/such/page/");
    check("not found: message", await js(`document.querySelector("h1").textContent`) === "Page not found");
    check("not found: styled below a deep address", await js(`getComputedStyle(document.querySelector(".app-header")).display`) === "flex"); await shot("not-found");
  }),
  tab("pages", async ({ js, open, shot, until }) => {
    await open("/features/");
    await until(`document.querySelector("pre.mermaid svg")`);
    check("page: default org is molnar", await js(org) === "molnar");
    check("page: not-org block shown", await js(seen("NOT-GSU"))); check("page: org block hidden", !await js(seen("GSU-ONLY")));
    check("page: math rendered", await js(`document.querySelectorAll(".katex").length >= 2 && !document.querySelector(".katex-error")`));
    check("page: code highlighted", await js(`!!document.querySelector(".chroma .k")`));
    const bg = await js(`getComputedStyle(document.body).backgroundColor + getComputedStyle(document.querySelector("a")).color`);
    await shot("page-light");
    await js(`document.querySelector("[data-theme-choice=dark]").click()`); await new Promise(ok => setTimeout(ok, 700)); await shot("page-dark");
    check("page: dark theme", await js(`getComputedStyle(document.body).backgroundColor`) === "rgb(0, 0, 0)");
    await js(`document.querySelector("[data-theme-choice=light]").click()`);
    check("page: audio player is a compact pill without a box", await js(`(() => { const m = document.querySelector(".media-audio"), w = m.querySelector("audio").getBoundingClientRect().width; return w > 300 && w <= 640 && getComputedStyle(m).borderTopWidth === "0px"; })()`));
    await open("/features/?org=gsu");
    check("page gsu: org block shown", await js(seen("GSU-ONLY"))); check("page gsu: not-org hidden", !await js(seen("NOT-GSU")));
    check("page gsu: no GSU branding", await js(`getComputedStyle(document.body).backgroundColor + getComputedStyle(document.querySelector("a")).color`) === bg);
    await open("/assignments/");
    check("assignments: status", await js(`document.querySelector("tbody").innerText`).then(t => /January 20, 2026 at 23:59\s+Posted/.test(t) && /2099 at 17:00\s+Preview/.test(t)));
    await open("/slides/"); check("deck list", await js(`document.querySelectorAll(".deck-card").length`) === 4); await shot("deck-list");
  }),
  tab("phone", async ({ js, open, shot }) => {
    await open("/features/"); await shot("page-phone");
    check("phone: no sideways scrolling", await js(`document.documentElement.scrollWidth <= innerWidth`), await js(`document.documentElement.scrollWidth`));
  }, [390, 800]),
  tab("deck molnar", async ({ js, deck, shot, until }) => {
    await deck(D);
    check("deck: molnar mark", await js(mark) === "molnar", await js(mark));
    check("deck: footer", await js(`document.querySelector(".reveal > .slide-footer .footer-right").innerText.trim()`) === "Shorthands | Péter Molnár");
    check("deck: other org's slide removed", !await js(`document.body.textContent.includes("ORG-SLIDE")`));
    check("deck: stack", await js(`document.querySelectorAll(".slides > section.stack > section").length`) === 2);
    check("deck: slide count", await js(`document.querySelectorAll(".slides > section").length`) === 15, await js(`document.querySelectorAll(".slides > section").length`));
    check("deck: notes", await js(`document.querySelector("aside.notes strong")?.textContent`) === "S");
    check("deck: fragment", await js(`document.querySelectorAll(".fragment").length`) === 1);
    check("deck: math", await js(`!!document.querySelector(".reveal .katex")`)); check("deck: mermaid", await js(`!!document.querySelector(".reveal pre.mermaid svg")`));
    check("deck: diagram labels fit", await js(`Reveal.slide(5), [...document.querySelectorAll(".mermaid foreignObject")].filter(f => f.firstElementChild?.offsetWidth).every(f => f.firstElementChild.offsetWidth <= +f.getAttribute("width") + 1 && f.firstElementChild.offsetHeight <= +f.getAttribute("height") + 1)`));
    check("deck: no overflow", await js(`[...document.querySelectorAll(".slides section:not(.stack)")].every(s => s.scrollWidth <= 961)`));
    for (const [i, n] of [[0, "title"], [2, "section"], [3, "cards"], [4, "code"], [5, "diagram"], [8, "tall"], [9, "image"], [10, "break"]]) { await js(`Reveal.slide(${i})`); await new Promise(ok => setTimeout(ok, 350)); await shot("deck-molnar-" + n); }
    check("deck: arrows and number in the middle", await js(`[".controls", ".slide-number"].every(q => { const r = document.querySelector(".reveal > " + q).getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - innerWidth / 2) < 3; })`));
    for (const [i, n] of [[11, "panel"], [12, "process"], [13, "tasks"], [14, "drawing"]]) { await js(`Reveal.slide(${i})`); await new Promise(ok => setTimeout(ok, 350)); await shot("deck-molnar-" + n); }
    // moving through the deck must not lose ?org= and ?theme=
    await deck(D + "?theme=light&org=molnar"); await js(`Reveal.slide(1)`); await until(`location.hash`);
    check("deck: slide address keeps the query", await js(`location.search + location.hash`) === "?theme=light&org=molnar#/1", await js(`location.href`));
  }),
  tab("deck gsu", async ({ js, deck, shot }) => {
    await deck(D + "?org=gsu");
    check("gsu: GSU Blue heading", await js(heading) === "rgb(0, 52, 120)", await js(heading));
    check("gsu: logo", await js(mark) === "gsu"); check("gsu: both logos loaded", await js(`[...document.querySelectorAll(".reveal > .slide-footer img")].map(i => i.naturalWidth).join()`) === "308,226");
    check("gsu: slide shown", await js(`document.body.textContent.includes("ORG-SLIDE")`));
    for (const [i, n] of [[0, "title"], [1, "text"], [2, "section"], [3, "cards"], [4, "code"], [5, "diagram"], [6, "stack"], [12, "panel"], [13, "process"], [14, "tasks"], [15, "drawing"]]) { await js(`Reveal.slide(${i})`); await new Promise(ok => setTimeout(ok, 350)); await shot("deck-gsu-" + n); }
    check("gsu: logos are white on dark dividers", await js(`Reveal.slide(2), new Promise(ok => setTimeout(() => ok(getComputedStyle(document.querySelector(".reveal > .slide-footer img")).filter), 300))`).then(f => f.includes("invert")));
    await deck(D); check("choice is remembered", await js(org) === "gsu");
    await deck(D + "?org=bogus"); check("bogus is ignored", await js(org) === "gsu");
    await deck(D + "?org=none"); check("none clears", await js(org) === "molnar" && await js(`sessionStorage.getItem("org")`) === null);
    await deck(D + "?org=bogus"); check("bogus with no choice", await js(org) === "molnar");
    await js(`localStorage.setItem("km-theme", "dark")`);
    await deck(D); check("molnar deck follows the dark theme", await js(`getComputedStyle(document.querySelector(".reveal-viewport")).backgroundColor`) === "rgb(0, 0, 0)"); await js(`Reveal.slide(3)`); await new Promise(ok => setTimeout(ok, 350)); await shot("deck-molnar-dark");
    await deck(D + "?org=gsu"); check("gsu deck stays light", await js(`getComputedStyle(document.querySelector(".reveal-viewport")).backgroundColor`) === "rgb(255, 255, 255)");
  }),
  tab("deck default org", async ({ js, deck }) => {
    await deck("/slides/legacy-gsu/"); check("deck's own org", await js(org) === "gsu"); check("*** separates slides", await js(`document.querySelectorAll(".slides > section").length`) === 2);
    await deck("/slides/legacy-gsu/?org=molnar"); check("query beats the deck's org", await js(org) === "molnar" && await js(mark) === "molnar");
  }),
  tab("no flash", async ({ js, s, until }) => {
    // the attribute must be right before the first stylesheet is parsed
    await s("Page.addScriptToEvaluateOnNewDocument", { source: `new MutationObserver((_, o) => { if (document.querySelector("link[rel=stylesheet]")) { window.orgAtCss = document.documentElement.dataset.org; o.disconnect(); } }).observe(document, { childList: true, subtree: true });` });
    await s("Page.navigate", { url: base + D + "?org=gsu" }); await until(`window.orgAtCss`); check("org is set before any stylesheet", await js(`window.orgAtCss`) === "gsu");
  }),
  tab("late pictures", async ({ js, deck, shot }) => {
    await deck("/slides/pictures/?org=gsu#/1"); await new Promise(ok => setTimeout(ok, 2000)); await shot("deck-gsu-picture");
    const [top, below] = await js(`(() => { const r = Reveal.getCurrentSlide().getBoundingClientRect(); return [r.top, innerHeight - r.bottom]; })()`);
    check("late picture: slide is centred", Math.abs(top - below) < 6, [top, below]);
  }),
  tab("neutral", async ({ js, deck, shot }) => {
    await deck(D); await js(`document.documentElement.dataset.org = "none", Reveal.slide(3)`); await new Promise(ok => setTimeout(ok, 350)); await shot("deck-neutral");
    check("neutral: readable without a brand", await js(heading) === "rgb(34, 34, 34)" && await js(`getComputedStyle(document.querySelector(".reveal")).color`) === "rgb(51, 51, 51)", await js(heading));
  }),
  tab("own styles", async ({ js, deck, shot }) => {
    await deck("/slides/own-styles/"); await js(`Reveal.slide(1)`); await shot("deck-own");
    check("own: css wins", await js(`getComputedStyle(document.querySelector(".reveal h2")).color`) === "rgb(122, 31, 162)");
    check("own: deck class", await js(`document.querySelector(".reveal").classList.contains("wide-code") && getComputedStyle(document.documentElement).getPropertyValue("--fs-heading").trim() === "56px"`));
    check("own: dark by default", await js(`getComputedStyle(document.querySelector(".reveal-viewport")).backgroundColor`) === "rgb(0, 0, 0)");
  }),
  tab("print", async ({ js, deck, s, until }) => {
    await s("Page.bringToFront"); await deck(D + "?print-pdf&org=gsu"); await until(`document.querySelector(".pdf-page .slide-footer")`, "print layout");
    check("print: pages", await js(`document.querySelectorAll(".pdf-page").length`) === 17, await js(`document.querySelectorAll(".pdf-page").length`));
    check("print: footer on every page", await js(`[...document.querySelectorAll(".pdf-page")].every(p => p.querySelectorAll(".slide-footer").length === 1)`));
    const pdf = await s("Page.printToPDF", { printBackground: true, preferCSSPageSize: true });
    check("print: a slightly too tall slide stays on one page", await js(`new Set([...document.querySelectorAll(".pdf-page")].map(p => p.clientHeight)).size`) === 1);
    writeFileSync(join(shots, "deck-gsu.pdf"), Buffer.from(pdf.data, "base64"));
  }),
]);
// alone: print view needs drawing, which Chrome pauses in tabs behind others
// a long menu folds into the Menu button before it would need a second line; so does a menu of six, a little later
await Promise.all([[970, 7, true], [1024, 7, true], [1104, 7, true], [1105, 7, false], [1280, 7, false], [1024, 6, false], [1017, 6, false], [1016, 6, true], [961, 6, true], [960, 6, true]].map(([width, count, folded]) =>
  tab(`menu of ${count} at ${width}`, async ({ js, open }) => {
    await open("/features/");
    await js(`document.querySelector("#site-menu").innerHTML = ["Home", "Topics", "Presentations", "Homework", "<b>Tutorials &amp; Readings</b>", "LiveSynthesis", '<svg class="brand-icon" viewBox="0 0 24 24"></svg>'].filter(t => ${count} === 7 || t !== "LiveSynthesis").map(t => "<li><a href='#'>" + t + "</a></li>").join(""); document.querySelector(".app-header .site").textContent = "${count === 7 ? "IFI 8410" : "EMBA 8160"}"`);
    const state = () => js(`(() => { const shown = q => document.querySelector(q).getClientRects().length > 0; return { button: shown(".nav-toggle"), list: shown("#site-menu"), height: document.querySelector(".app-header").offsetHeight }; })()`);
    const now = await state();
    check(`menu of ${count} at ${width}: ${folded ? "folded" : "in the bar"}, one line`, now.button === folded && now.list === !folded && now.height < 60, JSON.stringify(now));
    if (folded) { await js(`document.querySelector(".nav-toggle").click()`); const opened = await state(); check(`menu of ${count} at ${width}: opens`, opened.list && opened.height > 200, JSON.stringify(opened)); }
  }, [width, 700])));

await tab("print pictures", async ({ js, deck, s, until }) => {
  await s("Page.bringToFront"); await deck("/slides/pictures/?print-pdf&org=gsu"); await until(`document.querySelectorAll(".pdf-page .slide-footer").length === 3`, "print layout");
  check("print: slides are inside their page", await js(`[...document.querySelectorAll(".pdf-page")].every(p => { const a = p.getBoundingClientRect(), b = p.querySelector("section").getBoundingClientRect(); return b.top >= a.top - 1 && b.bottom <= a.bottom + 1; })`));
  const pdf2 = await s("Page.printToPDF", { printBackground: true, preferCSSPageSize: true }); writeFileSync(join(shots, "deck-pictures.pdf"), Buffer.from(pdf2.data, "base64"));
});
ws.close(); proc.kill(); server.close();
await new Promise(ok => { if (proc.exitCode !== null) ok(); else proc.on("exit", ok); });
rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
console.log(`${passed} checks passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
