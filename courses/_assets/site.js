/* Canonical copy in the blog’s assets/. Vendored for offline readers. */
const Site = (() => {
  "use strict";
  const paths = {
    sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
    moon: 'M21 14A9.3 9.3 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z',
    orbit: 'M14.2 12a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 1 1 4.4 0ZM3 3c5-5 23 13 18 18S-2 8 3 3Zm18 0C16-2-2 16 3 21S26 8 21 3Z',
    out: 'M5 19 19 5M6 5h13v13',
    arrow: 'M3 12h18m-7-7 7 7-7 7',
    books: 'M3 4h4v16H3zM7 4h4v16H7zM14 5l3.8-1 4 15-3.8 1zM3 8h4',
    book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    picture: 'M4 3.5h16q1 0 1 1v15q0 1-1 1H4q-1 0-1-1v-15q0-1 1-1ZM3 17l5-5 4 4 4-5 5 6M11 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0',
    play: 'M7 4v16l13-8Z',
    pause: 'M8 5v14M16 5v14',
    expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
    filter: 'M3 7h4m5 0h9M3 17h10m5 0h3M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm6 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    list: 'M8 5h13M8 12h13M8 19h13M3 5h1m-1 7h1m-1 7h1',
    close: 'M5 5l14 14M5 19 19 5',
    reset: 'M4 10a8.4 8.4 0 1 1 .7 7M4 4v6h6',
    menu: 'M3 5h18M3 12h18M3 19h18',
    up: 'M12 21V3m-7 7 7-7 7 7',
    back: 'M21 12H3m7-7-7 7 7 7',
    next: 'm9 6 6 6-6 6',
    previous: 'm15 6-6 6 6 6',
    minus: 'M4 12h16',
    plus: 'M4 12h16m-8-8v16',
    fit: 'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5m4-7h10v6H7z',
    github: 'M9 21.6v-3.4c0-.8.2-1.4.7-1.9C6.4 16 3 14.8 3 9.5c0-1.5.5-2.7 1.5-3.8-.2-.5-.7-2 .1-3.7 0 0 1.2-.4 4.1 1.4a13.7 13.7 0 0 1 6.6 0C18.2 1.6 19.4 2 19.4 2c.8 1.7.3 3.2.1 3.7A5.5 5.5 0 0 1 21 9.5c0 5.3-3.4 6.5-6.7 6.8.5.5.7 1.1.7 2v3.3M9 19.6c-4 1.1-4.5-1.1-5.6-2.3-.4-.5-.9-.8-1.4-.9',
    down: 'm6 9 6 6 6-6',
  };
  function icon(name) {
    return '<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>';
  }
  const root = document.documentElement;
  const darkMode = matchMedia("(prefers-color-scheme: dark)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const key = "papers-workspace-theme";
  function read(key) {
    try { return localStorage.getItem(key); }
    catch { return null; } // file:// can disable storage.
  }
  function save(key, value) {
    try { localStorage.setItem(key, value); }
    catch { /* In-memory controls remain usable in private browsing. */ }
  }
  function theme(value) {
    const dark = value ? value === "dark" : darkMode.matches;
    const previous = root.dataset.theme;
    root.dataset.theme = dark ? "dark" : "light";
    const toggle = document.getElementById("theme-toggle");
    if (toggle) {
      toggle.innerHTML = icon(dark ? "sun" : "moon");
      toggle.title = dark ? "切换浅色模式" : "切换深色模式";
      toggle.setAttribute("aria-label", toggle.title);
    }
    if (previous !== root.dataset.theme) window.dispatchEvent(new Event("themechange"));
  }
  function sync() { theme(read(key) || read("blog-theme")); }
  sync();
  darkMode.addEventListener("change", sync);
  window.addEventListener("storage", e => { if (e.key === key) sync(); });
  window.addEventListener("pageshow", e => { if (e.persisted) sync(); });
  function escape(value) {
    return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  }

  function navigation(mast) {
    const { home, section } = mast.dataset;
    const online = Boolean(home);
    const folder = online ? home.replace(/index\.html$/, "") : "";
    const start = home || "index.html";
    const entries = online ? [
      ["home", "首页", start],
      ["research", "论文调研", folder + "research/"],
      ["courses", "课程讲义", folder + "courses/"],
    ] : [
      [section, section === "research" ? "论文调研" : "课程讲义", "index.html"],
      ["archive", "本地归档", "CATALOG.md"],
    ];
    const links = entries.map(([key, label, href]) =>
      '<a href="' + escape(href) + '"' + (key === section ? ' aria-current="page"' : "") + '>' + label + '</a>');
    if (section === "courses") links.push('<button data-lab="wave">交互实验室</button>');
    else if (online) links.push('<a href="' + escape(folder) + 'courses/#experiment">交互实验室</a>');

    const mark = document.querySelector('link[rel="icon"]').getAttribute("href");
    const logo = '<a class="signature" href="' + escape(start) + '"><img alt="" width="44" height="40" src="' +
      escape(mark) + '">Jacko John</a>';
    mast.innerHTML = '<div class="wrap mast-inner">' + logo +
      '<nav id="main-nav" aria-label="主导航">' + links.join("") + '</nav>' +
      '<div class="mast-actions"><a class="icon-btn" aria-label="Jacko John 的 GitHub" title="GitHub" ' +
      'href="https://github.com/Jacko-John" rel="noopener noreferrer" target="_blank">' + icon("github") + '</a>' +
      '<span class="divider"></span><button class="icon-btn" id="theme-toggle" aria-label="切换主题"></button>' +
      '<button class="icon-btn" id="site-menu" aria-controls="main-nav"></button></div></div>';

    const footer = document.querySelector(".colophon");
    if (footer) {
      footer.insertAdjacentHTML("afterbegin", logo);
      footer.insertAdjacentHTML("beforeend", '<a href="#top">回到顶部' + icon("up") + '</a>');
    }
    const nav = document.getElementById("main-nav");
    const menu = document.getElementById("site-menu");
    function expand(active) {
      nav.classList.toggle("open", active);
      menu.setAttribute("aria-label", active ? "关闭导航" : "打开导航");
      menu.setAttribute("aria-expanded", String(active));
      menu.innerHTML = icon(active ? "close" : "menu");
    }
    expand(false);
    menu.onclick = () => {
      expand(!nav.classList.contains("open"));
      if (nav.classList.contains("open")) nav.firstElementChild.focus({ preventScroll: true });
    };
    document.addEventListener("click", e => {
      if (nav.classList.contains("open") && !menu.contains(e.target)) {
        if (nav.contains(e.target)) menu.focus({ preventScroll: true });
        expand(false);
      }
    });
    mast.addEventListener("keydown", e => {
      if (e.key !== "Escape" || !nav.classList.contains("open")) return;
      expand(false);
      menu.focus();
    });
    mast.addEventListener("focusout", e => {
      if (e.relatedTarget && !mast.contains(e.relatedTarget)) expand(false);
    });
    matchMedia("(max-width: 850px)").addEventListener("change", () => expand(false));
  }

  function setup() {
    const bar = document.querySelector(".topbar[data-home]");
    if (bar?.dataset.home) {
      const mark = document.querySelector('link[rel="icon"]').getAttribute("href");
      bar.insertAdjacentHTML("afterbegin", '<a class="signature reader-brand" href="' + escape(bar.dataset.home) +
        '" aria-label="Jacko John 首页"><img width="44" height="40" src="' + escape(mark) +
        '" alt=""><span>Jacko John</span></a>');
    }
    const mast = document.querySelector(".mast[data-section]");
    if (mast) navigation(mast);
    document.querySelectorAll("[data-icon]").forEach(el => { el.outerHTML = icon(el.dataset.icon); });
    const toggle = document.getElementById("theme-toggle");
    if (!toggle) return;
    theme(root.dataset.theme);
    toggle.addEventListener("click", () => {
      theme(root.dataset.theme === "light" ? "dark" : "light");
      save(key, root.dataset.theme);
      save("blog-theme", root.dataset.theme);
    });
  }
  // Reparent the live outline instead of duplicating IDs, focus and selection.
  function readerMenu(sidebar, label, onOpen) {
    const bar = document.querySelector(".topbar");
    const marker = document.createComment("outline");
    sidebar.before(marker);
    const drawer = document.createElement("dialog");
    drawer.className = "reader-menu";
    drawer.setAttribute("aria-label", label);
    drawer.innerHTML = '<div><strong>' + escape(label) + '</strong><button class="icon-btn" aria-label="关闭目录">' +
      icon("close") + '</button></div>';
    document.body.appendChild(drawer);
    dismiss(drawer);
    const menu = document.createElement("button");
    menu.className = "icon-btn menu-toggle";
    menu.setAttribute("aria-label", "打开目录");
    menu.setAttribute("aria-haspopup", "dialog");
    menu.innerHTML = icon("menu");
    bar.prepend(menu);
    menu.onclick = () => {
      drawer.appendChild(sidebar);
      drawer.showModal();
      onOpen();
    };
    drawer.addEventListener("click", e => {
      if (e.target.closest("a, .icon-btn")) drawer.close();
    });
    drawer.onclose = () => marker.after(sidebar);
    matchMedia("(max-width: 960px)").addEventListener("change", () => {
      if (drawer.open) drawer.close();
      onOpen();
    });
  }

  function scrollableFigures(main) {
    const selector = ".code-body, .katex-display, .scroll-table, .math-display, .table-wrap, .figure-scroll, pre";
    const boxes = [...main.querySelectorAll(selector)].filter(box => !box.parentElement.closest(selector));
    const observer = new ResizeObserver(entries => {
      for (const { target } of entries) {
        if (target.scrollWidth > target.clientWidth + 1) target.tabIndex = 0;
        else target.removeAttribute("tabindex");
      }
    });
    boxes.forEach(box => observer.observe(box));
  }

  function progress(main, headings, anchors) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => scrollableFigures(main), { once: true });
    } else scrollableFigures(main);
    const bar = document.querySelector(".topbar");
    const line = document.createElement("div");
    line.className = "progress";
    bar.appendChild(line);
    let last = -1;
    function update() {
      const height = document.documentElement.scrollHeight - innerHeight;
      line.style.transform = "scaleX(" + (height > 0 ? Math.max(0, Math.min(1, scrollY / height)) : 0) + ")";
      if (!anchors.length) return;
      let section = -1;
      const margin = bar.offsetHeight + 45;
      for (let i = 0; i < headings.length; i++) {
        if (headings[i].getBoundingClientRect().top > margin) break;
        section = i;
      }
      if (section === last) return;
      anchors[last]?.removeAttribute("aria-current");
      anchors[section]?.setAttribute("aria-current", "location");
      last = section;
    }
    window.addEventListener("scroll", update, { passive: true });
    new ResizeObserver(update).observe(main);
  }

  // Animate only visible surfaces. Resume at the previous simulation time.
  function player(control, label, draw, fps = 30) {
    const visible = new Set();
    let playing = !reduced.matches;
    let request, last, time = 0;
    function tick(now) {
      const elapsed = now - last;
      if (elapsed >= 1000 / fps - 1) {
        const dt = Math.min(elapsed, 90) / 1000;
        time += dt;
        last = now;
        for (const target of visible) draw(target, time, dt);
      }
      request = requestAnimationFrame(tick);
    }
    function update() {
      cancelAnimationFrame(request);
      if (!playing || !visible.size || document.hidden || document.querySelector("dialog[open]")) return;
      last = performance.now();
      request = requestAnimationFrame(tick);
    }
    function toggle(value) {
      playing = value;
      control.title = (playing ? "暂停" : "播放") + label;
      control.setAttribute("aria-label", control.title);
      control.innerHTML = icon(playing ? "pause" : "play");
      update();
    }
    const observer = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      update();
    });
    control.onclick = () => toggle(!playing);
    reduced.addEventListener("change", () => toggle(!reduced.matches));
    document.addEventListener("visibilitychange", update);
    new MutationObserver(update).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
    toggle(playing);
    return {
      observe(el) { observer.observe(el); },
      unobserve(el) { observer.unobserve(el); visible.delete(el); update(); },
      get playing() { return playing; },
      pause() { toggle(false); },
    };
  }
  function dismiss(dialog) {
    dialog.addEventListener("click", e => {
      if (e.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
    });
  }
  return { icon, escape, read, save, reduced, setup, dismiss, player, readerMenu, progress };
})();
