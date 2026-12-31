/* Shared by the local library, blog export and the six course readers. */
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
    root.dataset.theme = dark ? "dark" : "light";
    const toggle = document.getElementById("theme-toggle");
    if (toggle) {
      toggle.innerHTML = icon(dark ? "sun" : "moon");
      toggle.title = dark ? "切换浅色模式" : "切换深色模式";
      toggle.setAttribute("aria-label", toggle.title);
    }
    window.dispatchEvent(new Event("themechange"));
  }
  function sync() { theme(read(key) || read("blog-theme")); }
  sync();
  darkMode.addEventListener("change", sync);
  window.addEventListener("storage", e => { if (e.key === key) sync(); });
  window.addEventListener("pageshow", e => { if (e.persisted) sync(); });
  function setup() {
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
  function dismiss(dialog) {
    dialog.addEventListener("click", e => {
      if (e.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
    });
  }
  return { icon, read, save, reduced, setup, dismiss };
})();
