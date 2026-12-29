/* 未来视界 — 全站交互：导航、搜索、阅读进度、目录高亮、归档筛选 */
(function () {
  'use strict';
  var root = document.documentElement.getAttribute('data-root') || './';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* ---------------- 移动端导航 ---------------- */
  var nav = $('#site-nav');
  var navToggle = $('[data-nav-toggle]');
  var navScrim = $('.nav-scrim');

  function openNav() {
    if (!nav) return;
    nav.classList.add('is-open');
    if (navScrim) navScrim.hidden = false;
    if (navToggle) navToggle.setAttribute('aria-expanded', 'true');
    document.body.classList.add('nav-open');
    var first = $('.nav__link', nav);
    if (first) first.focus();
  }
  function closeNav(restoreFocus) {
    if (!nav) return;
    nav.classList.remove('is-open');
    if (navScrim) navScrim.hidden = true;
    if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nav-open');
    if (restoreFocus && navToggle) navToggle.focus();
  }
  if (navToggle) {
    navToggle.addEventListener('click', function () {
      if (nav.classList.contains('is-open')) closeNav(true); else openNav();
    });
  }
  $$('[data-nav-close]').forEach(function (el) {
    el.addEventListener('click', function () { closeNav(true); });
  });
  if (nav) {
    $$('.nav__link, .nav__extra a', nav).forEach(function (a) {
      a.addEventListener('click', function () { closeNav(false); });
    });
  }
  window.addEventListener('resize', function () {
    if (window.innerWidth > 960 && nav && nav.classList.contains('is-open')) closeNav(false);
  });

  /* ---------------- 全站搜索 ---------------- */
  var overlay = $('#search-overlay');
  var searchInput = $('#search-input');
  var searchResults = $('[data-search-results]');
  var searchIndex = null;
  var searchLoading = false;
  var lastTrigger = null;
  var searchTimer = null;

  function loadIndex(cb) {
    if (searchIndex) { cb(searchIndex); return; }
    if (searchLoading) return;
    searchLoading = true;
    fetch(root + 'data/search-index.json')
      .then(function (r) { if (!r.ok) throw new Error('index'); return r.json(); })
      .then(function (data) { searchIndex = data; searchLoading = false; cb(data); })
      .catch(function () {
        searchLoading = false;
        if (searchResults) {
          searchResults.innerHTML = '<p class="search-empty">搜索索引加载失败。若你是直接双击打开本地文件，请通过本地 HTTP 服务器访问本站后再使用搜索。</p>';
        }
      });
  }

  function openSearch(trigger) {
    if (!overlay) return;
    lastTrigger = trigger || document.activeElement;
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    if (searchInput) {
      searchInput.focus();
      searchInput.select();
    }
    if (searchInput && searchInput.value.trim()) runSearch(searchInput.value);
  }
  function closeSearch() {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
  }
  function highlight(text, terms) {
    var html = escapeHtml(text || '');
    if (!terms.length) return html;
    var pattern = terms.map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); })
      .filter(Boolean).sort(function (a, b) { return b.length - a.length; }).join('|');
    if (!pattern) return html;
    try {
      return html.replace(new RegExp('(' + pattern + ')', 'gi'), '<mark>$1</mark>');
    } catch (e) { return html; }
  }
  function renderResults(html) { if (searchResults) searchResults.innerHTML = html; }
  function runSearch(raw) {
    var q = String(raw || '').trim().toLowerCase();
    if (!q) {
      renderResults('<p class="search-empty">输入关键词开始搜索：可以搜索趋势、技术、行业、文章标题或标签。</p>');
      return;
    }
    loadIndex(function (data) {
      var terms = q.split(/\s+/).filter(Boolean);
      var scored = [];
      data.forEach(function (item) {
        var title = (item.t || '').toLowerCase();
        var dek = (item.s || '').toLowerCase();
        var tags = (item.g || []).join(' ').toLowerCase();
        var points = (item.p || []).join(' ').toLowerCase();
        var body = (item.b || '').toLowerCase();
        var section = (item.c || '').toLowerCase();
        var hay = title + ' ' + dek + ' ' + tags + ' ' + points + ' ' + body + ' ' + section;
        var ok = terms.every(function (t) { return hay.indexOf(t) !== -1; });
        if (!ok) return;
        var score = 0;
        terms.forEach(function (t) {
          if (title.indexOf(t) !== -1) score += 12;
          if (tags.indexOf(t) !== -1) score += 7;
          if (points.indexOf(t) !== -1) score += 4;
          if (section.indexOf(t) !== -1) score += 4;
          if (dek.indexOf(t) !== -1) score += 3;
          if (body.indexOf(t) !== -1) score += 1;
          if (title.indexOf(t) === 0) score += 6;
        });
        scored.push({ item: item, score: score });
      });
      scored.sort(function (a, b) { return b.score - a.score; });
      if (!scored.length) {
        renderResults('<p class="search-empty">没有找到与“' + escapeHtml(raw) + '”匹配的内容。可以尝试更短的关键词，或到<a href="' + root + 'articles/index.html">全部文章</a>中按栏目浏览。</p>');
        return;
      }
      var top = scored.slice(0, 12);
      var html = top.map(function (s) {
        var it = s.item;
        return '<a class="search-result" href="' + root + escapeHtml(it.u) + '">' +
          '<span class="search-result__meta">' + escapeHtml(it.c || '') + (it.y ? ' · ' + escapeHtml(it.y) : '') + '</span>' +
          '<span class="search-result__title">' + highlight(it.t, terms) + '</span>' +
          '<span class="search-result__dek">' + highlight(it.s, terms) + '</span>' +
          '</a>';
      }).join('');
      if (scored.length > top.length) {
        html += '<p class="search-more">共找到 ' + scored.length + ' 条结果，显示前 ' + top.length + ' 条。更精确的关键词能帮你缩小范围。</p>';
      } else {
        html += '<p class="search-more">共找到 ' + scored.length + ' 条结果</p>';
      }
      renderResults(html);
    });
  }

  $$('[data-search-open]').forEach(function (btn) {
    btn.addEventListener('click', function () { openSearch(btn); });
  });
  $$('[data-search-close]').forEach(function (el) {
    el.addEventListener('click', closeSearch);
  });
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      clearTimeout(searchTimer);
      var v = searchInput.value;
      searchTimer = setTimeout(function () { runSearch(v); }, 140);
    });
  }
  $$('[data-search-term]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!searchInput) return;
      searchInput.value = btn.getAttribute('data-search-term') || '';
      searchInput.focus();
      runSearch(searchInput.value);
    });
  });
  var searchForm = $('[data-search-form]');
  if (searchForm) {
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      runSearch(searchInput ? searchInput.value : '');
    });
  }
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
    if (e.key === 'Escape') {
      if (overlay && !overlay.hidden) { closeSearch(); return; }
      if (nav && nav.classList.contains('is-open')) { closeNav(true); return; }
    }
    if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      openSearch(document.activeElement);
    }
  });

  /* ---------------- 阅读进度条 ---------------- */
  var progress = $('[data-progress]');
  var articleBody = $('.article-main') || $('.article');
  if (progress && articleBody) {
    var progressTicking = false;
    var updateProgress = function () {
      progressTicking = false;
      var rect = articleBody.getBoundingClientRect();
      var total = rect.height - window.innerHeight * 0.55;
      var scrolled = -rect.top + window.innerHeight * 0.35;
      var ratio = total > 0 ? scrolled / total : 0;
      ratio = Math.max(0, Math.min(1, ratio));
      progress.style.width = (ratio * 100).toFixed(2) + '%';
    };
    window.addEventListener('scroll', function () {
      if (!progressTicking) { progressTicking = true; window.requestAnimationFrame(updateProgress); }
    }, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();
  }

  /* ---------------- 文章目录高亮 ---------------- */
  var tocLinks = $$('.toc a[href^="#"]');
  if (tocLinks.length) {
    var targets = tocLinks.map(function (a) {
      var id = a.getAttribute('href').slice(1);
      return { link: a, el: document.getElementById(id) };
    }).filter(function (t) { return t.el; });
    var tocTicking = false;
    var updateToc = function () {
      tocTicking = false;
      var offset = 170;
      var current = null;
      targets.forEach(function (t) {
        var top = t.el.getBoundingClientRect().top;
        if (top - offset <= 0) current = t;
      });
      if (!current && targets.length) current = targets[0];
      targets.forEach(function (t) {
        if (t === current) {
          t.link.classList.add('is-active');
          t.link.setAttribute('aria-current', 'true');
        } else {
          t.link.classList.remove('is-active');
          t.link.removeAttribute('aria-current');
        }
      });
    };
    window.addEventListener('scroll', function () {
      if (!tocTicking) { tocTicking = true; window.requestAnimationFrame(updateToc); }
    }, { passive: true });
    updateToc();
  }

  /* ---------------- 复制本文链接 ---------------- */
  $$('[data-copy-link]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var url = window.location.href;
      var done = function () {
        var old = btn.textContent;
        btn.textContent = '已复制链接';
        setTimeout(function () { btn.textContent = old; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, function () { window.prompt('复制本文链接：', url); });
      } else {
        window.prompt('复制本文链接：', url);
      }
    });
  });

  /* ---------------- 全部文章：筛选、标签与搜索 ---------------- */
  var archive = $('[data-archive]');
  if (archive) {
    var list = $('[data-archive-list]');
    var items = $$('.archive-item', list);
    var filterBtns = $$('[data-filter]', archive);
    var archiveSearch = $('[data-archive-search]', archive);
    var statusEl = $('[data-archive-status]', archive);
    var emptyEl = $('[data-archive-empty]');
    var state = { section: 'all', tag: '', q: '' };

    var applyArchive = function () {
      var visible = 0;
      var terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      items.forEach(function (item) {
        var okSection = state.section === 'all' || item.getAttribute('data-section') === state.section;
        var tags = (item.getAttribute('data-tags') || '').split('|');
        var okTag = !state.tag || tags.indexOf(state.tag) !== -1;
        var hay = (item.getAttribute('data-search') || '') + ' ' + tags.join(' ').toLowerCase();
        var okQ = terms.every(function (t) { return hay.indexOf(t) !== -1; });
        var show = okSection && okTag && okQ;
        item.hidden = !show;
        if (show) visible++;
      });
      filterBtns.forEach(function (b) {
        var active = b.getAttribute('data-filter') === state.section;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      var parts = [];
      if (state.section !== 'all') {
        var activeBtn = filterBtns.filter(function (b) { return b.getAttribute('data-filter') === state.section; })[0];
        if (activeBtn) parts.push('栏目：' + activeBtn.textContent.replace(/\d+/g, '').trim());
      }
      if (state.tag) parts.push('标签：' + state.tag);
      if (state.q) parts.push('关键词：“' + state.q + '”');
      if (statusEl) {
        statusEl.textContent = '显示 ' + visible + ' / ' + items.length + ' 篇文章' + (parts.length ? '（' + parts.join('；') + '）' : '');
      }
      if (emptyEl) emptyEl.hidden = visible !== 0;
    };

    var syncUrl = function () {
      try {
        var url = new URL(window.location.href);
        if (state.tag) url.searchParams.set('tag', state.tag); else url.searchParams.delete('tag');
        if (state.section !== 'all') url.searchParams.set('section', state.section); else url.searchParams.delete('section');
        window.history.replaceState(null, '', url.toString());
      } catch (e) { /* ignore */ }
    };

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.section = btn.getAttribute('data-filter') || 'all';
        state.tag = '';
        syncUrl();
        applyArchive();
      });
    });
    if (archiveSearch) {
      archiveSearch.addEventListener('input', function () {
        state.q = archiveSearch.value.trim();
        applyArchive();
      });
    }
    $$('[data-tag-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var t = btn.getAttribute('data-tag-btn') || '';
        state.tag = state.tag === t ? '' : t;
        if (state.tag) state.section = 'all';
        syncUrl();
        applyArchive();
        archive.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      });
    });
    $$('[data-tag-link]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        state.tag = a.getAttribute('data-tag-link') || '';
        state.section = 'all';
        if (archiveSearch) archiveSearch.value = '';
        state.q = '';
        syncUrl();
        applyArchive();
        archive.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      });
    });

    try {
      var params = new URLSearchParams(window.location.search);
      var initTag = params.get('tag');
      var initSection = params.get('section');
      if (initTag) state.tag = initTag;
      if (initSection) state.section = initSection;
    } catch (e) { /* ignore */ }
    applyArchive();
  }

  /* ---------------- 返回顶部 ---------------- */
  var toTop = $('[data-to-top]');
  if (toTop) {
    var toggleToTop = function () { toTop.hidden = window.scrollY < 640; };
    window.addEventListener('scroll', toggleToTop, { passive: true });
    toggleToTop();
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------------- 首页 Hero 按钮锚点（平滑滚动，尊重减少动态） ---------------- */
  $$('a[href^="#"]').forEach(function (a) {
    var href = a.getAttribute('href');
    if (!href || href === '#' || a.closest('.toc') || a.closest('.prevnext')) return;
    a.addEventListener('click', function (e) {
      var target = document.getElementById(href.slice(1));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      if (history.replaceState) history.replaceState(null, '', href);
    });
  });
})();
