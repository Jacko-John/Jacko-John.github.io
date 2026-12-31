/* Search the complete metadata, but keep the default shelf as a visual index. */
(() => {
  "use strict";
  Site.setup();
  const { icon } = Site;
  const data = window.COURSES_DATA;
  const byId = id => document.getElementById(id);
  const search = byId("search-input"), status = byId("status-filter"), tag = byId("tag-filter");
  const shelf = byId("courses-container"), matches = byId("matches"), directory = byId("directory");
  const filters = byId("filters"), filterButton = byId("filter-btn");
  const fields = c => [c.slug, c.local_dir, c.title, c.short_title, c.subtitle, c.term,
    c.summary, ...c.tags, ...c.highlights, Plates.titles[c.slug], Labs.name(c.slug)].join(" ").toLowerCase();
  const escape = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const chapters = list => list.map(ch => '<a class="chapter" href="' + escape(ch.href) +
    '"><span>' + escape(ch.num) + '</span><em>' + escape(ch.title) + '</em>' + icon("arrow") + '</a>').join("");

  const chapterText = ch => [ch.num, ch.title, ch.tag].join(" ").toLowerCase();

  function item(c, hits) {
    const head = '<div class="print"><canvas data-plate="' + c.slug + '" aria-hidden="true"></canvas></div>' +
      '<div class="caption"><div class="english">' + escape(Plates.titles[c.slug] || c.slug) + '</div>' +
      '<h3><span>' + escape(c.short_title) + '</span>' + (c.index_href ? icon("out") : "") + '</h3>' +
      '<p>' + escape(c.subtitle || c.summary) + '</p></div>';
    const link = c.index_href ? '<a class="entry" href="' + escape(c.index_href) + '">' + head + '</a>' : head;
    let bottom = '<span>' + escape(c.status_label) + '</span>';
    if (c.index_href) {
      bottom = '<button data-directory="' + c.slug + '" aria-label="' + escape(c.short_title) + '章节目录">' +
        icon("list") + c.lecture_count + ' 篇讲义' + icon("down") + '</button>';
      if (Labs.name(c.slug)) bottom += '<button data-lab="' + c.slug + '">' + icon("orbit") + Labs.name(c.slug) + '</button>';
    }
    return '<article class="volume">' + link + '<div class="volume-foot">' + bottom + '</div>' +
      (hits.length ? '<div class="hits">' + chapters(hits) + '</div>' : "") + '</article>';
  }

  function render() {
    const query = search.value.trim().toLowerCase();
    const terms = query ? query.split(/\s+/) : [];
    const html = [];
    for (const c of data.courses) {
      if (status.value && c.status !== status.value) continue;
      if (tag.value && !c.tags.includes(tag.value)) continue;
      const base = fields(c);
      const all = base + " " + c.chapters.map(chapterText).join(" ");
      if (!terms.every(t => all.includes(t))) continue;
      const hits = terms.length ? c.chapters.filter(ch => {
        const text = chapterText(ch);
        return terms.some(t => text.includes(t)) && terms.every(t => base.includes(t) || text.includes(t));
      }) : [];
      html.push(item(c, hits));
    }
    const selection = [status.value && status.selectedOptions[0].text, tag.value].filter(Boolean);
    filterButton.classList.toggle("selected", selection.length > 0);
    matches.innerHTML = query || selection.length
      ? escape([...selection, html.length + " 门匹配课程"].join(" · ")) + '<button>清除筛选 ' + icon("close") + '</button>' : "";
    shelf.classList.toggle("searching", Boolean(query));
    Plates.unmount(shelf);
    shelf.innerHTML = html.join("") || '<p class="empty">没有找到相关课程。试试更短的关键词，或清除筛选。</p>';
    Plates.mount(shelf);
    if (terms.length) highlight(terms);
  }

  function highlight(terms) {
    const words = terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const pattern = new RegExp("(" + words.join("|") + ")", "gi");
    for (const el of shelf.querySelectorAll("h3 span, .caption p, .chapter em, .chapter span")) {
      const parts = el.textContent.split(pattern);
      if (parts.length < 2) continue;
      el.replaceChildren(...parts.map((part, i) => {
        if (i % 2 === 0) return part;
        const mark = document.createElement("mark");
        mark.textContent = part;
        return mark;
      }));
    }
  }

  Site.dismiss(directory);
  shelf.addEventListener("click", e => {
    const button = e.target.closest("[data-directory]");
    if (!button) return;
    const c = data.courses.find(course => course.slug === button.dataset.directory);
    const tags = c.tags.map(t => '<button data-tag="' + escape(t) + '">#' + escape(t) + '</button>');
    const stats = [c.term, c.status_label, c.figure_count + " 幅图解", c.updated_at];
    if (!data.online) stats.push(c.pdf_count + " 份私有 PDF");
    directory.innerHTML = '<div class="directory-head"><h2 id="directory-title"><a href="' + escape(c.index_href) + '">' +
      escape(c.title) + '</a></h2><button class="icon-btn" aria-label="关闭目录" autofocus>' + icon("close") +
      '</button></div><div class="directory-body"><small>' + escape(stats.filter(Boolean).join(" · ")) +
      '</small><p>' + escape(c.summary) + '</p>' + chapters(c.chapters) +
      '<ul>' + c.highlights.map(h => '<li>' + escape(h) + '</li>').join("") +
      '</ul><div class="tags">' + tags.join("") + '</div></div>';
    directory.querySelector(".icon-btn").onclick = () => directory.close();
    directory.showModal();
    directory.scrollTop = 0;
  });
  directory.addEventListener("click", e => {
    const btn = e.target.closest("[data-tag]");
    if (!btn) return;
    tag.value = btn.dataset.tag;
    directory.close();
    filterButton.focus();
    render();
  });
  data.tags.forEach(t => tag.add(new Option(t, t)));
  function setFilters(open) {
    filters.hidden = !open;
    filterButton.setAttribute("aria-expanded", String(open));
  }
  function clear() {
    search.value = status.value = tag.value = "";
    setFilters(false);
    render();
    search.focus();
  }
  document.addEventListener("keydown", e => {
    if (document.querySelector("dialog[open]")) return;
    if (e.key === "Escape" && !filters.hidden) {
      setFilters(false);
      filterButton.focus();
    }
    if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.matches("input, select, textarea")) {
      e.preventDefault();
      setFilters(false);
      search.focus();
    }
  });
  document.addEventListener("click", e => { if (!e.target.closest(".filters")) setFilters(false); });
  filterButton.onclick = () => setFilters(filters.hidden);
  byId("reset-btn").onclick = clear;
  window.addEventListener("pageshow", event => { if (!event.persisted && search.value) render(); });
  matches.onclick = e => { if (e.target.closest("button")) clear(); };
  search.oninput = status.onchange = tag.onchange = render;
  const views = document.querySelectorAll("[data-view]");
  function setView(mode) {
    shelf.classList.toggle("rows", mode === "list");
    views.forEach(btn => btn.setAttribute("aria-pressed", String(btn.dataset.view === mode)));
  }
  views.forEach(btn => btn.onclick = () => {
    Site.save("courses-view", btn.dataset.view);
    setView(btn.dataset.view);
  });
  setView(Site.read("courses-view") === "list" ? "list" : "grid");
  render();

  const sea = byId("wave"), motion = byId("motion");
  let playing = !Site.reduced.matches, visible = false, distance = 0, frame, previous;
  function draw() { Plates.sea(sea, distance); }
  function tick(now) {
    if (now - previous >= 40) {
      distance = (distance + Math.min(120, now - previous) / 38000) % 1;
      previous = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function update() {
    cancelAnimationFrame(frame);
    motion.title = playing ? "暂停波场" : "播放波场";
    motion.setAttribute("aria-label", motion.title);
    motion.innerHTML = icon(playing ? "pause" : "play");
    if (playing && visible && !document.hidden && !document.querySelector("dialog[open]")) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  motion.onclick = () => { playing = !playing; update(); };
  Site.reduced.addEventListener("change", () => { playing = !Site.reduced.matches; update(); });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(sea);
  new ResizeObserver(draw).observe(sea);
  new MutationObserver(update).observe(document.body, { attributes: true, subtree: true, attributeFilter: ["open"] });
  window.addEventListener("themechange", draw);
  document.addEventListener("visibilitychange", update);
  Labs.bind(() => distance);
  update();
})();
