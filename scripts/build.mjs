// 静态站点生成器：读取 content/ 数据，输出全部 HTML、sitemap、搜索索引
// 运行：node scripts/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECTIONS, sectionByKey } from '../content/sections.mjs';
import { images, IMAGE_FETCH_DATE } from '../content/images.mjs';
import { BOOKS, ORGS, REPORTS } from '../content/research.mjs';
import { TRENDS } from '../content/trends.mjs';
import { toolkitContent } from './templates/toolkit.mjs';
import {
  SITE, BUILD_DATE, SITE_NAME, SLOGAN, esc, fmtDate, shortDate, readingMinutes,
  ICONS, layout, breadcrumbs, tagLinks, articleCard, listRow, sectionHead, canonicalUrl,
} from './lib/core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// ---------- 数据装载 ----------
const articleModules = [
  ['ai', 'ai'], ['robotics', 'robotics'], ['biotech', 'bio'], ['energy', 'energy'], ['space', 'space'],
  ['industry', 'industry'], ['work', 'work'], ['society', 'society'], ['opportunities', 'opportunities'],
];
const articles = [];
for (const [mod, sectionKey] of articleModules) {
  const data = (await import(`../content/articles/${mod}.mjs`)).default;
  for (const a of data) {
    articles.push({
      ...a,
      section: a.section || sectionKey,
      imageAlt: a.imageAlt || '',
      minutes: readingMinutes(a),
      wordCount: countChars(a),
    });
  }
}
const sectionOrder = Object.fromEntries(SECTIONS.map((s, i) => [s.key, i]));
articles.sort((a, b) => sectionOrder[a.section] - sectionOrder[b.section]);
const articleBySlug = Object.fromEntries(articles.map(a => [a.slug, a]));
const bySection = Object.fromEntries(SECTIONS.map(s => [s.key, articles.filter(a => a.section === s.key)]));
const trendBySlug = Object.fromEntries(TRENDS.map(t => [t.slug, t]));
const imageByName = Object.fromEntries(images.map(i => [i.name, i]));

function countChars(a) {
  let text = a.dek + (a.keyPoints || []).join('');
  for (const b of a.body || []) text += b[0] + (b[1] || []).join('') + (b[2] || []).join('');
  for (const s of a.scenarios || []) text += s[1];
  return text.replace(/\s+/g, '').length;
}

function articleText(a) {
  let parts = [a.title, a.dek, ...(a.keyPoints || [])];
  for (const b of a.body || []) parts.push(b[0], ...(b[1] || []), ...(b[2] || []));
  for (const s of a.scenarios || []) parts.push(s[0], s[1]);
  parts.push(...(a.signals || []), ...(a.actions || []));
  return parts.join(' ');
}

function img(rel, name, { sm = false, alt = '', cls = '', lazy = true, w = 1600, h = 1000, priority = false, sizes = '' } = {}) {
  const meta = imageByName[name];
  const a = alt || (meta ? meta.alt : name);
  return `<img src="${rel}assets/images/${name}${sm ? '-sm' : ''}.webp" alt="${esc(a)}"${cls ? ` class="${cls}"` : ''} width="${w}" height="${h}" ${lazy && !priority ? 'loading="lazy"' : ''} ${priority ? 'fetchpriority="high"' : ''} decoding="async"${sizes ? ` sizes="${sizes}"` : ''}>`;
}

