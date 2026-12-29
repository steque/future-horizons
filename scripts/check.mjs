// 全站静态校验：node scripts/check.mjs
// 检查内部链接、锚点、资源、SEO 元数据、标题层级、sitemap、搜索索引、内容数量与文档产物。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, BUILD_DATE } from './lib/core.mjs';
import { SECTIONS } from '../content/sections.mjs';
import { BOOKS, ORGS, REPORTS } from '../content/research.mjs';
import { images } from '../content/images.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const errors = [];
const warnings = [];
const stats = {};
const err = (file, msg) => errors.push(`[${file}] ${msg}`);
const warn = (file, msg) => warnings.push(`[${file}] ${msg}`);

function walk(dir, rel = '', out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? rel + '/' + ent.name : ent.name;
    if (ent.isDirectory()) {
      if (/^(\.git|\.tmp.*|node_modules|docs|tests)$/.test(ent.name)) continue;
      walk(path.join(dir, ent.name), r, out);
    } else {
      out.push(r.replace(/\\/g, '/'));
    }
  }
  return out;
}

const allFiles = walk(ROOT);
const htmlFiles = allFiles.filter((f) => f.endsWith('.html')).sort();
stats.htmlPages = htmlFiles.length;

const decodeEnt = (s) => String(s).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
function attrsOf(tagText) {
  const out = {};
  const head = tagText.replace(/^<\s*[a-zA-Z0-9-]+/, '').replace(/\/?>$/, '');
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(head))) {
    const v = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : '';
    out[m[1].toLowerCase()] = decodeEnt(v);
  }
  return out;
}
function stripForText(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ');
}
function cjkCount(text) {
  return (text.match(/[\u4e00-\u9fff]/g) || []).length;
}

function expectedCanonical(rel) {
  if (rel === 'index.html') return SITE + '/';
  if (rel.endsWith('/index.html')) return SITE + '/' + rel.slice(0, -'index.html'.length);
  return SITE + '/' + rel;
}

// ---------- 读取全部 HTML ----------
const docs = new Map();
for (const rel of htmlFiles) {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const ids = new Set();
  for (const m of html.matchAll(/\sid="([^"]+)"/g)) ids.add(m[1]);
  docs.set(rel, { html, ids });
}

// ---------- 解析本地引用 ----------
function resolveLocal(fromRel, raw) {
  const res = { raw, external: false, file: null, hash: '', query: '' };
  const u = String(raw || '').trim();
  if (!u) { res.error = 'empty reference'; return res; }
  if (/^(https?:|mailto:|tel:|javascript:|data:)/i.test(u)) { res.external = true; return res; }
  let rest = u;
  const hi = rest.indexOf('#');
  let hash = '';
  if (hi >= 0) { hash = rest.slice(hi + 1); rest = rest.slice(0, hi); }
  let query = '';
  const qi = rest.indexOf('?');
  if (qi >= 0) { query = rest.slice(qi + 1); rest = rest.slice(0, qi); }
  res.hash = hash; res.query = query;
  let decoded;
  try { decoded = decodeURIComponent(rest); } catch { decoded = rest; }
  if (decoded === '') { res.file = fromRel; return res; }
  if (decoded.startsWith('/future-horizons/')) decoded = decoded.slice('/future-horizons/'.length);
  else if (decoded.startsWith('/')) { res.error = `root-absolute path outside /future-horizons/: ${raw}`; return res; }
  let target = decoded.startsWith('/') ? decoded.slice(1) : path.posix.join(path.posix.dirname(fromRel), decoded);
  target = path.posix.normalize(target);
  if (target.startsWith('..')) { res.error = `path escapes site root: ${raw}`; return res; }
  const abs = path.join(ROOT, target);
  if (decoded.endsWith('/')) res.file = target.replace(/\/$/, '') + '/index.html';
  else if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) res.file = target + '/index.html';
  else res.file = target;
  return res;
}

// ---------- 每页检查 ----------
const titles = new Map();
const descs = new Map();
const canonicalOf = new Map();
const headingSamples = [];
let imgCount = 0, lazyImgCount = 0, svgImgCount = 0;
const navRequired = [
  'index.html', ...SECTIONS.map((s) => `${s.path}/index.html`),
];

