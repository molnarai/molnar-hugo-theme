/* Starts reveal.js. Runs after km.js, which has rendered math and queued the diagrams. */
(async () => {
  const root = document.documentElement, org = root.dataset.org, reveal = document.querySelector(".reveal");
  /* slides for other organizations are removed, so that they do not count */
  document.querySelectorAll(".reveal .slides section").forEach(s => {
    if ((s.dataset.orgOnly && s.dataset.orgOnly !== org) || s.dataset.orgNot === org) s.remove();
  });
  document.querySelectorAll(".reveal .slides > section").forEach(s => {
    if (s.dataset.stack !== undefined && !s.querySelector("section")) s.remove();
  });
  document.querySelector(".reveal .slides section:not(:has(> section))")?.classList.add("first");
  /* a divider without its own background takes the brand's */
  const css = getComputedStyle(root);
  document.querySelectorAll(".reveal .slides section.section").forEach(s => {
    if (![...s.attributes].some(a => a.name.startsWith("data-background"))) s.dataset.backgroundColor = css.getPropertyValue("--brand-section").trim();
  });
  if (css.colorScheme === "dark") reveal.classList.add("dark-page");
  /* pictures load at once: a slide is placed by its height, which a late picture changes */
  const pictures = [...document.querySelectorAll(".reveal .slides img")];
  pictures.forEach(i => { i.loading = "eager"; });
  await window.kmReady;

  const given = JSON.parse(document.getElementById("deck-options").textContent), options = {};
  for (const [k, v] of Object.entries(given)) if (v !== null && v !== "") options[k] = v;
  const deck = new Reveal(reveal, {
    center: true, controls: true, history: true, progress: true, pdfSeparateFragments: false,
    ...options, plugins: [RevealNotes, RevealZoom, RevealSearch],
  });
  window.Reveal = Object.assign(deck, { deck });
  pictures.filter(i => !i.complete).forEach(i => i.addEventListener("load", () => { if (deck.isReady() && !deck.isPrintView()) deck.layout(); }));

  /* print: every page gets its own footer; a slide that is a little too tall is shrunk to one page, to 75% at most */
  deck.on("pdf-ready", () => {
    const footer = document.querySelector(".reveal > .slide-footer");
    const pages = [...document.querySelectorAll(".pdf-page")], one = Math.min(...pages.map(p => p.clientHeight));
    for (const page of pages) {
      const s = page.querySelector("section"), size = () => s.getBoundingClientRect();
      page.classList.toggle("on-dark", s.classList.contains("title") || (s.classList.contains("has-dark-background") && !reveal.classList.contains("dark-page")));
      page.append(footer.cloneNode(true));
      if (page.clientHeight <= one) continue;
      const left = parseFloat(s.style.left) || 0, width = size().width; let z = 1;
      while (z > 0.75 && size().height > one) s.style.zoom = z = +(z - 0.03).toFixed(2);
      if (size().height > one) { s.style.zoom = ""; continue; }   /* far too long: stays on several pages */
      page.style.height = one + "px";
      s.style.left = (left + (width - size().width) / 2) / z + "px";
      s.style.top = (one - size().height) / 2 / z + "px";
    }
  });
  if (/print-pdf/.test(location.search)) await Promise.all(pictures.map(i => i.decode().catch(() => {})));
  await deck.initialize();
  root.dataset.deck = "ready";
})();