function write(relPath, content) {
  const full = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

function sectionArticles(key) { return bySection[key] || []; }
function pick(slugs) { return slugs.map(s => articleBySlug[s]).filter(Boolean); }
function sectionLatest(s) {
  return sectionArticles(s.key).reduce((m, a) => (a.updated > m ? a.updated : m), s.updated || BUILD_DATE);
}

function relatedArticles(a, n = 3) {
  const scored = articles.filter(x => x.slug !== a.slug).map(x => {
    let score = 0;
    if (x.section === a.section) score += 3;
    if (a.trend && x.trend === a.trend) score += 2;
    if (x.image === a.image) score += 1;
    const shared = (x.tags || []).filter(t => (a.tags || []).includes(t)).length;
    score += shared * 2;
    return { x, score };
  });
  scored.sort((p, q) => q.score - p.score || (q.x.updated > p.x.updated ? 1 : -1));
  return scored.slice(0, n).map(s => s.x);
}

// =====================================================================
// 首页
// =====================================================================
function renderHome() {
  const rel = './';
  const hero = `<section class="hero" aria-labelledby="hero-title">
    <div class="hero__bg" aria-hidden="true">${img(rel, 'hero-city', { alt: '夕阳下的现代城市天际线，高层建筑群在暖色光线中展开', priority: true, w: 1600, h: 900 })}</div>
    <div class="container hero__inner">
      <p class="hero__kicker">FUTURE HORIZONS · 未来趋势研究</p>
      <h1 class="hero__title" id="hero-title">看见变化，<br>理解未来，<br><span>发现新机会。</span></h1>
      <p class="hero__sub">从科技革命到产业变迁，从未来职业到社会发展，理解正在改变世界的力量，发现普通人可以参与的新机会。</p>
      <div class="hero__actions">
        <a class="btn btn--primary btn--lg" href="#forces">探索未来趋势 ${ICONS.arrow}</a>
        <a class="btn btn--ghost-light btn--lg" href="future-opportunities/index.html">发现新机会 ${ICONS.arrow}</a>
      </div>
      <dl class="hero__stats">
        <div><dt>大研究栏目</dt><dd>9</dd></div>
        <div><dt>原创文章</dt><dd>${articles.length}</dd></div>
        <div><dt>趋势专题</dt><dd>${TRENDS.length}</dd></div>
        <div><dt>研究工具</dt><dd>8</dd></div>
      </dl>
    </div>
    <p class="hero__credit">图片：Steve Chen / Pexels</p>
  </section>`;

  const forces = [
    ['01', '智能革命', '生成式 AI 与智能体正在把认知任务变成可调用的服务，重塑知识工作的成本结构与组织方式。', '推理成本 · 企业采用率'],
    ['02', '能源与算力', 'AI 的扩张需要电力、芯片和数据中心。能源从后台成本变成技术竞争的战略约束。', '数据中心用电 · 并网周期'],
    ['03', '人口结构', '老龄化与城市化比多数技术趋势更确定，持续重塑医疗、养老、城市与消费需求。', '60+ 人口占比 · 城市化率'],
    ['04', '产业重构', '供应链在效率与安全之间再平衡，制造业向自动化、区域化与数字化演进。', '制造业投资 · 贸易流向'],
    ['05', '技术扩散', '一项技术从可行到普及，取决于成本、基础设施、监管与社会接受度，而非单项性能。', '成本曲线 · 标准与法规'],
  ];
  const forcesHtml = forces.map(f => `<article class="force">
      <span class="force__num" aria-hidden="true">${f[0]}</span>
      <div class="force__body">
        <h3 class="force__title">${f[1]}</h3>
        <p class="force__text">${f[2]}</p>
        <p class="force__signal">观察指标：${f[3]}</p>
      </div>
    </article>`).join('');

  const forcesSection = `<section class="section section--paper" id="forces" aria-labelledby="forces-title">
    <div class="container">
      <div class="kicker-row"><span class="kicker">正在改变世界的力量</span><span class="kicker-row__en">FORCES SHAPING THE FUTURE</span></div>
      <h2 class="sr-only" id="forces-title">正在改变世界的力量</h2>
      <div class="forces-layout">
        <figure class="figure figure--map">
          <img src="${rel}assets/svg/global-tech-change-map.svg" alt="全球技术变革关系图：人工智能、机器人、生物科技、能源、空间科技与人口、经济、制度之间的相互影响" width="900" height="620" loading="lazy" decoding="async">
          <figcaption>全球技术变革关系图：技术集群、物理基础与社会结构相互塑造。本站自制信息图。</figcaption>
        </figure>
        <div class="forces-list">
          ${forcesHtml}
        </div>
      </div>
    </div>
  </section>`;

  // 各栏目模块
  function featureCard(a, relPath = rel, { showPoints = true } = {}) {
    const s = sectionByKey[a.section];
    const imgName = a.image || s.image;
    return `<article class="feature-card">
      <a class="feature-card__media" href="${relPath}articles/${a.slug}.html" tabindex="-1" aria-hidden="true">
        ${img(relPath, imgName, { alt: a.imageAlt || s.name + '主题配图', w: 1600, h: 1000 })}
      </a>
      <div class="feature-card__body">
        <div class="card__meta"><span class="card__type">${esc(a.type)}</span><span class="card__dot" aria-hidden="true">·</span><span>${a.minutes} 分钟阅读</span><span class="card__dot" aria-hidden="true">·</span><span>更新于 ${shortDate(a.updated)}</span></div>
        <h3 class="feature-card__title"><a href="${relPath}articles/${a.slug}.html">${esc(a.title)}</a></h3>
        <p class="feature-card__dek">${esc(a.dek)}</p>
        ${showPoints ? `<ul class="feature-card__points">${a.keyPoints.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
        <a class="text-link" href="${relPath}articles/${a.slug}.html">阅读深度研究 ${ICONS.arrow}</a>
      </div>
    </article>`;
  }

  function briefItem(a, i) {
    return `<li class="brief">
      <span class="brief__num" aria-hidden="true">${String(i).padStart(2, '0')}</span>
      <div class="brief__body">
        <p class="brief__meta">${esc(a.type)} · ${a.minutes} 分钟</p>
        <h3 class="brief__title"><a href="${rel}articles/${a.slug}.html">${esc(a.title)}</a></h3>
        <p class="brief__dek">${esc(a.dek)}</p>
      </div>
    </li>`;
  }

  const ai = sectionArticles('ai');
  const aiSection = `<section class="section section--paper" id="ai" aria-labelledby="sec-ai-title">
    <div class="container">
      ${sectionHead({ index: '01', title: '人工智能与智能革命', desc: '从生成式 AI 到智能体，理解智能技术如何进入真实产业、改变工作，以及它的边界。', href: 'artificial-intelligence/index.html' })}
      <div class="lead-layout">
        ${featureCard(ai[0])}
        <div class="lead-side">
          <ol class="brief-list">${ai.slice(1, 4).map(briefItem).join('')}</ol>
          <aside class="mini-panel">
            <p class="mini-panel__kicker">趋势专题</p>
            <h3><a href="trends/ai-agents.html">AI Agent 与智能体：从演示到工作流</a></h3>
            <p>能力演示丰富，但可靠性与责任规则仍在形成。看我们如何用证据而非热度评估它。</p>
            <a class="text-link" href="trends/ai-agents.html">查看趋势档案 ${ICONS.arrow}</a>
          </aside>
        </div>
      </div>
    </div>
  </section>`;

  const robotics = sectionArticles('robotics');
  const roboticsSection = `<section class="section section--dark" id="robotics" aria-labelledby="sec-robotics-title">
    <div class="container">
      ${sectionHead({ index: '02', title: '机器人与自动化', desc: '当机器开始理解物理世界，制造、物流、服务与工作将被重新组织。', href: 'robotics-automation/index.html', dark: true })}
      <div class="band-layout">
        <figure class="band-media">
          ${img(rel, 'robot-arm', { alt: '制造车间中的工业机械臂', w: 1600, h: 1000 })}
          <figcaption>工业机械臂已经在焊接、搬运、装配等环节运行数十年；新的变化来自感知、移动与通用操作能力。</figcaption>
        </figure>
        <ol class="band-list">
          ${robotics.slice(0, 4).map((a, i) => `<li class="band-item">
            <span class="band-item__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
            <div>
              <p class="band-item__meta">${esc(a.type)} · ${a.minutes} 分钟</p>
              <h3><a href="articles/${a.slug}.html">${esc(a.title)}</a></h3>
              <p class="band-item__dek">${esc(a.dek)}</p>
            </div>
          </li>`).join('')}
        </ol>
      </div>
      <div class="band-foot">
        <p>观察提示：判断机器人进展，看交付量、故障率与维护成本，而不是只看演示视频。</p>
        <a class="btn btn--ghost-light btn--sm" href="trends/humanoid-robots.html">人形机器人趋势档案 ${ICONS.arrow}</a>
      </div>
    </div>
  </section>`;

  const bio = sectionArticles('bio');
  const bioSection = `<section class="section section--paper" id="bio" aria-labelledby="sec-bio-title">
    <div class="container">
      ${sectionHead({ index: '03', title: '生物科技与未来健康', desc: '读懂生命科学的技术进展、产业机会与伦理边界。严格区分基础研究、临床研究、获批应用和商业化阶段。', href: 'biotechnology-health/index.html' })}
      <div class="grid-3">
        ${bio.slice(0, 3).map(a => articleCard(rel, a)).join('')}
      </div>
      <div class="split-note">
        <p class="notice"><strong>栏目原则</strong>　不把实验室突破写成成熟医疗技术；不提供个人诊断或治疗建议；所有医学相关内容仅供理解行业之用。</p>
        <ul class="link-list">
          ${bio.slice(3, 7).map(a => `<li><a href="articles/${a.slug}.html">${esc(a.title)}</a><span>${esc(a.type)}</span></li>`).join('')}
        </ul>
      </div>
    </div>
  </section>`;

  const energy = sectionArticles('energy');
  const energySection = `<section class="section section--mist" id="energy" aria-labelledby="sec-energy-title">
    <div class="container">
      ${sectionHead({ index: '04', title: '能源、气候与未来材料', desc: '能源体系如何决定技术革命的速度与边界：发电、电网、储能、核能与新材料。', href: 'energy-climate-materials/index.html' })}
      <div class="energy-layout">
        <div class="energy-quote">
          <p class="energy-quote__big">“电力系统最难的，不是发出电，<br>而是让供需在每一秒都保持平衡。”</p>
          <p>风电和光伏的边际成本很低，但输出取决于天气。储能、电网与电力市场机制，决定了清洁电力能以多快的速度替代化石能源；AI 数据中心的新增用电，让这一约束更加紧迫。</p>
          <a class="btn btn--primary" href="energy-climate-materials/index.html">进入能源与气候栏目 ${ICONS.arrow}</a>
        </div>
        <ol class="brief-list brief-list--light">${energy.slice(0, 4).map(briefItem).join('')}</ol>
      </div>
      <figure class="figure figure--wide">
        <img src="${rel}assets/svg/future-energy-system.svg" alt="未来能源系统信息图：发电侧、电网、储能、需求侧与市场机制之间的协同关系" width="900" height="460" loading="lazy" decoding="async">
        <figcaption>未来能源系统：发电、电网、储能与需求侧协同。本站自制信息图。</figcaption>
      </figure>
    </div>
  </section>`;

  const space = sectionArticles('space');
  const spaceSection = `<section class="section section--paper" id="space" aria-labelledby="sec-space-title">
    <div class="container">
      ${sectionHead({ index: '05', title: '空间科技与未来交通', desc: '从近地轨道到城市低空，重新理解距离与连接；关注真实的产业机会与工程限制。', href: 'space-mobility/index.html' })}
      <div class="split-feature">
        <article class="photo-card">
          <a href="articles/${space[0].slug}.html" class="photo-card__link" aria-hidden="true" tabindex="-1">
            ${img(rel, 'rocket-launch', { alt: '火箭发射升空，尾焰照亮发射场', w: 1600, h: 2133 })}
          </a>
          <div class="photo-card__body">
            <p class="photo-card__kicker">${esc(space[0].type)} · 空间科技</p>
            <h3><a href="articles/${space[0].slug}.html">${esc(space[0].title)}</a></h3>
            <p>${esc(space[0].dek)}</p>
          </div>
        </article>
        <ol class="split-list">
          ${space.slice(1, 6).map((a, i) => `<li class="split-item">
            <span class="split-item__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
            <div>
              <p class="split-item__meta">${esc(a.type)} · ${a.minutes} 分钟</p>
              <h3><a href="articles/${a.slug}.html">${esc(a.title)}</a></h3>
            </div>
          </li>`).join('')}
        </ol>
      </div>
    </div>
  </section>`;

  const industry = sectionArticles('industry');
  const industrySection = `<section class="section section--dark" id="industry" aria-labelledby="sec-industry-title">
    <div class="container">
      ${sectionHead({ index: '06', title: '产业变迁与未来经济', desc: '技术突破只是起点，产业变迁才是它产生广泛影响的路径：制造、半导体、数字经济与供应链。', href: 'industry-transformation/index.html', dark: true })}
      <div class="index-layout">
        <ol class="index-list">
          ${industry.slice(0, 4).map((a, i) => `<li class="index-item">
            <span class="index-item__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
            <div>
              <p class="index-item__meta">${esc(a.type)} · ${a.minutes} 分钟</p>
              <h3><a href="articles/${a.slug}.html">${esc(a.title)}</a></h3>
              <p class="index-item__dek">${esc(a.dek)}</p>
            </div>
          </li>`).join('')}
        </ol>
        <aside class="index-aside">
          <figure>
            ${img(rel, 'chip', { alt: '绿色印刷电路板与电子元器件的微距特写', w: 1600, h: 1067 })}
            <figcaption>半导体、工业软件与供应链共同构成现代产业的底层设施。</figcaption>
          </figure>
          <ul class="aside-links">
            ${industry.slice(4, 7).map(a => `<li><a href="articles/${a.slug}.html">${esc(a.title)}</a></li>`).join('')}
          </ul>
          <a class="text-link text-link--light" href="articles/semiconductors-foundation.html">为什么半导体如此关键 ${ICONS.arrow}</a>
        </aside>
      </div>
    </div>
  </section>`;

  const work = sectionArticles('work');
  const workSection = `<section class="section section--paper" id="work" aria-labelledby="sec-work-title">
    <div class="container">
      ${sectionHead({ index: '07', title: '未来工作与教育', desc: '研究任务如何变化、技能如何重组、人如何持续学习——拒绝简单化的“最赚钱职业榜”。', href: 'future-work-education/index.html' })}
      <div class="grid-3">
        ${work.slice(0, 3).map(a => articleCard(rel, a)).join('')}
      </div>
      <div class="work-strip">
        <div class="work-strip__quote">
          <p class="work-strip__big">“AI 降低的是执行成本，提高的是判断价值。”</p>
          <p>能提出好问题、能识别错误、能为结果负责的人会更稀缺。可迁移的能力——清晰表达、结构化思考、快速学习、跨领域沟通——值得长期投入。</p>
        </div>
        <ul class="work-strip__list">
          ${work.slice(3, 7).map(a => `<li><a href="articles/${a.slug}.html"><span>${esc(a.title)}</span><span class="meta">${esc(a.type)} · ${a.minutes} 分钟</span></a></li>`).join('')}
        </ul>
      </div>
    </div>
  </section>`;

  const society = sectionArticles('society');
  const societySection = `<section class="section section--mist" id="society" aria-labelledby="sec-society-title">
    <div class="container">
      ${sectionHead({ index: '08', title: '未来社会与人类生活', desc: '人口、城市、治理与信任：技术嵌入社会的真实过程，以及普通人需要警惕的风险。', href: 'future-society/index.html' })}
      <div class="society-layout">
        <figure class="society-media">
          ${img(rel, 'city-night', { alt: '夜晚亮起灯光的现代城市高楼与街区', w: 1600, h: 1067 })}
          <figcaption>城市化与老龄化是比多数技术趋势更确定的结构性力量。图片：Jimmy Liao / Pexels</figcaption>
        </figure>
        <ol class="society-list">
          ${society.slice(0, 4).map((a, i) => `<li class="society-item">
            <span class="society-item__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
            <div>
              <h3><a href="articles/${a.slug}.html">${esc(a.title)}</a></h3>
              <p>${esc(a.dek)}</p>
            </div>
          </li>`).join('')}
        </ol>
      </div>
      <ul class="title-chips">
        ${society.slice(4, 7).map(a => `<li><a href="articles/${a.slug}.html">${esc(a.title)}</a></li>`).join('')}
      </ul>
    </div>
  </section>`;

  const opp = sectionArticles('opportunities');
  const oppSection = `<section class="section section--paper" id="opportunities" aria-labelledby="sec-opp-title">
    <div class="container">
      ${sectionHead({ index: '09', title: '未来机会与趋势研究', desc: '趋势不等于机会，机会不等于确定收益。用可复用的方法，把变化转化成可验证的问题与可执行的行动。', href: 'future-opportunities/index.html' })}
      <div class="opp-layout">
        <div class="opp-panel">
          <p class="opp-panel__kicker">趋势研究方法</p>
          <h3 class="opp-panel__title">把趋势变成<br>可验证的问题</h3>
          <p class="opp-panel__text">观察信号 → 评估成熟度 → 拆解产业链 → 设计情景 → 识别风险。六篇方法文章与八个交互工具，帮助你把趋势研究变成日常习惯。</p>
          <div class="opp-panel__actions">
            <a class="btn btn--light" href="toolkit/index.html">打开未来工具箱 ${ICONS.arrow}</a>
            <a class="btn btn--ghost-light" href="future-opportunities/index.html">阅读方法文章</a>
          </div>
          <img class="opp-panel__svg" src="${rel}assets/svg/trend-to-opportunity-flow.svg" alt="趋势到机会的分析流程图：信号、成熟度、产业链、情景与行动" width="900" height="420" loading="lazy" decoding="async">
        </div>
        <div class="opp-articles">
          ${opp.slice(0, 3).map(a => articleCard(rel, a, { variant: 'text' })).join('')}
          <div class="opp-more">
            ${opp.slice(3, 7).map(a => `<a href="articles/${a.slug}.html">${esc(a.title)} ${ICONS.arrow}</a>`).join('')}
          </div>
        </div>
      </div>
    </div>
  </section>`;

  const trendCards = TRENDS.map((t, i) => `<article class="trend-card">
      <div class="trend-card__top">
        <span class="trend-card__num" aria-hidden="true">T${String(i + 1).padStart(2, '0')}</span>
        <span class="pill pill--${t.confidence === '较高' ? 'strong' : t.confidence === '中等' ? 'mid' : 'low'}">可信度：${esc(t.confidence)}</span>
      </div>
      <h3 class="trend-card__title"><a href="trends/${t.slug}.html">${esc(t.title)}</a></h3>
      <p class="trend-card__dek">${esc(t.dek)}</p>
      <dl class="trend-card__meta">
        <div><dt>类别</dt><dd>${esc(t.category)}</dd></div>
        <div><dt>首次观察</dt><dd>${esc(t.firstObserved)}</dd></div>
        <div><dt>最近更新</dt><dd>${esc(t.updated)}</dd></div>
      </dl>
      <a class="text-link" href="trends/${t.slug}.html">查看趋势档案 ${ICONS.arrow}</a>
    </article>`).join('');

  const trendsSection = `<section class="section section--paper section--bordered" id="trends" aria-labelledby="sec-trends-title">
    <div class="container">
      ${sectionHead({ index: '★', title: '趋势观察与专题研究', desc: '每个重点趋势都记录首次观察日期、最近更新、证据状态、可信度与主要不确定因素，并持续更新。', href: 'trends/index.html', linkLabel: '全部趋势专题' })}
      <div class="trend-grid">${trendCards}</div>
    </div>
  </section>`;

  const deep = pick(['ai-beyond-software', 'supply-chain-restructuring', 'scenario-planning-method']);
  const longreads = deep.map((a, i) => `<li class="longread">
      <span class="longread__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
      <div class="longread__body">
        <p class="longread__meta">${esc(sectionByKey[a.section].name)} · ${esc(a.type)} · ${a.minutes} 分钟阅读</p>
        <h3 class="longread__title"><a href="articles/${a.slug}.html">${esc(a.title)}</a></h3>
        <p class="longread__dek">${esc(a.dek)}</p>
      </div>
    </li>`).join('');
  const deepSection = `<section class="section section--dark" id="deep" aria-labelledby="sec-deep-title">
    <div class="container">
      ${sectionHead({ index: '◆', title: '深度文章', desc: '值得花时间完整阅读的长文：把技术放回产业、经济与制度之中。', href: 'articles/index.html', linkLabel: '全部文章', dark: true })}
      <div class="deep-layout">
        <ol class="longread-list">${longreads}</ol>
        <figure class="figure figure--dark">
          <img src="${rel}assets/svg/horizon-framework.svg" alt="1–3 年、3–5 年、5–10 年观察框架示意图" width="900" height="520" loading="lazy" decoding="async">
          <figcaption>观察框架：时间范围只是分析工具，不代表变化一定会按期限发生。本站自制信息图。</figcaption>
        </figure>
      </div>
    </div>
  </section>`;

  const bookCovers = BOOKS.slice(0, 5).map((b, i) => `<li class="book-spine book-spine--${(i % 4) + 1}">
      <span class="book-spine__index">${String(i + 1).padStart(2, '0')}</span>
      <span class="book-spine__title">${esc(b.title)}</span>
      <span class="book-spine__author">${esc(b.author)}</span>
    </li>`).join('');
  const researchSection = `<section class="section section--paper" id="research" aria-labelledby="sec-research-title">
    <div class="container">
      ${sectionHead({ index: '▤', title: '推荐书籍和研究报告', desc: '建立自己的信息源：经典著作、权威机构与可以直接查证的原始报告。', href: 'research/index.html', linkLabel: '进入研究资料中心' })}
      <div class="research-layout">
        <ul class="books-row" aria-label="推荐书籍">${bookCovers}</ul>
        <div class="reports-mini">
          <p class="reports-mini__label">值得追踪的研究报告</p>
          <ul>
            ${REPORTS.slice(0, 4).map(r => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.title)}</a><span>${esc(r.org)} · ${esc(r.date)}</span></li>`).join('')}
          </ul>
          <a class="text-link" href="research/index.html">查看全部书籍、机构与报告 ${ICONS.arrow}</a>
        </div>
      </div>
    </div>
  </section>`;

  const tools = [
    ['observer', '趋势观察记录器', '记录趋势信号、信息来源与判断，支持搜索、编辑与导出 JSON。'],
    ['opportunity', '趋势机会评估器', '从成熟度、需求、成本、基础设施等维度分析机会与不确定性。'],
    ['scenarios', '未来情景规划器', '分别推演基准、乐观、保守与高冲击情景，输出对比表。'],
    ['maturity', '技术成熟度观察器', '用六个问题判断技术处于研究、验证、工程化还是商业部署阶段。'],
    ['valuechain', '产业链机会分析器', '拆解上游、中游、下游与配套服务，整理可能的新需求。'],
    ['skills', '未来技能规划器', '梳理技能差距，生成 90 天学习计划与实践项目建议。'],
    ['credibility', '趋势可信度检查器', '从信息来源、原始数据、利益动机与时间范围等角度检查一条趋势信息。'],
    ['roadmap', '个人未来行动路线图', '制定 1 年与 3 年目标、技能、项目、人脉与月度行动，支持进度与导出。'],
  ];
  const toolsSection = `<section class="section section--mist" id="toolkit" aria-labelledby="sec-toolkit-title">
    <div class="container">
      <div class="toolkit-head">
        <div>
          <p class="kicker">未来观察工具箱</p>
          <h2 class="toolkit-head__title" id="sec-toolkit-title">把趋势研究变成可执行的行动</h2>
          <p class="toolkit-head__desc">八个真正可用的交互工具，全部在浏览器本地运行，数据保存在你的设备上，无需注册，也不会上传。</p>
        </div>
        <a class="btn btn--primary" href="toolkit/index.html">打开未来工具箱 ${ICONS.arrow}</a>
      </div>
      <ol class="tool-grid">
        ${tools.map((t, i) => `<li class="tool-tile">
          <a href="toolkit/index.html#tool-${t[0]}">
            <span class="tool-tile__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
            <span class="tool-tile__name">${t[1]}</span>
            <span class="tool-tile__desc">${t[2]}</span>
            <span class="tool-tile__go">打开工具 ${ICONS.arrow}</span>
          </a>
        </li>`).join('')}
      </ol>
      <p class="toolkit-note">所有工具仅作为思考辅助，不构成投资建议；评估结果不是官方认证，也不能替代专业意见。</p>
    </div>
  </section>`;

  const content = `${hero}
  ${forcesSection}
  ${aiSection}
  ${roboticsSection}
  ${bioSection}
  ${energySection}
  ${spaceSection}
  ${industrySection}
  ${workSection}
  ${societySection}
  ${oppSection}
  ${trendsSection}
  ${deepSection}
  ${researchSection}
  ${toolsSection}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: '未来视界 Future Horizons',
    alternateName: '未来视界',
    url: `${SITE}/`,
    description: '面向普通人的未来科技、产业变迁、社会发展与机会发现知识平台。',
    inLanguage: 'zh-CN',
    publisher: { '@type': 'Organization', name: '未来视界 Future Horizons', url: `${SITE}/` },
  };

  return layout({
    rel, title: '未来视界 Future Horizons — 看见变化，理解未来，发现新机会',
    desc: '未来视界是一个面向普通人的未来趋势研究平台：9 大栏目、63 篇原创深度文章、6 个趋势专题与 8 个交互研究工具，帮助你理解科技革命、产业变迁、未来工作与社会发展。',
    canonicalPath: '', image: 'hero-city', imageAlt: '夕阳下的现代城市天际线', bodyClass: 'page-home', activeKey: 'home', content, jsonLd,
  });
}

// =====================================================================
// 栏目页
// =====================================================================
function renderSection(s) {
  const rel = '../';
  const list = sectionArticles(s.key);
  const [lead, ...rest] = list;
  const trends = (s.trends || []).map(k => trendBySlug[k]).filter(Boolean);
  const imgMeta = imageByName[s.image];
  const focus = s.focus.map(f => `<li>${esc(f)}</li>`).join('');
  const content = `<header class="page-hero page-hero--section accent-${s.accent}">
    <div class="container">
      ${breadcrumbs(rel, [{ label: '首页', href: 'index.html' }, { label: s.name }])}
      <p class="kicker">栏目 · ${esc(s.tagline)}</p>
      <h1 class="page-hero__title">${esc(s.name)}</h1>
      <p class="page-hero__dek">${esc(s.dek)}</p>
      <ul class="page-hero__meta">
        <li>${list.length} 篇原创研究</li>
        <li>最近更新 ${shortDate(sectionLatest(s))}</li>
        <li>${trends.length} 个相关趋势专题</li>
      </ul>
    </div>
  </header>
  <section class="section section--paper section--flush-top">
    <div class="container">
      <div class="section-intro">
        <div class="section-intro__text"><p>${esc(s.intro[0])}</p><p>${esc(s.intro[1])}</p></div>
        <aside class="focus-box">
          <h2 class="focus-box__title">本栏目关注</h2>
          <ul class="focus-list">${focus}</ul>
        </aside>
      </div>
      <article class="lead-feature">
        <a class="lead-feature__media" href="${rel}articles/${lead.slug}.html" tabindex="-1" aria-hidden="true">
          ${img(rel, lead.image || s.image, { alt: lead.imageAlt || imgMeta.alt, w: 1600, h: 1000 })}
        </a>
        <div class="lead-feature__body">
          <div class="card__meta"><span class="card__type">${esc(lead.type)}</span><span class="card__dot" aria-hidden="true">·</span><span>${lead.minutes} 分钟阅读</span><span class="card__dot" aria-hidden="true">·</span><span>更新于 ${shortDate(lead.updated)}</span></div>
          <h2 class="lead-feature__title"><a href="${rel}articles/${lead.slug}.html">${esc(lead.title)}</a></h2>
          <p class="lead-feature__dek">${esc(lead.dek)}</p>
          <ul class="keypoints keypoints--compact">
            ${lead.keyPoints.map(k => `<li>${ICONS.check}<span>${esc(k)}</span></li>`).join('')}
          </ul>
          <a class="btn btn--primary" href="${rel}articles/${lead.slug}.html">阅读全文 ${ICONS.arrow}</a>
        </div>
      </article>
      <div class="grid-2 grid--articles">
        ${rest.map(a => articleCard(rel, a, { headingLevel: 'h3' })).join('')}
      </div>
    </div>
  </section>
  <section class="section section--mist">
    <div class="container">
      <div class="section-split">
        <figure class="figure figure--panel">
          <img src="${rel}assets/svg/${s.svg}" alt="${esc(s.name)}信息图" width="900" height="560" loading="lazy" decoding="async">
          <figcaption>${esc(s.name)}：核心结构与关键环节。本站自制信息图。</figcaption>
        </figure>
        <div class="section-split__body">
          <p class="kicker">趋势专题</p>
          <h2>持续跟踪重点趋势</h2>
          <p>每个趋势档案都包含首次观察日期、最近更新、当前证据状态、可信度说明、主要不确定因素与值得关注的信号。</p>
          <ul class="trend-link-list">
            ${trends.map(t => `<li><a href="${rel}trends/${t.slug}.html"><strong>${esc(t.name)}</strong><span>${esc(t.category)} · 更新于 ${esc(t.updated)}</span></a></li>`).join('')}
          </ul>
          <a class="btn btn--primary" href="${rel}trends/index.html">查看全部趋势专题 ${ICONS.arrow}</a>
        </div>
      </div>
    </div>
  </section>
  <nav class="section-switcher" aria-label="其他栏目">
    <div class="container">
      <p class="kicker">继续探索其他栏目</p>
      <ul>
        ${SECTIONS.filter(x => x.key !== s.key).map(x => `<li><a href="../${x.path}/index.html">${esc(x.name)} ${ICONS.arrow}</a></li>`).join('')}
      </ul>
    </div>
  </nav>`;

  return layout({
    rel, title: `${s.name} | 未来视界 Future Horizons`, desc: `${s.tagline}。${s.dek.slice(0, 60)}……本栏目共有 ${list.length} 篇原创研究文章。`,
    canonicalPath: `${s.path}/`, image: s.image, imageAlt: imgMeta.alt,
    bodyClass: `page-section accent-${s.accent}`, activeKey: s.key, content,
    jsonLd: {
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: s.name,
      description: s.dek, url: canonicalUrl(`${s.path}/`), inLanguage: 'zh-CN',
      isPartOf: { '@type': 'WebSite', name: '未来视界 Future Horizons', url: `${SITE}/` },
    },
  });
}

// =====================================================================
// 文章详情页
// =====================================================================
function renderArticle(a) {
  const rel = '../';
  const s = sectionByKey[a.section];
  const imgName = a.image || s.image;
  const imgMeta = imageByName[imgName];
  const list = sectionArticles(a.section);
  const idx = list.findIndex(x => x.slug === a.slug);
  const prev = idx > 0 ? list[idx - 1] : null;
  const next = idx < list.length - 1 ? list[idx + 1] : null;
  const related = relatedArticles(a, 3);
  const trend = a.trend ? trendBySlug[a.trend] : null;

  const headings = a.body.map((b, i) => ({ id: `sec-${i + 1}`, text: b[0] }));
  const tocHtml = `<aside class="toc" aria-label="文章目录">
      <p class="toc__title">本文目录</p>
      <nav>
        <ol>
          <li><a href="#keypoints">核心要点</a></li>
          ${headings.map(h => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join('')}
          <li><a href="#scenarios">未来情景</a></li>
          <li><a href="#signals">值得关注的信号</a></li>
          <li><a href="#actions">普通人的行动建议</a></li>
          <li><a href="#trend-file">趋势档案</a></li>
          <li><a href="#refs">参考资料</a></li>
        </ol>
      </nav>
      <div class="toc__tools">
        <button class="toc__btn" type="button" data-copy-link>复制本文链接</button>
      </div>
    </aside>`;

  const bodyHtml = a.body.map((b, i) => {
    const [heading, paras, bullets] = b;
    return `<section class="article-sec" aria-labelledby="sec-${i + 1}">
        <h2 id="sec-${i + 1}">${esc(heading)}</h2>
        ${(paras || []).map(p => `<p>${esc(p)}</p>`).join('')}
        ${bullets && bullets.length ? `<ul class="article-list">${bullets.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      </section>`;
  }).join('');

  const scenariosHtml = `<section class="horizon" id="scenarios" aria-labelledby="scenarios-title">
      <h2 id="scenarios-title">未来情景：按时间范围推演</h2>
      <p class="horizon__note">以下时间范围只是分析框架，用于组织不确定性，不代表相关变化一定会在此期限内发生。</p>
      <div class="horizon__grid">
        ${a.scenarios.map((sc, i) => `<article class="horizon-card horizon-card--${i + 1}">
          <h3>${esc(sc[0])}</h3>
          <p>${esc(sc[1])}</p>
        </article>`).join('')}
      </div>
    </section>`;

  const signalsHtml = `<section class="signal-box" id="signals" aria-labelledby="signals-title">
      <h2 id="signals-title">值得关注的信号</h2>
      <ul>${a.signals.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    </section>`;

  const actionsHtml = `<section class="action-box" id="actions" aria-labelledby="actions-title">
      <h2 id="actions-title">普通人的行动建议</h2>
      <ul>${a.actions.map(x => `<li>${ICONS.check}<span>${esc(x)}</span></li>`).join('')}</ul>
    </section>`;

  const trendFile = `<aside class="trend-file" id="trend-file" aria-labelledby="trend-file-title">
      <h2 id="trend-file-title">趋势档案</h2>
      <dl>
        <div><dt>首次观察</dt><dd>${esc(a.date)}</dd></div>
        <div><dt>最近更新</dt><dd>${esc(a.updated)}</dd></div>
        <div><dt>证据状态</dt><dd>${esc(a.status)}</dd></div>
        <div><dt>可信度说明</dt><dd>${esc(a.confidence)}</dd></div>
        <div><dt>主要不确定因素</dt><dd>${esc(a.uncertainty)}</dd></div>
        <div><dt>关注信号</dt><dd>${a.signals.map(esc).join('；')}。</dd></div>
      </dl>
      <p class="trend-file__note">趋势档案用于记录证据状态与不确定性，会随新信息更新。${trend ? `本主题属于趋势专题「<a href="../trends/${trend.slug}.html">${esc(trend.name)}</a>」。` : ''}</p>
    </aside>`;

  const refsHtml = `<section class="refs" id="refs" aria-labelledby="refs-title">
      <h2 id="refs-title">参考资料与延伸阅读</h2>
      <ol>
        ${a.refs.map(r => `<li><a href="${esc(r[2])}" target="_blank" rel="noopener noreferrer">${esc(r[0])}</a><span>${esc(r[1])}</span></li>`).join('')}
      </ol>
      <p class="refs__note">外部链接指向机构或出版方页面，内容可能更新或调整。文中数字与事实以发布时公开资料为准，趋势判断属于分析性观点。</p>
    </section>`;

  const prevNext = `<nav class="prevnext" aria-label="上一篇与下一篇">
      ${prev ? `<a class="prevnext__item prevnext__item--prev" href="${prev.slug}.html"><span>上一篇</span><strong>${esc(prev.title)}</strong></a>` : `<span class="prevnext__item prevnext__item--empty"></span>`}
      ${next ? `<a class="prevnext__item prevnext__item--next" href="${next.slug}.html"><span>下一篇</span><strong>${esc(next.title)}</strong></a>` : `<span class="prevnext__item prevnext__item--empty"></span>`}
    </nav>`;

  const relatedHtml = `<section class="related-section" aria-labelledby="related-title">
      <div class="container">
        <div class="section-head">
          <div class="section-head__main"><div><h2 class="section-head__title" id="related-title">相关文章推荐</h2><p class="section-head__desc">按栏目、主题与标签匹配，帮助你继续深入。</p></div></div>
        </div>
        <div class="grid-3">${related.map(x => articleCard(rel, x)).join('')}</div>
      </div>
    </section>`;

  const content = `<div class="progress-bar" aria-hidden="true"><span data-progress></span></div>
  <article class="article" itemscope itemtype="https://schema.org/Article">
    <header class="article-head">
      <div class="container article-head__inner">
        ${breadcrumbs(rel, [{ label: '首页', href: 'index.html' }, { label: s.short, href: `${s.path}/index.html` }, { label: a.title }])}
        <p class="kicker kicker--accent">${esc(s.name)} · ${esc(a.type)}</p>
        <h1 class="article-head__title">${esc(a.title)}</h1>
        <p class="article-head__dek">${esc(a.dek)}</p>
        <div class="article-meta">
          <span class="article-meta__author">未来视界编辑部</span>
          <span>发布于 <time datetime="${esc(a.date)}">${fmtDate(a.date)}</time></span>
          <span>更新于 <time datetime="${esc(a.updated)}">${fmtDate(a.updated)}</time></span>
          <span class="article-meta__time">${ICONS.clock} 约 ${a.minutes} 分钟阅读</span>
        </div>
      </div>
    </header>
    <figure class="article-hero">
      <div class="container">
        ${img(rel, imgName, { alt: a.imageAlt || imgMeta.alt, priority: true, w: 1600, h: 1000 })}
        <figcaption>${esc(imgMeta.alt)}。图片：${esc(imgMeta.author)} / Pexels（${esc(imgMeta.usage)}）</figcaption>
      </div>
    </figure>
    <div class="container article-layout">
      ${tocHtml}
      <div class="article-main">
        <section class="keypoints" id="keypoints" aria-labelledby="keypoints-title">
          <h2 id="keypoints-title">核心要点</h2>
          <ul>${a.keyPoints.map(k => `<li>${ICONS.check}<span>${esc(k)}</span></li>`).join('')}</ul>
        </section>
        ${bodyHtml}
        ${scenariosHtml}
        ${signalsHtml}
        ${actionsHtml}
        ${trendFile}
        ${refsHtml}
        <div class="article-tags">
          <span class="article-tags__label">标签：</span>${tagLinks(rel, a.tags)}
        </div>
      </div>
    </div>
    <div class="container">
      ${prevNext}
    </div>
  </article>
  ${relatedHtml}`;

  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Article',
    headline: a.title, description: a.dek,
    image: [`${SITE}/assets/images/${imgName}.webp`],
    datePublished: a.date, dateModified: a.updated,
    inLanguage: 'zh-CN', articleSection: s.name, keywords: (a.tags || []).join(','),
    author: { '@type': 'Organization', name: '未来视界编辑部', url: `${SITE}/about/index.html` },
    publisher: {
      '@type': 'Organization', name: '未来视界 Future Horizons',
      logo: { '@type': 'ImageObject', url: `${SITE}/assets/svg/favicon.svg` },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl(`articles/${a.slug}.html`) },
  };

  return layout({
    rel, title: `${a.title} | 未来视界 Future Horizons`, desc: a.dek,
    canonicalPath: `articles/${a.slug}.html`, image: imgName, imageAlt: a.imageAlt || imgMeta.alt,
    type: 'article', bodyClass: `page-article accent-${s.accent}`, activeKey: s.key, content, jsonLd,
  });
}

// =====================================================================
// 全部文章（归档 / 分类 / 标签）
// =====================================================================
function renderArchive() {
  const rel = '../';
  const allTags = [...new Set(articles.flatMap(a => a.tags || []))].sort((a, b) => a.localeCompare(b, 'zh-CN'));
  const items = articles.map(a => {
    const s = sectionByKey[a.section];
    return `<article class="archive-item" data-section="${a.section}" data-tags="${esc((a.tags || []).join('|'))}" data-search="${esc((a.title + ' ' + a.dek + ' ' + (a.tags || []).join(' ')).toLowerCase())}">
      <div class="archive-item__meta">
        <a class="archive-item__section" href="../${s.path}/index.html">${esc(s.short)}</a>
        <span>${esc(a.type)}</span>
        <span>${fmtDate(a.date)}</span>
        <span>${a.minutes} 分钟</span>
      </div>
      <h2 class="archive-item__title"><a href="${a.slug}.html">${esc(a.title)}</a></h2>
      <p class="archive-item__dek">${esc(a.dek)}</p>
      <div class="archive-item__tags">${(a.tags || []).map(t => `<a href="?tag=${encodeURIComponent(t)}" data-tag-link="${esc(t)}">${esc(t)}</a>`).join('')}</div>
    </article>`;
  }).join('');

  const content = `<header class="page-hero">
    <div class="container">
      ${breadcrumbs(rel, [{ label: '首页', href: 'index.html' }, { label: '全部文章' }])}
      <p class="kicker">文章归档 · ARCHIVE</p>
      <h1 class="page-hero__title">全部文章</h1>
      <p class="page-hero__dek">${articles.length} 篇原创中文研究文章，覆盖九大栏目。可以按栏目筛选、按标签浏览，或输入关键词查找。</p>
    </div>
  </header>
  <section class="section section--paper section--flush-top">
    <div class="container">
      <div class="archive-controls" data-archive>
        <div class="archive-filters" role="group" aria-label="按栏目筛选">
          <button class="filter-btn is-active" type="button" data-filter="all" aria-pressed="true">全部 <span>${articles.length}</span></button>
          ${SECTIONS.map(s => `<button class="filter-btn" type="button" data-filter="${s.key}" aria-pressed="false">${esc(s.short)} <span>${sectionArticles(s.key).length}</span></button>`).join('')}
        </div>
        <div class="archive-search">
          <label for="archive-search-input">在归档中筛选</label>
          <input id="archive-search-input" type="search" placeholder="输入标题、摘要或标签关键词…" data-archive-search>
        </div>
        <p class="archive-status" data-archive-status aria-live="polite">显示全部 ${articles.length} 篇文章</p>
      </div>
      <div class="archive-list" data-archive-list>
        ${items}
      </div>
      <p class="archive-empty" data-archive-empty hidden>没有找到匹配的文章。请尝试其他关键词，或点击“全部”查看所有文章。</p>
      <div class="tag-cloud">
        <h2 class="tag-cloud__title">按标签浏览</h2>
        <ul>
          ${allTags.map(t => `<li><button type="button" data-tag-btn="${esc(t)}">${esc(t)}</button></li>`).join('')}
        </ul>
      </div>
    </div>
  </section>`;

  return layout({
    rel, title: '全部文章 | 未来视界 Future Horizons', desc: `未来视界全部 ${articles.length} 篇原创文章归档，涵盖 AI、机器人、生物科技、能源、空间交通、产业变迁、未来工作、未来社会与未来机会九大栏目。`,
    canonicalPath: 'articles/', image: 'library', imageAlt: '摆满书籍的图书馆书架', bodyClass: 'page-archive', activeKey: 'articles', content,
    jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: '全部文章', url: canonicalUrl('articles/'), inLanguage: 'zh-CN' },
  });
}

// =====================================================================
// 趋势专题
// =====================================================================
function renderTrendsIndex() {
  const rel = '../';
  const cats = [
    ['已经发生的结构性变化', '有充分数据与部署证据，趋势方向明确，如老龄化、可再生能源扩张、AI 基础设施投资。'],
    ['快速发展的新兴趋势', '技术与商业进展迅速，但长期格局尚未稳定，如智能体、低轨星座、储能。'],
    ['早期技术信号', '研究或试点阶段，值得跟踪但不宜高估短期成熟度，如人形机器人、聚变能。'],
    ['长期潜在变化', '时间跨度在 10 年以上，对能源、材料、生物等领域可能产生深远影响。'],
    ['需要持续观察的高不确定性趋势', '叙事与证据之间存在较大差距，需要主动寻找反面证据，如通用具身智能。'],
  ];
  const cards = TRENDS.map((t, i) => `<article class="trend-row">
      <div class="trend-row__side">
        <span class="trend-row__num" aria-hidden="true">T${String(i + 1).padStart(2, '0')}</span>
        <span class="pill pill--${t.confidence === '较高' ? 'strong' : t.confidence === '中等' ? 'mid' : 'low'}">可信度：${esc(t.confidence)}</span>
      </div>
      <div class="trend-row__body">
        <p class="trend-row__cat">${esc(t.category)}</p>
        <h2><a href="${t.slug}.html">${esc(t.title)}</a></h2>
        <p>${esc(t.dek)}</p>
        <dl class="trend-row__meta">
          <div><dt>首次观察</dt><dd>${esc(t.firstObserved)}</dd></div>
          <div><dt>最近更新</dt><dd>${esc(t.updated)}</dd></div>
          <div><dt>相关文章</dt><dd>${(t.related || []).length} 篇</dd></div>
        </dl>
        <a class="text-link" href="${t.slug}.html">查看趋势档案 ${ICONS.arrow}</a>
      </div>
    </article>`).join('');

  const content = `<header class="page-hero">
    <div class="container">
      ${breadcrumbs(rel, [{ label: '首页', href: 'index.html' }, { label: '趋势专题' }])}
      <p class="kicker">趋势观察 · TREND RADAR</p>
      <h1 class="page-hero__title">趋势专题</h1>
      <p class="page-hero__dek">对重点趋势建立持续更新的“档案”：记录首次观察日期、最近更新、当前证据状态、可信度说明与主要不确定因素。我们不预测“必然爆发”，而是跟踪证据如何变化。</p>
    </div>
  </header>
  <section class="section section--paper section--flush-top">
    <div class="container">
      <div class="trend-method">
        <div>
          <p class="kicker">趋势分类</p>
          <h2>用五种类型理解变化的成熟度</h2>
          <ul class="method-list">
            ${cats.map(c => `<li><strong>${esc(c[0])}</strong><span>${esc(c[1])}</span></li>`).join('')}
          </ul>
        </div>
        <figure class="figure figure--panel">
          <img src="${rel}assets/svg/horizon-framework.svg" alt="1–3 年、3–5 年、5–10 年观察框架示意图" width="900" height="520" loading="lazy" decoding="async">
          <figcaption>观察框架：按时间范围整理信号、情景与行动。本站自制信息图。</figcaption>
        </figure>
      </div>
      <div class="trend-rows">${cards}</div>
      <p class="method-note">方法说明：本站借鉴技术成熟度、情景分析、德尔菲研究与信号监测等方法，但所有框架都是简化工具。趋势档案不是官方认证，也不构成投资建议。</p>
    </div>
  </section>`;

  return layout({
    rel, title: '趋势专题 | 未来视界 Future Horizons', desc: '未来视界趋势专题：AI Agent、人形机器人、储能与电网、AI 制药、商业航天、AI 算力与电力。每个趋势档案记录首次观察日期、最近更新、证据状态、可信度与不确定因素。',
    canonicalPath: 'trends/', image: 'data-center', imageAlt: '现代数据中心机柜', bodyClass: 'page-trends', activeKey: 'trends', content,
    jsonLd: {
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: '趋势专题',
      description: 'AI Agent、人形机器人、储能与电网、AI 制药、商业航天、AI 算力与电力等趋势档案。',
      url: canonicalUrl('trends/'), inLanguage: 'zh-CN',
      isPartOf: { '@type': 'WebSite', name: '未来视界 Future Horizons', url: `${SITE}/` },
    },
  });
}

function renderTrend(t) {
  const rel = '../';
  const related = pick(t.related || []);
  const content = `<div class="progress-bar" aria-hidden="true"><span data-progress></span></div>
  <article class="article trend-article">
    <header class="article-head">
      <div class="container article-head__inner">
        ${breadcrumbs(rel, [{ label: '首页', href: 'index.html' }, { label: '趋势专题', href: 'trends/index.html' }, { label: t.name }])}
        <p class="kicker kicker--accent">趋势专题 · ${esc(t.category)}</p>
        <h1 class="article-head__title">${esc(t.title)}</h1>
        <p class="article-head__dek">${esc(t.dek)}</p>
        <div class="article-meta">
          <span>首次观察 ${esc(t.firstObserved)}</span>
          <span>最近更新 ${esc(t.updated)}</span>
          <span>可信度：${esc(t.confidence)}</span>
        </div>
      </div>
    </header>
    <figure class="article-hero">
      <div class="container">
        ${img(rel, t.image, { alt: imageByName[t.image].alt, priority: true, w: 1600, h: 1000 })}
        <figcaption>${esc(imageByName[t.image].alt)}。图片：${esc(imageByName[t.image].author)} / Pexels</figcaption>
      </div>
    </figure>
    <div class="container article-layout">
      <aside class="toc" aria-label="趋势档案目录">
        <p class="toc__title">本页内容</p>
        <nav><ol>
          <li><a href="#profile">趋势档案</a></li>
          <li><a href="#happening">正在发生什么</a></li>
          <li><a href="#why">为什么值得关注</a></li>
          <li><a href="#counter">反面证据与限制</a></li>
          <li><a href="#scenarios">未来情景</a></li>
          <li><a href="#signals">值得关注的信号</a></li>
          <li><a href="#actions">普通人的行动</a></li>
          <li><a href="#related">相关研究</a></li>
          <li><a href="#refs">参考资料</a></li>
        </ol></nav>
      </aside>
      <div class="article-main">
        <section class="trend-profile" id="profile" aria-labelledby="profile-title">
          <h2 id="profile-title">趋势档案</h2>
          <dl>
            <div><dt>首次观察日期</dt><dd>${esc(t.firstObserved)}</dd></div>
            <div><dt>最近更新日期</dt><dd>${esc(t.updated)}</dd></div>
            <div><dt>当前证据状态</dt><dd>${esc(t.category)}</dd></div>
            <div><dt>可信度说明</dt><dd>${esc(t.confidence)}：${esc(t.confidenceNote)}</dd></div>
            <div><dt>主要不确定因素</dt><dd><ul>${t.uncertainties.map(u => `<li>${esc(u)}</li>`).join('')}</ul></dd></div>
            <div><dt>关注信号</dt><dd>${t.signals.map(esc).join('；')}。</dd></div>
          </dl>
        </section>
        <section class="article-sec" id="happening"><h2>正在发生什么</h2>${t.happening.map(p => `<p>${esc(p)}</p>`).join('')}</section>
        <section class="article-sec" id="why"><h2>为什么值得关注</h2>${t.why.map(p => `<p>${esc(p)}</p>`).join('')}</section>
        <section class="article-sec counter-box" id="counter"><h2>反面证据与限制</h2><ul class="article-list">${t.counterpoints.map(p => `<li>${esc(p)}</li>`).join('')}</ul></section>
        <section class="horizon" id="scenarios" aria-labelledby="scenarios-title">
          <h2 id="scenarios-title">未来情景：按时间范围推演</h2>
          <p class="horizon__note">时间范围只是分析框架，不代表变化必然按期限发生。</p>
          <div class="horizon__grid">
            ${t.scenarios.map((sc, i) => `<article class="horizon-card horizon-card--${i + 1}"><h3>${esc(sc[0])}</h3><p>${esc(sc[1])}</p></article>`).join('')}
          </div>
        </section>
        <section class="signal-box" id="signals"><h2>值得关注的信号</h2><ul>${t.signals.map(s => `<li>${esc(s)}</li>`).join('')}</ul></section>
        <section class="action-box" id="actions"><h2>普通人的行动</h2><ul>${t.actions.map(s => `<li>${ICONS.check}<span>${esc(s)}</span></li>`).join('')}</ul></section>
        <section class="related-inline" id="related">
          <h2>相关研究文章</h2>
          <div class="grid-2">
            ${related.map(a => articleCard(rel, a, { variant: 'text', showSection: true })).join('')}
          </div>
        </section>
        <section class="refs" id="refs">
          <h2>参考资料</h2>
          <ol>${t.refs.map(r => `<li><a href="${esc(r[2])}" target="_blank" rel="noopener noreferrer">${esc(r[0])}</a><span>${esc(r[1])}</span></li>`).join('')}</ol>
        </section>
      </div>
    </div>
  </article>`;

  return layout({
    rel, title: `${t.title} | 趋势专题 | 未来视界`, desc: t.dek,
    canonicalPath: `trends/${t.slug}.html`, image: t.image, type: 'article', bodyClass: 'page-trend', activeKey: 'trends', content,
    jsonLd: {
      '@context': 'https://schema.org', '@type': 'Article', headline: t.title, description: t.dek,
      datePublished: t.firstObserved, dateModified: t.updated, inLanguage: 'zh-CN',
      image: [`${SITE}/assets/images/${t.image}.webp`],
      author: { '@type': 'Organization', name: '未来视界编辑部' },
      publisher: { '@type': 'Organization', name: '未来视界 Future Horizons', logo: { '@type': 'ImageObject', url: `${SITE}/assets/svg/favicon.svg` } },
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl(`trends/${t.slug}.html`) },
    },
  });
}

