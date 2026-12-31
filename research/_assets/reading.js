/* Local reading and the public export use the same DOM and original SVGs. */
(() => {
  "use strict";
  Site.setup();
  const article = document.querySelector(".article");
  // MathJax SVGs already have a spoken description on their parent.
  article.querySelectorAll('.math-display[aria-label] > svg').forEach(svg => svg.setAttribute("aria-hidden", "true"));
  const sidebar = document.querySelector(".toc");
  const list = document.getElementById("toc-list");
  const headings = [...article.querySelectorAll("h2, h3")];
  const anchors = headings.map((heading, index) => {
    if (!heading.id) heading.id = "sec-" + (index + 1);
    const li = document.createElement("li");
    li.className = "toc-" + heading.localName;
    const link = document.createElement("a");
    link.href = "#" + heading.id;
    link.textContent = heading.textContent.trim();
    li.append(link);
    list.append(li);
    return link;
  });
  if (anchors.length) {
    sidebar.querySelector(".toc-heading").textContent = "本页目录";
    Site.readerMenu(sidebar, "本页目录", () => {
      const current = list.querySelector("[aria-current]");
      if (current) list.scrollTop = current.offsetTop - list.clientHeight * .4;
    });
    Site.progress(article, headings, anchors);
  } else sidebar.hidden = true;

  function overlay(svg, type) {
    const shape = document.createElementNS(svg.namespaceURI, type);
    shape.classList.add("diagram-playhead");
    shape.setAttribute("aria-hidden", "true");
    svg.append(shape);
    return shape;
  }
  // Read panel and connector geometry from the figure, never from CSS pixels.
  function schedule(svg) {
    const markers = [...svg.querySelectorAll(".s-panel")].map(panel => {
      const bounds = panel.getBBox();
      const marker = overlay(svg, "path");
      marker.setAttribute("d", "M-5 0h10L0 7Z M0 7v" + (bounds.height - 7));
      marker.setAttribute("fill", "var(--red)");
      marker.setAttribute("stroke", "var(--red)");
      marker.setAttribute("stroke-width", "1.6");
      return { marker, bounds };
    });
    return phase => {
      for (const { marker, bounds } of markers) {
        const x = bounds.x + 12 + phase * (bounds.width - 24);
        marker.setAttribute("transform", "translate(" + x + " " + bounds.y + ")");
      }
    };
  }
  function transfer(svg) {
    const paths = [...svg.querySelectorAll(".s-arrow")].map(route => {
      const dot = overlay(svg, "circle");
      dot.setAttribute("r", "4");
      dot.setAttribute("stroke", "var(--paper)");
      dot.setAttribute("fill", "var(--red)");
      return { route, dot, length: route.getTotalLength() };
    });
    return phase => {
      for (const { route, dot, length } of paths) {
        const point = route.getPointAtLength(phase * length);
        dot.setAttribute("cx", point.x);
        dot.setAttribute("cy", point.y);
      }
    };
  }
  for (const svg of article.querySelectorAll("svg[data-motion]")) {
    const isSchedule = svg.dataset.motion === "schedule";
    const title = isSchedule ? "调度时间线" : "数据流向";
    const step = isSchedule ? schedule(svg) : transfer(svg);
    const controls = document.createElement("div");
    controls.className = "diagram-tools";
    const toggle = document.createElement("button");
    toggle.className = "icon-btn";
    const timeline = document.createElement("input");
    timeline.type = "range";
    timeline.max = "1000";
    timeline.setAttribute("aria-label", title + "示意进度");
    controls.append(toggle, timeline, title + "示意");
    svg.closest(".figure-scroll").after(controls);

    let phase = 0;
    function render(value) {
      phase = value;
      timeline.value = Math.round(phase * 1000);
      timeline.setAttribute("aria-valuetext", Math.round(phase * 100) + "%");
      step(phase);
    }
    const player = Site.player(toggle, title, (el, time, dt) => {
      render((phase + dt / (isSchedule ? 12 : 2.8)) % 1);
    }, 24);
    player.observe(svg);
    timeline.oninput = () => {
      player.pause();
      render(timeline.valueAsNumber / 1000);
    };
    render(0);
  }
})();
