/* One reader for all lectures. CHAPTERS and GROUPS belong to the course's
   own assets/app.js so the offline reader and export use the same order. */
(() => {
  "use strict";
  const { icon } = Site;
  const topbar = document.querySelector(".topbar");
  const main = document.querySelector(".content");
  const file = location.pathname.split("/").pop() || "index.html";
  const index = CHAPTERS.findIndex(c => c.href === file);
  const home = document.body.classList.contains("course-home");
  const crumb = topbar.querySelector(".crumb");
  const heading = topbar.querySelector(".home");
  heading.textContent = heading.textContent.split(" · ")[0];
  if (!topbar.querySelector(".back-courses")) {
    topbar.insertAdjacentHTML("afterbegin", '<a class="back-courses" href="../index.html">← 全部课程</a>');
  }
  topbar.insertAdjacentHTML("beforeend", '<button id="theme-toggle" class="icon-btn" aria-label="切换主题"></button>');
  Site.setup();

  function tabs(nav) {
    const buttons = nav.querySelectorAll("button");
    function show(selected) {
      buttons.forEach(button => {
        const visible = selected === button;
        button.setAttribute("aria-pressed", String(visible));
        document.getElementById(button.getAttribute("aria-controls")).hidden = !visible;
      });
    }
    buttons.forEach(button => { button.onclick = () => show(button); });
    show(buttons[0]);
  }

  if (home) {
    const slug = main.querySelector("[data-plate]").dataset.plate;
    main.querySelector(".eyebrow").textContent = Plates.titles[slug];
    main.querySelector("[data-lab] span").textContent = Labs.name(slug) + "实验";
    const switcher = main.querySelector(".course-tabs");
    switcher.querySelector("button").insertAdjacentHTML("beforeend", "<small>" + CHAPTERS.length + "</small>");
    tabs(switcher);
    main.querySelectorAll(".card").forEach(link => link.insertAdjacentHTML("beforeend", icon("arrow")));
    Plates.mount(main);
    Labs.bind();
    return;
  }

  if (main.querySelector(".trial")) Labs.bind();
  main.querySelectorAll("table").forEach(table => {
    const box = document.createElement("div");
    box.className = "scroll-table";
    table.before(box);
    box.appendChild(table);
  });
  const sidebar = document.querySelector(".sidebar");
  const list = document.getElementById("chapters");
  const toc = document.getElementById("toc");
  const headings = [...main.querySelectorAll("h2")];
  const current = CHAPTERS[index];
  if (current) {
    crumb.textContent = current.num + "　" + current.title;
    const prev = CHAPTERS[index - 1], next = CHAPTERS[index + 1];
    const pager = main.querySelector(".pager") || main.appendChild(document.createElement("nav"));
    pager.className = "pager";
    pager.setAttribute("aria-label", "相邻章节");
    for (const [item, side] of [[prev, "prev"], [next, "next"]]) {
      const link = document.createElement("a");
      link.className = side;
      link.href = item ? item.href : "index.html";
      const title = item ? item.num + " " + item.title : "返回目录";
      link.textContent = side === "prev" ? "← " + title : title + " →";
      pager.appendChild(link);
    }
  }
  CHAPTERS.forEach((chapter, i) => {
    if (GROUPS[chapter.num]) {
      const group = document.createElement("li");
      group.className = "nav-group";
      group.textContent = GROUPS[chapter.num];
      list.appendChild(group);
    }
    const link = document.createElement("a");
    link.href = chapter.href;
    const num = document.createElement("span");
    num.className = "num";
    num.textContent = chapter.num;
    link.append(num, chapter.title);
    if (i === index) link.setAttribute("aria-current", "page");
    list.appendChild(document.createElement("li")).appendChild(link);
  });

  const anchors = [];
  if (toc && headings.length) {
    const box = toc.closest(".toc");
    box.id = "outline";
    headings.forEach((h, i) => {
      if (!h.id) h.id = "s" + i;
      const link = document.createElement("a");
      link.href = "#" + h.id;
      // Keep a plain, single copy of each math expression after KaTeX renders.
      const copy = h.cloneNode(true);
      copy.querySelectorAll(".katex-mathml").forEach(el => el.remove());
      link.textContent = copy.textContent.trim().replaceAll("$", "");
      toc.appendChild(document.createElement("li")).appendChild(link);
      anchors.push(link);
    });
    sidebar.insertAdjacentHTML("afterbegin", '<nav class="side-tabs" aria-label="讲义导航">' +
      '<button aria-controls="chapters">全部章节</button><button aria-controls="outline">本页目录</button></nav>');
    sidebar.querySelectorAll("h4").forEach(h => h.remove());
    tabs(sidebar.querySelector(".side-tabs"));
  }
  const active = list.querySelector("[aria-current]");
  function centerCurrent() {
    if (!active || list.hidden || active.offsetTop + active.offsetHeight <= list.clientHeight) return;
    const target = active.offsetTop - list.clientHeight * 0.45;
    const first = [...list.children].find(li => li.offsetTop >= target);
    if (first) list.scrollTop = first.offsetTop;
  }
  centerCurrent();
  Site.readerMenu(sidebar, "讲义目录", centerCurrent);
  Site.progress(main, headings, anchors);
  if (location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    target?.scrollIntoView();
  }

  function illustrations() {
    const images = [...main.querySelectorAll("figure img:not(.no-zoom)")].filter(img => !img.closest("a,button"));
    if (!images.length) return;

    const viewer = document.createElement("dialog");
    viewer.className = "img-lightbox";
    viewer.setAttribute("aria-label", "讲义插图");
    function tool(action, name, title) {
      return '<button class="icon-btn" data-act="' + action + '" title="' + title + '" aria-label="' +
        title + '">' + icon(name) + '</button>';
    }
    viewer.innerHTML = '<div class="lb-topbar"><span class="lb-counter" aria-live="polite"></span>' +
      '<span class="lb-help">滚轮缩放 · 拖动平移 · 左右键翻图</span>' +
      '<a class="lb-raw" target="_blank" rel="noopener">原图 ' + icon("out") + '</a>' +
      tool("close", "close", "关闭图片") + '</div><div class="lb-stage"><img alt="" draggable="false"></div>' +
      '<div class="lb-caption"></div><div class="lb-controls">' + tool("prev", "previous", "上一张") +
      '<div>' + tool("out", "minus", "缩小") + '<span class="lb-zoom-label">100%</span>' +
      tool("in", "plus", "放大") + tool("reset", "fit", "适应屏幕") + '</div>' +
      tool("next", "next", "下一张") + '</div>';
    document.body.append(viewer);
    const find = name => viewer.querySelector(name);
    const stage = find(".lb-stage"), image = find(".lb-stage img");
    const points = new Map();
    let current, scale = 1, tx = 0, ty = 0;
    let start, pinched;
    const bound = (v, limit) => Math.max(-limit, Math.min(limit, v));

    function transform() {
      tx = bound(tx, Math.max(0, (image.offsetWidth * scale - stage.clientWidth) / 2));
      ty = bound(ty, Math.max(0, (image.offsetHeight * scale - stage.clientHeight) / 2));
      image.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + scale + ")";
      find(".lb-zoom-label").textContent = Math.round(scale * 100) + "%";
      stage.classList.toggle("zoomed", scale > 1);
    }
    function zoom(value, point) {
      const next = Math.min(5, Math.max(.6, value));
      if (point) {
        const box = stage.getBoundingClientRect();
        const x = point.clientX - box.left - box.width / 2;
        const y = point.clientY - box.top - box.height / 2;
        tx = x - (x - tx) * next / scale;
        ty = y - (y - ty) * next / scale;
      }
      scale = next;
      transform();
    }
    function show(index) {
      current = (index + images.length) % images.length;
      const source = images[current];
      image.src = source.currentSrc || source.src;
      image.alt = source.alt;
      find(".lb-raw").href = image.src;
      find(".lb-counter").textContent = "图 " + (current + 1) + " / " + images.length;
      const caption = source.closest("figure").querySelector("figcaption");
      find(".lb-caption").replaceChildren(caption ? caption.cloneNode(true) : source.alt);
      tx = ty = 0;
      zoom(1);
    }
    const actions = {
      close: () => viewer.close(),
      next: () => show(current + 1),
      prev: () => show(current - 1),
      in: () => zoom(scale * 1.3),
      out: () => zoom(scale / 1.3),
      reset: () => zoom(1),
    };
    for (const btn of viewer.querySelectorAll("[data-act]")) {
      btn.onclick = actions[btn.dataset.act];
      if (images.length === 1 && ["next", "prev"].includes(btn.dataset.act)) btn.disabled = true;
    }
    const keys = { ArrowLeft: "prev", ArrowRight: "next", "=": "in", "+": "in", "-": "out", "0": "reset" };
    viewer.onkeydown = e => {
      if (e.ctrlKey || e.metaKey || !Object.hasOwn(keys, e.key)) return;
      e.preventDefault();
      actions[keys[e.key]]();
    };
    stage.addEventListener("wheel", e => {
      e.preventDefault();
      zoom(scale * Math.exp(-bound(e.deltaY, 90) * .003), e);
    }, { passive: false });

    function distance() {
      const [a, b] = points.values();
      return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
    }
    stage.onpointerdown = e => {
      if (e.button !== 0) return;
      if (!points.size) { start = e; pinched = false; }
      else pinched = true;
      points.set(e.pointerId, e);
      stage.setPointerCapture(e.pointerId);
    };
    stage.onpointermove = e => {
      const previous = points.get(e.pointerId);
      if (!previous) return;
      const gap = points.size === 2 ? distance() : 0;
      points.set(e.pointerId, e);
      if (gap) {
        const [a, b] = points.values();
        zoom(scale * distance() / gap, {
          clientX: (a.clientX + b.clientX) / 2,
          clientY: (a.clientY + b.clientY) / 2,
        });
      } else if (scale > 1) {
        tx += e.clientX - previous.clientX;
        ty += e.clientY - previous.clientY;
        transform();
      }
    };
    stage.onpointerup = e => {
      if (!points.delete(e.pointerId) || points.size || pinched) return;
      const dx = e.clientX - start.clientX, dy = e.clientY - start.clientY;
      if (Math.hypot(dx, dy) < 6) {
        if (start.target === image) zoom(scale > 1 ? 1 : 2, e);
        else viewer.close();
      } else if (scale <= 1 && Math.abs(dx) > Math.max(54, 2 * Math.abs(dy))) {
        show(current + (dx < 0 ? 1 : -1));
      }
    };
    stage.onlostpointercapture = e => points.delete(e.pointerId);
    viewer.onclose = () => points.clear();
    new ResizeObserver(transform).observe(stage);
    images.forEach((img, i) => {
      const button = document.createElement("button");
      button.className = "zoom";
      button.setAttribute("aria-label", "放大插图 " + (img.alt || i + 1));
      button.setAttribute("aria-haspopup", "dialog");
      img.before(button);
      button.append(img);
      button.onclick = () => { show(i); viewer.showModal(); };
    });
  }
  illustrations();
})();