// =====================================================================
// 研究资料中心
// =====================================================================
function renderResearch() {
  const rel = '../';
  const bookHtml = BOOKS.map((b, i) => `<article class="book-entry" id="book-${i + 1}">
      <div class="book-cover book-cover--${(i % 4) + 1}" aria-hidden="true">
        <span class="book-cover__index">${String(i + 1).padStart(2, '0')}</span>
        <span class="book-cover__title">${esc(b.title)}</span>
        <span class="book-cover__author">${esc(b.author.split('、')[0])}</span>
      </div>
      <div class="book-entry__body">
        <p class="book-entry__meta">${esc(b.author)} · ${esc(b.year)}</p>
        <h2 class="book-entry__title">${esc(b.title)} <span>${esc(b.zh)}</span></h2>
        <p class="book-entry__theme">${esc(b.theme)}</p>
        <p class="book-entry__summary">${esc(b.summary)}</p>
        <dl class="book-entry__grid">
          <div><dt>主要观点</dt><dd><ul>${b.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul></dd></div>
          <div><dt>适合读者</dt><dd>${esc(b.readers)}</dd></div>
          <div><dt>可应用的方法</dt><dd><ul>${b.methods.map(m => `<li>${esc(m)}</li>`).join('')}</ul></dd></div>
          <div><dt>局限与批判性思考</dt><dd>${esc(b.limits)}</dd></div>
        </dl>
      </div>
    </article>`).join('');

  const orgHtml = ORGS.map(o => `<article class="org-card">
      <h3><a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">${esc(o.name)} ${ICONS.arrow}</a></h3>
      <p>${esc(o.desc)}</p>
      <p class="org-card__use"><strong>使用建议：</strong>${esc(o.use)}</p>
    </article>`).join('');

  const reportHtml = REPORTS.map(r => `<tr>
      <td data-label="发布机构">${esc(r.org)}</td>
      <td data-label="报告标题"><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.title)}</a><p>${esc(r.note)}</p></td>
      <td data-label="发布时间">${esc(r.date)}</td>
      <td data-label="原始链接"><a class="btn btn--ghost btn--xs" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">查看原文 ${ICONS.arrow}</a></td>
    </tr>`).join('');

  const content = `<header class="page-hero">
    <div class="container">
      ${breadcrumbs(rel, [{ label: '首页', href: 'index.html' }, { label: '研究资料中心' }])}
      <p class="kicker">BOOKS &amp; RESEARCH</p>
      <h1 class="page-hero__title">书籍与研究资料中心</h1>
      <p class="page-hero__dek">与其相信二手结论，不如回到原始来源。这里整理了 10 本值得反复阅读的书、9 个长期跟踪的机构与网站，以及 7 份可以直接查证的研究报告。</p>
    </div>
  </header>
  <section class="section section--paper section--flush-top">
    <div class="container">
      <div class="research-intro">
        <figure class="research-intro__media">
          ${img(rel, 'library', { alt: '摆满各类书籍的温暖书架，图书馆一角', w: 1600, h: 1000 })}
          <figcaption>建立自己的“信息来源金字塔”：原始数据与报告在上，专业分析与多元观点在下。</figcaption>
        </figure>
        <div class="research-intro__text">
          <p class="kicker">如何使用本页</p>
          <h2>带着问题阅读，而不是收集书单</h2>
          <p>书籍提供的是框架和长期视角，机构与报告提供的是可查证的数据与判断。建议每次只选一本与当前问题最相关的书，读完后用自己的话写出三条要点和一个反例；阅读报告时，先看发布时间、口径和利益相关方，再看结论。</p>
          <p>所有书目信息与报告均标注作者、机构与原始链接。链接指向出版方或机构页面，内容可能随时间更新。</p>
          <a class="btn btn--primary" href="#reports">直接查看研究报告 ${ICONS.arrow}</a>
        </div>
      </div>

      <div class="section-head section-head--simple">
        <div class="section-head__main"><div><p class="kicker">A · 推荐书籍</p><h2 class="section-head__title">十本建立趋势判断力的书</h2><p class="section-head__desc">覆盖创新史、技术就业、全球产业、AI 治理、预测方法与跨领域学习。</p></div></div>
      </div>
      <div class="book-list">${bookHtml}</div>
    </div>
  </section>
  <section class="section section--mist">
    <div class="container">
      <div class="section-head section-head--simple">
        <div class="section-head__main"><div><p class="kicker">B · 机构与网站</p><h2 class="section-head__title">值得长期跟踪的 9 个机构</h2><p class="section-head__desc">优先阅读原始报告与数据，再结合本地语境判断。</p></div></div>
      </div>
      <div class="grid-3">${orgHtml}</div>
    </div>
  </section>
  <section class="section section--paper" id="reports">
    <div class="container">
      <div class="section-head section-head--simple">
        <div class="section-head__main"><div><p class="kicker">C · 研究报告</p><h2 class="section-head__title">七份可查证的研究报告</h2><p class="section-head__desc">均标注发布机构、标题、发布时间与原始链接。我们不复制报告全文，只提供导航与阅读提示。</p></div></div>
      </div>
      <div class="table-wrap">
        <table class="report-table">
          <caption class="sr-only">推荐研究报告列表</caption>
          <thead><tr><th scope="col">发布机构</th><th scope="col">标题与阅读提示</th><th scope="col">发布时间</th><th scope="col">原始链接</th></tr></thead>
          <tbody>${reportHtml}</tbody>
        </table>
      </div>
      <p class="method-note">提示：机构报告通常基于特定假设与情景，结论不等于预测。请特别关注报告中的方法说明、数据口径与局限性章节。</p>
    </div>
  </section>`;

  return layout({
    rel, title: '书籍与研究资料中心 | 未来视界 Future Horizons', desc: '10 本未来趋势经典书籍、9 个权威研究机构与 7 份可查证研究报告，附作者、核心观点、适用方法与批判性思考。',
    canonicalPath: 'research/', image: 'library', imageAlt: '摆满书籍的图书馆书架', bodyClass: 'page-research', activeKey: 'research', content,
    jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: '书籍与研究资料中心', url: canonicalUrl('research/'), inLanguage: 'zh-CN' },
  });
}

