/* 页面逻辑：语言切换 + 按 data.js 渲染论文和动态。一般不需要改。 */
(function () {
  "use strict";

  const STORE_KEY = "lang";

  function getLang() {
    let saved = null;
    try { saved = localStorage.getItem(STORE_KEY); } catch (e) {}
    if (saved === "en" || saved === "zh") return saved;
    const nav = (navigator.language || "en").toLowerCase();
    return nav.startsWith("zh") ? "zh" : "en";
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  function fill(str, vars) {
    return str.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  }

  const counts = {
    total: PAPERS.length,
    lead: PAPERS.filter((p) => p.role === "first" || p.role === "cofirst").length,
    balance: PAPERS.filter((p) => p.topic === "balance").length,
    gait: PAPERS.filter((p) => p.topic === "gait").length,
    assist: PAPERS.filter((p) => p.topic === "assist").length,
    ptotal: PATENTS.length,
    pgranted: PATENTS.filter((x) => x.status === "granted").length,
    pinvention: PATENTS.filter((x) => x.type === "invention").length,
    putility: PATENTS.filter((x) => x.type === "utility").length
  };

  function patentItem(x, lang, showYear) {
    const t = I18N[lang];
    const num = [`${t["patent.app"]} ${esc(x.app)}`];
    if (x.pub) num.push(`${t[x.type === "utility" ? "patent.grantno" : "patent.pub"]} ${esc(x.pub)}`);
    const holder = "";
    const first = x.first ? `<span class="role">${t["role.firstinv"]}</span>` : "";
    return `<li class="paper">
      ${showYear ? `<span class="paper-year">${x.year}</span>` : ""}
      <div class="paper-body">
        <span class="paper-title">${x[lang]}</span>
        <span class="paper-meta">${num.join(" · ")}${holder}</span>
        <span class="paper-tags"><span class="abbr">${t["ptype." + x.type]}</span><span class="status-tag ${x.status}">${t["patent." + x.status]}</span>${first}</span>
      </div>
    </li>`;
  }

  let patentFilter = "all";

  function authorsHTML(authors) {
    return esc(authors).replace(/S\. Zhang(#?)/, '<b class="me">S. Zhang$1</b>');
  }

  function linksHTML(p) {
    const items = [];
    if (p.doi) items.push(`<a href="https://doi.org/${esc(p.doi)}" target="_blank" rel="noopener">DOI</a>`);
    if (p.pdf) items.push(`<a href="${esc(p.pdf)}" target="_blank" rel="noopener">PDF</a>`);
    if (p.code) items.push(`<a href="${esc(p.code)}" target="_blank" rel="noopener">Code</a>`);
    if (p.video) items.push(`<a href="${esc(p.video)}" target="_blank" rel="noopener">Video</a>`);
    return items.length ? `<span class="paper-links">${items.join("")}</span>` : "";
  }

  function paperItem(p, lang, withRole) {
    const t = I18N[lang];
    const role = withRole && p.role ? `<span class="role">${t["role." + p.role]}</span>` : "";
    const award = p.award ? `<span class="award">${t["award." + p.award]}</span>` : "";
    return `<li class="paper">
      <span class="paper-year">${p.year}</span>
      <div class="paper-body">
        <span class="paper-title">${esc(p.title)}</span>
        <span class="paper-meta">${authorsHTML(p.authors)} · <i>${esc(p.venue)}</i></span>
        <span class="paper-tags"><span class="abbr">${esc(p.abbr)}</span>${role}${award}${linksHTML(p)}</span>
      </div>
    </li>`;
  }

  function researchCard(r, lang) {
    const t = I18N[lang];
    const p = PAPERS.find((x) => x.doi === r.doi);
    if (!p) return "";
    const role = p.role ? `<span class="role">${t["role." + p.role]}</span>` : "";
    return `<li class="rcard">
      <figure class="rcard-fig">
        <a href="${esc(r.fig)}" target="_blank" rel="noopener"><img src="${esc(r.fig)}" alt="${esc(p.title)}" loading="lazy"></a>
        <figcaption>${t["fig.from"]}: ${esc(p.abbr)} ${p.year}</figcaption>
      </figure>
      <div class="rcard-body">
        <span class="rcard-year">${p.year}</span>
        <h4 class="rcard-title">${esc(p.title)}</h4>
        <span class="paper-meta">${authorsHTML(p.authors)} · <i>${esc(p.venue)}</i></span>
        <div class="abs">
          <span class="abs-label">${t["abs.label"]}</span>
          <p class="abs-text" lang="en">${esc(r.abstract)}</p>
          <button type="button" class="abs-toggle" data-more="${t["abs.more"]}" data-less="${t["abs.less"]}">${t["abs.more"]}</button>
        </div>
        <span class="paper-tags"><span class="abbr">${esc(p.abbr)}</span>${role}${linksHTML(p)}</span>
      </div>
    </li>`;
  }

  let currentFilter = "all";

  function render(lang) {
    const t = I18N[lang];
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    const pageKey = { publications: "pubs.page.title", patents: "patents.page.title", research: "research.page.title" }[document.body.dataset.page];
    document.title = pageKey ? `${t[pageKey]} · ${lang === "zh" ? "张石生" : "Shisheng Zhang"}` : t["meta.title"];

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n;
      if (t[key] !== undefined) el.innerHTML = fill(t[key], { ...counts, n: counts[el.dataset.n] });
    });

    document.querySelectorAll("[data-lang-btn]").forEach((b) => {
      const on = b.dataset.langBtn === lang;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });

    const sel = document.getElementById("selected-papers");
    if (sel) sel.innerHTML = PAPERS.filter((p) => p.selected).map((p) => paperItem(p, lang, false)).join("");

    const news = document.getElementById("news-list");
    if (news) news.innerHTML = NEWS.map((n) => `<p><span class="news-date">${esc(n.date)}</span>${n[lang]}</p>`).join("");

    const aw = document.getElementById("awards-list");
    if (aw) aw.innerHTML = AWARDS.map((a) => `<li><span class="h-year">${esc(a.year)}</span><span>${a[lang]}</span></li>`).join("");

    const hp = document.getElementById("home-patents");
    if (hp) hp.innerHTML = PATENTS.filter((x) => x.home).map((x) => patentItem(x, lang, true)).join("");

    const ap = document.getElementById("all-patents");
    if (ap) {
      const list = PATENTS.filter((x) => patentFilter === "all" || x.type === patentFilter);
      const years = [...new Set(list.map((x) => x.year))].sort((a, b) => b - a);
      ap.innerHTML = years.map((y) => `<section class="year-group">
          <h2 class="year">${y}</h2>
          <ol class="paper-list">${list.filter((x) => x.year === y).map((x) => patentItem(x, lang, false)).join("")}</ol>
        </section>`).join("");
      document.querySelectorAll("[data-pfilter]").forEach((b) => {
        const on = b.dataset.pfilter === patentFilter;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
        const c = b.dataset.pfilter === "all" ? counts.ptotal : counts["p" + b.dataset.pfilter];
        b.innerHTML = `${t["pfilter." + b.dataset.pfilter]} <span class="count">${c}</span>`;
      });
    }

    document.querySelectorAll(".rcards[data-topic]").forEach((ol) => {
      ol.innerHTML = RESEARCH.filter((r) => { const p = PAPERS.find((x) => x.doi === r.doi); return p && p.topic === ol.dataset.topic; })
        .map((r) => researchCard(r, lang)).join("");
    });

    const pj = document.getElementById("projects-list");
    if (pj) pj.innerHTML = PROJECTS.map((x) => `<li><span class="h-year">${esc(x.period)}</span><span class="h-body"><span>${x[lang]}</span><span class="h-meta">${t["level." + x.level]} · ${lang === "zh" ? x.role_zh : x.role_en}</span></span></li>`).join("");

    const all = document.getElementById("all-papers");
    if (all) {
      const list = PAPERS.filter((p) => currentFilter === "all" || p.topic === currentFilter);
      const years = [...new Set(list.map((p) => p.year))];
      all.innerHTML = years.map((y) => `<section class="year-group">
          <h2 class="year">${y}</h2>
          <ol class="paper-list">${list.filter((p) => p.year === y).map((p) => paperItem(p, lang, true)).join("")}</ol>
        </section>`).join("");
      document.querySelectorAll("[data-filter]").forEach((b) => {
        const on = b.dataset.filter === currentFilter;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
        const c = b.dataset.filter === "all" ? counts.total : counts[b.dataset.filter];
        b.innerHTML = `${t["filter." + b.dataset.filter]} <span class="count">${c}</span>`;
      });
    }
  }

  let lang = getLang();

  document.addEventListener("click", (e) => {
    const lb = e.target.closest("[data-lang-btn]");
    if (lb) {
      lang = lb.dataset.langBtn;
      try { localStorage.setItem(STORE_KEY, lang); } catch (err) {}
      render(lang);
      return;
    }
    const at = e.target.closest(".abs-toggle");
    if (at) {
      const box = at.closest(".abs");
      const open = box.classList.toggle("open");
      at.textContent = open ? at.dataset.less : at.dataset.more;
      return;
    }
    const pb = e.target.closest("[data-pfilter]");
    if (pb) {
      patentFilter = pb.dataset.pfilter;
      render(lang);
      return;
    }
    const fb = e.target.closest("[data-filter]");
    if (fb) {
      currentFilter = fb.dataset.filter;
      history.replaceState(null, "", currentFilter === "all" ? location.pathname : "#" + currentFilter);
      render(lang);
    }
  });

  const hash = location.hash.replace("#", "");
  if (["balance", "gait", "assist"].includes(hash)) currentFilter = hash;

  render(lang);

  // 研究方向页：内容由脚本生成，渲染后再跳到 #锚点
  if (document.body.dataset.page === "research" && location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) requestAnimationFrame(() => target.scrollIntoView());
  }
})();
