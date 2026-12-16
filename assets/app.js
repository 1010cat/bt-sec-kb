(function () {
  "use strict";

  var articles = window.KB_ARTICLES_A || [];
  var categories = window.KB_CATEGORIES || [];
  var tools = window.KB_TOOLS || [];
  var glossary = window.KB_GLOSSARY || [];
  var commands = window.KB_COMMANDS || [];
  var protocols = window.KB_PROTOCOLS || [];

  var view = document.getElementById("view");
  var searchInput = document.getElementById("search-input");
  var sidebar = document.getElementById("sidebar");
  var scrim = document.getElementById("scrim");
  var menuBtn = document.getElementById("menu-btn");
  var toastEl = document.getElementById("toast");
  var clockEl = document.getElementById("clock");
  var progressEl = document.getElementById("progress");
  var backTopEl = document.getElementById("back-top");

  var state = { query: "", category: null, route: "home", toolKind: "", cmdGroup: "", protoLayer: "", protoQuery: "" };
  var toastTimer = null;

  var navCount = document.getElementById("nav-kb-count");
  if (navCount) navCount.textContent = String(articles.length);

  var navProtoCount = document.getElementById("nav-proto-count");
  if (navProtoCount) navProtoCount.textContent = String(protocols.length);

  var catById = new Map(categories.map(function (c) { return [c.id, c]; }));
  var categoryIds = new Set(categories.map(function (c) { return c.id; }));

  function cat(id) {
    return catById.get(id) || categories[0] || { id: "bt", name: "未分类", color: "#2ee6c6" };
  }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[ch];
    });
  }

  function hlText(text, terms) {
    if (!terms || !terms.length) return esc(text);
    var safe = esc(text);
    var re = new RegExp(
      terms.map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|"),
      "gi"
    );
    return safe.replace(re, function (m) { return "<mark>" + m + "</mark>"; });
  }

  function fmtDate(iso) {
    if (!iso) return "";
    return String(iso).replace(/-/g, ".");
  }

  function articleIndex() {
    var map = new Map();
    articles.forEach(function (a) {
      var holder = document.createElement("div");
      holder.innerHTML = a.body;
      map.set(
        a.id,
        (a.title + " " + a.summary + " " + a.tags.join(" ") + " " + holder.textContent).toLowerCase()
      );
    });
    return map;
  }

  var articleText = articleIndex();

  function termsOf(query) {
    return String(query)
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
  }

  function matches(text, terms) {
    if (!terms.length) return true;
    return terms.every(function (t) { return text.indexOf(t) !== -1; });
  }

  function toolText(t) {
    return (t.name + " " + t.kind + " " + t.use + " " + t.note).toLowerCase();
  }

  function glossaryText(g) {
    return (g.term + " " + g.def).toLowerCase();
  }

  function protocolText(p) {
    return (p.name + " " + (p.alt || "") + " " + p.port + " " + p.transport + " " + p.layer + " " + p.tag + " " + (p.desc || "") + " " + (p.explain || "") + " " + (p.security || "")).toLowerCase();
  }

  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("show");
    }, 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "readonly");
      area.style.position = "fixed";
      area.style.top = "-1000px";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(area);
      return ok;
    } catch (err) {
      return false;
    }
  }

  function selectCodeText(code) {
    if (!code) return;
    try {
      var range = document.createRange();
      range.selectNodeContents(code);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (err) {
      /* ignore */
    }
  }

  function articleRow(a, index, terms) {
    var ts = Array.isArray(terms) && terms.length && typeof terms[0] === "string" ? terms : null;
    var c = cat(a.cat);
    return (
      '<a class="kb-row" href="#/kb/' + encodeURIComponent(a.id) + '" style="--cat:' + c.color + '">' +
        '<span class="kb-index">' + String(index + 1).padStart(2, "0") + "</span>" +
        '<span class="kb-body">' +
          '<span class="kb-topline">' +
            '<span class="kb-cat">' + esc(c.name) + "</span>" +
            '<span class="kb-date">' + esc(fmtDate(a.updated)) + "</span>" +
          "</span>" +
          "<h3>" + hlText(a.title, ts) + "</h3>" +
          "<p>" + hlText(a.summary, ts) + "</p>" +
          '<span class="kb-tags">' +
            a.tags.map(function (t) { return "<em>" + esc(t) + "</em>"; }).join("") +
          "</span>" +
        "</span>" +
        '<span class="kb-meta"><span>' + a.read + ' min</span><span class="kb-arrow">→</span></span>' +
      "</a>"
    );
  }

  function recentRow(a) {
    var c = cat(a.cat);
    return (
      '<a class="recent-row" href="#/kb/' + encodeURIComponent(a.id) + '">' +
        '<span class="recent-dot" style="background:' + c.color + ';color:' + c.color + '"></span>' +
        '<span class="recent-main"><strong>' + esc(a.title) + "</strong>" +
        "<small>" + esc(c.name) + " · " + a.read + " 分钟</small></span>" +
        '<span class="recent-date">' + esc(fmtDate(a.updated)) + "</span>" +
      "</a>"
    );
  }

  function quickCards() {
    var items = [
      { title: "服务器加固", desc: "管理入口、SSH、Web、数据库与防火墙", href: "#/kb/bt-harden", color: "#2ee6c6", icon: "01" },
      { title: "网站与 HTTPS", desc: "站点、PHP/MySQL、证书与跳转", href: "#/kb/bt-site", color: "#6ba8ff", icon: "02" },
      { title: "Web 漏洞", desc: "SQL 注入、XSS/CSRF 与配置基线", href: "#/kb/web-sqli", color: "#f5bd4f", icon: "03" },
      { title: "应急响应", desc: "日志、取证、遏制与恢复", href: "#/kb/ops-ir", color: "#4ade80", icon: "04" },
      { title: "命令速查", desc: "排查/加固命令，可直接复制", href: "#/commands", color: "#b18cff", icon: "05" }
    ];
    return items.map(function (item) {
      return (
        '<a class="quick-card" href="' + item.href + '" style="--cat:' + item.color + '">' +
          '<span class="q-icon">' + item.icon + "</span>" +
          "<strong>" + esc(item.title) + "</strong>" +
          "<p>" + esc(item.desc) + "</p>" +
        "</a>"
      );
    }).join("");
  }

  function categoryCards() {
    return categories.map(function (c) {
      var n = articles.filter(function (a) { return a.cat === c.id; }).length;
      return (
        '<a class="cat-card" href="#/kb/' + encodeURIComponent(c.id) + '" style="--cat:' + c.color + '">' +
          '<span class="cat-top"><span>' + esc(c.en) + "</span><span class=\"cat-count\">" + n + "</span></span>" +
          "<h3>" + esc(c.name) + "</h3>" +
          "<p>" + esc(c.desc) + "</p>" +
          '<span class="cat-link">查看 ' + esc(c.name) + " →</span>" +
        "</a>"
      );
    }).join("");
  }

  function renderHome() {
    var recent = articles
      .slice()
      .sort(function (a, b) { return b.updated.localeCompare(a.updated); })
      .slice(0, 5);

    var cmdCount = commands.reduce(function (n, g) { return n + g.items.length; }, 0);

    view.innerHTML =
      '<section class="hero">' +
        '<div class="hero-copy">' +
          '<p class="eyebrow"><span class="live-dot"></span> BT PANEL × SECURITY KB</p>' +
          "<h1>让服务器安全基线，<br><span class=\"grad-text\">第一次就写对。</span></h1>" +
          '<p class="hero-lead">基于宝塔面板的网络安全知识库：从安装加固、站点与 HTTPS，到 Web 漏洞、渗透测试与应急响应——可操作、可复核。</p>' +
          '<div class="hero-actions">' +
            '<a class="btn btn-primary" href="#/kb">浏览知识库 <span>→</span></a>' +
            '<a class="btn btn-ghost" href="#/commands">命令速查</a>' +
          "</div>" +
          '<div class="hero-meta">' +
            "<span>" + articles.length + " 篇笔记</span>" +
            "<span>" + categories.length + " 大类</span>" +
            "<span>" + cmdCount + " 条命令</span>" +
            "<span>" + glossary.length + " 术语</span>" +
            "<span>" + tools.length + " 工具</span>" +
            "<span>" + protocols.length + " 协议</span>" +
          "</div>" +
        "</div>" +
        '<div class="hero-visual">' +
          '<div class="panel terminal-card">' +
            '<div class="terminal-top"><span class="t-dot"></span><span class="t-dot"></span><span class="t-dot"></span><strong>bt-sec · status</strong></div>' +
            '<pre class="terminal-body"><code><span class="cm">$ bt-sec status</span>' +
              '\n<span class="ok">✓</span> 面板服务      <span class="dim">running</span>' +
              '\n<span class="ok">✓</span> SSH 认证     <span class="dim">key-only</span>' +
              '\n<span class="ok">✓</span> 防火墙       <span class="dim">active</span>' +
              '\n<span class="ok">✓</span> TLS          <span class="dim">valid / 37d</span>' +
              '\n<span class="warn">!</span> 待办          <span class="dim">2 items</span>' +
              '\n<span class="dim">$ bt-sec review --scope=example</span>' +
              '\n<span class="out">[+] asset map   12</span>' +
              '\n<span class="out">[+] cmd lib     ' + cmdCount + ' entries</span>' +
              '\n<span class="out">[+] next        patch / backup check</span>' +
              '\n<span class="caret"></span></code></pre>' +
          "</div>" +
          '<div class="hero-note"><span>示例界面</span><p>仅用于展示知识库结构，不代表任何真实服务器状态。</p></div>' +
        "</div>" +
      "</section>" +

      '<div class="stat-grid">' +
        '<div class="stat"><span class="stat-num">' + articles.length + '</span><span class="stat-label">篇知识笔记</span></div>' +
        '<div class="stat"><span class="stat-num">' + cmdCount + '</span><span class="stat-label">条常用命令</span></div>' +
        '<div class="stat"><span class="stat-num">' + glossary.length + '</span><span class="stat-label">术语条目</span></div>' +
        '<div class="stat"><span class="stat-num">' + tools.length + '</span><span class="stat-label">工具速查</span></div>' +
        '<div class="stat"><span class="stat-num">' + protocols.length + '</span><span class="stat-label">协议条目</span></div>' +
      "</div>" +

      '<section class="section">' +
        '<div class="section-head">' +
          "<div><p class=\"eyebrow\">Start here</p><h2>按目标进入</h2></div>" +
          '<a class="text-link" href="#/kb">全部知识库 →</a>' +
        "</div>" +
        '<div class="quick-grid">' + quickCards() + "</div>" +
      "</section>" +

      '<section class="section">' +
        '<div class="section-head">' +
          "<div><p class=\"eyebrow\">Categories</p><h2>分类浏览</h2></div>" +
          '<a class="text-link" href="#/kb">全部 →</a>' +
        "</div>" +
        '<div class="cat-grid">' + categoryCards() + "</div>" +
      "</section>" +

      '<section class="section">' +
        '<div class="section-head">' +
          "<div><p class=\"eyebrow\">Recent</p><h2>最近更新</h2></div>" +
          '<a class="text-link" href="#/kb">查看全部 →</a>' +
        "</div>" +
        '<div class="recent-list">' + recent.map(recentRow).join("") + "</div>" +
      "</section>" +

      '<div class="legal-strip"><strong>使用须知</strong><p>仅授权测试与合法学习。未经授权扫描、访问或修改系统可能违法；工具不等于授权。内容供学习与运维参考，生产变更请先评估并留回滚路径。</p></div>';
  }

  function renderKb(category) {
    if (state.query) {
      renderSearch(state.query);
      return;
    }

    var list = category
      ? articles.filter(function (a) { return a.cat === category; })
      : articles.slice();
    list.sort(function (a, b) { return b.updated.localeCompare(a.updated); });

    var chips =
      '<a class="chip ' + (!category ? "active" : "") + '" href="#/kb">全部 <span>' + articles.length + "</span></a>" +
      categories.map(function (c) {
        var n = articles.filter(function (a) { return a.cat === c.id; }).length;
        return (
          '<a class="chip ' + (category === c.id ? "active" : "") + '" href="#/kb/' + encodeURIComponent(c.id) + '">' +
            esc(c.name) + " <span>" + n + "</span>" +
          "</a>"
        );
      }).join("");

    var body;
    if (!list.length) {
      body =
        '<div class="empty-state"><h3>该分类暂无内容</h3><p>换一个分类，或查看全部知识库。</p>' +
        '<a class="btn btn-ghost" href="#/kb">查看全部</a></div>';
    } else {
      body = '<div class="kb-list">' + list.map(function (a, i) { return articleRow(a, i); }).join("") + "</div>";
    }

    view.innerHTML =
      '<div class="page-head">' +
        '<p class="eyebrow">Knowledge Base</p>' +
        "<h1>知识库</h1>" +
        '<p class="lead">' +
          (category
            ? "聚焦 " + esc(cat(category).name) + "：从基线到实操，按问题检索与阅读。"
            : "从宝塔面板基线到 Web 防御、渗透测试与应急，按问题检索与阅读。") +
        "</p>" +
        '<div class="filter-row">' + chips + "</div>" +
      "</div>" +
      body;
  }

  function renderSearch(query) {
    var terms = termsOf(query);
    var articleHits = articles.filter(function (a) {
      return matches(articleText.get(a.id) || "", terms);
    });
    var glossaryHits = glossary.filter(function (g) {
      return matches(glossaryText(g), terms);
    });
    var toolHits = tools.filter(function (t) {
      return matches(toolText(t), terms);
    });
    var protocolHits = protocols.filter(function (p) {
      return matches(protocolText(p), terms);
    });

    var cmdHits = [];
    commands.forEach(function (g) {
      g.items.forEach(function (it) {
        var text = (g.group + " " + it.cmd + " " + it.desc + " " + (it.note || "")).toLowerCase();
        if (matches(text, terms)) cmdHits.push({ group: g.group, item: it });
      });
    });

    articleHits.sort(function (a, b) { return b.updated.localeCompare(a.updated); });

    var sections = "";

    if (articleHits.length) {
      sections +=
        '<section class="result-section">' +
          "<h2>文章 " + articleHits.length + "</h2>" +
          '<div class="kb-list">' +
            articleHits.map(function (a, i) { return articleRow(a, i, terms); }).join("") +
          "</div>" +
        "</section>";
    }

    if (glossaryHits.length) {
      sections +=
        '<section class="result-section">' +
          "<h2>术语 " + glossaryHits.length + "</h2>" +
          '<div class="glossary-grid">' +
            glossaryHits.map(function (g) {
              return '<div class="glossary-card"><h3>' + hlText(g.term, terms) + "</h3><p>" + hlText(g.def, terms) + "</p></div>";
            }).join("") +
          "</div>" +
        "</section>";
    }

    if (toolHits.length) {
      sections +=
        '<section class="result-section">' +
          "<h2>工具 " + toolHits.length + "</h2>" +
          '<div class="tool-grid">' +
            toolHits.map(function (t, i) {
              var colors = ["#2ee6c6", "#6ba8ff", "#b18cff", "#f5bd4f", "#4ade80"];
              return (
                '<article class="tool-card" style="--cat:' + colors[i % colors.length] + '">' +
                  '<span class="tool-kind">' + esc(t.kind) + "</span>" +
                  "<h3>" + hlText(t.name, terms) + "</h3>" +
                  "<p>" + hlText(t.use, terms) + "</p>" +
                  (t.cmds && t.cmds.length
                    ? '<div class="tool-cmds">' +
                        t.cmds.map(function (c) {
                          return (
                            '<p class="cmd-desc">' + hlText(c.desc, terms) + "</p>" +
                            '<pre class="code"><code>' + esc(c.cmd) + "</code></pre>"
                          );
                        }).join("") +
                      "</div>"
                    : "") +
                  '<p class="tool-note">' + hlText(t.note, terms) + "</p>" +
                "</article>"
              );
            }).join("") +
          "</div>" +
        "</section>";
    }

    if (protocolHits.length) {
      sections +=
        '<section class="result-section">' +
          "<h2>协议 " + protocolHits.length + "</h2>" +
          '<div class="table-wrap"><table class="proto-table">' +
            "<thead><tr><th>协议</th><th>端口/编号</th><th>层</th><th>说明</th></tr></thead>" +
            "<tbody>" +
            protocolHits.map(function (p) {
              return "<tr>" +
                "<td><strong>" + hlText(p.name, terms) + "</strong>" + (p.tag ? '<span class="proto-tag">' + esc(p.tag) + "</span>" : "") + "</td>" +
                '<td class="mono">' + esc(p.port) + "</td>" +
                "<td>" + esc(p.layer) + "</td>" +
                "<td>" + esc(p.desc) + (p.explain ? ' <span class="proto-snip">' + esc(p.explain) + "</span>" : "") + "</td>" +
              "</tr>";
            }).join("") +
            "</tbody></table></div>" +
        "</section>";
    }

    if (cmdHits.length) {
      sections +=
        '<section class="result-section">' +
          "<h2>命令 " + cmdHits.length + "</h2>" +
          '<div class="cmd-list">' +
            cmdHits.map(function (h) {
              return (
                '<div class="cmd-row">' +
                  '<p class="cmd-desc">' + hlText(h.item.desc, terms) + ' <span class="cmd-group-tag">' + esc(h.group) + "</span></p>" +
                  '<pre class="code"><code>' + esc(h.item.cmd) + "</code></pre>" +
                  (h.item.note ? '<p class="cmd-note">' + hlText(h.item.note, terms) + "</p>" : "") +
                "</div>"
              );
            }).join("") +
          "</div>" +
        "</section>";
    }

    var total = articleHits.length + glossaryHits.length + toolHits.length + protocolHits.length + cmdHits.length;

    if (!total) {
      view.innerHTML =
        '<div class="page-head">' +
          '<p class="eyebrow">Search Results</p>' +
          "<h1>没有找到结果</h1>" +
          '<p class="lead">换更简单的关键词，或浏览分类、工具与术语表。</p>' +
          '<div class="filter-row"><a class="chip active" href="#/kb">清除搜索</a></div>' +
        "</div>" +
        '<div class="empty-state"><h3>试试别的关键词</h3><p>例如：备份、SSO、提权、日志、证书、等保。</p></div>';
      return;
    }

    view.innerHTML =
      '<div class="page-head">' +
        '<p class="eyebrow">Search Results</p>' +
        "<h1>“" + esc(query) + "”</h1>" +
        '<p class="lead">找到 ' + total + " 条相关内容：" + articleHits.length + " 篇文章、" + glossaryHits.length + " 项术语、" + toolHits.length + " 个工具、" + protocolHits.length + " 项协议、" + cmdHits.length + " 条命令。</p>" +
        '<div class="filter-row"><button class="btn btn-ghost small" id="clear-search" type="button">清除搜索</button></div>' +
      "</div>" +
      sections;

    document.title = "搜索“" + query + "” · BT-SEC";

    var clear = document.getElementById("clear-search");
    if (clear) {
      clear.addEventListener("click", function () {
        state.query = "";
        searchInput.value = "";
        renderKb(state.category);
      });
    }
  }

  function buildToc(articleId) {
    var toc = document.getElementById("toc");
    var prose = document.getElementById("article-body");
    if (!toc || !prose) return;

    var headings = Array.prototype.slice.call(prose.querySelectorAll("h2, h3"));
    if (headings.length < 2) {
      toc.innerHTML = "";
      toc.classList.remove("has-toc");
      return;
    }

    headings.forEach(function (h, i) {
      if (!h.id) h.id = "sec-" + articleId + "-" + (i + 1);
    });

    toc.innerHTML =
      '<p class="toc-title">目录</p>' +
      '<nav aria-label="文章目录">' +
        headings.map(function (h) {
          return (
            '<a class="toc-item' + (h.tagName === "H3" ? " toc-sub" : "") + '" href="#' + h.id + '">' +
              esc(h.textContent) +
            "</a>"
          );
        }).join("") +
      "</nav>" +
      '<a class="toc-top" href="#top" id="toc-top-link">返回顶部 ↑</a>';

    var top = document.getElementById("toc-top-link");
    if (top) {
      top.addEventListener("click", function (event) {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    toc.classList.add("has-toc");
  }

  function attachCopyButtons() {
    view.querySelectorAll("pre.code").forEach(function (pre) {
      if (pre.getAttribute("data-copy-ready") === "true") return;
      pre.setAttribute("data-copy-ready", "true");

      var code = pre.querySelector("code");
      var text = code ? code.textContent : pre.textContent;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-btn";
      btn.textContent = "复制";
      btn.setAttribute("aria-label", "复制代码");

      btn.addEventListener("click", function () {
        copyText(text).then(function (ok) {
          if (ok) {
            btn.textContent = "已复制";
            toast("代码已复制");
          } else {
            btn.textContent = "失败";
            selectCodeText(code);
            toast("复制失败，代码已选中，请按 Ctrl+C");
          }
          window.setTimeout(function () { btn.textContent = "复制"; }, 1600);
        });
      });

      pre.appendChild(btn);
    });
  }

  function navCard(a, direction) {
    if (!a) return '<span class="nav-empty"></span>';
    return (
      '<a class="nav-card ' + (direction === "next" ? "next" : "") + '" href="#/kb/' + encodeURIComponent(a.id) + '">' +
        '<span class="nav-label">' + (direction === "next" ? "下一篇 →" : "← 上一篇") + "</span>" +
        "<strong>" + esc(a.title) + "</strong>" +
      "</a>"
    );
  }

  function renderArticle(a) {
    var c = cat(a.cat);
    var idx = articles.findIndex(function (x) { return x.id === a.id; });
    var prev = idx > 0 ? articles[idx - 1] : null;
    var next = idx >= 0 && idx < articles.length - 1 ? articles[idx + 1] : null;

    view.innerHTML =
      '<article class="article">' +
        '<a class="back-link" href="#/kb">← 知识库</a>' +
        '<header class="article-head">' +
          '<div class="article-kicker">' +
            '<span class="cat-chip" style="--cat:' + c.color + '">' + esc(c.name) + "</span>" +
            '<span class="dot-sep"></span>' +
            "<span>" + esc(fmtDate(a.updated)) + "</span>" +
            '<span class="dot-sep"></span>' +
            "<span>" + a.read + " 分钟阅读</span>" +
          "</div>" +
          "<h1>" + esc(a.title) + "</h1>" +
          '<p class="article-lead">' + esc(a.summary) + "</p>" +
          '<div class="tag-row">' + a.tags.map(function (t) { return '<span class="tag">' + esc(t) + "</span>"; }).join("") + "</div>" +
        "</header>" +
        '<div class="reader-layout">' +
          '<aside class="toc" id="toc" aria-label="文章目录"></aside>' +
          '<div class="prose" id="article-body">' + a.body + "</div>" +
        "</div>" +
        '<nav class="article-nav" aria-label="文章导航">' +
          navCard(prev, "prev") +
          navCard(next, "next") +
        "</nav>" +
      "</article>";

    buildToc(a.id);
    attachCopyButtons();
  }

  function renderTools() {
    var colors = ["#2ee6c6", "#6ba8ff", "#b18cff", "#f5bd4f", "#4ade80"];
    var kinds = [];
    tools.forEach(function (t) {
      if (kinds.indexOf(t.kind) === -1) kinds.push(t.kind);
    });

    var chips =
      '<a class="chip ' + (!state.toolKind ? "active" : "") + '" data-tool-kind="">全部 <span>' + tools.length + "</span></a>" +
      kinds.map(function (k) {
        var n = tools.filter(function (t) { return t.kind === k; }).length;
        return (
          '<a class="chip ' + (state.toolKind === k ? "active" : "") + '" data-tool-kind="' + esc(k) + '">' +
            esc(k) + " <span>" + n + "</span>" +
          "</a>"
        );
      }).join("");

    var list = state.toolKind
      ? tools.filter(function (t) { return t.kind === state.toolKind; })
      : tools;

    view.innerHTML =
      '<div class="page-head">' +
        '<p class="eyebrow">Toolbox</p>' +
        "<h1>工具速查</h1>" +
        '<p class="lead">每个工具给出常用命令与使用前提，命令可直接复制。授权、范围、影响与数据处理仍要先确认。</p>' +
        '<div class="filter-row">' + chips + "</div>" +
      "</div>" +
      '<div class="callout warn">' +
        '<div class="callout-title">使用前提</div>' +
        "<p>仅在授权与合法范围内使用工具。扫描/探测可能影响服务或触发告警；某些工具双用途，误用可能造成损失或违法。遵守目标规则、云/网络策略与数据保护要求。</p>" +
      "</div>" +
      '<div class="tool-grid">' +
        list.map(function (t, i) {
          return (
            '<article class="tool-card" style="--cat:' + colors[i % colors.length] + '">' +
              '<span class="tool-kind">' + esc(t.kind) + "</span>" +
              "<h3>" + esc(t.name) + "</h3>" +
              "<p>" + esc(t.use) + "</p>" +
              (t.cmds && t.cmds.length
                ? '<div class="tool-cmds">' +
                    t.cmds.map(function (c) {
                      return (
                        '<p class="cmd-desc">' + esc(c.desc) + "</p>" +
                        '<pre class="code"><code>' + esc(c.cmd) + "</code></pre>"
                      );
                    }).join("") +
                  "</div>"
                : "") +
              '<p class="tool-note">' + esc(t.note) + "</p>" +
            "</article>"
          );
        }).join("") +
      "</div>";

    view.querySelectorAll("[data-tool-kind]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        state.toolKind = chip.getAttribute("data-tool-kind") || "";
        renderTools();
      });
    });

    attachCopyButtons();
  }

  function renderCommands() {
    var groups = state.cmdGroup
      ? commands.filter(function (g) { return g.group === state.cmdGroup; })
      : commands;
    var total = commands.reduce(function (n, g) { return n + g.items.length; }, 0);

    var chips =
      '<a class="chip ' + (!state.cmdGroup ? "active" : "") + '" data-cmd-group="">全部 <span>' + total + "</span></a>" +
      commands.map(function (g) {
        return (
          '<a class="chip ' + (state.cmdGroup === g.group ? "active" : "") + '" data-cmd-group="' + esc(g.group) + '">' +
            esc(g.group) + " <span>" + g.items.length + "</span>" +
          "</a>"
        );
      }).join("");

    view.innerHTML =
      '<div class="page-head">' +
        '<p class="eyebrow">Command Reference</p>' +
        "<h1>命令速查</h1>" +
        '<p class="lead">按类别整理的排查/加固/运维命令，点击“复制”直接取用。替换其中的示例主机与路径，并在授权与测试环境执行。</p>' +
        '<div class="filter-row">' + chips + "</div>" +
      "</div>" +
      '<div class="cmd-list">' +
        groups.map(function (g) {
          return (
            '<div class="cmd-group">' +
              '<h2 class="cmd-group-head">' + esc(g.group) + '<span class="cmd-group-count">' + g.items.length + " 条</span></h2>" +
              g.items.map(function (it) {
                return (
                  '<div class="cmd-row">' +
                    '<p class="cmd-desc">' + esc(it.desc) + "</p>" +
                    '<pre class="code"><code>' + esc(it.cmd) + "</code></pre>" +
                    (it.note ? '<p class="cmd-note">' + esc(it.note) + "</p>" : "") +
                  "</div>"
                );
              }).join("") +
            "</div>"
          );
        }).join("") +
      "</div>";

    view.querySelectorAll("[data-cmd-group]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        state.cmdGroup = chip.getAttribute("data-cmd-group") || "";
        renderCommands();
      });
    });

    attachCopyButtons();
  }

  function renderProtocols() {
    var layers = ["链路", "网络", "传输", "应用", "安全"];
    var counts = {};
    layers.forEach(function (l) { counts[l] = 0; });
    protocols.forEach(function (p) { counts[p.layer] = (counts[p.layer] || 0) + 1; });

    var chips = ['<button class="chip active" type="button" data-proto-layer="">全部 <span>' + protocols.length + "</span></button>"];
    layers.forEach(function (l) {
      chips.push('<button class="chip" type="button" data-proto-layer="' + l + '">' + l + ' <span>' + counts[l] + "</span></button>");
    });

    view.innerHTML =
      '<div class="page-head">' +
        '<p class="eyebrow">Protocol Reference</p>' +
        "<h1>网络协议大全</h1>" +
        '<p class="lead">按链路/网络/传输/应用/安全分组，覆盖常用与主流 TCP-IP 协议：端口、传输层与用途可快速检索。协议注册与部署持续增长，本页为常用集合，不宣称 IANA 全量或包含全部专有/私有协议。</p>' +
        '<div class="proto-toolbar">' +
          '<input id="proto-search" type="search" placeholder="搜索协议/端口/用途（如 TLS、443、VoIP）" aria-label="搜索协议">' +
          '<div class="proto-chips" id="proto-chips">' + chips.join("") + "</div>" +
        "</div>" +
        '<div class="proto-meta">共 <strong>' + protocols.length + "</strong> 条 · 筛选按层，搜索跨协议名/端口/传输/说明</div>" +
        '<div class="callout"><span class="callout-title">使用提示</span><p>端口/传输是常见默认值，实际部署可能改端口或走隧道/反向代理；协议存在不等于端口应暴露。仅在授权网络与合法学习场景下使用。</p></div>' +
      "</div>" +
      '<div id="protocol-list"></div>';

    state.protoLayer = "";
    state.protoQuery = "";

    var input = document.getElementById("proto-search");
    if (input) {
      input.addEventListener("input", function () {
        state.protoQuery = input.value.trim();
        drawProtocols();
      });
    }

    var chipsEl = document.getElementById("proto-chips");
    if (chipsEl) {
      chipsEl.addEventListener("click", function (event) {
        var btn = event.target.closest("[data-proto-layer]");
        if (!btn) return;
        state.protoLayer = btn.getAttribute("data-proto-layer") || "";
        chipsEl.querySelectorAll("[data-proto-layer]").forEach(function (b) {
          b.classList.toggle("active", (b.getAttribute("data-proto-layer") || "") === state.protoLayer);
        });
        drawProtocols();
      });
    }

    drawProtocols();
  }

  function drawProtocols() {
    var listEl = document.getElementById("protocol-list");
    if (!listEl) return;

    var layers = ["链路", "网络", "传输", "应用", "安全"];
    var terms = termsOf(state.protoQuery);
    var rows = protocols.filter(function (p) {
      if (state.protoLayer && p.layer !== state.protoLayer) return false;
      return matches(protocolText(p), terms);
    });

    if (!rows.length) {
      listEl.innerHTML =
        '<div class="empty-state"><h3>没有匹配的协议</h3><p>换个关键词，或选择“全部”查看全部协议。</p>' +
        '<button class="btn btn-ghost" type="button" id="proto-reset">重置筛选</button></div>';
      var reset = document.getElementById("proto-reset");
      if (reset) reset.addEventListener("click", function () {
        state.protoLayer = "";
        state.protoQuery = "";
        var input = document.getElementById("proto-search");
        if (input) input.value = "";
        var chipsEl = document.getElementById("proto-chips");
        if (chipsEl) chipsEl.querySelectorAll("[data-proto-layer]").forEach(function (b) {
          b.classList.toggle("active", (b.getAttribute("data-proto-layer") || "") === "");
        });
        drawProtocols();
      });
      return;
    }

    var html = "";
    layers.forEach(function (layer) {
      var group = rows.filter(function (p) { return p.layer === layer; });
      if (!group.length) return;
      html +=
        '<section class="proto-group">' +
          '<div class="proto-group-head"><h2>' + layer + "</h2><span>" + group.length + " 条</span></div>" +
          '<div class="table-wrap"><table class="proto-table">' +
            "<thead><tr><th>协议</th><th>端口/编号</th><th>传输</th><th>说明</th></tr></thead>" +
            "<tbody>" +
            group.map(function (p, i) {
              var hasDetail = !!(p.explain || p.security);
              var pi = protocols.indexOf(p);
              return "<tr class=\"proto-row" + (hasDetail ? " has-detail\" data-proto-i=\"" + pi + "\"" : "") + ">" +
                "<td><strong>" + hlText(p.name, terms) + "</strong>" + (p.tag ? '<span class="proto-tag">' + esc(p.tag) + "</span>" : "") + (hasDetail ? '<span class="proto-open-hint">详解 +</span>' : "") + "</td>" +
                '<td class="mono">' + esc(p.port) + "</td>" +
                "<td>" + esc(p.transport) + "</td>" +
                "<td>" + esc(p.desc) + "</td>" +
              "</tr>" +
              (hasDetail
                ? '<tr class="proto-detail-row" data-proto-d="' + pi + '"><td colspan="4"><div class="proto-detail">' +
                    '<p class="proto-detail-explain"><span class="proto-detail-label">原理与应用</span>' + esc(p.explain || "") + "</p>" +
                    '<p class="proto-detail-security"><span class="proto-detail-label">安全要点</span>' + esc(p.security || "") + "</p>" +
                  "</div></td></tr>"
                : "");
            }).join("") +
            "</tbody></table></div>" +
        "</section>";
    });
    listEl.innerHTML = html;

    listEl.querySelectorAll(".proto-row.has-detail").forEach(function (tr) {
      tr.addEventListener("click", function () {
        var idx = tr.getAttribute("data-proto-i");
        var detail = listEl.querySelector('.proto-detail-row[data-proto-d="' + idx + '"]');
        var wasOpen = tr.classList.contains("open");
        tr.classList.toggle("open", !wasOpen);
        if (detail) detail.classList.toggle("open", !wasOpen);
      });
    });
  }

  function renderGlossary() {
    view.innerHTML =
      '<div class="page-head">' +
        '<p class="eyebrow">Glossary</p>' +
        "<h1>术语表</h1>" +
        '<p class="lead">常用安全概念与缩写，供检索与阅读时快速对照。</p>' +
      "</div>" +
      '<div class="glossary-grid">' +
        glossary.map(function (g) {
          return '<div class="glossary-card"><h3>' + esc(g.term) + "</h3><p>" + esc(g.def) + "</p></div>";
        }).join("") +
      "</div>";
  }

  function updateNav(r) {
    document.querySelectorAll("[data-route]").forEach(function (a) {
      var route = a.getAttribute("data-route");
      var active = false;
      if (route === "home") active = r.name === "home";
      else if (route === "kb") active = r.name === "kb" || r.name === "article";
      else active = r.name === route;
      a.classList.toggle("active", active);
    });

    document.querySelectorAll("[data-cat]").forEach(function (a) {
      var id = a.getAttribute("data-cat");
      var active = false;
      if (r.name === "kb") active = r.category === id;
      if (r.name === "article") {
        var a2 = articles.find(function (x) { return x.id === r.id; });
        active = a2 && a2.cat === id;
      }
      a.classList.toggle("active", active);
    });
  }

  function updateCrumbs(r) {
    var el = document.getElementById("crumbs");
    if (!el) return;

    if (r.name === "home") {
      el.textContent = "首页";
    } else if (r.name === "kb") {
      el.innerHTML =
        "首页 <span class=\"crumb-sep\">/</span> 知识库" +
        (r.category ? ' <span class="crumb-sep">/</span> <span class="current">' + esc(cat(r.category).name) + "</span>" : "");
    } else if (r.name === "article") {
      var a = articles.find(function (x) { return x.id === r.id; });
      el.innerHTML =
        "首页 <span class=\"crumb-sep\">/</span> 知识库 <span class=\"crumb-sep\">/</span>" +
        (a ? ' <span class="current">' + esc(cat(a.cat).name) + "</span>" : "");
    } else if (r.name === "tools") {
      el.innerHTML = "首页 <span class=\"crumb-sep\">/</span> <span class=\"current\">工具速查</span>";
    } else if (r.name === "glossary") {
      el.innerHTML = "首页 <span class=\"crumb-sep\">/</span> <span class=\"current\">术语表</span>";
    } else if (r.name === "commands") {
      el.innerHTML = "首页 <span class=\"crumb-sep\">/</span> <span class=\"current\">命令速查</span>";
    } else if (r.name === "protocols") {
      el.innerHTML = "首页 <span class=\"crumb-sep\">/</span> <span class=\"current\">协议大全</span>";
    } else {
      el.innerHTML = "首页 <span class=\"crumb-sep\">/</span> <span class=\"current\">页面不存在</span>";
    }
  }

  function parseRoute() {
    var raw = window.location.hash.replace(/^#\/?/, "");
    var parts = raw.split("/").filter(Boolean);

    if (!parts.length) return { name: "home" };

    if (parts[0] === "kb") {
      if (parts[1] && articles.some(function (a) { return a.id === parts[1]; })) {
        return { name: "article", id: parts[1] };
      }
      if (parts[1] && categoryIds.has(parts[1])) {
        return { name: "kb", category: parts[1] };
      }
      if (parts[1]) return { name: "notfound" };
      return { name: "kb", category: null };
    }

    if (parts[0] === "tools") return { name: "tools" };
    if (parts[0] === "glossary") return { name: "glossary" };
    if (parts[0] === "commands") return { name: "commands" };
    if (parts[0] === "protocols") return { name: "protocols" };
    return { name: "home" };
  }

  function syncSearchInput() {
    if (!searchInput) return;
    if (document.activeElement !== searchInput && searchInput.value !== state.query) {
      searchInput.value = state.query;
    }
  }

  function render() {
    var r = parseRoute();
    state.route = r.name;

    if (r.name === "article") {
      var a = articles.find(function (x) { return x.id === r.id; });
      if (!a) {
        view.innerHTML =
          '<div class="page-head"><p class="eyebrow">Not Found</p><h1>文章不存在</h1>' +
          '<p class="lead">链接可能已过期。返回知识库查找。</p></div>' +
          '<a class="btn btn-ghost" href="#/kb">浏览知识库</a>';
        document.title = "文章不存在 · BT-SEC";
      } else {
        renderArticle(a);
        document.title = a.title + " · BT-SEC";
      }
    } else if (r.name === "kb") {
      renderKb(r.category);
      document.title = state.query
        ? "搜索“" + state.query + "” · BT-SEC"
        : (r.category ? cat(r.category).name + " · BT-SEC" : "知识库 · BT-SEC");
    } else if (r.name === "notfound") {
      view.innerHTML =
        '<div class="page-head">' +
          '<p class="eyebrow">Not Found</p>' +
          "<h1>页面不存在</h1>" +
          '<p class="lead">链接可能已过期，或它不是一个有效的文章/分类。</p>' +
        "</div>" +
        '<a class="btn btn-ghost" href="#/kb">浏览知识库</a>';
      document.title = "页面不存在 · BT-SEC";
    } else if (r.name === "commands") {
      renderCommands();
      document.title = "命令速查 · BT-SEC";
    } else if (r.name === "tools") {
      renderTools();
      document.title = "工具速查 · BT-SEC";
    } else if (r.name === "glossary") {
      renderGlossary();
      document.title = "术语表 · BT-SEC";
    } else if (r.name === "protocols") {
      renderProtocols();
      document.title = "协议大全 · BT-SEC";
    } else {
      renderHome();
      document.title = "BT-SEC · 网络安全知识库";
    }

    updateNav(r);
    updateCrumbs(r);
    closeNav();
    window.scrollTo(0, 0);
    syncSearchInput();
    updateProgress();
    runFx();
  }

  function closeNav() {
    if (!sidebar || !scrim) return;
    sidebar.classList.remove("nav-open");
    scrim.classList.remove("show");
    document.body.classList.remove("nav-open");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
  }

  function toggleNav() {
    if (!sidebar || !scrim) return;
    var open = sidebar.classList.toggle("nav-open");
    scrim.classList.toggle("show", open);
    document.body.classList.toggle("nav-open", open);
    if (menuBtn) menuBtn.setAttribute("aria-expanded", String(open));
  }

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      state.query = searchInput.value.trim();
      if (state.route === "kb") {
        renderKb(state.category);
      } else if (window.location.hash === "#/kb") {
        render();
      } else {
        window.location.hash = "#/kb";
      }
    });
  }

  if (menuBtn) menuBtn.addEventListener("click", toggleNav);
  if (scrim) scrim.addEventListener("click", closeNav);

  document.addEventListener("click", function (event) {
    var a = event.target.closest("a[href^='#/kb']");
    if (a) state.query = "";
  });

  document.addEventListener("click", function (event) {
    var a = event.target.closest('a[href^="#sec-"], a[href="#top"]');
    if (!a) return;
    event.preventDefault();
    var id = a.getAttribute("href").slice(1);
    var target = id === "top" ? document.body : document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  document.addEventListener("keydown", function (event) {
    var tag = document.activeElement ? document.activeElement.tagName : "";
    if (event.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(tag)) {
      event.preventDefault();
      if (searchInput) {
        searchInput.focus();
        searchInput.select();
      }
    }
    if (event.key === "Escape") {
      closeNav();
      if (document.activeElement === searchInput && state.route === "kb") searchInput.blur();
    }
  });

  window.addEventListener("hashchange", render);

  function updateClock() {
    if (!clockEl) return;
    try {
      clockEl.textContent = new Date().toLocaleString("zh-CN", {
        timeZone: "Asia/Shanghai",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      });
    } catch (err) {
      clockEl.textContent = new Date().toLocaleTimeString("zh-CN");
    }
  }
  window.setInterval(updateClock, 30000);
  updateClock();

  function initBackground() {
    var canvas = document.getElementById("bg-canvas");
    if (!canvas || !window.requestAnimationFrame) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var w = 0;
    var h = 0;
    var dpr = 1;
    var nodes = [];
    var raf = null;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var count = Math.max(22, Math.min(72, Math.round((w * h) / 26000)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.12,
          vy: (Math.random() - 0.5) * 0.12,
          r: Math.random() * 1.2 + 0.7
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = "rgba(90, 220, 210, 0.035)";
      ctx.lineWidth = 1;
      var step = 90;
      ctx.beginPath();
      for (var x = 0; x <= w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (var y = 0; y <= h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      for (var i = 0; i < nodes.length; i++) {
        nodes[i].x += nodes[i].vx;
        nodes[i].y += nodes[i].vy;
        if (nodes[i].x < 0 || nodes[i].x > w) nodes[i].vx *= -1;
        if (nodes[i].y < 0 || nodes[i].y > h) nodes[i].vy *= -1;
      }

      for (var j = 0; j < nodes.length; j++) {
        for (var k = j + 1; k < nodes.length; k++) {
          var a = nodes[j];
          var b = nodes[k];
          var dx = a.x - b.x;
          var dy = a.y - b.y;
          var d2 = dx * dx + dy * dy;
          if (d2 < 150 * 150) {
            var alpha = (1 - Math.sqrt(d2) / 150) * 0.18;
            ctx.strokeStyle = "rgba(90, 220, 210, " + alpha + ")";
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (var n = 0; n < nodes.length; n++) {
        ctx.fillStyle = "rgba(110, 240, 220, 0.55)";
        ctx.beginPath();
        ctx.arc(nodes[n].x, nodes[n].y, nodes[n].r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function loop() {
      if (document.hidden) {
        raf = null;
        return;
      }
      draw();
      raf = window.requestAnimationFrame(loop);
    }

    function start() {
      if (raf) return;
      if (reduced && reduced.matches) {
        draw();
        raf = null;
        return;
      }
      raf = window.requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener("resize", resize);
    if (document.hidden) {
      draw();
    } else {
      start();
    }
    if (reduced) {
      reduced.addEventListener("change", function () {
        if (raf) window.cancelAnimationFrame(raf);
        raf = null;
        start();
      });
    }
  }

  function animateCount(el) {
    if (!el || el.dataset.counted === "1") return;
    var target = parseInt(el.textContent.replace(/[^\d]/g, ""), 10);
    if (isNaN(target)) return;
    el.dataset.counted = "1";
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { el.textContent = String(target); return; }
    var t0 = null;
    var dur = 700;
    function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = String(Math.round(target * eased));
      if (k < 1) window.requestAnimationFrame(step);
      else el.textContent = String(target);
    }
    window.requestAnimationFrame(step);
  }

  function runFx() {
    document.querySelectorAll(".stat-num").forEach(function (el) {
      el.dataset.counted = "0";
      animateCount(el);
    });
  }

  function updateProgress() {
    if (!progressEl) return;
    if (state.route !== "article") {
      progressEl.classList.remove("on");
      progressEl.style.width = "0%";
      return;
    }
    var doc = document.documentElement;
    var total = doc.scrollHeight - window.innerHeight;
    var pct = total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0;
    progressEl.style.width = pct + "%";
    progressEl.classList.add("on");
  }

  function updateBackTop() {
    if (!backTopEl) return;
    if (window.scrollY > 500) backTopEl.classList.add("show");
    else backTopEl.classList.remove("show");
  }

  window.addEventListener("scroll", function () {
    updateProgress();
    updateBackTop();
  }, { passive: true });

  if (backTopEl) {
    backTopEl.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  initBackground();
  render();
})();