// =====================================================================
// 未来工具箱
// =====================================================================
function renderToolkit() {
  const rel = '../';
  const content = `<header class="page-hero page-hero--toolkit">
    <div class="container">
      ${breadcrumbs(rel, [{ label: '首页', href: 'index.html' }, { label: '未来工具箱' }])}
      <p class="kicker">FUTURE OBSERVATION TOOLKIT</p>
      <h1 class="page-hero__title">未来趋势交互工具箱</h1>
      <p class="page-hero__dek">八个真正可用的交互工具：记录趋势信号、评估机会、推演情景、判断成熟度、拆解产业链、规划技能与行动。全部在浏览器本地运行，数据保存在你的设备（LocalStorage）中，可导出为 JSON。</p>
      <ul class="page-hero__meta">
        <li>无需注册 · 无后端 · 不上传数据</li>
        <li>支持键盘操作与减少动态效果</li>
        <li>换设备前请使用“导出”备份</li>
      </ul>
    </div>
  </header>
  <section class="section section--paper section--flush-top">
    <div class="container">
      ${toolkitContent(rel)}
      <p class="toolkit-disclaimer">说明：本工具箱是思考辅助工具，不是官方技术成熟度认证，也不能预测未来或保证收益。评估结果依赖你输入的信息，请结合专业意见与更多证据使用。</p>
    </div>
  </section>`;

  return layout({
    rel, title: '未来工具箱：8 个趋势研究工具 | 未来视界 Future Horizons',
    desc: '未来视界交互工具箱：趋势观察记录器、趋势机会评估器、未来情景规划器、技术成熟度观察器、产业链机会分析器、未来技能规划器、趋势可信度检查器与个人未来行动路线图，全部本地运行、可导出 JSON。',
    canonicalPath: 'toolkit/', image: 'brainstorm', imageAlt: '会议室内几位职场人士围坐讨论', bodyClass: 'page-toolkit', activeKey: 'toolkit', content,
    pageScripts: `<script src="../assets/js/tools.js" defer></script>`,
    jsonLd: { '@context': 'https://schema.org', '@type': 'WebApplication', name: '未来趋势交互工具箱', applicationCategory: 'EducationalApplication', operatingSystem: 'Web', url: canonicalUrl('toolkit/'), inLanguage: 'zh-CN' },
  });
}

