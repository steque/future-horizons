/* 真实浏览器截图：node tests/screenshots.cjs
   输出到 docs/screenshots/，需要本机 Chrome 与 Playwright（PLAYWRIGHT_MODULE / CHROME_PATH 可覆盖）。 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'screenshots');
fs.mkdirSync(OUT, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
};

function loadPlaywright() {
  const candidates = [
    process.env.PLAYWRIGHT_MODULE, 'playwright', 'playwright-core',
    'C:/Program Files/nodejs/node_modules/@playwright/cli/node_modules/playwright',
    '/usr/lib/node_modules/playwright', '/usr/local/lib/node_modules/playwright'
  ].filter(Boolean);
  for (const c of candidates) { try { return require(c); } catch (e) { /* next */ } }
  throw new Error('找不到 Playwright 模块，请设置 PLAYWRIGHT_MODULE 环境变量');
}
function findChrome() {
  return [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean).find((c) => fs.existsSync(c));
}
function startServer() {
  const server = http.createServer((req, res) => {
    try {
      let rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (rel === '/future-horizons') rel = '/';
      else if (rel.startsWith('/future-horizons/')) rel = rel.slice('/future-horizons'.length);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.join(ROOT, rel);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    } catch (e) { res.writeHead(500); res.end('Server error'); }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function settle(page, ms = 350) {
  await page.evaluate(() => (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()));
  await page.waitForTimeout(ms);
}

(async () => {
  const { chromium } = loadPlaywright();
  const server = await startServer();
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const shots = [];

  async function shot(page, name) {
    const file = path.join(OUT, name + '.png');
    await page.screenshot({ path: file });
    const size = fs.statSync(file).size;
    shots.push([name, size]);
    console.log('  saved ' + name + '.png  (' + (size / 1024).toFixed(0) + ' KB)');
  }

  /* ---------- 桌面端 1440×1000 ---------- */
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const dp = await desktop.newPage();
  const errors = [];
  dp.on('pageerror', (e) => errors.push(String(e)));
  dp.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await dp.goto(base + '/', { waitUntil: 'load' });
  await settle(dp);
  await shot(dp, 'pc-home');

  await dp.goto(base + '/artificial-intelligence/index.html', { waitUntil: 'load' });
  await settle(dp);
  await shot(dp, 'ai-section');

  await dp.goto(base + '/industry-transformation/index.html', { waitUntil: 'load' });
  await settle(dp);
  await shot(dp, 'industry-section');

  await dp.goto(base + '/articles/ai-beyond-software.html', { waitUntil: 'load' });
  await settle(dp);
  await shot(dp, 'article-detail');
  await dp.evaluate(() => {
    const target = document.querySelector('#sec-2') || document.querySelector('.article-main');
    if (target) window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY - 140);
  });
  await settle(dp, 500);
  await shot(dp, 'article-reading');

  await dp.goto(base + '/trends/ai-agents.html', { waitUntil: 'load' });
  await settle(dp);
  await shot(dp, 'trend-detail');

  /* 工具箱：机会评估器（填写并生成分析） */
  await dp.goto(base + '/toolkit/index.html', { waitUntil: 'load' });
  await dp.setViewportSize({ width: 1440, height: 1180 });
  await dp.locator('[data-tool-tab="opportunity"]').click();
  await dp.fill('#opp-name', '面向中小工厂的设备预测性维护');
  await dp.selectOption('#opp-maturity', '3');
  await dp.selectOption('#opp-demand', '4');
  await dp.selectOption('#opp-cost', '4');
  await dp.selectOption('#opp-comm', '2');
  await dp.selectOption('#opp-infra', '3');
  await dp.selectOption('#opp-comp', '3');
  await dp.selectOption('#opp-reg', '4');
  await dp.selectOption('#opp-self', '4');
  await dp.click('[data-opportunity-form] button[type="submit"]');
  await settle(dp);
  await dp.evaluate(() => {
    const tabs = document.querySelector('.tool-tabs');
    if (tabs) window.scrollTo(0, tabs.getBoundingClientRect().top + window.scrollY - 110);
  });
  await settle(dp, 400);
  await shot(dp, 'toolkit-opportunity');

  /* 工具箱：未来技能规划器 */
  await dp.locator('[data-tool-tab="skills"]').click();
  await dp.fill('#sk-job', '制造业工艺工程师');
  await dp.fill('#sk-current', 'Excel、数据分析、工艺流程、跨部门沟通');
  await dp.selectOption('#sk-industry', 'robotics');
  await dp.selectOption('#sk-direction', 'combo');
  await dp.selectOption('#sk-hours', '8');
  await dp.click('[data-skills-form] button[type="submit"]');
  await settle(dp);
  await dp.evaluate(() => {
    const tabs = document.querySelector('.tool-tabs');
    if (tabs) window.scrollTo(0, tabs.getBoundingClientRect().top + window.scrollY - 110);
  });
  await settle(dp, 400);
  await shot(dp, 'toolkit-skills');

  await desktop.close();

  /* ---------- 移动端 390×844 @2x ---------- */
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  const mp = await mobile.newPage();
  mp.on('pageerror', (e) => errors.push(String(e)));
  await mp.goto(base + '/', { waitUntil: 'load' });
  await settle(mp);
  await shot(mp, 'mobile-home');
  await mp.locator('[data-nav-toggle]').click();
  await settle(mp, 450);
  await shot(mp, 'mobile-menu');
  await mobile.close();

  await browser.close();
  server.close();

  if (errors.length) {
    console.error('截图过程出现页面错误：', errors);
    process.exit(1);
  }
  console.log('\n共生成 ' + shots.length + ' 张真实网页截图，存放于 docs/screenshots/');
})().catch((e) => { console.error(e); process.exit(1); });
