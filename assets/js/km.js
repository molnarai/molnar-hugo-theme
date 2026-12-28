/* Theme switch, menu, chapter contents, math and diagrams, for pages and slides.
 * The saved theme is applied in <head>, before first paint (layouts/partials/org-init.html). */
(() => {
  const root = document.documentElement;
  const main = document.querySelector("main") || document.querySelector(".reveal .slides");

  /* 1. theme switch */
  const buttons = document.querySelectorAll("[data-theme-choice]");
  const show = () => {
    const theme = root.dataset.theme;
    buttons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.themeChoice === theme)));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "light" ? "#ffffff" : "#000000";
  };
  buttons.forEach(b => b.addEventListener("click", () => {
    if (root.dataset.theme === b.dataset.themeChoice) return;
    root.dataset.theme = b.dataset.themeChoice;
    try { localStorage.setItem("km-theme", root.dataset.theme); } catch { /* storage blocked */ }
    show();
    window.dispatchEvent(new Event("km:theme"));
  }));
  show();
  const toggle = document.querySelector(".nav-toggle");
  if (toggle) toggle.addEventListener("click", () => toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true")));

  /* 2. pages: scrolling tables, and the contents of the chapter in the navigation. A site with a
   *    category switch (partials/switch.html) does both in its own script, because it hides parts of them. */
  if (main.tagName === "MAIN" && !document.querySelector(".switch")) {
    main.querySelectorAll("table").forEach(t => {
      const w = document.createElement("div");
      w.className = "table-wrap"; t.replaceWith(w); w.append(t);
    });
    const active = document.querySelector("nav.chapters a.active");
    if (active) {
      const ol = document.createElement("ol");
      ol.className = "toc";
      main.querySelectorAll("h2[id]").forEach(h => {
        const li = document.createElement("li"), a = document.createElement("a");
        a.href = "#" + h.id; a.textContent = h.textContent; li.append(a); ol.append(li);
      });
      active.after(ol);
    }
  }

  /* filter buttons: <div class="filters" data-filter="kind"> over elements with data-kind */
  document.querySelectorAll(".filters").forEach(box => box.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    box.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    document.querySelectorAll(`[data-${box.dataset.filter}]`).forEach(x => {
      if (x !== box) x.hidden = !!b.value && !x.dataset[box.dataset.filter].split(" ").includes(b.value);
    });
  }));

  /* 3. Mermaid takes concrete colours, so read the tokens; called again when the theme changes */
  const mermaidConfig = () => {
    const css = getComputedStyle(root), t = name => css.getPropertyValue(name).trim();
    const scale = {};                                    /* timeline: all sections alike */
    for (let i = 0; i < 12; i++) {
      scale[`cScale${i}`] = t("--km-surface-hover");
      scale[`cScaleLabel${i}`] = t("--km-text");
      scale[`cScaleInv${i}`] = t("--km-divider");
    }
    return {
      startOnLoad: false, securityLevel: "strict", theme: "base",
      themeVariables: {
        ...scale, darkMode: root.dataset.theme !== "light", fontFamily: "sans-serif", fontSize: "14px",
        background: t("--km-page"), textColor: t("--km-text"), titleColor: t("--km-text-muted"), lineColor: t("--km-text-muted"),
        primaryColor: t("--km-card"), primaryTextColor: t("--km-text"), primaryBorderColor: t("--km-divider"),
        secondaryColor: t("--km-surface-hover"), tertiaryColor: t("--km-surface"),
        mainBkg: t("--km-card"), nodeBorder: t("--km-divider"), edgeLabelBackground: t("--km-page"),
        clusterBkg: t("--km-surface"), clusterBorder: t("--km-border"),
        noteBkgColor: t("--km-surface"), noteTextColor: t("--km-text"), noteBorderColor: t("--km-divider"),
        actorBkg: t("--km-card"), actorBorder: t("--km-divider"), actorTextColor: t("--km-text"),
        signalColor: t("--km-text"), signalTextColor: t("--km-text"),
        labelBoxBkgColor: t("--km-surface"), labelTextColor: t("--km-text"), loopTextColor: t("--km-text"),
        attributeBackgroundColorOdd: t("--km-surface"), attributeBackgroundColorEven: t("--km-surface-hover"),
        xyChart: {
          backgroundColor: t("--km-page"), titleColor: t("--km-text"), plotColorPalette: t("--viz-1"),
          xAxisLabelColor: t("--km-text"), xAxisTitleColor: t("--km-text"), xAxisTickColor: t("--viz-axis"), xAxisLineColor: t("--viz-axis"),
          yAxisLabelColor: t("--km-text"), yAxisTitleColor: t("--km-text"), yAxisTickColor: t("--viz-axis"), yAxisLineColor: t("--viz-axis"),
        },
      },
    };
  };
  /* off-screen rendering: works for slides and sections that are not visible yet */
  const drawAll = async () => {
    mermaid.initialize(mermaidConfig());
    let n = 0;
    for (const e of main.querySelectorAll(".mermaid")) {
      e.dataset.source ??= e.textContent;
      try { e.innerHTML = (await mermaid.render(`km-diagram-${n++}`, e.dataset.source)).svg; }
      catch (err) { e.textContent = e.dataset.source; console.error(err); }
      e.dataset.processed = "true";
    }
  };
  if (window.renderMathInElement) renderMathInElement(main, { throwOnError: false, delimiters: [
    { left: "$$", right: "$$", display: true }, { left: "\\[", right: "\\]", display: true },
    { left: "$", right: "$", display: false }, { left: "\\(", right: "\\)", display: false }] });
  if (window.mermaid) mermaid.initialize({ startOnLoad: false });   /* now: its own start is at the load event */
  window.kmReady = window.mermaid ? document.fonts.ready.then(drawAll) : Promise.resolve();
  if (window.mermaid) window.addEventListener("km:theme", () => { window.kmReady = window.kmReady.then(drawAll); });

  /* hub's home page: a topic opens in place of the tiles. The address (#id) does it; this adds the morph, Esc and the focus */
  const zone = document.querySelector("#topics.topics-zone");
  if (zone) {
    const current = () => zone.querySelector(".topic-detail:target");
    const name = (e, on) => {
      e.style.viewTransitionName = on ? "topic" : "";
      const picture = e.querySelector(".picture");
      if (picture) picture.style.viewTransitionName = on ? "topic-picture" : "";
    };
    const go = hash => {
      const detail = current() || document.getElementById(hash.slice(1)), tile = zone.querySelector(`.topic[href="#${detail.id}"]`);
      const [from, to] = current() ? [detail, tile] : [tile, detail];
      const swap = () => {
        location.hash = hash;
        to.focus({ preventScroll: true });
      };
      if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return swap();
      name(from, true);
      document.startViewTransition(() => { name(from, false); swap(); name(to, true); }).finished.finally(() => name(to, false));
    };
    zone.addEventListener("click", e => {
      const link = e.target.closest(".topic, .close");
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      go(link.hash);
    });
    addEventListener("keydown", e => { if (e.key === "Escape" && current()) go("#topics"); });
  }
})();