// =====================================================================
// 关于本站 / 信息来源说明 / 404
// =====================================================================
function renderAbout() {
  const rel = '../';
  const content = `<header class="page-hero">
    <div class="container">
      ${breadcrumbs(rel, [{ label: '首页', href: 'index.html' }, { label: '关于本站' }])}
      <p class="kicker">ABOUT FUTURE HORIZONS</p>
      <h1 class="page-hero__title">关于本站</h1>
      <p class="page-hero__dek">未来视界（Future Horizons）是一个面向普通人的未来科技、产业变迁、社会发展与机会发现知识平台。我们相信：科学技术决定可能性，但商业、制度和社会决定落地速度。</p>
    </div>
  </header>
  <section class="section section--paper section--flush-top">
    <div class="container about-layout">
      <div class="about-main">
        <section class="article-sec">
          <h2>我们为什么做这件事</h2>
          <p>关于未来的讨论常常有两个极端：一边是“必然爆发”“全面取代”的亢奋叙事，另一边是对技术风险的笼统恐惧。普通读者夹在中间，既缺少可靠的判断框架，也很难分辨事实、推断与预测。</p>
          <p>未来视界希望提供第三种内容：冷静、系统、可核对。我们从技术原理讲起，拆解产业与价值链，讨论限制与风险，最后落到普通人可以采取的行动。我们不预测某一技术“必然成功”，而是记录条件、信号与不确定性。</p>
        </section>
        <section class="article-sec">
          <h2>我们的内容原则</h2>
          <ul class="article-list article-list--check">
            <li>技术突破不等于商业成功，趋势不等于机会，机会不等于确定收益。</li>
            <li>事实、推断与预测明确区分；预测必须标注时间范围与不确定性。</li>
            <li>不只关注热门科技，也关注人口、能源、经济与社会结构。</li>
            <li>既研究机会，也研究风险、成本与限制；不制造焦虑，不夸大技术。</li>
            <li>不编造数据、机构报告和专家观点；引用尽量回到原始机构与公开资料。</li>
            <li>医疗相关内容严格区分基础研究、临床研究、获批应用与商业化阶段，不提供个人诊疗建议。</li>
          </ul>
        </section>
        <section class="article-sec">
          <h2>九大栏目</h2>
          <p>本站设立九个长期更新的研究栏目：人工智能与智能革命、机器人与自动化、生物科技与未来健康、能源气候与未来材料、空间科技与未来交通、产业变迁与未来经济、未来工作与教育、未来社会与人类生活、未来机会与趋势研究。每个栏目既有面向普通读者的深度文章，也有持续更新的趋势档案。</p>
          <div class="about-sections">
            ${SECTIONS.map(s => `<a href="../${s.path}/index.html"><strong>${esc(s.name)}</strong><span>${esc(s.tagline)}</span></a>`).join('')}
          </div>
        </section>
        <section class="article-sec">
          <h2>趋势研究方法</h2>
          <p>我们借鉴技术成熟度（TRL）、技术扩散曲线、情景分析、德尔菲研究与信号监测等方法，并明确说明其局限：这些框架是简化工具，不能替代具体行业证据，也不是官方认证。每个趋势档案都会记录首次观察日期、最近更新日期、当前证据状态、可信度说明、主要不确定因素与关注信号。</p>
          <p>我们也参考卡尔·波普尔式的可证伪思维：一个判断只有当它有可能被未来证据推翻时，才是有信息量的。因此，我们尽量把观点写成可以被检验的形式，例如“如果 X 指标在 Y 时间内没有出现，则说明判断需要修正”。</p>
        </section>
        <section class="article-sec">
          <h2>编辑与更新</h2>
          <p>本站内容由“未来视界编辑部”策划与撰写，文章基于公开资料、机构报告与产业研究，经编辑整理后发布。网站为静态站点，不设用户注册、评论与广告，也不使用跟踪脚本。</p>
          <p>文章会随新证据更新，更新日期标注在每篇文章顶部。若你发现事实错误或链接失效，欢迎通过项目仓库的 Issue 告知（不在网站前台展示）。</p>
        </section>
        <section class="article-sec">
          <h2>免责声明</h2>
          <p>本站所有内容仅供信息与教育目的，不构成投资、法律、医疗或其他专业建议。文中涉及的公司、技术与市场判断属于研究性观点，可能存在偏差与错误。读者据此做出的任何决策，需自行承担风险。</p>
        </section>
      </div>
      <aside class="about-side">
        <figure>
          ${img(rel, 'discussion', { alt: '五个人围坐在一起交谈与讨论', w: 1600, h: 1067 })}
          <figcaption>未来不是单一技术的结果，而是技术、经济、制度与人的选择共同塑造的过程。</figcaption>
        </figure>
        <div class="about-card">
          <h2>本站速览</h2>
          <dl>
            <div><dt>名称</dt><dd>未来视界 Future Horizons</dd></div>
            <div><dt>标语</dt><dd>看见变化，理解未来，发现新机会。</dd></div>
            <div><dt>语言</dt><dd>简体中文</dd></div>
            <div><dt>栏目</dt><dd>9 个</dd></div>
            <div><dt>原创文章</dt><dd>${articles.length} 篇</dd></div>
            <div><dt>趋势专题</dt><dd>${TRENDS.length} 个</dd></div>
            <div><dt>交互工具</dt><dd>8 个</dd></div>
            <div><dt>更新</dt><dd>2026 年 12 月</dd></div>
          </dl>
        </div>
        <div class="about-card">
          <h2>快速入口</h2>
          <ul class="about-links">
            <li><a href="${rel}sources/index.html">信息来源说明</a></li>
            <li><a href="${rel}research/index.html">书籍与研究资料中心</a></li>
            <li><a href="${rel}toolkit/index.html">未来趋势交互工具箱</a></li>
            <li><a href="${rel}trends/index.html">趋势专题</a></li>
          </ul>
        </div>
      </aside>
    </div>
  </section>`;

  return layout({
    rel, title: '关于本站 | 未来视界 Future Horizons', desc: '了解未来视界的定位、内容原则、趋势研究方法、编辑更新流程与免责声明。看见变化，理解未来，发现新机会。',
    canonicalPath: 'about/', image: 'discussion', imageAlt: '五个人围坐在一起交谈与讨论', bodyClass: 'page-about', activeKey: 'about', content,
    jsonLd: { '@context': 'https://schema.org', '@type': 'AboutPage', name: '关于本站', url: canonicalUrl('about/'), inLanguage: 'zh-CN' },
  });
}

