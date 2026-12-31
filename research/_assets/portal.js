/* The index is embedded in the page so search also works over file://. */
(() => {
  "use strict";
  Site.setup();
  const { icon, escape } = Site;
  const data = window.WORKSPACE_DATA;
  const byId = id => document.getElementById(id);
  const search = byId("search-input"), topic = byId("topic-filter"), status = byId("status-filter");
  const reset = byId("reset-btn"), selection = byId("matches");
  let tag = "";
  topic.hidden = !data.topics.length || (data.topics.length === 1 && !data.papers.length);
  status.hidden = !data.papers.length;
  for (const t of data.topics) topic.add(new Option(t.title, t.id));

  function link(href, label, external = false) {
    if (!href) return "";
    return '<a href="' + escape(href) + '"' + (external ? ' target="_blank" rel="noopener"' : "") + '>' +
      escape(label) + icon(external ? "out" : "arrow") + '</a>';
  }
  function tags(list) {
    return list.map(t => '<button class="tag" data-tag="' + escape(t) + '" aria-pressed="' + (tag === t) +
      '">#' + escape(t) + '</button>').join("");
  }
  function sources(list) {
    if (!list.length) return "";
    return '<details class="sources"><summary>参考资料 · ' + list.length + '</summary>' + list.map(s => {
      const metadata = [s.pages && s.pages + " 页", s.size].filter(Boolean).join(" · ");
      return '<div><strong>' + escape(s.title) + '</strong><p>' + escape(metadata) + '</p>' +
        (s.href ? link(s.href, s.link_label, true) : '<span>本地归档，正文保留页码</span>') +
        (s.note ? '<p>' + escape(s.note) + '</p>' : "") + '</div>';
    }).join("") + '</details>';
  }
  function outline(t, terms) {
    const hits = t.sections.filter(s => terms.every(word => s.title.toLowerCase().includes(word)));
    const chapters = hits.length ? hits : t.sections;
    if (!chapters.length) return "";
    return '<nav class="outline" aria-label="' + escape(t.title) + ' 章节">' + chapters.map(s => {
      const number = String(t.sections.indexOf(s) + 1).padStart(2, "0");
      const title = s.title.replace(/^\d+[.、]\s*/, "");
      return '<a href="' + escape(t.survey_href + "#" + s.anchor) + '"><span>' + number + '</span><b>' +
        escape(title) + '</b>' + icon("next") + '</a>';
    }).join("") + '</nav>';
  }
  function topicItem(t, terms) {
    const title = t.survey_href ? '<a href="' + escape(t.survey_href) + '">' + escape(t.title) + '</a>' : escape(t.title);
    const related = t.papers.length ? '<button data-related="' + escape(t.id) + '">关联论文 · ' + t.papers.length + '</button>' : "";
    const meta = [t.status_label, t.updated_at, t.sections.length && t.sections.length + " 节"].filter(Boolean);
    return '<article class="topic"><div class="abstract"><div class="eyebrow">专题综述</div>' +
      '<h3>' + title + '</h3><div class="metadata">' + escape(meta.join("　·　")) + '</div><p>' +
      escape(t.summary) + '</p><div class="tags">' + tags(t.tags) + '</div><div class="links">' +
      link(t.survey_href, "阅读全文") + related + '</div>' + sources(t.sources) + '</div>' + outline(t, terms) + '</article>';
  }
  function paperItem(p) {
    const meta = [p.status_label, p.year, p.venue, p.arxiv_id && "arXiv " + p.arxiv_id].filter(Boolean);
    const topics = p.topics.map(t => t.survey_href ? link(t.survey_href, t.title) :
      '<button data-related="' + escape(t.id) + '">' + escape(t.title) + '</button>').join("");
    const pdf = link(p.pdf_href, p.pdf_label + (p.pages ? " · " + p.pages + " 页" : ""), true);
    return '<article class="paper"><div class="metadata">' + escape(meta.join("　·　")) + '</div><h3>' +
      escape(p.short_title || p.title) + '</h3>' + (p.short_title ? '<p>' + escape(p.title) + '</p>' : "") +
      '<div class="metadata">' + escape(p.authors.join(", ")) + '</div><p>' + escape(p.tldr) + '</p>' +
      '<div class="tags">' + tags(p.tags) + '</div><div class="links">' + link(p.reading_href, "阅读精讲") +
      pdf + link(p.url, p.url_label, true) + topics + '</div></article>';
  }
  function render() {
    const query = search.value.trim().toLowerCase();
    const terms = query ? query.split(/\s+/) : [];
    function matches(item, fields) {
      if (tag && !item.tags.includes(tag)) return false;
      const text = [item.id, item.title, ...item.tags, ...fields].join(" ").toLowerCase();
      return terms.every(t => text.includes(t));
    }
    const topics = data.topics.filter(t => (!topic.value || t.id === topic.value) &&
      matches(t, [t.summary, ...t.sources.map(s => s.title + " " + s.note), ...t.sections.map(s => s.title)]));
    const papers = data.papers.filter(p => (!status.value || p.status === status.value) &&
      (!topic.value || p.topics.some(t => t.id === topic.value)) &&
      matches(p, [p.short_title, ...p.authors, p.year, p.venue, p.tldr, p.arxiv_id]));
    reset.hidden = !(tag || query || topic.value || status.value);
    const stats = [tag && "#" + tag, topics.length && topics.length + " 个专题", papers.length && papers.length + " 篇论文"];
    selection.textContent = topics.length || papers.length ? stats.filter(Boolean).join("　/　") :
      reset.hidden ? "还没有公开的调研。" : "没有匹配的内容，试试更短的关键词。";
    byId("topics-container").innerHTML = topics.map(t => topicItem(t, terms)).join("");
    byId("papers-section").hidden = !data.papers.length;
    byId("papers-container").innerHTML = papers.map(paperItem).join("") || "<p>没有符合条件的论文。</p>";
  }
  search.oninput = topic.onchange = status.onchange = render;
  reset.onclick = () => {
    search.value = tag = topic.value = status.value = "";
    render();
    search.focus();
  };
  document.addEventListener("click", e => {
    const token = e.target.closest("[data-tag]");
    const related = e.target.closest("[data-related]");
    if (token) {
      tag = tag === token.dataset.tag ? "" : token.dataset.tag;
      render();
      const next = [...document.querySelectorAll("[data-tag]")].find(el => el.dataset.tag === token.dataset.tag);
      next?.focus({ preventScroll: true });
    }
    if (related) {
      topic.value = related.dataset.related;
      search.value = tag = status.value = "";
      render();
      byId("papers-section").scrollIntoView();
    }
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "/" || e.target.matches("input, select") || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    search.focus();
  });
  render();
})();
