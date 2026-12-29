/* 全站浏览器测试：node tests/e2e-site.cjs
   覆盖：86 个页面加载零报错、全站搜索、移动端导航、归档筛选、文章目录/进度/复制链接、404、六种视口横向溢出。
   依赖本机 Chrome 与 Playwright（可用环境变量 PLAYWRIGHT_MODULE / CHROME_PATH 指定）。 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon'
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
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean);
  return candidates.find((c) => fs.existsSync(c));
}
function startServer() {
  const server = http.createServer((req, res) => {
    try {
      let rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      // 兼容 GitHub Pages 的 /future-horizons/ 子路径（404 页面的资源使用绝对路径）
      if (rel === '/future-horizons') rel = '/';
      else if (rel.startsWith('/future-horizons/')) rel = rel.slice('/future-horizons'.length);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.join(ROOT, rel);
      if (!file.startsWith(ROOT)) { res.writeHead(403); res.end('Forbidden'); return; }
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    } catch (e) { res.writeHead(500); res.end('Server error'); }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}
function walkHtml(dir, rel = '', out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? rel + '/' + ent.name : ent.name;
    if (ent.isDirectory()) {
      if (/^(\.git|\.tmp.*|node_modules|docs|tests)$/.test(ent.name)) continue;
      walkHtml(path.join(dir, ent.name), r, out);
    } else if (ent.name.endsWith('.html')) out.push(r);
  }
  return out;
}

const results = [];
async function step(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log('  PASS  ' + name);
  } catch (err) {
    results.push({ name, ok: false, err });
    console.log('  FAIL  ' + name + '\n        ' + String(err && err.message || err).split('\n').join('\n        '));
  }
}

(async () => {
  const { chromium } = loadPlaywright();
  const server = await startServer();
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });

  /* ---------------- 1. 全部页面加载 ---------------- */
  console.log('\n[全部页面加载：控制台 / 请求 / 标题]');
  await step('全部页面加载无控制台错误、无失败请求、标题与 h1 正常', async () => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    const page = await context.newPage();
    let cur = [];
    page.on('pageerror', (e) => cur.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') cur.push('console.error: ' + m.text()); });
    page.on('requestfailed', (r) => cur.push('requestfailed: ' + r.url() + ' ' + (r.failure() ? r.failure().errorText : '')));
    page.on('response', (r) => { if (r.status() >= 400) cur.push('HTTP ' + r.status() + ': ' + r.url()); });
    const files = walkHtml(ROOT).sort();
    assert.ok(files.length >= 86, 'HTML 页面数应不少于 86，实际 ' + files.length);
    const bad = [];
    for (const f of files) {
      cur = [];
      await page.goto(base + '/' + f, { waitUntil: 'load' });
      await page.waitForTimeout(30);
      const info = await page.evaluate(() => ({
        title: document.title, h1: document.querySelectorAll('h1').length,
        root: document.documentElement.getAttribute('data-root'),
      }));
      const problems = [];
      if (!info.title || info.title.length < 6) problems.push('empty title');
      if (info.h1 !== 1) problems.push('h1=' + info.h1);
      if (info.root == null) problems.push('missing data-root');
      if (cur.length) problems.push(...cur.slice(0, 4));
      if (problems.length) bad.push(f + ' => ' + problems.join(' | '));
    }
    await context.close();
    assert.deepEqual(bad, [], '以下页面加载异常：\n' + bad.join('\n'));
  });

  /* ---------------- 2. 桌面端交互 ---------------- */
  console.log('\n[桌面端：搜索 / 归档 / 文章页 / 导航]');
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await desktop.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base });
  const page = await desktop.newPage();
  const dErrors = [];
  page.on('pageerror', (e) => dErrors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') dErrors.push(m.text()); });

  await page.goto(base + '/', { waitUntil: 'load' });

  await step('首页标题、导航与搜索入口存在', async () => {
    assert.match(await page.title(), /未来视界/);
    assert.equal(await page.locator('h1').count(), 1);
    assert.ok(await page.locator('#site-nav .nav__link').count() >= 9, '导航应包含九个栏目');
    assert.ok(await page.locator('[data-search-open]').first().isVisible());
  });

  await step('搜索按钮打开浮层并显示结果', async () => {
    await page.locator('[data-search-open]').first().click();
    assert.equal(await page.locator('#search-overlay').isVisible(), true);
    await page.fill('#search-input', '人形机器人');
    await page.waitForSelector('#search-overlay .search-result');
    const n = await page.locator('#search-overlay .search-result').count();
    assert.ok(n > 0, '应返回搜索结果');
    const text = await page.locator('[data-search-results]').innerText();
    assert.match(text, /人形机器人|共找到/);
  });

  await step('搜索“热点词”与空结果提示正常', async () => {
    await page.click('[data-search-term="储能"]');
    await page.waitForFunction(() => document.querySelectorAll('#search-overlay .search-result').length > 0);
    assert.equal(await page.inputValue('#search-input'), '储能');
    await page.fill('#search-input', 'zzzzqqqq不存在');
    await page.waitForFunction(() => /没有找到/.test(document.querySelector('[data-search-results]').textContent));
    assert.match(await page.locator('[data-search-results]').innerText(), /没有找到/);
  });

  await step('Esc 关闭搜索并把焦点还给触发按钮', async () => {
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#search-overlay').isVisible(), false);
    const active = await page.evaluate(() => !!document.activeElement.closest('[data-search-open]'));
    assert.equal(active, true);
  });

  await step('斜杠快捷键打开搜索，Ctrl+K 也可打开', async () => {
    await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await page.keyboard.press('/');
    assert.equal(await page.locator('#search-overlay').isVisible(), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#search-overlay').isVisible(), false);
    await page.keyboard.press('Control+k');
    assert.equal(await page.locator('#search-overlay').isVisible(), true);
    await page.keyboard.press('Escape');
  });

  await step('点击搜索结果可跳转到文章页', async () => {
    await page.locator('[data-search-open]').first().click();
    await page.fill('#search-input', 'AI 为什么不仅是一场软件革命');
    await page.waitForSelector('#search-overlay .search-result');
    await Promise.all([
      page.waitForURL(/articles\/ai-beyond-software\.html$/),
      page.locator('#search-overlay .search-result').first().click(),
    ]);
    await page.waitForLoadState('load');
    assert.match(await page.locator('h1').innerText(), /AI 为什么不仅是一场软件革命/);
  });

  await step('文章页：目录(TOC)高亮、阅读进度与返回顶部', async () => {
    const tocCount = await page.locator('.toc a[href^="#"]').count();
    assert.ok(tocCount >= 8, '文章目录链接应不少于 8 个，实际 ' + tocCount);
    const before = await page.evaluate(() => parseFloat(document.querySelector('[data-progress]').style.width) || 0);
    assert.ok(before < 10);
    await page.click('.toc a[href="#sec-2"]');
    await page.waitForTimeout(900);
    assert.equal(new URL(page.url()).hash, '#sec-2');
    const after = await page.evaluate(() => ({
      y: window.scrollY,
      width: parseFloat(document.querySelector('[data-progress]').style.width) || 0,
      active: document.querySelector('.toc a[href="#sec-2"]').classList.contains('is-active'),
    }));
    assert.ok(after.y > 300, '点击目录后应滚动到对应小节');
    assert.ok(after.width > before, '阅读进度应随滚动增加');
    assert.equal(after.active, true, '当前小节目录项应高亮');
    const top = await page.locator('[data-to-top]');
    assert.equal(await top.isVisible(), true, '滚动后返回顶部按钮应可见');
    await page.evaluate(() => document.querySelector('.toc a[href="#refs"]').click());
    await page.waitForTimeout(1400);
    const nearBottom = await page.evaluate(() => parseFloat(document.querySelector('[data-progress]').style.width) || 0);
    assert.ok(nearBottom > 70, '滚动到文末附近阅读进度应大于 70%，实际 ' + nearBottom);
    await top.click();
    await page.waitForTimeout(900);
    assert.ok(await page.evaluate(() => window.scrollY) < 120, '点击返回顶部应回到页面顶部');
  });

  await step('文章页：上一篇/下一篇与相关文章存在', async () => {
    assert.ok(await page.locator('.toc a').count() > 0);
    await page.goto(base + '/articles/ai-beyond-software.html', { waitUntil: 'load' });
    const prev = page.locator('.prevnext__item--prev');
    const next = page.locator('.prevnext__item--next');
    assert.equal(await prev.count(), 1);
    assert.equal(await next.count(), 1);
    const href = await next.getAttribute('href');
    assert.match(href, /\.html$/);
    await next.click();
    await page.waitForLoadState('load');
    assert.match(page.url(), new RegExp(href.replace('.', '\\.')));
    assert.equal(await page.locator('h1').count(), 1);
    assert.ok(await page.locator('.related-section .grid-3 > *').count() >= 3, '相关文章应有 3 篇');
  });

  await step('文章页：复制本文链接按钮工作', async () => {
    await page.goto(base + '/articles/ai-beyond-software.html', { waitUntil: 'load' });
    const btn = page.locator('[data-copy-link]');
    await btn.click();
    await page.waitForTimeout(250);
    assert.equal((await btn.innerText()).trim(), '已复制链接');
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(clip, page.url());
  });

  await step('文章归档：63 篇、栏目筛选、关键词与标签筛选、URL 同步', async () => {
    await page.goto(base + '/articles/index.html', { waitUntil: 'load' });
    const visible = () => page.locator('.archive-item:not([hidden])').count();
    assert.equal(await page.locator('.archive-item').count(), 63);
    assert.equal(await visible(), 63);
    assert.match(await page.locator('[data-archive-status]').innerText(), /显示 63 \/ 63/);

    await page.click('[data-filter="ai"]');
    assert.equal(await visible(), 7);
    assert.match(page.url(), /section=ai/);
    assert.match(await page.locator('[data-archive-status]').innerText(), /显示 7 \/ 63.*AI/);

    await page.fill('[data-archive-search]', '智能体');
    const aiFiltered = await visible();
    assert.ok(aiFiltered >= 1 && aiFiltered <= 7, '关键词应进一步过滤当前栏目');
    await page.click('[data-filter="all"]');
    assert.ok((await visible()) >= aiFiltered);
    assert.ok(!/section=/.test(page.url()));

    await page.fill('[data-archive-search]', 'zzzzqqqq');
    assert.equal(await visible(), 0);
    assert.equal(await page.locator('[data-archive-empty]').isVisible(), true);
    await page.fill('[data-archive-search]', '');
    assert.equal(await visible(), 63);

    const tag = await page.locator('[data-tag-btn]').first().getAttribute('data-tag-btn');
    assert.ok(tag && tag.length > 0);
    await page.locator('[data-tag-btn]').first().click();
    const tagCount = await visible();
    assert.ok(tagCount >= 1 && tagCount < 63, '标签筛选后数量应减少');
    assert.ok(page.url().includes('tag=' + encodeURIComponent(tag)));
    assert.match(await page.locator('[data-archive-status]').innerText(), new RegExp('标签：' + tag));

    await page.reload({ waitUntil: 'load' });
    assert.equal(await visible(), tagCount, '刷新后标签筛选应保留');
    assert.match(await page.locator('[data-archive-status]').innerText(), /标签：/);
  });

  await step('趋势专题页与栏目页关键内容存在', async () => {
    await page.goto(base + '/trends/ai-agents.html', { waitUntil: 'load' });
    const tText = await page.locator('[data-trend]').count();
    void tText;
    const body = await page.locator('main').innerText();
    assert.match(body, /首次观察/);
    assert.match(body, /可信度/);
    assert.match(body, /不确定/);
    assert.ok(await page.locator('h2').count() >= 3);
    await page.goto(base + '/artificial-intelligence/index.html', { waitUntil: 'load' });
    assert.ok(await page.locator('a[href^="../articles/"]').count() >= 7, '栏目页应链接至少 7 篇文章');
    assert.ok(await page.locator('img[src*="assets/images/"]').count() >= 7);
    await page.goto(base + '/research/index.html', { waitUntil: 'load' });
    assert.ok(await page.locator('a[href^="https://"]').count() >= 15, '研究资料页应有外部原始链接');
  });

  await step('404 页面可用且包含返回入口', async () => {
    await page.goto(base + '/404.html', { waitUntil: 'load' });
    assert.match(await page.title(), /404/);
    assert.match(await page.locator('h1').innerText(), /不存在|移动/);
    assert.equal(await page.locator('.notfound__links a').count(), 5);
    await page.goto(base + '/future-horizons/about/index.html', { waitUntil: 'load' });
    assert.match(await page.locator('h1').innerText(), /关于本站/);
  });

  await step('桌面端全程无 JS 报错', async () => {
    assert.deepEqual(dErrors, []);
  });
  await desktop.close();

  /* ---------------- 3. 移动端导航 ---------------- */
  console.log('\n[移动端：导航抽屉与跳转]');
  {
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const mp = await mobile.newPage();
    const mErrors = [];
    mp.on('pageerror', (e) => mErrors.push(String(e)));
    await mp.goto(base + '/', { waitUntil: 'load' });
    await step('手机端首页导航按钮可见并展开/关闭', async () => {
      assert.equal(await mp.locator('[data-nav-toggle]').isVisible(), true);
      await mp.locator('[data-nav-toggle]').click();
      assert.equal(await mp.locator('#site-nav').evaluate((el) => el.classList.contains('is-open')), true);
      assert.equal(await mp.locator('[data-nav-toggle]').getAttribute('aria-expanded'), 'true');
      assert.equal(await mp.locator('.nav-scrim').isVisible(), true);
      assert.equal(await mp.evaluate(() => document.body.classList.contains('nav-open')), true);
      await mp.keyboard.press('Escape');
      assert.equal(await mp.locator('#site-nav').evaluate((el) => el.classList.contains('is-open')), false);
      assert.equal(await mp.locator('[data-nav-toggle]').getAttribute('aria-expanded'), 'false');
      assert.equal(await mp.evaluate(() => document.activeElement.hasAttribute('data-nav-toggle')), true);
    });
    await step('手机端点击导航进入栏目页', async () => {
      await mp.locator('[data-nav-toggle]').click();
      const link = mp.locator('#site-nav a[href$="artificial-intelligence/index.html"]').first();
      assert.ok(await link.isVisible());
      await Promise.all([mp.waitForURL(/artificial-intelligence\/index\.html$/), link.click()]);
      await mp.waitForLoadState('load');
      assert.match(await mp.locator('h1').innerText(), /人工智能/);
      assert.equal(await mp.locator('#site-nav').evaluate((el) => el.classList.contains('is-open')), false);
      assert.deepEqual(mErrors, []);
    });
    await mobile.close();
  }

  /* ---------------- 4. 六种视口横向溢出检查 ---------------- */
  console.log('\n[响应式：六种视口横向溢出检查]');
  {
    const viewports = [[375, 812], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900]];
    const pagesToCheck = [
      '/', '/artificial-intelligence/index.html', '/industry-transformation/index.html',
      '/articles/ai-beyond-software.html', '/trends/ai-agents.html', '/toolkit/index.html',
      '/research/index.html', '/articles/index.html', '/about/index.html', '/sources/index.html',
    ];
    await step(`6 种视口（375–1440px）× ${pagesToCheck.length} 个关键页面无横向溢出`, async () => {
      const vctx = await browser.newContext();
      const vp = await vctx.newPage();
      const overflow = [];
      for (const [w, h] of viewports) {
        await vp.setViewportSize({ width: w, height: h });
        for (const url of pagesToCheck) {
          await vp.goto(base + url, { waitUntil: 'load' });
          const info = await vp.evaluate(() => ({
            sw: document.documentElement.scrollWidth,
            iw: window.innerWidth,
            bw: document.body.scrollWidth,
          }));
          if (info.sw > info.iw + 1 || info.bw > info.iw + 1) {
            overflow.push(`${w}px ${url}: scrollWidth=${info.sw}, innerWidth=${info.iw}`);
          }
        }
      }
      await vctx.close();
      assert.deepEqual(overflow, [], '存在横向溢出：\n' + overflow.join('\n'));
    });
  }

  await browser.close();
  server.close();

  const failed = results.filter((r) => !r.ok);
  console.log('\n共 ' + results.length + ' 项：' + (results.length - failed.length) + ' 通过，' + failed.length + ' 失败。');
  if (failed.length) {
    failed.forEach((f) => console.log(' - ' + f.name + '：' + (f.err && f.err.message || f.err)));
    process.exit(1);
  }
})().catch((err) => {
  console.error('测试运行异常：', err);
  process.exit(2);
});
