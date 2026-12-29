/* 未来工具箱端到端测试：node tests/e2e-tools.cjs
   依赖本机已安装的 Chrome 与 Playwright（或环境变量 PLAYWRIGHT_MODULE / CHROME_PATH）。 */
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
    process.env.PLAYWRIGHT_MODULE,
    'playwright', 'playwright-core',
    'C:/Program Files/nodejs/node_modules/@playwright/cli/node_modules/playwright',
    '/usr/lib/node_modules/playwright', '/usr/local/lib/node_modules/playwright'
  ].filter(Boolean);
  for (const c of candidates) {
    try { return require(c); } catch (e) { /* try next */ }
  }
  throw new Error('找不到 Playwright 模块，请设置 PLAYWRIGHT_MODULE 环境变量');
}

function startServer() {
  const server = http.createServer((req, res) => {
    try {
      let rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.join(ROOT, rel);
      if (!file.startsWith(ROOT)) { res.writeHead(403); res.end('Forbidden'); return; }
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    } catch (e) {
      res.writeHead(500); res.end('Server error');
    }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean);
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return undefined;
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

async function readDownload(download) {
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const c of stream) chunks.push(c);
  return { filename: download.suggestedFilename(), text: Buffer.concat(chunks).toString('utf8') };
}

(async () => {
  const { chromium } = loadPlaywright();
  const server = await startServer();
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  const page = await context.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('dialog', (d) => d.accept());

  const url = base + '/toolkit/index.html';
  await page.goto(url, { waitUntil: 'load' });

  console.log('\n[页签与初始化]');
  await step('8 个页签、默认显示观察记录器且无 JS 报错', async () => {
    assert.equal(await page.locator('.tool-tab').count(), 8);
    assert.equal(await page.locator('.tool-panel:not([hidden])').count(), 1);
    assert.equal(await page.locator('#tool-observer').isVisible(), true);
    assert.equal(await page.locator('#tool-opportunity').isVisible(), false);
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(consoleErrors, []);
  });
  await step('点击页签可切换面板并更新 hash', async () => {
    await page.click('[data-tool-tab="opportunity"]');
    assert.equal(await page.locator('#tool-opportunity').isVisible(), true);
    assert.equal(await page.locator('#tool-observer').isVisible(), false);
    assert.equal(await page.locator('[data-tool-tab="opportunity"]').getAttribute('aria-selected'), 'true');
    assert.equal(new URL(page.url()).hash, '#tool-opportunity');
    await page.click('[data-tool-tab="observer"]');
    assert.equal(await page.locator('#tool-observer').isVisible(), true);
  });
  await step('键盘方向键可切换页签', async () => {
    await page.focus('[data-tool-tab="observer"]');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#tool-opportunity').isVisible(), true);
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('data-tool-tab')), 'opportunity');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator('#tool-observer').isVisible(), true);
  });

  console.log('\n[工具 1 · 趋势观察记录器]');
  await step('空表单提交给出校验提示且不产生记录', async () => {
    await page.click('[data-observer-submit]');
    assert.match(await page.locator('[data-observer-status]').innerText(), /请填写/);
    assert.equal(await page.locator('[data-observer-list] li').count(), 0);
  });
  await step('新增记录并写入 LocalStorage', async () => {
    await page.fill('#obs-name', 'AI 智能体进入企业客服流程');
    await page.fill('#obs-date', '2026-03-15');
    await page.selectOption('#obs-field', '人工智能');
    await page.fill('#obs-signal', '多家厂商发布智能体产品并公布付费客户。');
    await page.fill('#obs-source', '公开产品发布会与公司公告');
    await page.fill('#obs-judgment', '目前是早期商业化信号，尚需观察复购。');
    await page.fill('#obs-uncertainty', '客户付费是否可持续。');
    await page.fill('#obs-watch', '下季度续约率与客单价。');
    await page.click('[data-observer-submit]');
    assert.equal(await page.locator('[data-observer-list] li').count(), 1);
    assert.match(await page.locator('[data-observer-count]').innerText(), /共 1 条记录/);
    const itemText = await page.locator('[data-observer-list] li').innerText();
    assert.match(itemText, /AI 智能体进入企业客服流程/);
    assert.match(itemText, /2026-03-15/);
    assert.match(itemText, /续约率与客单价/);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('fh-tools-v1:observer.records')));
    assert.equal(stored.length, 1);
    assert.equal(stored[0].name, 'AI 智能体进入企业客服流程');
    assert.equal(await page.inputValue('#obs-name'), '');
  });
  await step('新增第二条记录并按时间倒序显示', async () => {
    await page.fill('#obs-name', '固态电池中试线投产');
    await page.selectOption('#obs-field', '能源与气候');
    await page.fill('#obs-signal', '某公司宣布中试线投产，具体良率未公布。');
    await page.click('[data-observer-submit]');
    assert.equal(await page.locator('[data-observer-list] li').count(), 2);
    assert.match(await page.locator('[data-observer-list] li').first().innerText(), /固态电池中试线投产/);
  });
  await step('搜索可过滤记录', async () => {
    await page.fill('[data-observer-search]', '固态');
    assert.equal(await page.locator('[data-observer-list] li').count(), 1);
    assert.match(await page.locator('[data-observer-count]').innerText(), /显示 1 \/ 2/);
    await page.fill('[data-observer-search]', '不存在的关键词');
    assert.equal(await page.locator('[data-observer-list] li').count(), 0);
    assert.match(await page.locator('[data-observer-count]').innerText(), /没有找到匹配/);
    await page.fill('[data-observer-search]', '');
    assert.equal(await page.locator('[data-observer-list] li').count(), 2);
  });
  await step('编辑记录后保存更新', async () => {
    await page.click('[data-observer-list] li:has-text("AI 智能体进入企业客服流程") [data-observer-edit]');
    assert.equal(await page.inputValue('#obs-name'), 'AI 智能体进入企业客服流程');
    assert.equal(await page.inputValue('#obs-source'), '公开产品发布会与公司公告');
    assert.equal(await page.locator('[data-observer-submit]').innerText(), '更新记录');
    await page.fill('#obs-name', 'AI 智能体进入企业客服与运维流程');
    await page.fill('#obs-judgment', '更新判断：进入早期商业化验证阶段。');
    await page.click('[data-observer-submit]');
    assert.equal(await page.locator('[data-observer-list] li').count(), 2);
    assert.match(await page.locator('[data-observer-list]').innerText(), /AI 智能体进入企业客服与运维流程/);
    assert.match(await page.locator('[data-observer-list]').innerText(), /更新判断/);
    assert.equal(await page.locator('[data-observer-submit]').innerText(), '保存记录');
  });
  await step('导出 JSON 内容正确', async () => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('[data-observer-export]')
    ]);
    const { filename, text } = await readDownload(download);
    assert.match(filename, /^future-horizons-observer-\d{8}\.json$/);
    const data = JSON.parse(text);
    assert.equal(data.tool, 'observer');
    assert.equal(data.count, 2);
    assert.equal(data.records.length, 2);
    assert.ok(data.records.some((r) => r.name === 'AI 智能体进入企业客服与运维流程'));
  });
  await step('刷新后记录仍然存在', async () => {
    await page.reload({ waitUntil: 'load' });
    await page.click('[data-tool-tab="observer"]');
    assert.equal(await page.locator('[data-observer-list] li').count(), 2);
  });
  await step('删除单条记录并清空全部', async () => {
    await page.click('[data-observer-list] li:has-text("固态电池中试线投产") [data-observer-delete]');
    assert.equal(await page.locator('[data-observer-list] li').count(), 1);
    await page.click('[data-observer-clear-all]');
    assert.equal(await page.locator('[data-observer-list] li').count(), 0);
    assert.match(await page.locator('[data-observer-count]').innerText(), /还没有记录/);
    assert.equal(await page.evaluate(() => localStorage.getItem('fh-tools-v1:observer.records')), null);
  });

  console.log('\n[工具 2 · 趋势机会评估器]');
  await step('空状态占位提示存在', async () => {
    await page.click('[data-tool-tab="opportunity"]');
    assert.match(await page.locator('[data-opportunity-output]').innerText(), /不计算总分|不会给出/);
  });
  await step('生成八维度分析且不给总分', async () => {
    await page.fill('#opp-name', '面向中小工厂的设备预测性维护');
    await page.selectOption('#opp-maturity', '4');
    await page.selectOption('#opp-demand', '4');
    await page.selectOption('#opp-cost', '4');
    await page.selectOption('#opp-comm', '2');
    await page.selectOption('#opp-infra', '3');
    await page.selectOption('#opp-comp', '4');
    await page.selectOption('#opp-reg', '4');
    await page.selectOption('#opp-self', '5');
    await page.click('[data-opportunity-form] button[type="submit"]');
    const out = page.locator('[data-opportunity-output]');
    assert.match(await out.innerText(), /面向中小工厂的设备预测性维护/);
    assert.equal(await page.locator('[data-opportunity-output] .op-dim li').count(), 8);
    assert.equal(await page.locator('[data-opportunity-output] .op-block').count(), 3);
    const text = await out.innerText();
    assert.match(text, /早期商业化/);
    assert.match(text, /不计算总分/);
    assert.match(text, /关键不确定因素/);
    assert.match(text, /需要进一步验证的问题/);
    assert.match(text, /建议观察的信号/);
    assert.match(text, /技术进度快于商业化/);
    assert.match(text, /竞争格局/);
    assert.ok(!/总分为\s*\d+/.test(text), '不应出现数字总分');
    assert.match(await page.locator('[data-opportunity-status]').innerText(), /已生成/);
    const blocksText = await page.locator('[data-opportunity-output] .op-block').allInnerTexts();
    assert.ok(blocksText.every((b) => b.split('\n').length >= 4), '每个结论区块应有多条内容');
  });
  await step('重置恢复占位状态', async () => {
    await page.click('[data-opportunity-reset]');
    assert.equal(await page.locator('[data-opportunity-output] .op-dim').count(), 0);
    assert.match(await page.locator('[data-opportunity-output]').innerText(), /填写左侧维度/);
    assert.equal(await page.inputValue('#opp-demand'), '1');
  });

  console.log('\n[工具 3 · 未来情景规划器]');
  await step('切换情景时保留已填内容并更新标签', async () => {
    await page.click('[data-tool-tab="scenarios"]');
    await page.fill('#sc-topic', '未来五年 AI 对我所在行业的影响');
    await page.fill('#sc-tech', '基准：工具能力稳步提升。');
    await page.fill('#sc-demand', '基准：付费意愿逐步提高。');
    await page.fill('#sc-self', '基准：每季度学习一个新工具。');
    await page.click('[data-scenario-select="optimistic"]');
    assert.equal(await page.inputValue('#sc-tech'), '');
    assert.match(await page.locator('[data-sc-label="tech"]').innerText(), /乐观情景/);
    assert.match(await page.locator('[data-scenario-hint]').innerText(), /技术突破/);
    assert.equal(await page.locator('[data-scenario-select="optimistic"]').getAttribute('aria-pressed'), 'true');
    await page.fill('#sc-tech', '乐观：成本快速下降。');
    await page.fill('#sc-demand', '乐观：需求快速释放。');
    await page.fill('#sc-industry', '乐观：新岗位增加。');
    await page.fill('#sc-self', '乐观：提前储备复合技能。');
    await page.click('[data-scenario-select="base"]');
    assert.equal(await page.inputValue('#sc-tech'), '基准：工具能力稳步提升。');
    assert.equal(await page.inputValue('#sc-demand'), '基准：付费意愿逐步提高。');
    await page.click('[data-scenario-select="shock"]');
    await page.fill('#sc-tech', '高冲击：技术路线突变。');
    await page.click('[data-scenario-select="base"]');
  });
  await step('生成四情景比较表', async () => {
    await page.click('[data-scenarios-generate]');
    assert.equal(await page.locator('[data-scenarios-output]').isVisible(), true);
    assert.equal(await page.locator('[data-scenarios-output] table.compare-table').count(), 1);
    assert.equal(await page.locator('[data-scenarios-output] thead th').count(), 5);
    assert.equal(await page.locator('[data-scenarios-output] tbody tr').count(), 4);
    const table = await page.locator('[data-scenarios-output]').innerText();
    assert.match(table, /基准：工具能力稳步提升/);
    assert.match(table, /乐观：成本快速下降/);
    assert.match(table, /高冲击：技术路线突变/);
    assert.match(table, /（未填写）/);
    assert.match(table, /基准情景/);
  });
  await step('保存并刷新后恢复情景与比较表', async () => {
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('fh-tools-v1:scenarios.v1')));
    assert.equal(saved.topic, '未来五年 AI 对我所在行业的影响');
    assert.equal(saved.data.optimistic.tech, '乐观：成本快速下降。');
    assert.equal(saved.data.shock.tech, '高冲击：技术路线突变。');
    await page.reload({ waitUntil: 'load' });
    await page.click('[data-tool-tab="scenarios"]');
    assert.equal(await page.locator('#tool-scenarios').isVisible(), true);
    assert.equal(await page.inputValue('#sc-topic'), '未来五年 AI 对我所在行业的影响');
    assert.equal(await page.inputValue('#sc-tech'), '基准：工具能力稳步提升。');
    assert.equal(await page.locator('[data-scenarios-output]').isVisible(), true);
    await page.click('[data-scenario-select="optimistic"]');
    assert.equal(await page.inputValue('#sc-tech'), '乐观：成本快速下降。');
  });
  await step('空内容生成给出提示，重置后清空', async () => {
    await page.click('[data-scenarios-reset]');
    assert.equal(await page.locator('[data-scenarios-output]').isVisible(), false);
    assert.equal(await page.locator('[data-scenarios-placeholder]').isVisible(), true);
    assert.equal(await page.inputValue('#sc-tech'), '');
    assert.equal(await page.evaluate(() => localStorage.getItem('fh-tools-v1:scenarios.v1')), null);
    await page.click('[data-scenarios-generate]');
    assert.match(await page.locator('[data-scenarios-status]').innerText(), /至少/);
  });

  console.log('\n[工具 4 · 技术成熟度观察器]');
  await step('未回答时给出错误提示', async () => {
    await page.click('[data-tool-tab="maturity"]');
    await page.click('[data-maturity-form] button[type="submit"]');
    assert.match(await page.locator('[data-maturity-output]').innerText(), /请至少回答一个问题/);
  });
  let maturityCase = async (answers) => {
    for (const [q, v] of Object.entries(answers)) {
      await page.locator(`input[name="mat-${q}"][value="${v}"]`).check({ force: true });
    }
    await page.click('[data-maturity-form] button[type="submit"]');
    return page.locator('[data-maturity-output]').innerText();
  };
  await step('研究/概念阶段判定与依据', async () => {
    const t = await maturityCase({ q1: '是', q2: '否', q3: '否', q4: '否', q5: '否', q6: '否' });
    assert.match(t, /研究 \/ 概念阶段/);
    assert.match(t, /不是官方 TRL 认证/);
    assert.match(t, /仍缺少的证据/);
  });
  await step('实验验证阶段判定', async () => {
    await page.click('[data-maturity-reset]');
    const t = await maturityCase({ q1: '否', q2: '是', q3: '否', q4: '否', q5: '否', q6: '否' });
    assert.match(t, /实验验证阶段/);
    assert.match(t, /Q2 已有可重复的实验结果/);
    assert.match(t, /尚未看到“在真实或接近真实环境中运行的工程原型”/);
  });
  await step('工程原型阶段与商业化阶段判定', async () => {
    await page.click('[data-maturity-reset]');
    let t = await maturityCase({ q1: '否', q2: '是', q3: '是', q4: '否', q5: '否', q6: '是' });
    assert.match(t, /工程原型阶段/);
    await page.click('[data-maturity-reset]');
    t = await maturityCase({ q1: '否', q2: '是', q3: '是', q4: '否', q5: '是', q6: '部分是' });
    assert.match(t, /早期商业化阶段/);
  });
  await step('规模部署阶段判定', async () => {
    await page.click('[data-maturity-reset]');
    const t = await maturityCase({ q1: '否', q2: '是', q3: '是', q4: '是', q5: '是', q6: '是' });
    assert.match(t, /规模部署阶段/);
    assert.equal(await page.locator('[data-maturity-output] .stage-result').count(), 1);
  });
  await step('重置清空回答与结果', async () => {
    await page.click('[data-maturity-reset]');
    assert.match(await page.locator('[data-maturity-output]').innerText(), /回答六个问题后/);
    assert.equal(await page.locator('input[data-mat-q]:checked').count(), 0);
  });

  console.log('\n[工具 5 · 产业链机会分析器]');
  await step('输入领域生成参考结构（含具体产品提示）', async () => {
    await page.click('[data-tool-tab="valuechain"]');
    await page.fill('#chain-tech', '人形机器人');
    await page.fill('#chain-product', '灵巧手');
    await page.click('[data-chain-form] button[type="submit"]');
    assert.match(await page.locator('[data-chain-status]').innerText(), /人形机器人/);
    const upstream = await page.inputValue('[data-chain-field="upstream"]');
    assert.match(upstream, /高扭矩密度电机与关节模组/);
    assert.match(upstream, /灵巧手/);
    const needs = await page.inputValue('[data-chain-field="needs"]');
    assert.match(needs, /低成本高可靠关节模组/);
    assert.equal(await page.locator('[data-chain-field]').count(), 6);
    assert.ok((await page.inputValue('[data-chain-field="downstream"]')).split('\n').length >= 6);
  });
  await step('可编辑、保存并在刷新后载入', async () => {
    await page.fill('[data-chain-field="midstream"]', '自定义环节 A\n自定义环节 B');
    await page.fill('#chain-tech', '人形机器人（整机）');
    await page.click('[data-chain-save]');
    assert.match(await page.locator('[data-chain-status]').innerText(), /已保存/);
    await page.reload({ waitUntil: 'load' });
    await page.click('[data-tool-tab="valuechain"]');
    assert.equal(await page.inputValue('#chain-tech'), '人形机器人（整机）');
    assert.equal(await page.inputValue('#chain-product'), '灵巧手');
    assert.equal(await page.inputValue('[data-chain-field="midstream"]'), '自定义环节 A\n自定义环节 B');
    assert.match(await page.locator('[data-chain-status]').innerText(), /已载入/);
  });
  await step('导出产业链 JSON', async () => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('[data-chain-export]')
    ]);
    const { filename, text } = await readDownload(download);
    assert.match(filename, /^future-horizons-valuechain-\d{8}\.json$/);
    const data = JSON.parse(text);
    assert.equal(data.tool, 'valuechain');
    assert.equal(data.tech, '人形机器人（整机）');
    assert.match(data.fields.midstream, /自定义环节 A/);
    assert.equal(Object.keys(data.fields).length, 6);
  });
  await step('未知领域回退通用模板', async () => {
    await page.fill('#chain-tech', '量子茶几');
    await page.fill('#chain-product', '');
    await page.click('[data-chain-form] button[type="submit"]');
    assert.match(await page.locator('[data-chain-status]').innerText(), /通用产业链框架/);
    assert.match(await page.inputValue('[data-chain-field="upstream"]'), /关键原材料与零部件/);
  });
  await step('重置清空并移除本地保存', async () => {
    await page.click('[data-chain-reset]');
    assert.equal(await page.inputValue('#chain-tech'), '');
    assert.equal(await page.inputValue('[data-chain-field="upstream"]'), '');
    assert.equal(await page.evaluate(() => localStorage.getItem('fh-tools-v1:valuechain.v1')), null);
    assert.match(await page.locator('[data-chain-status]').innerText(), /已重置/);
  });
  await step('必填校验：空领域不能生成', async () => {
    await page.click('[data-chain-form] button[type="submit"]');
    assert.match(await page.locator('[data-chain-status]').innerText(), /请填写行业或技术领域/);
    assert.equal(await page.locator('#chain-tech').getAttribute('aria-invalid'), 'true');
  });

  console.log('\n[工具 6 · 未来技能规划器]');
  await step('未填职业时提示', async () => {
    await page.click('[data-tool-tab="skills"]');
    await page.click('[data-skills-form] button[type="submit"]');
    assert.match(await page.locator('[data-skills-output]').innerText(), /请先填写当前职业/);
  });
  await step('生成规划：技能差距、推荐方向、90 天计划、实践项目', async () => {
    await page.fill('#sk-job', '制造业工艺工程师');
    await page.fill('#sk-current', 'Excel、数据分析、工艺流程、跨部门沟通');
    await page.selectOption('#sk-industry', 'robotics');
    await page.selectOption('#sk-direction', 'combo');
    await page.selectOption('#sk-hours', '8');
    await page.click('[data-skills-form] button[type="submit"]');
    const text = await page.locator('[data-skills-output]').innerText();
    assert.match(text, /90 天学习规划：制造业工艺工程师/);
    assert.match(text, /不能准确预测未来岗位需求/);
    assert.match(text, /技能差距/);
    assert.match(text, /推荐学习方向/);
    assert.match(text, /90 天学习计划/);
    assert.match(text, /实践项目建议/);
    assert.match(text, /第 1–30 天/);
    assert.match(text, /第 61–90 天/);
    assert.match(text, /工业数据分析（相关：数据分析）/);
    assert.match(text, /PLC 与工业自动化/);
    assert.match(text, /每周 5–10 小时/);
    assert.equal(await page.locator('[data-skills-output] .plan-phase').count(), 4);
    assert.ok((await page.locator('[data-skills-output] .result-section').count()) >= 6);
  });
  await step('未填当前技能也能生成，并提示先做盘点', async () => {
    await page.fill('#sk-current', '');
    await page.selectOption('#sk-hours', '2');
    await page.click('[data-skills-form] button[type="submit"]');
    const text = await page.locator('[data-skills-output]').innerText();
    assert.match(text, /还没有填写当前技能/);
    assert.match(text, /一次只聚焦 1 个方向/);
  });
  await step('重置恢复占位', async () => {
    await page.click('[data-skills-reset]');
    assert.equal(await page.inputValue('#sk-job'), '');
    assert.match(await page.locator('[data-skills-output]').innerText(), /填写左侧信息后点击/);
  });

  console.log('\n[工具 7 · 趋势可信度检查器]');
  await step('未回答时提示', async () => {
    await page.click('[data-tool-tab="credibility"]');
    await page.click('[data-credibility-form] button[type="submit"]');
    assert.match(await page.locator('[data-credibility-output]').innerText(), /请至少回答一个问题/);
  });
  await step('逐项检查并输出薄弱项与待验证问题', async () => {
    await page.fill('#cred-claim', '某技术将在三年内全面取代现有方案');
    const answers = { q1: '是', q2: '是', q3: '否', q4: '否', q5: '是', q6: '否', q7: '是' };
    for (const [q, v] of Object.entries(answers)) {
      await page.locator(`input[name="cred-${q}"][value="${v}"]`).check({ force: true });
    }
    await page.click('[data-credibility-form] button[type="submit"]');
    const out = page.locator('[data-credibility-output]');
    assert.equal(await page.locator('[data-credibility-output] .cred-check li').count(), 7);
    const text = await out.innerText();
    assert.match(text, /某技术将在三年内全面取代现有方案/);
    assert.match(text, /5 项通过、0 项部分满足、2 项不足、0 项未知/);
    assert.match(text, /证据基础较薄弱/);
    assert.match(text, /仅有单一来源/);
    assert.match(text, /缺少反面证据/);
    assert.match(text, /待验证问题/);
    assert.match(text, /至少寻找两个相互独立的来源/);
    assert.match(text, /主动搜索反面证据/);
    // 反向题 q4 回答“否”应显示为通过
    const q4 = await page.locator('[data-credibility-output] .cred-check li').nth(3).innerText();
    assert.match(q4, /通过/);
  });
  await step('反向题 q4 回答“是”显示为不足', async () => {
    await page.click('[data-credibility-reset]');
    assert.match(await page.locator('[data-credibility-output]').innerText(), /回答七个问题后/);
    const answers = { q1: '是', q2: '是', q3: '是', q4: '是', q5: '是', q6: '是', q7: '是' };
    for (const [q, v] of Object.entries(answers)) {
      await page.locator(`input[name="cred-${q}"][value="${v}"]`).check({ force: true });
    }
    await page.click('[data-credibility-form] button[type="submit"]');
    const q4 = await page.locator('[data-credibility-output] .cred-check li').nth(3).innerText();
    assert.match(q4, /不足/);
    assert.match(await page.locator('[data-credibility-output]').innerText(), /存在明显商业宣传或利益动机/);
  });

  console.log('\n[工具 8 · 个人未来行动路线图]');
  await step('空内容提交提示', async () => {
    await page.click('[data-tool-tab="roadmap"]');
    await page.click('[data-roadmap-form] button[type="submit"]');
    assert.match(await page.locator('[data-roadmap-status]').innerText(), /请至少填写一项内容/);
  });
  await step('生成路线图与可勾选清单', async () => {
    await page.fill('#rm-year1', '完成一个数据分析项目并争取内部转岗机会');
    await page.fill('#rm-year3', '成为具备行业知识与数据能力的复合型人才');
    await page.fill('#rm-skills', 'SQL\n数据可视化\nAI 工具使用');
    await page.fill('#rm-industries', '智能制造\n能源科技');
    await page.fill('#rm-network', '数据分析同行\n行业前辈');
    await page.fill('#rm-projects', '工厂能耗分析看板');
    await page.fill('#rm-monthly', '第 1 月：完成技能盘点，选一门基础课\n第 2 月：完成一个小练习并请同事反馈\n第 3 月：启动一个真实项目');
    await page.click('[data-roadmap-form] button[type="submit"]');
    const out = page.locator('[data-roadmap-output]');
    assert.match(await out.innerText(), /个人未来行动路线图/);
    assert.equal(await page.locator('[data-roadmap-output] .roadmap-box').count(), 6);
    assert.equal(await page.locator('[data-roadmap-output] .plan-check li').count(), 3);
    assert.match(await page.locator('[data-roadmap-progress-text]').innerText(), /0 \/ 3 已完成（0%）/);
    assert.equal(await page.locator('[data-roadmap-output] .progress-track').getAttribute('aria-valuenow'), '0');
    assert.match(await page.locator('[data-roadmap-status]').innerText(), /已生成/);
  });
  await step('勾选进度后更新并保存', async () => {
    await page.check('[data-roadmap-check="0"]');
    assert.match(await page.locator('[data-roadmap-progress-text]').innerText(), /1 \/ 3 已完成（33%）/);
    assert.equal(await page.locator('[data-roadmap-output] .progress-track').getAttribute('aria-valuenow'), '33');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('fh-tools-v1:roadmap.v1')));
    assert.equal(stored.monthly[0].done, true);
    assert.equal(stored.monthly[1].done, false);
  });
  await step('刷新后进度保留', async () => {
    await page.reload({ waitUntil: 'load' });
    await page.click('[data-tool-tab="roadmap"]');
    assert.equal(await page.locator('[data-roadmap-output] .plan-check li').count(), 3);
    assert.equal(await page.locator('[data-roadmap-check="0"]').isChecked(), true);
    assert.match(await page.locator('[data-roadmap-progress-text]').innerText(), /1 \/ 3 已完成/);
  });
  await step('重新生成保留已完成勾选', async () => {
    await page.fill('#rm-monthly', '第 1 月：完成技能盘点，选一门基础课\n第 2 月：完成一个小练习并请同事反馈\n第 3 月：启动一个真实项目\n第 4 月：整理作品集');
    await page.click('[data-roadmap-form] button[type="submit"]');
    assert.equal(await page.locator('[data-roadmap-output] .plan-check li').count(), 4);
    assert.equal(await page.locator('[data-roadmap-check="0"]').isChecked(), true);
    assert.equal(await page.locator('[data-roadmap-check="3"]').isChecked(), false);
    assert.match(await page.locator('[data-roadmap-progress-text]').innerText(), /1 \/ 4 已完成（25%）/);
  });
  await step('导出路线图 JSON', async () => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('[data-roadmap-export]')
    ]);
    const { filename, text } = await readDownload(download);
    assert.match(filename, /^future-horizons-roadmap-\d{8}\.json$/);
    const data = JSON.parse(text);
    assert.equal(data.tool, 'roadmap');
    assert.equal(data.year1, '完成一个数据分析项目并争取内部转岗机会');
    assert.equal(data.skills.length, 3);
    assert.equal(data.monthly.length, 4);
    assert.equal(data.monthly[0].done, true);
  });
  await step('重置清空内容与本地保存', async () => {
    await page.click('[data-roadmap-reset]');
    assert.equal(await page.inputValue('#rm-year1'), '');
    assert.match(await page.locator('[data-roadmap-output]').innerText(), /填写左侧内容/);
    assert.equal(await page.evaluate(() => localStorage.getItem('fh-tools-v1:roadmap.v1')), null);
    assert.match(await page.locator('[data-roadmap-status]').innerText(), /已重置/);
  });

  console.log('\n[深链接与重试]');
  await step('通过 #tool-skills 深链接直接打开对应工具', async () => {
    const p2 = await context.newPage();
    const errs = [];
    p2.on('pageerror', (e) => errs.push(String(e)));
    await p2.goto(base + '/toolkit/index.html#tool-skills', { waitUntil: 'load' });
    assert.equal(await p2.locator('#tool-skills').isVisible(), true);
    assert.equal(await p2.locator('#tool-observer').isVisible(), false);
    assert.equal(await p2.locator('[data-tool-tab="skills"]').getAttribute('aria-selected'), 'true');
    assert.deepEqual(errs, []);
    await p2.close();
  });
  await step('观察记录器无记录时导出给出提示', async () => {
    await page.click('[data-tool-tab="observer"]');
    await page.click('[data-observer-export]');
    assert.match(await page.locator('[data-observer-status]').innerText(), /还没有可导出的记录/);
  });
  await step('全程无未捕获 JS 错误', async () => {
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(consoleErrors, []);
  });

  await browser.close();
  server.close();

  const failed = results.filter((r) => !r.ok);
  console.log('\n共 ' + results.length + ' 项：' + (results.length - failed.length) + ' 通过，' + failed.length + ' 失败。');
  if (failed.length) {
    console.log('失败项：');
    failed.forEach((f) => console.log(' - ' + f.name + '：' + (f.err && f.err.message || f.err)));
    process.exit(1);
  }
})().catch((err) => {
  console.error('测试运行异常：', err);
  process.exit(2);
});
