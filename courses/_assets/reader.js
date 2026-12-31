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
  const drawer = document.createElement("dialog");
  drawer.className = "reader-menu";
  drawer.setAttribute("aria-label", "讲义目录");
  drawer.innerHTML = '<div><strong>讲义目录</strong><button class="icon-btn" aria-label="关闭目录">' + icon("close") + '</button></div>';
  document.body.appendChild(drawer);
  Site.dismiss(drawer);
  const menu = document.createElement("button");
  menu.className = "icon-btn menu-toggle";
  menu.setAttribute("aria-label", "打开目录");
  menu.innerHTML = icon("menu");
  topbar.prepend(menu);
  menu.onclick = () => {
    drawer.appendChild(sidebar);
    drawer.showModal();
    centerCurrent();
  };
  drawer.addEventListener("click", e => {
    if (e.target.closest("a, .icon-btn")) drawer.close();
  });
  drawer.onclose = () => { main.before(sidebar); centerCurrent(); };
  matchMedia("(max-width: 960px)").addEventListener("change", () => {
    if (drawer.open) drawer.close();
    centerCurrent();
  });

  const progress = document.createElement("div");
  progress.className = "progress";
  topbar.appendChild(progress);
  let last = -1;
  function update() {
    const height = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = "scaleX(" + (height > 0 ? Math.min(1, scrollY / height) : 0) + ")";
    if (!anchors.length) return;
    let section = -1;
    const margin = topbar.offsetHeight + 45;
    for (let i = 0; i < headings.length; i++) {
      if (headings[i].getBoundingClientRect().top <= margin) section = i;
      else break;
    }
    if (section === last) return;
    anchors[last]?.removeAttribute("aria-current");
    anchors[section]?.setAttribute("aria-current", "location");
    last = section;
  }
  window.addEventListener("scroll", update, { passive: true });
  new ResizeObserver(update).observe(main);
  if (location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    target?.scrollIntoView();
  }

  // Keep the AI systems viewer with zoom, pan and next/previous controls.
  if (!topbar.querySelector(".mode-switch") && main.querySelector("figure img:not(.no-zoom)")) {
    const viewer = document.createElement("dialog");
    viewer.className = "image-viewer";
    viewer.setAttribute("aria-label", "放大配图");
    viewer.innerHTML = '<button class="icon-btn" aria-label="关闭图片">' + icon("close") + '</button><img alt="">';
    const picture = viewer.querySelector("img");
    viewer.onclick = () => viewer.close();
    document.body.appendChild(viewer);
    main.querySelectorAll("figure img:not(.no-zoom)").forEach(img => {
      if (img.closest("a")) return;
      const zoom = document.createElement("button");
      zoom.className = "zoom";
      zoom.setAttribute("aria-label", "放大图片 " + img.alt);
      img.before(zoom);
      zoom.appendChild(img);
      zoom.onclick = () => {
        picture.src = img.currentSrc || img.src;
        picture.alt = img.alt;
        viewer.showModal();
      };
    });
  }
})();
