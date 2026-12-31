(() => {
  "use strict";
  Site.setup();
  // Project a small wave surface into the same grid as the other two icons.
  const wave = document.querySelector(".ripple");
  const link = wave.closest("a");
  const [sheet, grid] = wave.querySelectorAll("path");
  function mesh(phase) {
    const point = (i, j) => {
      const x = 4 + 4.5*i + 4*j;
      const y = 50 + 4.4*j - 18*Math.sin(i*Math.PI/8 + j*.13 + phase);
      return x.toFixed(1) + " " + y.toFixed(1);
    };
    const edges = [];
    for (let j = 0; j <= 6; j++) edges.push(Array.from({ length: 17 }, (_, i) => point(i, j)));
    const boundary = edges[0].concat(edges[6].slice().reverse()).join("L");
    const cross = Array.from({ length: 9 }, (_, i) => edges.map(row => row[2*i]));
    const paths = [...edges, ...cross].map(row => "M" + row.join("L")).join("");
    sheet.setAttribute("d", "M" + boundary + "Z");
    grid.setAttribute("d", paths);
  }
  mesh(0);
  let animation;
  function ripple() {
    if (Site.reduced.matches) return;
    cancelAnimationFrame(animation);
    const start = performance.now();
    function step(now) {
      const u = Math.min(1, (now - start) / 1400);
      mesh(-Math.PI * 2 * u);
      if (u < 1) animation = requestAnimationFrame(step);
    }
    animation = requestAnimationFrame(step);
  }
  link.addEventListener("pointerenter", ripple);
  link.addEventListener("focus", ripple);
  if (location.protocol === "file:") return;
  const { escape, icon } = Site;
  const list = document.querySelector("#recent-list");
  const filters = document.querySelector(".feed-filter");
  const button = document.querySelector("#open-search");
  const dialog = document.querySelector("#lookup");
  const input = dialog.querySelector("input");
  const results = dialog.querySelector(".results");
  const entries = [];
  const updates = [];
  const category = kind => kind === "course" ? "课程讲义" : kind === "topic" ? "专题综述" : "论文精读";

  function collect({ section, stats, recent, search }) {
    const courses = section === "courses";
    const counts = courses ? [stats.courses + " 门课程", stats.lectures + " 篇讲义"] :
      [stats.topics + " 个专题", stats.papers ? stats.papers + " 篇论文" : "原文页码索引"];
    document.getElementById(section + "-stats").textContent = counts.join(" · ");
    for (const update of recent) updates.push({ ...update, section });
    for (const item of search || recent) {
      entries.push({
        href: section + "/" + item.href,
        title: item.title, context: item.context || category(item.kind),
        terms: [item.keywords, item.tags, item.summary].join(" "),
      });
    }
  }
  function feed(section) {
    filters.querySelectorAll("button").forEach(el => el.setAttribute("aria-pressed", String(el.dataset.filter === section)));
    list.innerHTML = updates.filter(item => !section || item.section === section).slice(0, 8).map(item => {
      const detail = item.lectures ? item.lectures + " 讲" : category(item.kind);
      return '<a class="feed-link" href="' + escape(item.section + "/" + item.href) + '">' +
        '<time>' + escape(item.updated_at) + '</time><span class="feed-kind ' + item.section + '">' +
        icon(item.kind === "course" ? "book" : "books") + escape(detail) + '</span>' +
        '<div class="feed-text"><h3>' + escape(item.title) + '</h3><p>' + escape(item.subtitle || item.summary) +
        '</p></div>' + icon("arrow") + '</a>';
    }).join("");
  }
  function lookup() {
    const query = input.value.trim().toLowerCase();
    const terms = query.split(/\s+/);
    const matches = query ? entries.filter(e => {
      const text = [e.title, e.context, e.terms].join(" ").toLowerCase();
      return terms.every(t => text.includes(t));
    }).sort((a, b) => Number(b.title.toLowerCase().includes(query)) - Number(a.title.toLowerCase().includes(query))) :
      updates.map(u => ({ ...u, href: u.section + "/" + u.href, context: category(u.kind) }));
    dialog.querySelector(".result-count").textContent = !query ? "最近更新" :
      matches.length ? "找到 " + matches.length + " 个结果" : "没有找到相关内容，试试更短的关键词。";
    results.innerHTML = matches.map(e =>
      '<a href="' + escape(e.href) + '"><span><small>' + escape(e.context) + '</small>' +
      escape(e.title) + '</span>' + icon("arrow") + '</a>').join("");
    results.scrollTop = 0;
  }
  function open() {
    lookup();
    dialog.showModal();
    input.select();
  }
  function init() {
    if (!updates.length) return;
    updates.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    feed("");
    filters.hidden = new Set(updates.map(item => item.section)).size < 2;
    filters.onclick = e => {
      if (e.target.hasAttribute("data-filter")) feed(e.target.dataset.filter);
    };
    button.hidden = false;
    button.onclick = open;
    Site.dismiss(dialog);
    dialog.querySelector("button").onclick = () => dialog.close();
    input.oninput = lookup;
    dialog.onkeydown = e => {
      if (e.isComposing) return;
      const current = e.target.closest("a");
      if (e.key === "Enter" && e.target === input) results.firstElementChild?.click();
      if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
      e.preventDefault();
      const down = e.key === "ArrowDown";
      if (!current) (down ? results.firstElementChild : results.lastElementChild)?.focus();
      else ((down ? current.nextElementSibling : current.previousElementSibling) || input).focus();
    };
    document.addEventListener("keydown", e => {
      if (dialog.open || e.altKey || e.ctrlKey || e.metaKey || e.key !== "/") return;
      e.preventDefault();
      open();
    });
    if (location.hash === "#search") {
      open();
      history.replaceState(null, "", location.pathname + location.search);
    }
  }
  async function read(section) {
    const res = await fetch(section + "/manifest.json");
    if (!res.ok) throw new Error("Cannot load " + section);
    return res.json();
  }
  Promise.allSettled([read("research"), read("courses")]).then(items => {
    for (const item of items) {
      if (item.status === "fulfilled") collect(item.value);
    }
    init();
  });
})();
