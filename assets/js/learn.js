/* Learn page: the drawer with sort order and tags. A tile is shown if it has, for each type of tag, at least one of the
 * selected ones (Python or SQL, and MSA8700). Nothing selected shows everything. The choice is kept in the address. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const drawer = $(".drawer"), panel = $(".drawer-panel"), tab = $(".drawer-tab"), opener = $(".drawer-open"), list = $(".learn-list");
  if (!drawer || !list) return;
  const tiles = [...list.children].map(el => ({ el, title: el.dataset.title, date: el.dataset.date,
    tags: new Set([...el.querySelectorAll(".typed > li")].map(li => li.className + ":" + li.textContent)) }));
  const pills = $$(".drawer button[data-type]"), sorts = $$(".drawer button[data-sort]"), clear = $(".drawer [data-clear]");
  const on = b => b.getAttribute("aria-pressed") === "true", press = (b, v) => b.setAttribute("aria-pressed", String(v));
  const byTitle = (a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" });
  const order = { title: byTitle, date: (a, b) => b.date.localeCompare(a.date) || byTitle(a, b) };

  const update = () => {
    const picked = pills.filter(on), groups = Map.groupBy ? Map.groupBy(picked, b => b.dataset.type) : picked.reduce((m, b) => m.set(b.dataset.type, [...(m.get(b.dataset.type) ?? []), b]), new Map());
    const sort = sorts.find(on).dataset.sort;
    let shown = 0;
    tiles.sort(order[sort]).forEach(t => {
      t.el.hidden = ![...groups].every(([type, bs]) => bs.some(b => t.tags.has(type + ":" + b.value)));
      if (!t.el.hidden) shown++;
      list.append(t.el);
    });
    $(".learn-none").hidden = shown > 0;
    clear.disabled = !picked.length;
    $(".drawer [role=status]").textContent = picked.length ? `${shown} of ${tiles.length}` : `All ${tiles.length}`;
    $$(".count").forEach(c => { c.hidden = !picked.length; c.textContent = picked.length; });
    const q = new URLSearchParams(picked.map(b => ["tag", b.value]));
    if (sort !== "date") q.set("sort", sort);
    history.replaceState(null, "", location.pathname + (q.size ? "?" + q : "") + location.hash);
  };
  const open = v => {
    document.documentElement.classList.toggle("drawer-is-open", v);
    panel.inert = !v; tab.setAttribute("aria-expanded", String(v));
  };

  const q = new URLSearchParams(location.search), tags = q.getAll("tag").map(t => t.toLowerCase());
  pills.forEach(b => press(b, tags.includes(b.value.toLowerCase())));
  if (q.get("sort") === "title") sorts.forEach(b => press(b, b.dataset.sort === "title"));
  drawer.hidden = opener.hidden = false;
  update();

  drawer.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.type) press(b, !on(b));
    else if (b.dataset.sort) sorts.forEach(x => press(x, x === b));
    else if (b === clear) { pills.forEach(x => press(x, false)); b.blur(); }
    else return;
    update();
  });
  const isOpen = () => !panel.inert, back = () => (tab.offsetParent ? tab : opener).focus();
  tab.addEventListener("click", () => open(!isOpen()));
  opener.addEventListener("click", () => { open(true); $(".drawer-close").focus(); });
  $(".drawer-close").addEventListener("click", () => { open(false); back(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && isOpen()) { open(false); back(); } });
})();
