/* Starts reveal.js. Runs after km.js, which has rendered math and queued the diagrams. */
(async () => {
  const root = document.documentElement, org = root.dataset.org;
  /* slides for other organizations are removed, so that they do not count */
  document.querySelectorAll(".reveal .slides section").forEach(s => {
    if ((s.dataset.orgOnly && s.dataset.orgOnly !== org) || s.dataset.orgNot === org) s.remove();
  });
  document.querySelectorAll(".reveal .slides > section").forEach(s => {
    if (s.dataset.stack !== undefined && !s.querySelector("section")) s.remove();
  });
  document.querySelector(".reveal .slides section:not(:has(> section))")?.classList.add("title");
  /* a divider without its own background takes the brand's */
  const css = getComputedStyle(root);
  document.querySelectorAll(".reveal .slides section.section").forEach(s => {
    if (![...s.attributes].some(a => a.name.startsWith("data-background"))) s.dataset.backgroundColor = css.getPropertyValue("--brand-section").trim();
  });
  /* pictures load at once: a slide is placed by its height, which a late picture changes */
  const pictures = [...document.querySelectorAll(".reveal .slides img")];
  pictures.forEach(i => { i.loading = "eager"; });
  await window.kmReady;

  const given = JSON.parse(document.getElementById("deck-options").textContent), options = {};
  for (const [k, v] of Object.entries(given)) if (v !== null && v !== "") options[k] = v;
  const deck = new Reveal(document.querySelector(".reveal"), {
    hash: true, controls: true, progress: true, controlsLayout: "bottom-right", margin: 0.03, pdfSeparateFragments: false,
    ...options, slideNumber: options.slideNumber === true ? "c/t" : options.slideNumber,
    backgroundTransition: options.transition === "none" ? "none" : "fade",
    plugins: [RevealNotes, RevealZoom, RevealSearch],
  });
  window.Reveal = Object.assign(deck, { deck });

  const bar = document.querySelector("body > .brand-bar");
  /* no bar on pictures and dark dividers */
  const isPicture = s => ["image", "video", "iframe"].some(k => s.hasAttribute("data-background-" + k));
  const isDark = s => s.classList.contains("has-dark-background") && root.dataset.theme !== "dark";
  const isBare = s => !!s && (isPicture(s) || isDark(s));
  const update = () => {
    const s = deck.getCurrentSlide();
    document.body.classList.toggle("bare", isBare(s));
    document.body.classList.toggle("on-dark", !!s && (isDark(s) || (isPicture(s) && !s.hasAttribute("data-full-image"))));
  };
  /* fonts differ between brands: a slide that is a little too tall is shrunk, to 75% at most */
  const shrink = (s, height, room) => { let z = 1; while (z > 0.75 && height() > room + 2) s.style.zoom = z = +(z - 0.03).toFixed(2); return z; };
  const fit = () => {
    const s = deck.getCurrentSlide(), room = deck.getConfig().height;
    if (!s || s.dataset.fit || deck.isPrintView()) return;
    s.dataset.fit = "1"; s.style.zoom = "";
    if (shrink(s, () => s.getBoundingClientRect().height / deck.getScale(), room) < 1) deck.layout();
  };
  pictures.filter(i => !i.complete).forEach(i => i.addEventListener("load", () => {
    const s = i.closest("section"); delete s.dataset.fit;
    if (deck.isReady() && s === deck.getCurrentSlide()) { fit(); deck.layout(); }
  }));
  deck.on("ready", update); deck.on("slidechanged", update);
  deck.on("ready", fit); deck.on("slidechanged", fit);
  /* print: every page gets its own bar, and the slide is fitted and centred above it */
  deck.on("pdf-ready", () => {
    const pages = [...document.querySelectorAll(".pdf-page")], one = Math.min(...pages.map(p => p.clientHeight));
    for (const page of pages) {
      const s = page.querySelector("section");
      if (isBare(s)) { page.classList.add("bare"); continue; }
      const mine = page.appendChild(bar.cloneNode(true)), height = () => s.getBoundingClientRect().height;
      const left = parseFloat(s.style.left) || 0, width = s.getBoundingClientRect().width;
      let room = one - mine.offsetHeight, z = shrink(s, height, room);
      if (height() <= room + 2) page.style.height = one + "px";
      else { z = 1; s.style.zoom = ""; room = page.clientHeight - mine.offsetHeight; }   /* far too long: stays on several pages */
      s.style.left = (left + (width - s.getBoundingClientRect().width) / 2) / z + "px";
      s.style.top = Math.max((room - height()) / 2, 0) / z + "px";
    }
  });
  if (/print-pdf/.test(location.search)) await Promise.all(pictures.map(i => i.decode().catch(() => {})));
  await deck.initialize();
  root.dataset.deck = "ready";
})();