function renderSources() {
  const rel = '../';
  const imgRows = images.map(im => `<tr>
      <td data-label="文件与描述"><code>assets/images/${esc(im.name)}.webp</code><p>${esc(im.desc)}</p></td>
      <td data-label="作者">${esc(im.author)}</td>
      <td data-label="来源页面"><a href="${esc(im.page)}" target="_blank" rel="noopener noreferrer">Pexels 页面</a></td>
      <td data-label="授权类型">Pexels License</td>
      <td data-label="下载日期">${esc(IMAGE_FETCH_DATE)}</td>
      <td data-label="使用位置">${esc(im.usage)}</td>
    </tr>`).join('');

  const content = `<header class="page-hero">
    <div class="container">
      ${breadcrumbs(rel, [{ label: '首页', href: 'index.html' }, { label: '信息来源说明' }])}
      <p class="kicker">SOURCES &amp; METHODOLOGY</p>
      <h1 class="page-hero__title">信息来源说明</h1>
      <p class="page-hero__dek">我们如何选择信息、区分事实与预测、使用图片与处理错误。透明地说明来源与方法，是研究性内容可信的基础。</p>
    </div>
  </header>
  <section class="section section--paper section--flush-top">
    <div class="container sources-layout">
      <div class="sources-main">
        <section class="article-sec">
          <h2>一、信息来源的优先级</h2>
          <p>本站文章在写作时优先采用以下来源，并尽量在文末给出可查证的机构或出版方页面：</p>
          <ol class="article-list article-list--numbered">
            <li><strong>原始数据与官方文件：</strong>统计部门、国际组织（IEA、IPCC、WHO、OECD、世界银行、联合国等）、监管机构（FDA、国家药监局、欧盟委员会、NIST 等）、上市公司财报与公告。</li>
            <li><strong>同行评审研究与权威期刊：</strong>Nature、Science 及专业领域期刊，优先参考综述与系统评价。</li>
            <li><strong>专业机构与智库报告：</strong>如世界经济论坛、McKinsey Global Institute、IRENA、Semi、IFR 等，同时注意其立场、假设与利益相关方。</li>
            <li><strong>专业科技媒体与行业数据库：</strong>用于跟踪事件与产业动态，关键事实会交叉核对。</li>
            <li><strong>一线从业者交流与公开分享：</strong>用于发现信号与问题，不单独作为关键结论的依据。</li>
          </ol>
          <p>我们避免把社交媒体热度、公司宣传稿、单一匿名爆料作为重要结论的依据。对于无法核实的说法，文章会明确标注“尚待验证”或不采用。</p>
        </section>
        <section class="article-sec">
          <h2>二、事实、推断与预测的区分</h2>
          <ul class="article-list">
            <li><strong>已发生的事实：</strong>有公开记录、统计数据或官方文件支持的内容，文中会以具体时间、机构或事件说明。</li>
            <li><strong>正在形成的趋势：</strong>在多个来源中出现的持续性变化，通常伴随可观察的指标，文中会说明判断依据与不确定性。</li>
            <li><strong>合理推断：</strong>基于已有事实与逻辑推导的判断，例如成本曲线延伸或产业链影响分析，文中使用“可能”“合理推断”等表述。</li>
            <li><strong>未来情景与预测：</strong>明确标注时间范围（未来 1–3 年、3–5 年、5–10 年等），并说明这是分析框架而非确定事实。</li>
          </ul>
        </section>
        <section class="article-sec">
          <h2>三、趋势档案的字段与可信度</h2>
          <p>本站为每篇文章与每个趋势专题维护“趋势档案”，包含首次观察日期、最近更新日期、当前证据状态、可信度说明、主要不确定因素与值得关注的信号。可信度评级（较高 / 中等 / 低—中等）是编辑部基于证据数量、来源质量与争议程度的综合判断，不是量化评分，也不是官方认证。</p>
          <p>所有时间范围与情景均为分析工具，不代表变化必然在期限内发生。读者应结合自身情境与更多来源做判断。</p>
        </section>
        <section class="article-sec">
          <h2>四、图片与授权</h2>
          <p>本站全部摄影图片均下载自 Pexels，并转换为 WebP 格式保存在本地，未使用远程图片链接或来源不明素材。Pexels License 允许免费使用、修改与商业用途，无需署名；我们仍在图片说明与本页中标注作者与来源页面，以便核查。图片仅用于主题示意，不代表文中提及的具体企业或产品。</p>
          <p>站内所有信息图（SVG）均由本站自行设计制作，可直接在文章与工具页面中查看。</p>
          <div class="table-wrap">
            <table class="report-table image-table">
              <caption class="sr-only">本地图片作者、来源页面、授权与使用位置</caption>
              <thead><tr><th scope="col">文件与描述</th><th scope="col">作者</th><th scope="col">来源页面</th><th scope="col">授权类型</th><th scope="col">下载日期</th><th scope="col">使用位置</th></tr></thead>
              <tbody>${imgRows}</tbody>
            </table>
          </div>
        </section>
        <section class="article-sec">
          <h2>五、产品与机构中立性说明</h2>
          <p>本站不设广告、不接受赞助内容、不推荐具体金融产品。文中提及的公司、产品或机构仅用于说明技术、产业或案例，不构成推荐或背书。若未来出现商业合作，我们将明确标注。</p>
        </section>
        <section class="article-sec">
          <h2>六、更正与更新</h2>
          <p>文章会随新证据更新，并在文章顶部标注更新时间。若发现事实错误、数据过时或链接失效，我们会在核实后更正，并在文末或更新说明中记录。欢迎读者通过项目仓库的 Issue 反馈问题。</p>
        </section>
      </div>
      <aside class="about-side">
        <figure>
          ${img(rel, 'microscope', { alt: '科研人员正在使用显微镜进行观察', w: 1600, h: 1067 })}
          <figcaption>事实、推断与预测分开记录，能显著减少自我误导。</figcaption>
        </figure>
        <div class="about-card">
          <h2>快速核对清单</h2>
          <ul class="article-list article-list--check">
            <li>这个数字的原始出处是什么？统计口径与时间？</li>
            <li>发布机构是否有立场或商业利益？</li>
            <li>这是实验室结果、临床结果、监管批准，还是商业销售？</li>
            <li>文中是否给出了反面证据与限制？</li>
            <li>预测是否标注了时间范围与不确定性？</li>
            <li>是否区分了“演示”与“规模化交付”？</li>
          </ul>
        </div>
      </aside>
    </div>
  </section>`;

  return layout({
    rel, title: '信息来源说明 | 未来视界 Future Horizons', desc: '未来视界的信息来源优先级、事实与预测区分方法、趋势档案可信度说明、图片授权记录与更正机制。',
    canonicalPath: 'sources/', image: 'microscope', imageAlt: '科研人员正在使用显微镜进行观察', bodyClass: 'page-sources', activeKey: '', content,
    jsonLd: {
      '@context': 'https://schema.org', '@type': 'WebPage', name: '信息来源说明',
      description: '未来视界的信息来源优先级、事实与预测区分方法、趋势档案可信度说明、图片授权记录与更正机制。',
      url: canonicalUrl('sources/'), inLanguage: 'zh-CN',
      isPartOf: { '@type': 'WebSite', name: '未来视界 Future Horizons', url: `${SITE}/` },
    },
  });
}

