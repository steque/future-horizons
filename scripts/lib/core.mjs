// 页面渲染核心：布局、头部、底部、卡片与通用组件
import { SECTIONS, sectionByKey } from '../../content/sections.mjs';

export const SITE = 'https://steque.github.io/future-horizons';
export const BUILD_DATE = '2026-12-30';
export const SITE_NAME = '未来视界 Future Horizons';
export const SLOGAN = '看见变化，理解未来，发现新机会。';

export function esc(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function fmtDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${y} 年 ${m} 月 ${d} 日`;
}

export function shortDate(iso) {
  if (!iso) return '';
  return iso.replace(/-/g, '.');
}

export function readingMinutes(article) {
  let text = article.dek + (article.keyPoints || []).join('') + (article.actions || []).join('');
  for (const b of article.body || []) {
    text += b[0] + (b[1] || []).join('') + (b[2] || []).join('');
  }
  for (const s of article.scenarios || []) text += s[0] + s[1];
  text += (article.signals || []).join('');
  const chars = text.replace(/\s+/g, '').length;
  return Math.max(3, Math.round(chars / 380));
}

export function canonicalUrl(path) {
  return `${SITE}/${path}`;
}

// ---------- 图标 ----------
export const ICONS = {
  search: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>',
  menu: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  arrowUp: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2" stroke-linecap="round"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
  download: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>',
  edit: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13 7 4 4"/></svg>',
};

export function brandMark(rel) {
  return `<a class="brand" href="${rel}index.html" aria-label="未来视界 Future Horizons 首页">
    <span class="brand__mark" aria-hidden="true">
      <svg viewBox="0 0 44 44" width="40" height="40"><rect width="44" height="44" rx="10" fill="#142638"/><circle cx="22" cy="27" r="9" fill="#D98B56"/><path d="M5 28h34v7H5z" fill="#142638"/><path d="M9 27h26" stroke="#F7F8F6" stroke-width="2.4" stroke-linecap="round"/><path d="M13 20c2.5-4 5.5-6 9-6s6.5 2 9 6" fill="none" stroke="#3F83A8" stroke-width="2.4" stroke-linecap="round"/></svg>
    </span>
    <span class="brand__text"><span class="brand__zh">未来视界</span><span class="brand__en">FUTURE HORIZONS</span></span>
  </a>`;
}

const NAV_ITEMS = [
  { key: 'home', label: '首页', href: 'index.html' },
  ...SECTIONS.map(s => ({ key: s.key, label: s.short, href: `${s.path}/index.html` })),
];

const UTIL_LINKS = [
  { key: 'trends', label: '趋势专题', href: 'trends/index.html' },
  { key: 'articles', label: '全部文章', href: 'articles/index.html' },
  { key: 'research', label: '研究资料', href: 'research/index.html' },
  { key: 'toolkit', label: '未来工具箱', href: 'toolkit/index.html' },
  { key: 'about', label: '关于本站', href: 'about/index.html' },
];

export function header(rel, activeKey = '') {
  const nav = NAV_ITEMS.map(it =>
    `<a class="nav__link${it.key === activeKey ? ' is-active' : ''}" href="${rel}${it.href}"${it.key === activeKey ? ' aria-current="page"' : ''}>${esc(it.label)}</a>`
  ).join('');
  const util = UTIL_LINKS.map(it =>
    `<a class="util__link${it.key === activeKey ? ' is-active' : ''}" href="${rel}${it.href}"${it.key === activeKey ? ' aria-current="page"' : ''}>${esc(it.label)}</a>`
  ).join('');
  const drawerUtil = UTIL_LINKS.map(it => `<a href="${rel}${it.href}">${esc(it.label)}</a>`).join('');
  return `<a class="skip-link" href="#main">跳到主要内容</a>
  <header class="site-header" id="site-header">
    <div class="header-top">
      <div class="container header-top__inner">
        ${brandMark(rel)}
        <p class="header-tagline">看见变化，理解未来，发现新机会。<span>Understand Change. Explore Tomorrow.</span></p>
        <div class="header-actions">
          <button class="icon-btn" type="button" data-search-open aria-label="搜索全站文章" title="搜索（快捷键 /）">${ICONS.search}</button>
          <button class="icon-btn nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="site-nav" aria-label="打开导航菜单">${ICONS.menu}</button>
        </div>
      </div>
    </div>
    <div class="header-nav">
      <div class="container header-nav__inner">
        <nav class="nav" id="site-nav" aria-label="主导航">
          <div class="nav__head">
            <span>栏目导航</span>
            <button class="icon-btn" type="button" data-nav-close aria-label="关闭导航菜单">${ICONS.close}</button>
          </div>
          <div class="nav__links">${nav}</div>
          <div class="nav__extra">
            <p class="nav__extra-title">探索</p>
            ${drawerUtil}
          </div>
        </nav>
        <div class="nav-scrim" data-nav-close hidden></div>
        <div class="util" aria-label="快捷入口">
          <span class="util__label">探索</span>${util}
        </div>
      </div>
    </div>
  </header>`;
}

export function footer(rel) {
  const secLinks = SECTIONS.map(s => `<li><a href="${rel}${s.path}/index.html">${esc(s.name)}</a></li>`).join('');
  const explore = [
    ['trends/index.html', '趋势专题'],
    ['articles/index.html', '全部文章'],
    ['research/index.html', '研究资料中心'],
    ['toolkit/index.html', '未来趋势工具箱'],
    ['sources/index.html', '信息来源说明'],
    ['about/index.html', '关于本站'],
  ].map(([h, l]) => `<li><a href="${rel}${h}">${esc(l)}</a></li>`).join('');
  return `<footer class="site-footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        ${brandMark(rel)}
        <p class="footer-slogan">看见变化，理解未来，发现新机会。</p>
        <p class="footer-en">Understand Change. Explore Tomorrow. Discover Opportunities.</p>
        <p class="footer-desc">面向普通人的未来趋势研究平台：从科技革命到产业变迁，从未来职业到社会发展，帮助你理解正在改变世界的力量。</p>
      </div>
      <nav class="footer-col" aria-label="九大栏目">
        <h2>九大栏目</h2>
        <ul>${secLinks}</ul>
      </nav>
      <nav class="footer-col" aria-label="探索本站">
        <h2>探索</h2>
        <ul>${explore}</ul>
      </nav>
      <div class="footer-col footer-note">
        <h2>阅读说明</h2>
        <p>本站文章为原创研究性内容，力求区分已发生的事实、合理推断与未来情景。预测存在不确定性，不构成投资、医疗或法律建议。</p>
        <p>图片来自 Pexels，采用 Pexels License；详见 <a href="${rel}sources/index.html">信息来源说明</a>。</p>
      </div>
    </div>
    <div class="footer-bottom">
      <div class="container footer-bottom__inner">
        <p>© 2026 未来视界 Future Horizons · 看见变化，理解未来，发现新机会。</p>
        <p>静态站点 · 无跟踪 · 无广告</p>
      </div>
    </div>
  </footer>`;
}

export function searchOverlay(rel) {
  return `<div class="search-overlay" id="search-overlay" hidden>
    <div class="search-overlay__backdrop" data-search-close></div>
    <div class="search-panel" role="dialog" aria-modal="true" aria-labelledby="search-title">
      <div class="search-panel__head">
        <h2 id="search-title">搜索全站</h2>
        <button class="icon-btn" type="button" data-search-close aria-label="关闭搜索">${ICONS.close}</button>
      </div>
      <form class="search-form" role="search" data-search-form>
        <label class="sr-only" for="search-input">输入关键词搜索文章、栏目与工具</label>
        <span class="search-form__icon">${ICONS.search}</span>
        <input id="search-input" type="search" name="q" placeholder="搜索趋势、技术、行业或文章标题…" autocomplete="off">
        <button class="btn btn--primary btn--sm" type="submit">搜索</button>
      </form>
      <p class="search-hint">例如：AI Agent、人形机器人、储能、老龄化、趋势评估</p>
      <div class="search-suggest" data-search-suggest>
        <span>热门搜索：</span>
        <button type="button" data-search-term="AI">AI</button>
        <button type="button" data-search-term="机器人">机器人</button>
        <button type="button" data-search-term="储能">储能</button>
        <button type="button" data-search-term="老龄化">老龄化</button>
        <button type="button" data-search-term="趋势">趋势</button>
      </div>
      <div class="search-results" data-search-results aria-live="polite"></div>
    </div>
  </div>`;
}

export function backToTop() {
  return `<button class="to-top" type="button" data-to-top aria-label="返回页面顶部" hidden>${ICONS.arrowUp}</button>`;
}

export function scripts(rel) {
  return `<script src="${rel}assets/js/app.js" defer></script>`;
}

export function layout({
  rel, title, desc, canonicalPath, image = 'hero-city', imageAlt = '', type = 'website',
  bodyClass = '', activeKey = '', content, jsonLd = null, noindex = false, pageScripts = '',
}) {
  const canon = canonicalPath !== null && canonicalPath !== undefined ? canonicalUrl(canonicalPath) : '';
  const ogImage = `${SITE}/assets/images/${image}.webp`;
  const ld = jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : '';
  const robots = noindex ? '<meta name="robots" content="noindex,follow">' : '';
  return `<!doctype html>
<html lang="zh-CN" data-root="${rel}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${canon ? `<link rel="canonical" href="${esc(canon)}">` : ''}
${robots}
<meta name="theme-color" content="#142638">
<link rel="icon" type="image/svg+xml" href="${rel}assets/svg/favicon.svg">
<meta property="og:type" content="${esc(type)}">
<meta property="og:site_name" content="未来视界 Future Horizons">
<meta property="og:locale" content="zh_CN">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${canon ? `<meta property="og:url" content="${esc(canon)}">` : ''}
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:image:alt" content="${esc(imageAlt || title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(ogImage)}">
<link rel="stylesheet" href="${rel}assets/css/main.css">
${ld}
</head>
<body class="${esc(bodyClass)}">
${header(rel, activeKey)}
<main id="main" tabindex="-1">
${content}
</main>
${footer(rel)}
${searchOverlay(rel)}
${backToTop()}
${scripts(rel)}
${pageScripts}
</body>
</html>
`;
}

// ---------- 常用组件 ----------
export function breadcrumbs(rel, items) {
  const parts = items.map((it, i) => {
    if (i === items.length - 1) return `<li aria-current="page">${esc(it.label)}</li>`;
    return `<li><a href="${rel}${it.href}">${esc(it.label)}</a></li>`;
  }).join('');
  return `<nav class="breadcrumbs" aria-label="面包屑导航"><ol>${parts}</ol></nav>`;
}

export function tagLinks(rel, tags, cls = '') {
  return (tags || []).map(t => `<a class="tag ${cls}" href="${rel}articles/index.html?tag=${encodeURIComponent(t)}">${esc(t)}</a>`).join('');
}

export function sectionKicker(rel, sectionKey, extra = '') {
  const s = sectionByKey[sectionKey];
  if (!s) return '';
  return `<a class="kicker kicker--link" href="${rel}${s.path}/index.html">${esc(s.name)}${extra ? ` · ${esc(extra)}` : ''}</a>`;
}

// 普通文章卡片（用于栏目页、相关文章）
export function articleCard(rel, article, { variant = '', showSection = false, headingLevel = 'h3' } = {}) {
  const s = sectionByKey[article.section];
  const cls = ['card', variant ? `card--${variant}` : ''].filter(Boolean).join(' ');
  const img = article.image || s.image;
  const imgHtml = variant === 'text' || variant === 'row' ? '' : `<a class="card__media" href="${rel}articles/${article.slug}.html" tabindex="-1" aria-hidden="true">
      <img src="${rel}assets/images/${img}-sm.webp" alt="${esc(article.imageAlt || s.name + '配图')}" width="800" height="534" loading="lazy" decoding="async">
    </a>`;
  return `<article class="${cls}">
    ${imgHtml}
    <div class="card__body">
      <div class="card__meta">
        ${showSection && s ? `<a class="card__section" href="${rel}${s.path}/index.html">${esc(s.short)}</a>` : ''}
        <span class="card__type">${esc(article.type)}</span>
        <span class="card__dot" aria-hidden="true">·</span>
        <span>${readingMinutes(article)} 分钟阅读</span>
      </div>
      <${headingLevel} class="card__title"><a href="${rel}articles/${article.slug}.html">${esc(article.title)}</a></${headingLevel}>
      <p class="card__dek">${esc(article.dek)}</p>
    </div>
  </article>`;
}

export function listRow(rel, article, index) {
  const s = sectionByKey[article.section];
  return `<li class="row-item">
    <span class="row-item__num" aria-hidden="true">${String(index).padStart(2, '0')}</span>
    <div class="row-item__body">
      <div class="row-item__meta"><span>${esc(s.short)}</span><span class="card__dot" aria-hidden="true">·</span><span>${esc(article.type)}</span><span class="card__dot" aria-hidden="true">·</span><span>${readingMinutes(article)} 分钟</span></div>
      <h3 class="row-item__title"><a href="${rel}articles/${article.slug}.html">${esc(article.title)}</a></h3>
      <p class="row-item__dek">${esc(article.dek)}</p>
    </div>
  </article>`;
}

export function sectionHead({ index, title, desc, href, linkLabel = '查看栏目', dark = false }) {
  return `<div class="section-head${dark ? ' section-head--dark' : ''}">
    <div class="section-head__main">
      ${index ? `<span class="section-head__index" aria-hidden="true">${esc(index)}</span>` : ''}
      <div>
        <h2 class="section-head__title">${esc(title)}</h2>
        ${desc ? `<p class="section-head__desc">${esc(desc)}</p>` : ''}
      </div>
    </div>
    ${href ? `<a class="section-head__link" href="${href}">${esc(linkLabel)} ${ICONS.arrow}</a>` : ''}
  </div>`;
}