for (const rel of htmlFiles) {
  const { html, ids } = docs.get(rel);
  const is404 = rel === '404.html';
  const isArticle = /^articles\/[^/]+\.html$/.test(rel) && rel !== 'articles/index.html';

  // --- 文档级 ---
  if (!/<html\b[^>]*\blang="zh-CN"/i.test(html)) err(rel, '<html> 缺少 lang="zh-CN"');
  if (!/<html\b[^>]*\bdata-root="/i.test(html)) err(rel, '<html> 缺少 data-root');
  if (!/<meta\b[^>]*name="viewport"[^>]*content="[^"]*width=device-width/i.test(html)) err(rel, '缺少 viewport meta');
  if (!/<main\b/i.test(html)) err(rel, '缺少 <main> 地标');

  // --- title / description / canonical / og ---
  const titleM = html.match(/<title>([\s\S]*?)<\/title>/i);
  const title = titleM ? decodeEnt(titleM[1]).trim() : '';
  if (!title) err(rel, '缺少或空 <title>');
  else {
    if (title.length < 8 || title.length > 90) warn(rel, `title 长度 ${title.length} 不在 8–90 之间：${title}`);
    if (titles.has(title)) err(rel, `title 与其他页面重复：${title}（另见 ${titles.get(title)}）`);
    else titles.set(title, rel);
  }
  const descM = html.match(/<meta\b[^>]*name="description"[^>]*content="([^"]*)"[^>]*>/i);
  const desc = descM ? decodeEnt(descM[1]).trim() : '';
  if (!desc) err(rel, '缺少或空 meta description');
  else {
    if (desc.length < 40 || desc.length > 220) warn(rel, `description 长度 ${desc.length} 不在 40–220 之间`);
    if (descs.has(desc)) warn(rel, `description 与其他页面重复（${descs.get(desc)}）`);
    else descs.set(desc, rel);
  }
  const canM = html.match(/<link\b[^>]*rel="canonical"[^>]*href="([^"]*)"[^>]*>/i);
  const canonical = canM ? decodeEnt(canM[1]) : '';
  if (!canonical) err(rel, '缺少 canonical');
  else {
    const want = expectedCanonical(rel);
    if (is404) { /* 404 不参与 sitemap，canonical 形式同样校验 */ }
    if (canonical !== want) err(rel, `canonical 应为 ${want}，实际为 ${canonical}`);
    if (canonicalOf.has(canonical)) err(rel, `canonical 与其他页面重复：${canonicalOf.get(canonical)}`);
    canonicalOf.set(canonical, rel);
  }
  for (const prop of ['og:type', 'og:title', 'og:description', 'og:url', 'og:image']) {
    if (!new RegExp(`<meta\\b[^>]*property="${prop}"[^>]*content="[^"]+"`, 'i').test(html)) err(rel, `缺少 Open Graph ${prop}`);
  }
  const ogUrlM = html.match(/<meta\b[^>]*property="og:url"[^>]*content="([^"]*)"/i);
  if (ogUrlM && canonical && decodeEnt(ogUrlM[1]) !== canonical) err(rel, `og:url 与 canonical 不一致：${ogUrlM[1]}`);
  if (!/<link\b[^>]*rel="icon"[^>]*href="[^"]+"/i.test(html)) err(rel, '缺少 favicon link');

  // --- JSON-LD ---
  let ldCount = 0;
  for (const m of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    ldCount += 1;
    try { JSON.parse(m[1]); } catch (e) { err(rel, `JSON-LD 解析失败：${e.message}`); }
  }
  if (!ldCount) err(rel, '缺少 JSON-LD 结构化数据');

  // --- 可见文本 ---
  const visible = stripForText(html);
  if (/github/i.test(visible)) err(rel, '前台可见文本出现 GitHub 字样（前台不得出现 GitHub 链接、Logo 或推广内容）');
  if (/(lorem ipsum|TODO\b|FIXME\b|此处省略|占位文字|占位符|示例占位|待补充内容)/i.test(visible)) err(rel, '可见文本疑似包含占位文字');

  // --- 标题层级 ---
  const noScript = html.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ').replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ');
  const hs = [...noScript.matchAll(/<h([1-6])\b[^>]*>/gi)].map((m) => Number(m[1]));
  const h1n = hs.filter((n) => n === 1).length;
  if (h1n !== 1) err(rel, `<h1> 数量应为 1，实际为 ${h1n}`);
  let prevH = 0;
  for (const h of hs) {
    if (prevH && h > prevH + 1) {
      err(rel, `标题层级跳跃：h${prevH} 之后出现 h${h}`);
      if (headingSamples.length < 8) headingSamples.push(`${rel}: h${prevH}->h${h}`);
      break;
    }
    prevH = h;
  }

  // --- 重复 id ---
  const idSeen = new Set();
  for (const m of html.matchAll(/\sid="([^"]+)"/g)) {
    if (idSeen.has(m[1])) err(rel, `重复的 id：${m[1]}`);
    idSeen.add(m[1]);
  }

  // --- 标签/属性/引用检查 ---
  const localTargets = new Set();
  let anchorsWithoutHref = 0;
  for (const m of html.matchAll(/<(a|link|script|img|source|area|iframe)\b[^>]*>/gi)) {
    const tagName = m[1].toLowerCase();
    const tagText = m[0];
    const a = attrsOf(tagText);
    if (tagName === 'a') {
      if (!('href' in a)) { anchorsWithoutHref += 1; if (anchorsWithoutHref <= 2) err(rel, `<a> 缺少 href：${tagText.slice(0, 80)}`); continue; }
      const r = resolveLocal(rel, a.href);
      if (r.error) { err(rel, `链接无效（${r.error}）：${tagText.slice(0, 100)}`); continue; }
      if (r.external) continue;
      if (r.file) {
        localTargets.add(r.file);
        const abs = path.join(ROOT, r.file);
        if (!fs.existsSync(abs)) { err(rel, `内部链接目标不存在：${a.href} → ${r.file}`); continue; }
        if (r.hash) {
          const targetDoc = docs.get(r.file);
          if (targetDoc) {
            let hash = r.hash;
            try { hash = decodeURIComponent(hash); } catch {}
            if (!targetDoc.ids.has(hash) && !/^!\w+$/.test(hash)) {
              err(rel, `锚点目标不存在：#${hash}（${r.file}，来自 ${a.href.slice(0, 90)}）`);
            }
          }
        }
      }
    } else if (tagName === 'link') {
      const relAttr = (a.rel || '').toLowerCase();
      if (relAttr === 'canonical') continue;
      if (!a.href) { err(rel, `<link rel="${relAttr}"> 缺少 href`); continue; }
      const r = resolveLocal(rel, a.href);
      if (r.external) {
        if (['stylesheet', 'icon', 'preload', 'manifest', 'modulepreload'].includes(relAttr)) err(rel, `外部资源 link（${relAttr}）：${a.href}`);
        continue;
      }
      if (r.error) { err(rel, `link 引用无效（${r.error}）：${tagText.slice(0, 100)}`); continue; }
      if (r.file && !fs.existsSync(path.join(ROOT, r.file))) err(rel, `link 资源不存在：${a.href} → ${r.file}`);
    } else if (tagName === 'script') {
      if (!a.src) continue;
      const r = resolveLocal(rel, a.src);
      if (r.external) { err(rel, `外部脚本：${a.src}`); continue; }
      if (r.error || !fs.existsSync(path.join(ROOT, r.file))) err(rel, `脚本不存在：${a.src}`);
      else localTargets.add(r.file);
    } else if (tagName === 'img') {
      imgCount += 1;
      if (!('alt' in a)) err(rel, `图片缺少 alt：${a.src || tagText.slice(0, 60)}`);
      else if (!a.alt.trim() && a['aria-hidden'] !== 'true' && a.role !== 'presentation') err(rel, `图片 alt 为空且未标注装饰性：${a.src || tagText.slice(0, 60)}`);
      if (!a.src) { err(rel, `图片缺少 src：${tagText.slice(0, 80)}`); continue; }
      const r = resolveLocal(rel, a.src);
      if (r.external) { err(rel, `远程图片：${a.src}`); continue; }
      if (r.error || !fs.existsSync(path.join(ROOT, r.file))) { err(rel, `图片文件不存在：${a.src}`); continue; }
      if (!a.width || !a.height || !(Number(a.width) > 0) || !(Number(a.height) > 0)) err(rel, `图片缺少有效的 width/height：${a.src}`);
      if (a.loading === 'lazy') lazyImgCount += 1;
      if (/\.svg$/i.test(r.file)) svgImgCount += 1;
    } else if (tagName === 'source') {
      for (const attr of ['src', 'srcset']) {
        if (!a[attr]) continue;
        for (const part of a[attr].split(',')) {
          const u = part.trim().split(/\s+/)[0];
          if (!u) continue;
          const r = resolveLocal(rel, u);
          if (r.external) err(rel, `外部媒体资源：${u}`);
          else if (r.error || !fs.existsSync(path.join(ROOT, r.file))) err(rel, `媒体资源不存在：${u}`);
        }
      }
    } else if (tagName === 'iframe') {
      err(rel, '页面包含 iframe（本站应无外部嵌入）');
    }
  }

  // 全站导航：每页应可到达首页与九大栏目
  if (!is404 || true) {
    for (const need of navRequired) {
      if (!localTargets.has(need)) err(rel, `页面缺少指向 ${need} 的站内导航/页脚链接`);
    }
  }

  // --- 文章页专项 ---
  if (isArticle) {
    stats.articles = (stats.articles || 0) + 1;
    for (const [name, re] of [
      ['面包屑', /aria-label="面包屑导航"/],
      ['文章目录', /<aside\b[^>]*class="toc"/],
      ['阅读进度', /class="progress-bar"|data-progress/],
      ['相关文章', /相关阅读|相关文章|延伸阅读/],
      ['上一篇/下一篇', /上一篇[\s\S]*下一篇|下一篇[\s\S]*上一篇/],
      ['阅读时间', /\d+\s*分钟/],
      ['<time>', /<time\b[^>]*datetime="\d{4}-\d{2}-\d{2}"/],
    ]) {
      if (!re.test(html)) err(rel, `文章页缺少「${name}」元素`);
    }
    const mainM = html.match(/<main\b[\s\S]*?<\/main>/i);
    const bodyText = stripForText(mainM ? mainM[0] : html);
    const cjk = cjkCount(bodyText);
    stats.articleCjk = stats.articleCjk || { min: Infinity, max: 0, total: 0, minSlug: '' };
    stats.articleCjk.total += cjk;
    if (cjk < stats.articleCjk.min) { stats.articleCjk.min = cjk; stats.articleCjk.minSlug = rel; }
    if (cjk > stats.articleCjk.max) stats.articleCjk.max = cjk;
    if (cjk < 800) err(rel, `文章正文汉字数偏少（${cjk}），疑似内容不足`);
    const h2n = (noScript.match(/<h2\b/g) || []).length;
    if (h2n < 3) err(rel, `文章页 h2 小节数仅 ${h2n} 个（至少应有 3 个）`);
  }

  // --- 首页与栏目页 ---
  if (rel === 'index.html') {
    for (const s of SECTIONS) {
      if (!localTargets.has(`${s.path}/index.html`)) err(rel, `首页缺少栏目链接：${s.path}`);
    }
    for (const need of ['toolkit/index.html', 'research/index.html', 'trends/index.html', 'about/index.html', 'sources/index.html']) {
      if (!localTargets.has(need)) err(rel, `首页缺少入口链接：${need}`);
    }
  }
  if (SECTIONS.some((s) => rel === `${s.path}/index.html`)) {
    const section = SECTIONS.find((s) => rel === `${s.path}/index.html`);
    const artLinks = [...localTargets].filter((f) => f.startsWith('articles/') && f !== 'articles/index.html');
    if (artLinks.length < 7) err(rel, `栏目页只链接到 ${artLinks.length} 篇文章（至少 7 篇）`);
    if (!/<img\b[^>]*src="\.\.\/assets\/images\//.test(html)) err(rel, '栏目页缺少栏目图片');
    void section;
  }
  if (rel === 'toolkit/index.html') {
    const tabs = (html.match(/class="tool-tab\b/g) || []).length;
    const panels = (html.match(/class="tool-panel"/g) || []).length;
    if (tabs !== 8) err(rel, `工具页签数量应为 8，实际为 ${tabs}`);
    if (panels !== 8) err(rel, `工具面板数量应为 8，实际为 ${panels}`);
    if (!/assets\/js\/tools\.js/.test(html)) err(rel, '工具页未引用 tools.js');
    for (const k of ['observer', 'opportunity', 'scenarios', 'maturity', 'valuechain', 'skills', 'credibility', 'roadmap']) {
      if (!html.includes(`data-tool="${k}"`)) err(rel, `工具页缺少面板 data-tool="${k}"`);
    }
  }
  if (rel === 'research/index.html') {
    if (!/维基|推荐书籍|书籍|书单/.test(visible)) err(rel, '研究资料页缺少书籍内容');
  }
}

// 文章文件统计
const articleFiles = htmlFiles.filter((f) => /^articles\/[^/]+\.html$/.test(f) && f !== 'articles/index.html');
stats.articleFiles = articleFiles.length;
if (articleFiles.length < 63) err('articles/', `文章详情页仅 ${articleFiles.length} 篇（至少 63 篇）`);

// ---------- 内容数据检查 ----------
if (SECTIONS.length !== 9) err('content/sections.mjs', `栏目数量应为 9，实际为 ${SECTIONS.length}`);
stats.sections = SECTIONS.length;
stats.books = BOOKS.length; stats.orgs = ORGS.length; stats.reports = REPORTS.length;
if (BOOKS.length < 10) err('content/research.mjs', `书籍数量应至少 10，实际 ${BOOKS.length}`);
if (ORGS.length < 9) err('content/research.mjs', `机构数量应至少 9，实际 ${ORGS.length}`);
if (REPORTS.length < 6) err('content/research.mjs', `报告数量应至少 6，实际 ${REPORTS.length}`);

const requiredBooks = ['The Innovators', 'The Second Machine Age', 'The Industries of the Future', 'The Coming Wave', 'The Technology Trap', 'The Future Is Faster Than You Think', 'Superforecasting', 'Range', 'The Singularity Is Nearer', 'The Fourth Industrial Revolution'];
for (const b of requiredBooks) {
  if (!BOOKS.some((x) => `${x.title} ${x.zh || ''}`.toLowerCase().includes(b.toLowerCase()))) err('content/research.mjs', `缺少指定书籍：${b}`);
}
for (const b of BOOKS) {
  for (const f of ['title', 'zh', 'author', 'year', 'theme', 'summary', 'readers', 'methods', 'limits']) {
    if (!b[f] || (typeof b[f] === 'string' && b[f].trim().length < 2)) err('content/research.mjs', `书籍《${b.title}》字段 ${f} 为空`);
  }
  if (!Array.isArray(b.points) || b.points.length < 3) err('content/research.mjs', `书籍《${b.title}》points 少于 3 条`);
}
const requiredOrgs = ['World Economic Forum', 'McKinsey', 'OECD', 'MIT Technology Review', 'IEEE Spectrum', 'CSIRO', 'Our World in Data', 'International Energy Agency', 'IPCC'];
for (const o of requiredOrgs) {
  if (!ORGS.some((x) => (x.name || '').toLowerCase().includes(o.toLowerCase()))) err('content/research.mjs', `缺少指定机构：${o}`);
}
for (const o of ORGS) {
  if (!/^https:\/\//.test(o.url || '')) err('content/research.mjs', `机构 ${o.name} 缺少 https 链接`);
  if (!o.desc || !o.use) err('content/research.mjs', `机构 ${o.name} 缺少介绍或使用建议`);
}
for (const r of REPORTS) {
  for (const f of ['org', 'title', 'date', 'note']) if (!r[f] || !String(r[f]).trim()) err('content/research.mjs', `报告缺少字段 ${f}：${JSON.stringify(r).slice(0, 80)}`);
  if (!/^https:\/\//.test(r.url || '')) err('content/research.mjs', `报告《${r.title}》缺少 https 原始链接`);
}

// ---------- 图片 ----------
stats.images = images.length;
stats.imageFiles = allFiles.filter((f) => f.startsWith('assets/images/')).length;
if (images.length < 19) err('content/images.mjs', `图片元数据数量为 ${images.length}（预期 19）`);
for (const im of images) {
  for (const f of ['name', 'pexelsId', 'alt', 'desc', 'author', 'authorUrl', 'page', 'usage']) {
    if (!im[f] || !String(im[f]).trim()) err('content/images.mjs', `图片 ${im.name} 缺少字段 ${f}`);
  }
  if (!/^https:\/\//.test(im.page || '')) err('content/images.mjs', `图片 ${im.name} 的 Pexels 页面链接无效`);
  for (const suffix of ['.webp', '-sm.webp']) {
    const p = path.join(ROOT, 'assets/images', im.name + suffix);
    if (!fs.existsSync(p)) err('assets/images/', `缺少图片文件 ${im.name}${suffix}`);
    else if (fs.statSync(p).size < 800) err('assets/images/', `图片文件过小：${im.name}${suffix}`);
  }
}
if (stats.imageFiles < images.length * 2) err('assets/images/', `图片文件数 ${stats.imageFiles} 少于 ${images.length * 2}`);

// ---------- SVG ----------
const expectedSvgs = [
  'favicon.svg', 'global-tech-change-map.svg', 'future-energy-system.svg', 'trend-to-opportunity-flow.svg',
  'horizon-framework.svg', 'ai-tech-structure.svg', 'robotics-industry-chain.svg', 'biotech-pathway.svg',
  'tech-diffusion-curve.svg', 'value-chain-shift.svg', 'future-skills-structure.svg', 'future-society-map.svg',
];
stats.svgs = 0;
function xmlWellFormed(xml) {
  const stack = [];
  const re = /<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<!DOCTYPE[^>]*>|<\/?([A-Za-z][\w:.-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;
  const body = xml.replace(/<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE[^>]*>/g, '');
  let m, last = 0;
  while ((m = re.exec(body))) {
    if (m.index !== last && body.slice(last, m.index).includes('<')) return false;
    last = re.lastIndex;
    const raw = m[0];
    if (raw.startsWith('<?') || raw.startsWith('<!--') || raw.startsWith('<!')) continue;
    const name = m[1], selfClose = m[3] === '/';
    if (raw.startsWith('</')) {
      if (stack.pop() !== name) return false;
    } else if (!selfClose) stack.push(name);
  }
  if (body.slice(last).includes('<')) return false;
  return stack.length === 0;
}
for (const name of expectedSvgs) {
  const p = path.join(ROOT, 'assets/svg', name);
  if (!fs.existsSync(p)) { err('assets/svg/', `缺少 ${name}`); continue; }
  const s = fs.readFileSync(p, 'utf8');
  stats.svgs += 1;
  if (!/^\s*<svg\b[\s\S]*<\/svg>\s*$/.test(s)) err('assets/svg/' + name, '不是完整的 <svg> 文档');
  if (!/<title\b/.test(s)) err('assets/svg/' + name, '缺少 <title>');
  if (/<script\b/i.test(s)) err('assets/svg/' + name, 'SVG 中不应包含脚本');
  if (/https?:\/\//i.test(s.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, ''))) err('assets/svg/' + name, 'SVG 引用了外部 URL');
  if (/font-family[^;}]*@import|@font-face/i.test(s)) err('assets/svg/' + name, 'SVG 不应嵌入外部字体');
  if (!xmlWellFormed(s)) err('assets/svg/' + name, 'SVG XML 结构不平衡');
}

// ---------- CSS / JS ----------
const cssPath = 'assets/css/main.css';
const css = fs.readFileSync(path.join(ROOT, cssPath), 'utf8');
if (/@import\b/i.test(css)) err(cssPath, 'CSS 不应使用 @import');
if (/url\(\s*['"]?https?:/i.test(css)) err(cssPath, 'CSS 引用了远程资源');
if (/@font-face/i.test(css)) warn(cssPath, 'CSS 包含 @font-face（请确认无外部字体）');
const openBraces = (css.match(/{/g) || []).length, closeBraces = (css.match(/}/g) || []).length;
if (openBraces !== closeBraces) err(cssPath, `CSS 花括号不配对：{ ${openBraces} 个，} ${closeBraces} 个`);
for (const jsf of ['assets/js/app.js', 'assets/js/tools.js']) {
  const code = fs.readFileSync(path.join(ROOT, jsf), 'utf8');
  try { new Function(code); } catch (e) { err(jsf, `JavaScript 语法错误：${e.message}`); }
  if (/https?:\/\//.test(code)) warn(jsf, 'JS 中出现 http(s):// 文本，请确认不是外部依赖');
}

// ---------- sitemap / robots / search-index ----------
const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
stats.sitemapUrls = locs.length;
const locSet = new Set();
for (const loc of locs) {
  if (locSet.has(loc)) err('sitemap.xml', `重复 URL：${loc}`);
  locSet.add(loc);
  if (!loc.startsWith(SITE + '/')) { err('sitemap.xml', `URL 不在站点路径下：${loc}`); continue; }
  const p = loc.slice(SITE.length + 1);
  const file = p === '' ? 'index.html' : p.endsWith('/') ? p + 'index.html' : p;
  if (!fs.existsSync(path.join(ROOT, file))) err('sitemap.xml', `URL 对应文件不存在：${loc} → ${file}`);
}
for (const rel of htmlFiles) {
  if (rel === '404.html') continue;
  const can = expectedCanonical(rel);
  if (!locSet.has(can)) err('sitemap.xml', `缺少页面：${can}`);
}
for (const loc of locSet) {
  if (new URL(loc).host !== 'steque.github.io') err('sitemap.xml', `非预期域名：${loc}`);
}

const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
if (!/User-agent:\s*\*/i.test(robots)) err('robots.txt', '缺少 User-agent');
if (!robots.includes(`Sitemap: ${SITE}/sitemap.xml`)) err('robots.txt', `缺少 Sitemap: ${SITE}/sitemap.xml`);
if (!fs.existsSync(path.join(ROOT, '.nojekyll'))) err('.nojekyll', '缺少 .nojekyll');

const searchIndex = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/search-index.json'), 'utf8'));
stats.searchEntries = searchIndex.length;
if (!Array.isArray(searchIndex) || searchIndex.length < 74) err('data/search-index.json', `搜索索引条目仅 ${searchIndex.length}`);
const seenU = new Set();
for (const e of searchIndex) {
  for (const f of ['t', 'u', 'c', 'k', 'y', 'd', 's']) {
    if (!e[f] || !String(e[f]).trim()) err('data/search-index.json', `条目缺少字段 ${f}：${JSON.stringify(e).slice(0, 80)}`);
  }
  if (!Array.isArray(e.g) || !e.g.length) err('data/search-index.json', `条目缺少标签：${e.u}`);
  if (seenU.has(e.u)) err('data/search-index.json', `重复条目：${e.u}`);
  seenU.add(e.u);
  if (!fs.existsSync(path.join(ROOT, e.u.replace(/[?#].*$/, '')))) err('data/search-index.json', `索引指向的文件不存在：${e.u}`);
}
const indexedArticles = [...seenU].filter((u) => /^articles\/.+\.html$/.test(u) && u !== 'articles/index.html').length;
if (indexedArticles !== articleFiles.length) err('data/search-index.json', `文章索引 ${indexedArticles} 条，与文章文件 ${articleFiles.length} 篇不一致`);

// ---------- 内容栏目文章数（由构建产物统计） ----------
for (const s of SECTIONS) {
  const html = docs.get(`${s.path}/index.html`).html;
  const n = new Set([...html.matchAll(/href="\.\.\/articles\/([^"#?]+\.html)"/g)].map((m) => m[1])).size;
  if (n < 7) err(`${s.path}/index.html`, `指向的文章数 ${n} 少于 7`);
}

// ---------- 文档与部署产物 ----------
for (const f of ['PROJECT_PROMPT.md', 'README.md', 'docs/ACCEPTANCE_PROMPT.md', 'IMAGE_SOURCES.md', 'LICENSE', '.gitignore', '.github/workflows/deploy.yml']) {
  if (!fs.existsSync(path.join(ROOT, f))) err(f, '缺少必需文件');
}
if (fs.existsSync(path.join(ROOT, '.github/workflows/deploy.yml'))) {
  const wf = fs.readFileSync(path.join(ROOT, '.github/workflows/deploy.yml'), 'utf8');
  for (const [label, re] of [
    ['main 分支', /branches:\s*\[?\s*main/],
    ['checkout', /actions\/checkout@/],
    ['configure-pages', /actions\/configure-pages@/],
    ['upload-pages-artifact', /actions\/upload-pages-artifact@/],
    ['deploy-pages', /actions\/deploy-pages@/],
    ['pages: write', /pages:\s*write/],
    ['id-token: write', /id-token:\s*write/],
    ['path: .', /path:\s*['"]?\.\/*['"]?\s*$/m],
  ]) {
    if (!re.test(wf)) err('.github/workflows/deploy.yml', `工作流缺少：${label}`);
  }
}
if (fs.existsSync(path.join(ROOT, 'README.md'))) {
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  for (const m of readme.matchAll(/\]\(([^)]+)\)/g)) {
    const u = m[1];
    if (/^(https?:|#|mailto:)/.test(u)) continue;
    const target = u.split('#')[0];
    if (!target) continue;
    if (!fs.existsSync(path.join(ROOT, decodeURIComponent(target)))) err('README.md', `相对链接目标不存在：${u}`);
  }
  for (const shot of ['pc-home', 'mobile-home', 'ai-section', 'industry-section', 'article-detail', 'trend-detail', 'toolkit-opportunity', 'toolkit-skills']) {
    if (!readme.includes(shot)) err('README.md', `未引用截图 ${shot}`);
  }
}
const shotDir = path.join(ROOT, 'docs/screenshots');
const shots = fs.existsSync(shotDir) ? fs.readdirSync(shotDir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)) : [];
stats.screenshots = shots.length;
if (shots.length < 8) err('docs/screenshots/', `真实网页截图仅 ${shots.length} 张（至少 8 张）`);
for (const f of shots) {
  if (fs.statSync(path.join(shotDir, f)).size < 15000) err('docs/screenshots/' + f, '截图文件过小，疑似不是真实截图');
}
if (fs.existsSync(path.join(ROOT, 'IMAGE_SOURCES.md'))) {
  const src = fs.readFileSync(path.join(ROOT, 'IMAGE_SOURCES.md'), 'utf8');
  for (const im of images) {
    if (!src.includes(im.name) || !src.includes(im.author) || !src.includes(im.page)) err('IMAGE_SOURCES.md', `缺少图片记录：${im.name} / ${im.author}`);
  }
}

// ---------- 输出 ----------
console.log('全站校验结果');
console.log(`  HTML 页面：${stats.htmlPages}（文章详情 ${stats.articleFiles} 篇，栏目 ${stats.sections} 个）`);
console.log(`  文章正文汉字：平均 ${Math.round(stats.articleCjk.total / stats.articleFiles)}，最少 ${stats.articleCjk.min}（${stats.articleCjk.minSlug}），最多 ${stats.articleCjk.max}`);
console.log(`  图片：${stats.images} 组元数据 / ${stats.imageFiles} 个文件；页面 <img> ${imgCount} 处（懒加载 ${lazyImgCount}，SVG ${svgImgCount}）`);
console.log(`  SVG 信息图：${stats.svgs}/${expectedSvgs.length}`);
console.log(`  研究资料：书籍 ${stats.books}、机构 ${stats.orgs}、报告 ${stats.reports}`);
console.log(`  搜索索引：${stats.searchEntries} 条；sitemap：${stats.sitemapUrls} 条；截图：${stats.screenshots} 张`);
if (warnings.length) {
  console.log(`\n警告 ${warnings.length} 条：`);
  for (const w of warnings.slice(0, 30)) console.log('  WARN  ' + w);
  if (warnings.length > 30) console.log(`  ... 另有 ${warnings.length - 30} 条警告`);
}
if (errors.length) {
  console.log(`\n错误 ${errors.length} 条：`);
  for (const e of errors.slice(0, 80)) console.log('  ERR   ' + e);
  if (errors.length > 80) console.log(`  ... 另有 ${errors.length - 80} 条错误`);
  process.exit(1);
}
console.log('\n✓ 全部静态检查通过');
