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

    var aside = tocList.closest(".toc");
    var headings = article.querySelectorAll("h2, h3");
    if (headings.length === 0) {
      if (aside) aside.style.display = "none";
      return;
    }

    var links = [];
    var h2Count = 0;
    headings.forEach(function (heading, index) {
      if (!heading.id) {
        heading.id = "sec-" + (index + 1);
      }
      if (heading.tagName === "H2") {
        h2Count += 1;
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

    /* Mobile / tablet collapsible TOC so first screen stays focused on the article */
    if (aside) {
      var headingEl = aside.querySelector(".toc-heading");
      var mq = window.matchMedia ? window.matchMedia("(max-width: 1024px)") : null;
      var toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "toc-toggle";
      toggleBtn.setAttribute("aria-controls", "toc-list");

      var labelSpan = document.createElement("span");
      labelSpan.textContent = "目录" + (h2Count > 0 ? "（" + h2Count + " 节）" : "");
      var caretSpan = document.createElement("span");
      caretSpan.className = "toc-caret";
      caretSpan.setAttribute("aria-hidden", "true");
      toggleBtn.appendChild(labelSpan);
      toggleBtn.appendChild(caretSpan);

      if (headingEl) {
        headingEl.parentNode.replaceChild(toggleBtn, headingEl);
      } else {
        aside.insertBefore(toggleBtn, tocList);
      }

      function setExpanded(open) {
        aside.classList.toggle("is-open", open);
        toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
        caretSpan.textContent = open ? "收起 ▴" : "展开 ▾";
      }

      function syncViewport() {
        var isCompact = mq ? mq.matches : window.innerWidth <= 1024;
        aside.classList.toggle("toc-compact", isCompact);
        if (!isCompact) {
          setExpanded(true);
        } else {
          setExpanded(false);
        }
      }

      toggleBtn.addEventListener("click", function () {
        if (!aside.classList.contains("toc-compact")) return;
        setExpanded(!aside.classList.contains("is-open"));
      });

      tocList.addEventListener("click", function (ev) {
        if (!aside.classList.contains("toc-compact")) return;
        if (ev.target && ev.target.closest("a")) {
          setExpanded(false);
        }
      });

      if (mq) {
        if (typeof mq.addEventListener === "function") {
          mq.addEventListener("change", syncViewport);
        } else if (typeof mq.addListener === "function") {
          mq.addListener(syncViewport);
        }
      }
      syncViewport();
    }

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