function render404() {
  const root = '/future-horizons/';
  const links = [
    ['index.html', '返回首页'], ['trends/index.html', '趋势专题'], ['articles/index.html', '全部文章'],
    ['toolkit/index.html', '未来工具箱'], ['research/index.html', '研究资料中心'],
  ];
  const content = `<section class="section section--paper notfound">
    <div class="container notfound__inner">
      <p class="notfound__code" aria-hidden="true">404</p>
      <p class="kicker">PAGE NOT FOUND</p>
      <h1 class="notfound__title">这个页面不存在，或者已经移动。</h1>
      <p class="notfound__text">链接可能已过期，也可能输入了错误的地址。你可以从下面的入口继续探索未来趋势研究。</p>
      <ul class="notfound__links">
        ${links.map(l => `<li><a class="btn btn--ghost" href="${root}${l[0]}">${l[1]} ${ICONS.arrow}</a></li>`).join('')}
      </ul>
    </div>
  </section>`;
  return layout({
    rel: root, title: '页面未找到（404）| 未来视界 Future Horizons',
    desc: '你访问的页面不存在或已移动。返回未来视界首页，继续探索未来科技、产业变迁与社会发展趋势。',
    canonicalPath: '404.html', image: 'hero-city', imageAlt: '未来视界 Future Horizons 品牌标识', bodyClass: 'page-404', activeKey: '', content, noindex: true,
    jsonLd: {
      '@context': 'https://schema.org', '@type': 'WebPage', name: '页面未找到（404）',
      description: '你访问的页面不存在或已移动。', url: canonicalUrl('404.html'), inLanguage: 'zh-CN',
      isPartOf: { '@type': 'WebSite', name: '未来视界 Future Horizons', url: `${SITE}/` },
    },
  });
}

