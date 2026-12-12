/* Courses Workspace — Shared Portal Behavior (file:// safe, zero dependencies) */
(function () {
  "use strict";

  var STORAGE_KEY = "papers-workspace-theme";

  function readSavedTheme() {
    try {
      return (
        window.localStorage.getItem(STORAGE_KEY) ||
        window.localStorage.getItem("blog-theme")
      );
    } catch (_err) {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
      window.localStorage.setItem("blog-theme", theme);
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

  var saved = readSavedTheme();
  var prefersDark =
    window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (prefersDark ? "dark" : "light"));

  document.addEventListener("DOMContentLoaded", function () {
    applyTheme(document.documentElement.getAttribute("data-theme") || "light");
    var btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.addEventListener("click", function () {
        var current = document.documentElement.getAttribute("data-theme") || "light";
        var next = current === "dark" ? "light" : "dark";
        applyTheme(next);
        saveTheme(next);
      });
    }

    window.addEventListener("keydown", function (ev) {
      if (ev.key === "/" && document.activeElement && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
        var search = document.getElementById("search-input");
        if (search) {
          ev.preventDefault();
          search.focus();
        }
      }
    });
  });
})();
