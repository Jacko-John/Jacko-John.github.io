/* Papers Workspace — Shared Reading Behavior (file:// safe, zero dependencies) */
(function () {
  "use strict";

  var STORAGE_KEY = "papers-workspace-theme";

  function readSavedTheme() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch (_err) {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch (_err) {
      /* Ignore storage restriction on strict file:// origins */
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    var btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.textContent = theme === "dark" ? "☀ 浅色" : "☾ 深色";
      btn.setAttribute("aria-label", theme === "dark" ? "切换浅色模式" : "切换深色模式");
    }
  }

  function initTheme() {
    var saved = readSavedTheme();
    var prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(saved || (prefersDark ? "dark" : "light"));

    var btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.addEventListener("click", function () {
        var current = document.documentElement.getAttribute("data-theme") || "light";
        var next = current === "dark" ? "light" : "dark";
        applyTheme(next);
        saveTheme(next);
      });
    }
  }

  function buildToc() {
    var tocList = document.getElementById("toc-list");
    var article = document.querySelector(".article");
    if (!tocList || !article) return;

    var headings = article.querySelectorAll("h2, h3");
    if (headings.length === 0) {
      var aside = tocList.closest(".toc");
      if (aside) aside.style.display = "none";
      return;
    }

    var links = [];
    headings.forEach(function (heading, index) {
      if (!heading.id) {
        heading.id = "sec-" + (index + 1);
      }
      var li = document.createElement("li");
      li.className = heading.tagName === "H3" ? "toc-h3" : "toc-h2";

      var a = document.createElement("a");
      a.href = "#" + heading.id;
      a.textContent = heading.textContent.trim();
      li.appendChild(a);
      tocList.appendChild(li);
      links.push({ id: heading.id, el: a });
    });

    if (!("IntersectionObserver" in window)) return;

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          links.forEach(function (item) {
            item.el.classList.toggle("active", item.id === entry.target.id);
          });
        });
      },
      { rootMargin: "-72px 0px -70% 0px", threshold: 0 }
    );

    headings.forEach(function (heading) {
      observer.observe(heading);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      initTheme();
      buildToc();
    });
  } else {
    initTheme();
    buildToc();
  }
})();