// =====================================================================
// 搜索索引、sitemap、robots、.nojekyll
// =====================================================================
function buildSearchIndex() {
  const index = articles.map(a => {
    const s = sectionByKey[a.section];
    return {
      t: a.title,
      u: `articles/${a.slug}.html`,
      c: s.short,
      k: a.section,
      y: a.type,
      d: a.date,
      g: a.tags || [],
      s: a.dek,
      p: a.keyPoints || [],
      b: articleText(a).slice(0, 700),
    };
  });
  const trends = TRENDS.map(t => ({
    t: t.title, u: `trends/${t.slug}.html`, c: '趋势专题', k: 'trend', y: '趋势档案', d: t.firstObserved,
    g: [t.name, '趋势专题'], s: t.dek, p: t.signals, b: [t.dek, ...t.happening, ...t.why, ...t.counterpoints].join(' ').slice(0, 500),
  }));
  const pages = [
    { t: '全部文章', u: 'articles/index.html', c: '文章归档', k: 'page', y: '归档', d: BUILD_DATE, g: ['全部文章', '分类', '标签'], s: '按栏目与标签浏览全部 63 篇原创文章。', p: [], b: '' },
    { t: '未来趋势交互工具箱', u: 'toolkit/index.html', c: '未来工具', k: 'page', y: '工具箱', d: BUILD_DATE, g: ['工具箱', '趋势评估', '技能规划', '情景规划'], s: '八个本地运行的交互工具：趋势观察记录器、机会评估器、情景规划器、成熟度观察器、产业链分析器、技能规划器、可信度检查器与行动路线图。', p: [], b: '' },
    { t: '书籍与研究资料中心', u: 'research/index.html', c: '研究资料', k: 'page', y: '资料', d: BUILD_DATE, g: ['书籍', '研究报告', '机构'], s: `${BOOKS.length} 本推荐书籍、${ORGS.length} 个研究机构与 ${REPORTS.length} 份研究报告。`, p: [], b: '' },
    { t: '关于本站', u: 'about/index.html', c: '关于', k: 'page', y: '页面', d: BUILD_DATE, g: ['关于'], s: '未来视界的定位、内容原则、研究方法与免责声明。', p: [], b: '' },
    { t: '信息来源说明', u: 'sources/index.html', c: '来源说明', k: 'page', y: '页面', d: BUILD_DATE, g: ['信息来源', '图片授权'], s: '信息来源优先级、事实与预测区分、趋势档案字段与图片授权记录。', p: [], b: '' },
  ];
  return [...index, ...trends, ...pages];
}

function buildSitemap() {
  const urls = [];
  urls.push({ loc: `${SITE}/`, lastmod: BUILD_DATE, priority: '1.0', changefreq: 'weekly' });
  for (const s of SECTIONS) urls.push({ loc: canonicalUrl(`${s.path}/`), lastmod: sectionLatest(s), priority: '0.8', changefreq: 'weekly' });
  for (const a of articles) urls.push({ loc: canonicalUrl(`articles/${a.slug}.html`), lastmod: a.updated, priority: '0.7', changefreq: 'monthly' });
  urls.push({ loc: canonicalUrl('articles/'), lastmod: BUILD_DATE, priority: '0.7', changefreq: 'weekly' });
  urls.push({ loc: canonicalUrl('trends/'), lastmod: BUILD_DATE, priority: '0.8', changefreq: 'weekly' });
  for (const t of TRENDS) urls.push({ loc: canonicalUrl(`trends/${t.slug}.html`), lastmod: t.updated, priority: '0.8', changefreq: 'weekly' });
  urls.push({ loc: canonicalUrl('research/'), lastmod: BUILD_DATE, priority: '0.7', changefreq: 'monthly' });
  urls.push({ loc: canonicalUrl('toolkit/'), lastmod: BUILD_DATE, priority: '0.8', changefreq: 'monthly' });
  urls.push({ loc: canonicalUrl('about/'), lastmod: BUILD_DATE, priority: '0.5', changefreq: 'yearly' });
  urls.push({ loc: canonicalUrl('sources/'), lastmod: BUILD_DATE, priority: '0.5', changefreq: 'yearly' });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`).join('\n')}\n</urlset>\n`;
}

// =====================================================================
// 执行构建
// =====================================================================
function main() {
  // 基础校验
  const slugs = new Set();
  for (const a of articles) {
    if (slugs.has(a.slug)) throw new Error(`重复 slug: ${a.slug}`);
    slugs.add(a.slug);
    if (!sectionByKey[a.section]) throw new Error(`未知栏目: ${a.section}`);
    if (a.image && !imageByName[a.image]) throw new Error(`未知图片: ${a.image} (${a.slug})`);
    if (a.trend && !trendBySlug[a.trend]) throw new Error(`未知趋势: ${a.trend} (${a.slug})`);
  }
  for (const s of SECTIONS) {
    if (!imageByName[s.image]) throw new Error(`栏目图片缺失: ${s.image}`);
  }
  for (const t of TRENDS) {
    for (const r of t.related || []) if (!articleBySlug[r]) throw new Error(`趋势 ${t.slug} 关联文章不存在: ${r}`);
  }

  write('index.html', renderHome());
  for (const s of SECTIONS) write(`${s.path}/index.html`, renderSection(s));
  for (const a of articles) write(`articles/${a.slug}.html`, renderArticle(a));
  write('articles/index.html', renderArchive());
  write('trends/index.html', renderTrendsIndex());
  for (const t of TRENDS) write(`trends/${t.slug}.html`, renderTrend(t));
  write('research/index.html', renderResearch());
  write('toolkit/index.html', renderToolkit());
  write('about/index.html', renderAbout());
  write('sources/index.html', renderSources());
  write('404.html', render404());

  write('data/search-index.json', JSON.stringify(buildSearchIndex()));
  write('sitemap.xml', buildSitemap());
  write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  write('.nojekyll', '');

  const totalChars = articles.reduce((n, a) => n + a.wordCount, 0);
  console.log(`构建完成：${articles.length} 篇文章，${SECTIONS.length} 个栏目，${TRENDS.length} 个趋势专题，总正文约 ${totalChars} 字。`);
  for (const s of SECTIONS) {
    const n = sectionArticles(s.key).length;
    console.log(`  ${s.key.padEnd(14)} ${String(n).padStart(2)} 篇  ${sectionArticles(s.key).map(a => a.slug).join(', ')}`);
  }
}

main();
