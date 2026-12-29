// 原创 SVG 信息图生成器：node scripts/gen_svgs.mjs
// 输出到 assets/svg/，全部为手写 SVG，不依赖外部字体或图片。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, '..', 'assets', 'svg');
fs.mkdirSync(OUT, { recursive: true });

const C = {
  navy: '#142638', navy2: '#1C3349', text: '#25313C', muted: '#5B6B78',
  blue: '#3F83A8', blueDark: '#2F6A8A', blueTint: '#EAF2F6', blueLine: '#B9D0DE',
  teal: '#3F7F77', tealDark: '#2F6B63', tealTint: '#E6F1EE', tealLine: '#A9CFC6',
  orange: '#D98B56', orangeDark: '#B46A37', orangeTint: '#FBF0E6', orangeLine: '#E8CDB6',
  paper: '#F7F8F6', white: '#FFFFFF', line: '#D6DEE3', mist: '#EEF2F4',
};
const FONT = "'PingFang SC','Microsoft YaHei','Noto Sans SC','Hiragino Sans GB','Source Han Sans SC',sans-serif";
const SERIF = "Georgia,'Times New Roman','Songti SC',serif";

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function T(x, y, s, o = {}) {
  const { size = 13, fill = C.text, weight = 400, anchor = 'start', cls = '', ls = 0, opacity = 1 } = o;
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}"${ls ? ` letter-spacing="${ls}"` : ''}${cls ? ` class="${cls}"` : ''}${opacity !== 1 ? ` opacity="${opacity}"` : ''}>${esc(s)}</text>`;
}
function lines(x, y, arr, o = {}) {
  const { lh = 20 } = o;
  return arr.map((s, i) => T(x, y + i * lh, s, o)).join('');
}
function rect(x, y, w, h, o = {}) {
  const { fill = C.white, stroke = 'none', sw = 1, rx = 0, opacity = 1, dash = '' } = o;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"${stroke !== 'none' ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}${opacity !== 1 ? ` opacity="${opacity}"` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
}
function line(x1, y1, x2, y2, o = {}) {
  const { stroke = C.line, sw = 1, dash = '', markerEnd = '', markerStart = '', opacity = 1 } = o;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''}${markerEnd ? ` marker-end="url(#${markerEnd})"` : ''}${markerStart ? ` marker-start="url(#${markerStart})"` : ''}${opacity !== 1 ? ` opacity="${opacity}"` : ''}/>`;
}
function circle(cx, cy, r, o = {}) {
  const { fill = 'none', stroke = 'none', sw = 1, dash = '', opacity = 1 } = o;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${stroke !== 'none' ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''}${opacity !== 1 ? ` opacity="${opacity}"` : ''}/>`;
}
function wrapSvg(w, h, title, desc, body, bg = C.paper) {
  const markers = [
    ['arrBlue', C.blue], ['arrTeal', C.teal], ['arrOrange', C.orange], ['arrNavy', C.navy], ['arrMuted', C.muted],
  ].map(([id, c]) => `<marker id="${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="${c}"/></marker>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="svg-title svg-desc">
<title id="svg-title">${esc(title)}</title>
<desc id="svg-desc">${esc(desc)}</desc>
<defs>
<style>text{font-family:${FONT};} .serif{font-family:${SERIF};}</style>
${markers}
</defs>
<rect width="${w}" height="${h}" fill="${bg}"/>
${body}
</svg>
`;
}
function header({ kicker, title, subtitle, tag = '概念示意图 · 非定量预测', titleSize = 27 }) {
  return [
    T(36, 36, kicker, { size: 11, fill: C.orangeDark, weight: 700, ls: 1.6 }),
    tag ? T(864, 36, tag, { size: 11, fill: C.muted, anchor: 'end' }) : '',
    T(36, 68, title, { size: titleSize, fill: C.navy, weight: 800 }),
    T(36, 94, subtitle, { size: 13.2, fill: C.muted }),
    line(36, 106, 864, 106, { stroke: C.line, sw: 1 }),
  ].join('');
}
function chip(x, y, w, h, text, o = {}) {
  const { fill = C.paper, stroke = C.line, color = C.text, size = 12.4, weight = 600, rx = 7 } = o;
  return rect(x, y, w, h, { fill, stroke, rx }) + T(x + w / 2, y + h / 2 + size * 0.36, text, { size, fill: color, weight, anchor: 'middle' });
}
function pill(x, y, w, h, text, o = {}) {
  return chip(x, y, w, h, text, { rx: h / 2, ...o });
}
function dot(cx, cy, color, r = 5) {
  return circle(cx, cy, r + 2, { fill: C.white }) + circle(cx, cy, r, { fill: color });
}

/* ======================================================================
   1. favicon.svg
   ====================================================================== */
function favicon() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="未来视界 Future Horizons">
<title>未来视界 Future Horizons</title>
<rect width="64" height="64" rx="13" fill="${C.navy}"/>
<path d="M19 38a13 13 0 0 1 26 0Z" fill="${C.orange}"/>
<path d="M11 38h42" stroke="${C.paper}" stroke-width="3.4" stroke-linecap="round"/>
<path d="M17 47h30" stroke="${C.blue}" stroke-width="3" stroke-linecap="round" opacity="0.9"/>
<path d="M25 55h14" stroke="${C.teal}" stroke-width="3" stroke-linecap="round"/>
</svg>
`;
}

/* ======================================================================
   2. global-tech-change-map.svg  (900×620)
   ====================================================================== */
function globalTechChangeMap() {
  const tags = [
    ['技术改变社会', '新工具 · 新成本 · 新可能'],
    ['社会塑造技术', '需求 · 制度 · 价值观'],
  ];
  const tech = [
    ['人工智能', '模型 · 算力 · 数据'],
    ['机器人与自动化', '具身 · 控制 · 传感'],
    ['生物科技与健康', '基因 · 药物 · 器械'],
    ['能源与气候', '发电 · 储能 · 材料'],
    ['空间科技与交通', '航天 · 卫星 · 出行'],
    ['先进制造与芯片', '工艺 · 装备 · 封装'],
  ];
  const social = ['人口结构与老龄化', '经济增长与贸易', '治理、规则与信任', '教育与技能供给', '城市、能源与气候压力'];
  const cards = [
    ['成本曲线', C.blue, ['技术降本决定扩散速度', '规模效应与学习曲线', '能源、供应链与材料约束']],
    ['技能与组织', C.teal, ['任务重组而非整体替代', '学习速度决定转型成本', '管理流程需要同步改造']],
    ['制度与信任', C.orangeDark, ['规则与标准决定能否规模应用', '隐私、安全与责任分配', '信任影响技术被接受的程度']],
  ];
  let s = header({
    kicker: 'GLOBAL TECH CHANGE MAP', title: '全球技术变革关系图',
    subtitle: '六项通用技术与社会经济变量相互塑造，变化经由成本、技能与制度逐层传导',
  });

  // 左右面板
  s += rect(36, 124, 292, 318, { fill: C.white, stroke: C.line, rx: 10 });
  s += T(54, 152, '技术系统', { size: 16, fill: C.navy, weight: 800 });
  s += T(54, 170, '六项相互赋能的通用技术', { size: 11.2, fill: C.muted });
  tech.forEach((it, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = col === 0 ? 52 : 186, y = 186 + row * 68;
    s += rect(x, y, 126, 58, { fill: '#F1F6F9', stroke: '#CBDDE8', rx: 8 });
    s += T(x + 63, y + 25, it[0], { size: 13, fill: C.navy, weight: 700, anchor: 'middle' });
    s += T(x + 63, y + 43, it[1], { size: 10.4, fill: C.muted, anchor: 'middle' });
  });
  s += lines(54, 404, ['技术之间相互赋能：AI 加速材料与药物发现，', '机器人与能源系统互为需求。'], { size: 11, fill: C.muted, lh: 17 });

  s += rect(572, 124, 292, 318, { fill: C.white, stroke: C.line, rx: 10 });
  s += T(590, 152, '社会与制度变量', { size: 16, fill: C.navy, weight: 800 });
  s += T(590, 170, '需求、约束与反馈', { size: 11.2, fill: C.muted });
  social.forEach((it, i) => {
    const y = 186 + i * 48;
    s += rect(588, y, 260, 40, { fill: '#F3F8F6', stroke: C.tealLine, rx: 8 });
    s += circle(606, y + 20, 3.5, { fill: C.teal });
    s += T(618, y + 25, it, { size: 12.8, fill: C.navy, weight: 600 });
  });

  // 中间双向箭头
  s += T(450, 238, tags[0][0], { size: 13.5, fill: C.navy, weight: 800, anchor: 'middle' });
  s += T(450, 255, tags[0][1], { size: 11, fill: C.muted, anchor: 'middle' });
  s += line(340, 268, 560, 268, { stroke: C.blue, sw: 3, markerEnd: 'arrBlue' });
  s += line(560, 334, 340, 334, { stroke: C.teal, sw: 3, markerEnd: 'arrTeal' });
  s += pill(408, 288, 84, 26, '双向反馈', { fill: C.navy, stroke: C.navy, color: C.white, size: 11.5 });
  s += T(450, 362, tags[1][0], { size: 13.5, fill: C.tealDark, weight: 800, anchor: 'middle' });
  s += T(450, 379, tags[1][1], { size: 11, fill: C.muted, anchor: 'middle' });

  // 底部三张卡
  cards.forEach(([title, accent, items], i) => {
    const x = 36 + i * 280;
    s += rect(x, 460, 268, 118, { fill: C.white, stroke: C.line, rx: 10 });
    s += rect(x, 460, 268, 5, { fill: accent, rx: 2 });
    s += T(x + 20, 490, title, { size: 15, fill: C.navy, weight: 800 });
    items.forEach((it, j) => {
      s += circle(x + 24, 514 + j * 20, 2.2, { fill: accent });
      s += T(x + 34, 518 + j * 20, it, { size: 12, fill: C.text });
    });
  });
  s += T(36, 602, '资料性质：概念示意图，用于梳理技术与社会变量之间的关系，不代表任何定量预测。', { size: 11.5, fill: C.muted });

  return wrapSvg(900, 620, '全球技术变革关系图',
    '六项通用技术与人口、经济、制度、教育、城市等社会变量双向作用，并通过成本、技能与制度三条路径传导。', s);
}

/* ======================================================================
   3. future-energy-system.svg  (900×560)
   ====================================================================== */
function futureEnergySystem() {
  const cols = [
    ['01', '发电侧', '波动性 · 资源禀赋', C.blue, ['光伏', '风电', '水电与核电', '气电与调峰', '分布式能源']],
    ['02', '电网', '输送 · 调度 · 平衡', '#2C4A66', ['特高压与跨区输电', '配电网升级', '智能调度与预测', '微电网与主动配网', '电网数字化']],
    ['03', '储能', '时间与空间上的缓冲', C.teal, ['抽水蓄能', '电化学储能', '长时储能', '液流与压缩空气', '储热与氢储能']],
    ['04', '需求侧', '用电 · 响应 · 灵活性', C.orangeDark, ['工业负荷', '建筑与空调', '电动汽车与充电', '数据中心', '虚拟电厂与需求响应']],
  ];
  let s = header({
    kicker: 'ENERGY SYSTEM', title: '未来能源系统：从发电到用电的协同',
    subtitle: '高比例新能源接入后，发电、电网、储能、需求侧与市场机制必须共同配合',
  });
  cols.forEach(([num, title, sub, accent, items], i) => {
    const x = 36 + i * 214, y = 122, w = 180, h = 282;
    const tint = i === 2 ? '#F1F8F6' : C.white;
    s += rect(x, y, w, h, { fill: tint, stroke: C.line, rx: 10 });
    s += rect(x, y, w, 6, { fill: accent, rx: 3 });
    s += T(x + 16, y + 30, num, { size: 12, fill: C.orangeDark, weight: 700, cls: 'serif' });
    s += T(x + 16, y + 54, title, { size: 17, fill: C.navy, weight: 800 });
    s += T(x + 16, y + 72, sub, { size: 10.8, fill: C.muted });
    items.forEach((it, j) => {
      s += chip(x + 12, y + 82 + j * 38, w - 24, 32, it, { size: 12.2, fill: C.white, stroke: C.line });
    });
  });
  // 列间双向箭头
  [218, 432, 646].forEach((x) => {
    s += line(x + 3, 286, x + 27, 286, { stroke: C.blue, sw: 2.4, markerEnd: 'arrBlue' });
    s += line(x + 27, 298, x + 3, 298, { stroke: C.teal, sw: 2.4, markerEnd: 'arrTeal' });
  });

  // 市场机制与政策
  s += rect(36, 424, 828, 76, { fill: C.navy, rx: 10 });
  s += T(56, 452, '市场机制与政策', { size: 15.5, fill: C.white, weight: 800 });
  s += T(56, 473, '价格信号与规则决定投资和调节', { size: 10.8, fill: '#B9CBD8' });
  const pills = [['电力现货与中长期交易', 166], ['容量与辅助服务', 122], ['绿电与碳市场', 112], ['并网标准与规划', 124]];
  let px = 246;
  pills.forEach(([txt, w]) => {
    s += rect(px, 444, w, 36, { fill: 'rgba(255,255,255,0.10)', stroke: 'rgba(255,255,255,0.28)', rx: 18 });
    s += T(px + w / 2, 467, txt, { size: 12, fill: C.white, weight: 500, anchor: 'middle' });
    px += w + 10;
  });
  s += T(36, 534, '示意图：各环节相互依赖；具体技术组合因地区资源禀赋、电网条件与政策环境而异。', { size: 11.5, fill: C.muted });
  return wrapSvg(900, 560, '未来能源系统信息图',
    '发电侧、电网、储能、需求侧四个环节通过双向箭头连接，底部为电力市场与政策机制。', s);
}

/* ======================================================================
   4. trend-to-opportunity-flow.svg  (900×420)
   ====================================================================== */
function trendToOpportunityFlow() {
  const steps = [
    ['01', '观察信号', C.blue, '看清事实', ['收集弱信号与具体事件', '记录来源与观察日期', '区分事实、推断与预测', '记录待观察信号与指标']],
    ['02', '评估成熟度', '#2C4A66', '判断阶段', ['研究 / 实验 / 原型', '商业化与规模部署', '核对证据而非热度', '识别仍缺少的证据']],
    ['03', '拆解产业链', C.teal, '找到位置', ['上游基础技术与材料', '核心设备与中游产品', '下游应用与配套服务', '新需求与瓶颈环节']],
    ['04', '设计情景', C.orange, '准备多种可能', ['基准 / 乐观 / 保守', '高冲击情景', '假设与触发条件', '各情景都值得做的事']],
    ['05', '形成行动', C.navy, '小步验证', ['列出待验证问题', '设计可观察的信号清单', '选择低成本试验', '设定复盘时间点']],
  ];
  let s = header({
    kicker: 'FROM TREND TO ACTION', title: '从趋势到机会：五步分析流程', titleSize: 26,
    subtitle: '先记录信号，再评估证据与结构，最后落到可验证的问题与行动', tag: '',
  });
  const xs = [28, 201, 374, 547, 720], w = 152, y = 122, h = 196;
  steps.forEach(([num, title, accent, tag, items], i) => {
    const x = xs[i];
    s += rect(x, y, w, h, { fill: C.white, stroke: C.line, rx: 10 });
    s += rect(x, y, w, 6, { fill: accent, rx: 3 });
    s += circle(x + 30, y + 36, 17, { fill: accent });
    s += T(x + 30, y + 40, num, { size: 11, fill: C.white, weight: 700, anchor: 'middle', cls: 'serif' });
    s += T(x + 55, y + 41, title, { size: 14.5, fill: C.navy, weight: 800 });
    s += line(x + 16, y + 62, x + w - 16, y + 62, { stroke: C.line, sw: 1 });
    items.forEach((it, j) => {
      s += circle(x + 20, y + 76 + j * 24, 1.8, { fill: accent });
      s += T(x + 27, y + 80 + j * 24, it, { size: 11.4, fill: C.text });
    });
    const tint = accent === C.orange ? C.orangeTint : accent === C.navy ? '#E8EDF1' : accent === C.teal ? C.tealTint : C.blueTint;
    const col = accent === C.orange ? C.orangeDark : accent === C.navy ? C.navy : accent === C.teal ? C.tealDark : C.blueDark;
    s += rect(x + 14, y + 164, w - 28, 24, { fill: tint, rx: 12 });
    s += T(x + w / 2, y + 180, tag, { size: 11, fill: col, weight: 700, anchor: 'middle' });
    if (i < steps.length - 1) {
      s += line(x + w + 3, y + 92, xs[i + 1] - 3, y + 92, { stroke: C.blue, sw: 2.2, markerEnd: 'arrBlue' });
    }
  });
  s += rect(28, 340, 844, 46, { fill: C.blueTint, stroke: C.blueLine, rx: 8, dash: '5 4' });
  s += T(450, 368, '↺ 反馈循环：新证据出现或假设被推翻时，回到上一步重新评估', { size: 12.5, fill: C.blueDark, weight: 700, anchor: 'middle' });
  s += T(28, 406, '提示：五个步骤不是一次性流程，而是一个持续迭代的观察系统。', { size: 11.5, fill: C.muted });
  return wrapSvg(900, 420, '从趋势到机会的五步分析流程',
    '五个步骤依次为观察信号、评估成熟度、拆解产业链、设计情景、形成行动，底部为反馈循环。', s);
}

/* ======================================================================
   5. horizon-framework.svg  (900×560)
   ====================================================================== */
function horizonFramework() {
  const cards = [
    {
      x: 36, y: 196, h: 262, accent: C.blue, tint: '#F2F8FB', pillTint: C.blueTint, pillText: C.blueDark,
      title: '1–3 年', sub: '落地与验证',
      items: ['产品与付费客户是否出现', '成本、可靠性与交付数据', '试点政策、标准与口径', '先行用户的复购与扩散'],
      wrong: '常见误判：把试点当规模需求',
    },
    {
      x: 324, y: 156, h: 302, accent: C.teal, tint: '#F1F8F6', pillTint: C.tealTint, pillText: C.tealDark,
      title: '3–5 年', sub: '扩散与重构',
      items: ['规模部署后的降本曲线', '产业链利润池与格局', '岗位、技能与组织变化', '配套基础设施与标准'],
      wrong: '常见误判：把趋势线性外推',
    },
    {
      x: 612, y: 116, h: 342, accent: C.orangeDark, tint: '#FBF4EC', pillTint: C.orangeTint, pillText: C.orangeDark,
      title: '5–10 年', sub: '转型与不确定性',
      items: ['技术路线收敛或被替代', '人口、制度与伦理约束', '新的增长部门与就业', '低概率高冲击的外部事件'],
      wrong: '常见误判：用今天想象未来',
    },
  ];
  let s = header({
    kicker: 'HORIZON FRAMEWORK', title: '1–3 年、3–5 年、5–10 年观察框架',
    subtitle: '越近的判断越依赖可验证证据，越远的判断越需要情景与假设',
  });
  cards.forEach((c) => {
    const { x, y, h } = c;
    s += rect(x, y, 252, h, { fill: c.tint, stroke: C.line, rx: 10 });
    s += rect(x, y, 252, 60, { fill: c.accent, rx: 10 });
    s += rect(x, y + 48, 252, 12, { fill: c.accent });
    s += T(x + 20, y + 30, c.title, { size: 22, fill: C.white, weight: 800 });
    s += T(x + 20, y + 50, c.sub, { size: 12.5, fill: C.white, weight: 600 });
    s += T(x + 20, y + 86, '观察重点', { size: 11, fill: c.pillText, weight: 700, ls: 1.2 });
    c.items.forEach((it, j) => {
      const iy = y + 114 + j * 28;
      s += circle(x + 25, iy - 4, 2.2, { fill: c.accent });
      s += T(x + 35, iy, it, { size: 12.3, fill: C.text });
    });
    s += rect(x + 16, y + h - 46, 220, 30, { fill: c.pillTint, rx: 15 });
    s += T(x + 126, y + h - 26, c.wrong, { size: 11.2, fill: c.pillText, weight: 700, anchor: 'middle' });
  });
  // 时间轴
  s += line(36, 488, 864, 488, { stroke: C.muted, sw: 1.6, markerEnd: 'arrNavy' });
  [162, 450, 738].forEach((x, i) => {
    s += circle(x, 488, 4.5, { fill: C.white, stroke: C.navy, sw: 2 });
    s += T(x, 506, ['近期 · 证据优先', '中期 · 结构变化', '远期 · 情景思维'][i], { size: 11, fill: C.muted, anchor: 'middle' });
  });
  s += T(36, 540, '观察框架：把不同时间尺度的问题分开讨论，避免用短期证据否定长期方向，或用长期叙事回避短期验证。', { size: 11.2, fill: C.muted });
  return wrapSvg(900, 560, '1 至 3 年、3 至 5 年、5 至 10 年观察框架',
    '三个逐级升高的卡片分别对应 1–3 年落地与验证、3–5 年扩散与重构、5–10 年转型与不确定性，底部为时间轴。', s);
}

/* ======================================================================
   6. ai-tech-structure.svg  (900×560)
   ====================================================================== */
function aiTechStructure() {
  const layers = [
    ['L5', '应用与智能体', '#C2763F', ['智能体', '行业应用', '内容生成', '决策辅助']],
    ['L4', '模型与平台', C.blue, ['基础大模型', '多模态模型', '微调与评测', '开发框架']],
    ['L3', '数据与工具', C.teal, ['训练数据', '知识库', '标注与评测', '检索与向量库']],
    ['L2', '算力基础设施', '#2C4A66', ['AI 芯片', '数据中心', '云服务', '能源与散热']],
    ['L1', '芯片与硬件', C.navy, ['半导体制造', '存储与互连', '服务器', '网络设备']],
  ];
  const constraints = [
    ['算力与能源', '推理成本、芯片供给与电力约束', '决定能力能否被大规模使用'],
    ['数据与版权', '数据质量、获取成本与合规风险', '决定模型在行业中的可用性'],
    ['可靠性与安全', '输出准确性、可评测性与权限', '决定关键流程能否交给 AI'],
    ['组织与技能', '流程改造、人才与收益验证', '决定企业能否真正用起来'],
  ];
  let s = header({
    kicker: 'AI TECH STACK', title: '人工智能技术栈与影响路径',
    subtitle: '从芯片与能源到模型、数据与行业应用，每一层的能力与约束共同决定 AI 能走多远',
  });
  layers.forEach(([code, name, color, items], i) => {
    const x = 36, y = 124 + i * 68, w = 540, h = 58;
    s += rect(x, y, w, h, { fill: C.white, stroke: C.line, rx: 8 });
    s += `<path d="M${x + 8} ${y} h124 v${h} h-124 a8 8 0 0 1 -8 -8 v${-(h - 16)} a8 8 0 0 1 8 -8 z" fill="${color}"/>`;
    s += T(x + 58, y + 23, code, { size: 11, fill: C.white, weight: 700, anchor: 'middle', opacity: 0.8, cls: 'serif' });
    s += T(x + 58, y + 42, name, { size: 13.8, fill: C.white, weight: 800, anchor: 'middle' });
    items.forEach((it, j) => {
      s += chip(x + 146 + j * 94, y + 14, 88, 30, it, { size: 11.6, fill: '#F4F7F9', stroke: C.line, weight: 500, rx: 6 });
    });
  });
  // 右侧约束面板
  s += rect(596, 124, 268, 332, { fill: C.white, stroke: C.line, rx: 10 });
  s += T(614, 152, '关键约束与观察点', { size: 15, fill: C.navy, weight: 800 });
  s += T(614, 170, '任何一层受限都会拖慢落地', { size: 11, fill: C.muted });
  constraints.forEach(([title, l1, l2], i) => {
    const y = 184 + i * 62;
    s += rect(614, y + 2, 3, 46, { fill: C.blue, rx: 1.5 });
    s += T(626, y + 15, title, { size: 12.6, fill: C.navy, weight: 800 });
    s += T(626, y + 31, l1, { size: 11, fill: C.text });
    s += T(626, y + 46, l2, { size: 11, fill: C.muted });
  });
  s += T(614, 444, '先问哪一层是瓶颈，再谈应用。', { size: 10.8, fill: C.orangeDark, weight: 700 });
  // 底部影响路径
  s += rect(36, 472, 828, 50, { fill: C.navy, rx: 8 });
  s += T(56, 502, '影响路径', { size: 11.5, fill: '#B9CBD8', weight: 600 });
  s += T(450, 503, '能力提升  →  成本下降  →  场景扩散  →  组织重构', { size: 13.5, fill: C.white, weight: 700, anchor: 'middle' });
  s += T(36, 544, '示意图：技术栈各层相互制约；实际产业格局随芯片、模型、数据与监管条件变化。', { size: 11.5, fill: C.muted });
  return wrapSvg(900, 560, '人工智能技术栈与影响路径',
    '自下而上五层：芯片与硬件、算力基础设施、数据与工具、模型与平台、应用与智能体；右侧列出算力与能源、数据与版权、可靠性与安全、组织与技能四类约束。', s);
}

/* ======================================================================
   7. robotics-industry-chain.svg  (900×560)
   ====================================================================== */
function roboticsIndustryChain() {
  const cols = [
    ['01', '上游 · 核心零部件', '技术壁垒与供给集中度较高', C.blue, ['减速器（谐波 / 行星）', '伺服电机与驱动器', '运动控制器与芯片', '传感器与机器视觉', '灵巧手与末端执行器']],
    ['02', '中游 · 整机与系统', '规模、可靠性与成本控制', C.teal, ['人形机器人', '工业机器人与机械臂', '协作机器人', '服务与物流机器人', '运动控制与导航系统']],
    ['03', '下游 · 应用场景', '付费意愿与场景适配决定落地', C.orangeDark, ['汽车与 3C 制造', '仓储物流与分拣', '商业与公共服务', '科研与教育', '家庭与医疗（探索）']],
  ];
  let s = header({
    kicker: 'ROBOTICS VALUE CHAIN', title: '机器人产业链：从核心部件到场景落地',
    subtitle: '价值分布在零部件、整机、系统集成与运维服务之间，越靠近场景越依赖数据与交付',
  });
  cols.forEach(([num, title, sub, accent, items], i) => {
    const x = 36 + i * 285, y = 120, w = 258, h = 284;
    s += rect(x, y, w, h, { fill: C.white, stroke: C.line, rx: 10 });
    s += rect(x, y, w, 6, { fill: accent, rx: 3 });
    s += T(x + 18, y + 30, num, { size: 12, fill: C.orangeDark, weight: 700, cls: 'serif' });
    s += T(x + 18, y + 54, title, { size: 16.2, fill: C.navy, weight: 800 });
    s += T(x + 18, y + 72, sub, { size: 10.8, fill: C.muted });
    items.forEach((it, j) => {
      s += chip(x + 14, y + 86 + j * 38, w - 28, 32, it, { size: 12, fill: C.paper, stroke: C.line, weight: 500 });
    });
  });
  [296, 581].forEach((x) => {
    s += line(x, 262, x + 22, 262, { stroke: C.blue, sw: 2.6, markerEnd: 'arrBlue' });
  });

  // 配套服务
  s += rect(36, 420, 828, 50, { fill: '#F1F6F9', stroke: '#CBDDE8', rx: 8 });
  s += T(54, 451, '04 配套服务', { size: 13.5, fill: C.blueDark, weight: 800 });
  let x = 190;
  [['数据采集与标注', 124], ['仿真与真机测试', 122], ['维保与备件', 100], ['安全认证与标准', 124], ['培训与租赁', 100]].forEach(([txt, w]) => {
    s += pill(x, 431, w, 28, txt, { fill: C.white, stroke: '#CBDDE8', size: 11.4, weight: 500 });
    x += w + 8;
  });
  // 新需求
  s += rect(36, 482, 828, 50, { fill: C.orangeTint, stroke: C.orangeLine, rx: 8 });
  s += T(54, 513, '05 可能的新需求', { size: 13.5, fill: C.orangeDark, weight: 800 });
  x = 206;
  [['低成本关节模组', 124], ['高质量真机数据', 124], ['续航与散热', 100], ['安全协作标准', 112], ['量产良率与工艺', 124]].forEach(([txt, w]) => {
    s += pill(x, 493, w, 28, txt, { fill: C.white, stroke: C.orangeLine, size: 11.4, weight: 500 });
    x += w + 8;
  });
  s += T(36, 550, '示意图：不同细分赛道的价值分布差异较大，需结合具体公司与环节验证。', { size: 11.3, fill: C.muted });
  return wrapSvg(900, 560, '机器人产业链示意图',
    '上游核心零部件、中游整机与系统、下游应用场景三列，下方为配套服务与可能的新需求两条横带。', s);
}

/* ======================================================================
   8. biotech-pathway.svg  (900×560)
   ====================================================================== */
function biotechPathway() {
  const stages = [
    ['01', '基础研究', '理解机制', C.blue, ['基因与细胞机制', '疾病靶点发现', '科研工具与模型', '基础数据积累']],
    ['02', '技术平台', '工具与平台', C.teal, ['基因编辑', '细胞与基因治疗', 'AI 辅助分子设计', '合成生物学']],
    ['03', '产品开发', '药物 · 诊断 · 器械', '#2C4A66', ['临床前研究', '药物与疫苗', '诊断与医疗器械', '工艺与放大（CMC）']],
    ['04', '临床验证', '安全 · 有效', C.orangeDark, ['I–III 期临床试验', '安全性与有效性', '监管审评审批', '生产质量合规']],
    ['05', '健康服务', '可及 · 可负担', C.navy, ['医院与基层诊疗', '支付与可及性', '真实世界数据', '长期随访管理']],
  ];
  let s = header({
    kicker: 'BIOTECH & HEALTH', title: '从科学发现到健康服务：生物科技的转化路径',
    subtitle: '基础研究、技术平台、产品开发、临床验证与健康服务环环相扣，长周期与高不确定性是常态',
  });
  const xs = [36, 205, 374, 543, 712], w = 152, y = 124, h = 226;
  stages.forEach(([num, title, sub, accent, items], i) => {
    const x = xs[i];
    s += rect(x, y, w, h, { fill: C.white, stroke: C.line, rx: 10 });
    s += rect(x, y, w, 8, { fill: accent, rx: 4 });
    s += T(x + 14, y + 34, num, { size: 12, fill: C.orangeDark, weight: 700, cls: 'serif' });
    s += T(x + 14, y + 58, title, { size: 14.5, fill: C.navy, weight: 800 });
    s += T(x + 14, y + 77, sub, { size: 10.6, fill: C.muted });
    s += line(x + 14, y + 90, x + w - 14, y + 90, { stroke: C.line, sw: 1 });
    items.forEach((it, j) => {
      const iy = y + 114 + j * 30;
      s += circle(x + 19, iy - 4, 1.9, { fill: accent });
      s += T(x + 27, iy, it, { size: 11.3, fill: C.text });
    });
    if (i < stages.length - 1) {
      s += line(x + w + 2, y + 70, xs[i + 1] - 3, y + 70, { stroke: C.blue, sw: 2.2, markerEnd: 'arrBlue' });
    }
  });

  // 主要瓶颈
  s += rect(36, 368, 828, 82, { fill: C.orangeTint, stroke: C.orangeLine, rx: 8 });
  s += T(54, 392, '主要瓶颈与不确定性', { size: 13.5, fill: C.orangeDark, weight: 800 });
  let x = 54;
  [['研发周期长、失败率高', 152], ['临床与审批不确定', 124], ['数据质量与可复现性', 140], ['支付能力与可及性', 128], ['伦理、隐私与监管', 128]].forEach(([txt, pw]) => {
    s += pill(x, 404, pw, 28, txt, { fill: C.white, stroke: C.orangeLine, size: 11.2, weight: 500 });
    x += pw + 8;
  });

  // 观察信号
  s += rect(36, 462, 828, 64, { fill: C.tealTint, stroke: C.tealLine, rx: 8 });
  s += T(54, 499, '值得观察的信号', { size: 13.5, fill: C.tealDark, weight: 800 });
  x = 196;
  [['临床数据读出', 100], ['监管批准与报销', 122], ['平台技术外溢', 112], ['真实世界效果', 112], ['AI 缩短周期的证据', 138]].forEach(([txt, pw]) => {
    s += pill(x, 480, pw, 28, txt, { fill: C.white, stroke: C.tealLine, size: 11.2, weight: 500 });
    x += pw + 8;
  });

  s += T(36, 548, '示意图：生物科技转化高度依赖长期证据积累，单一新闻或早期数据不足以代表成功。', { size: 11.3, fill: C.muted });
  return wrapSvg(900, 560, '生物科技从科学发现到健康服务的转化路径',
    '五个阶段依次为基础研究、技术平台、产品开发、临床验证、健康服务；下方列出主要瓶颈与值得观察的信号。', s);
}

/* ======================================================================
   9. tech-diffusion-curve.svg  (900×560)
   ====================================================================== */
function techDiffusionCurve() {
  let s = header({
    kicker: 'TECH DIFFUSION CURVE', title: '技术扩散曲线：从早期采用到规模普及',
    subtitle: '新技术从验证到普及通常呈 S 形，但速度、天花板与失败风险因行业而异', tag: '概念示意 · 非精确数据',
  });
  // 阶段背景带
  const bands = [
    [96, 300, '01 早期验证', '#F1F6F9'],
    [300, 420, '02 早期采用', C.paper],
    [420, 540, '03 规模扩散', '#F1F6F9'],
    [540, 650, '04 成熟与替代', C.paper],
  ];
  bands.forEach(([x1, x2, label]) => {
    s += rect(x1, 126, x2 - x1, 274, { fill: '#EEF3F6', opacity: x1 === 300 || x1 === 540 ? 0.55 : 1 });
    s += T((x1 + x2) / 2, 116, label, { size: 11.3, fill: C.navy, weight: 700, anchor: 'middle' });
  });
  // 网格与坐标轴
  [126, 194, 262, 330, 400].forEach((y) => {
    s += line(86, y, 650, y, { stroke: C.line, sw: 1, dash: '3 4' });
  });
  s += line(86, 126, 86, 400, { stroke: C.muted, sw: 1.6, markerEnd: 'arrMuted' });
  s += line(86, 400, 654, 400, { stroke: C.muted, sw: 1.6, markerEnd: 'arrMuted' });
  s += T(74, 140, '高', { size: 10.8, fill: C.muted, anchor: 'end' });
  s += T(74, 266, '中', { size: 10.8, fill: C.muted, anchor: 'end' });
  s += T(74, 396, '低', { size: 10.8, fill: C.muted, anchor: 'end' });
  s += `<text x="46" y="268" font-size="11" fill="${C.muted}" text-anchor="middle" transform="rotate(-90 46 268)">采用比例（示意）</text>`;
  s += T(650, 420, '时间 →', { size: 11, fill: C.muted, anchor: 'end' });

  // 曲线与填充
  const curve = 'M 96 388 C 160 388 220 386 270 378 C 310 371 330 352 360 328 C 390 304 400 286 430 258 C 460 230 470 196 510 174 C 545 155 570 148 610 144 C 625 142 640 142 650 142';
  s += `<defs><linearGradient id="diffFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.blue}" stop-opacity="0.30"/><stop offset="1" stop-color="${C.blue}" stop-opacity="0.03"/></linearGradient></defs>`;
  s += `<path d="${curve} L 650 400 L 96 400 Z" fill="url(#diffFill)"/>`;
  s += `<path d="${curve}" fill="none" stroke="${C.blue}" stroke-width="4" stroke-linecap="round"/>`;
  // 阶段分界虚线
  [300, 420, 540].forEach((x) => s += line(x, 126, x, 400, { stroke: '#B8C6CF', sw: 1.2, dash: '4 4' }));
  // 曲线上的阶段点
  [[200, 385, C.blue], [360, 328, C.orange], [480, 206, C.teal], [600, 144.5, C.navy]].forEach(([x, y, c]) => {
    s += dot(x, y, c, 5.5);
  });
  // 鸿沟标记
  s += line(345, 400, 345, 300, { stroke: C.orange, sw: 1.4, dash: '4 3' });
  s += rect(285, 208, 120, 26, { fill: C.orangeTint, stroke: C.orangeLine, rx: 13 });
  s += T(345, 225, '跨越“鸿沟”', { size: 11, fill: C.orangeDark, weight: 700, anchor: 'middle' });
  s += line(345, 234, 345, 294, { stroke: C.orange, sw: 1.3, markerEnd: 'arrOrange' });

  // 右侧观察重点
  s += rect(666, 126, 198, 306, { fill: C.white, stroke: C.line, rx: 10 });
  s += T(684, 154, '各阶段观察重点', { size: 15, fill: C.navy, weight: 800 });
  s += T(684, 172, '按阶段切换问题', { size: 11, fill: C.muted });
  const focus = [
    ['01 早期验证', C.blue, ['技术能否稳定复现', '首批真实用户与成本']],
    ['02 早期采用', C.orangeDark, ['付费意愿与使用留存', '细分场景能否站稳']],
    ['03 规模扩散', C.teal, ['降本曲线与基础设施', '标准、渠道与竞争格局']],
    ['04 成熟与替代', C.navy, ['渗透率是否见顶', '替代技术与利润转移']],
  ];
  focus.forEach(([t, c, ls], i) => {
    const y = 188 + i * 60;
    s += rect(684, y + 2, 3, 42, { fill: c, rx: 1.5 });
    s += T(695, y + 14, t, { size: 12.2, fill: C.navy, weight: 800 });
    s += T(695, y + 30, ls[0], { size: 10.9, fill: C.text });
    s += T(695, y + 45, ls[1], { size: 10.9, fill: C.muted });
  });

  // 底部三张提示卡
  const notes = [
    ['不是所有技术都呈 S 形', ['有些技术长期停留在细分市场，', '有些被更优路线直接跳过。']],
    ['扩散速度因行业而异', ['监管、基础设施、安全责任与', '转换成本都会改变曲线斜率。']],
    ['热度不等于渗透率', ['发布会与融资是信号，真实付费', '与规模使用才是扩散证据。']],
  ];
  notes.forEach(([t, ls], i) => {
    const x = 36 + i * 280, y = 448;
    s += rect(x, y, 268, 82, { fill: C.white, stroke: C.line, rx: 10 });
    s += T(x + 18, y + 26, t, { size: 13.4, fill: C.navy, weight: 800 });
    s += lines(x + 18, y + 48, ls, { size: 11.4, fill: C.text, lh: 18 });
  });
  s += T(36, 550, '示意图：曲线形态仅用于说明扩散阶段，不代表任何具体技术的实际数据或时间预测。', { size: 11.3, fill: C.muted });
  return wrapSvg(900, 560, '技术扩散曲线示意图',
    '一条 S 形扩散曲线被分为早期验证、早期采用、规模扩散、成熟与替代四个阶段；横轴为时间，纵轴为采用比例示意；右侧列出各阶段观察重点。', s);
}

/* ======================================================================
   10. value-chain-shift.svg  (900×560)
   ====================================================================== */
function valueChainShift() {
  let s = header({
    kicker: 'VALUE CHAIN SHIFT', title: '产业变迁：价值在哪里重新分配',
    subtitle: '技术改变的不只是效率，还有价值链各环节的议价能力与利润池', tag: '概念示意 · 非行业数据',
  });
  // 坐标轴
  s += line(76, 130, 76, 352, { stroke: C.muted, sw: 1.6, markerEnd: 'arrMuted' });
  s += line(76, 352, 852, 352, { stroke: C.muted, sw: 1.6, markerEnd: 'arrMuted' });
  s += `<text x="58" y="240" font-size="11" fill="${C.muted}" text-anchor="middle" transform="rotate(-90 58 240)">附加值 / 利润空间（示意）</text>`;
  // 曲线与填充
  const curve = 'M 90 190 C 140 150 190 135 250 148 C 310 160 350 215 390 262 C 420 296 438 326 460 328 C 484 330 504 296 534 258 C 574 208 610 168 670 150 C 720 136 770 134 815 148';
  s += `<defs><linearGradient id="vcFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.blue}" stop-opacity="0.30"/><stop offset="1" stop-color="${C.blue}" stop-opacity="0.04"/></linearGradient></defs>`;
  s += `<path d="${curve} L 815 352 L 90 352 Z" fill="url(#vcFill)"/>`;
  s += `<path d="${curve}" fill="none" stroke="${C.blue}" stroke-width="4" stroke-linecap="round"/>`;
  // 五个环节点
  const pts = [
    [150, 155, C.blue, '研发设计', '专利 · 标准 · 工艺'],
    [300, 166, '#2C4A66', '关键零部件', '材料 · 设备 · 芯片'],
    [460, 328, C.orangeDark, '制造组装', '规模 · 良率 · 成本'],
    [625, 172, C.teal, '品牌与渠道', '信任 · 渠道 · 生态'],
    [790, 140, C.navy, '服务与数据', '运维 · 软件 · 订阅'],
  ];
  pts.forEach(([x, y, c, label, sub]) => {
    s += `<line x1="${x}" y1="${y}" x2="${x}" y2="352" stroke="${c}" stroke-width="1" stroke-dasharray="3 4" opacity="0.55"/>`;
    s += dot(x, y, c, 5.5);
    s += T(x, 375, label, { size: 13, fill: C.navy, weight: 800, anchor: 'middle' });
    s += T(x, 393, sub, { size: 11, fill: C.muted, anchor: 'middle' });
  });
  // 中间注释
  s += rect(388, 170, 144, 86, { fill: C.orangeTint, stroke: C.orangeLine, rx: 8 });
  s += T(406, 191, '制造组装', { size: 12.4, fill: C.orangeDark, weight: 800 });
  s += lines(406, 209, ['自动化与标准化', '→ 利润承压；规模', '与良率仍是壁垒'], { size: 10.8, fill: C.text, lh: 15 });
  // 两端标签
  s += pill(104, 238, 166, 30, '研发设计 · 专利与标准', { fill: C.white, stroke: C.blueLine, color: C.blueDark, size: 11.3 });
  s += pill(676, 238, 166, 30, '服务数据 · 订阅与运维', { fill: C.white, stroke: C.tealLine, color: C.tealDark, size: 11.3 });
  // 三张迁移方向卡
  const cards = [
    ['向上游走', C.blue, ['核心材料、设备与关键零部件技术壁垒高、', '供给集中，议价能力较强。']],
    ['向服务走', C.teal, ['软件、数据、运维与解决方案贴近客户，', '收入更持续，也更考验交付能力。']],
    ['区域化重构', C.orangeDark, ['供应链在效率与安全之间再平衡，靠近', '市场的产能与本地配套增加。']],
  ];
  cards.forEach(([t, c, ls], i) => {
    const x = 36 + i * 280, y = 414;
    s += rect(x, y, 268, 98, { fill: C.white, stroke: C.line, rx: 10 });
    s += rect(x, y, 5, 98, { fill: c, rx: 2 });
    s += T(x + 22, y + 28, t, { size: 14.8, fill: C.navy, weight: 800 });
    s += lines(x + 22, y + 52, ls, { size: 11.7, fill: C.text, lh: 19 });
  });
  s += T(36, 540, '注：曲线为概念示意，不代表具体行业的定量数据；不同环节的价值分布会随技术与商业模式变化。', { size: 11.2, fill: C.muted });
  return wrapSvg(900, 560, '产业变迁与价值链迁移示意图',
    '一条两端高、中间低的附加值曲线，横轴五个环节依次为研发设计、关键零部件、制造组装、品牌与渠道、服务与数据，底部为三个价值迁移方向。', s);
}

/* ======================================================================
   11. future-skills-structure.svg  (900×560)
   ====================================================================== */
function futureSkillsStructure() {
  const cx = 252, cy = 306;
  let s = header({
    kicker: 'FUTURE SKILLS', title: '未来技能结构：三层能力与持续学习',
    subtitle: '工具在变，但解决问题、沟通协作与责任判断仍是核心；技能需要随任务变化持续重组',
  });
  s += circle(cx, cy, 168, { fill: C.blueTint, stroke: C.blueLine, sw: 1.5 });
  s += circle(cx, cy, 116, { fill: C.tealTint, stroke: C.tealLine, sw: 1.5 });
  s += circle(cx, cy, 64, { fill: C.navy });
  s += T(cx, 160, '行业与场景知识', { size: 14, fill: C.navy, weight: 800, anchor: 'middle' });
  s += T(cx, 177, '制造 · 医疗 · 能源 · 金融 · 服务…', { size: 10.2, fill: C.muted, anchor: 'middle' });
  s += T(cx, 212, '数字与 AI 素养', { size: 14, fill: C.tealDark, weight: 800, anchor: 'middle' });
  s += T(cx, 229, '数据 · 工具 · 人机协作', { size: 10.4, fill: C.tealDark, anchor: 'middle' });
  s += T(cx, 296, '核心人类能力', { size: 14, fill: C.white, weight: 800, anchor: 'middle' });
  s += T(cx, 316, '判断 · 创造 · 沟通', { size: 11, fill: '#DCE8F0', anchor: 'middle' });
  s += T(cx, 334, '协作与伦理责任', { size: 11, fill: '#DCE8F0', anchor: 'middle' });
  s += T(cx, 405, '可刻意练习、持续更新', { size: 10.8, fill: C.tealDark, weight: 600, anchor: 'middle' });
  s += T(cx, 452, '靠长期实践与反思积累', { size: 10.8, fill: C.blueDark, weight: 600, anchor: 'middle' });

  const blocks = [
    ['外层 · 行业与场景知识', C.blue, C.blueTint, ['具体流程、客户需求、法规标准与组织协作方式。', '难以短期速成，需要在真实任务中积累。']],
    ['中层 · 数字与 AI 素养', C.teal, C.tealTint, ['数据读写、使用 AI 工具、验证输出与理解自动化边界。', '可以通过课程与项目刻意练习，更新速度快。']],
    ['内层 · 核心人类能力', C.navy, '#E8EDF1', ['提出好问题、判断信息质量、跨界沟通与承担责任的伦理判断。', '最难被标准化，是使用一切工具的底层能力。']],
  ];
  blocks.forEach(([title, accent, tint, ls], i) => {
    const x = 474, y = 124 + i * 112, w = 390, h = 100;
    s += rect(x, y, w, h, { fill: C.white, stroke: C.line, rx: 10 });
    s += rect(x, y, 6, h, { fill: accent, rx: 3 });
    s += T(x + 24, y + 30, title, { size: 14.6, fill: C.navy, weight: 800 });
    s += lines(x + 24, y + 56, ls, { size: 11.8, fill: C.text, lh: 20 });
  });

  s += rect(36, 492, 828, 40, { fill: C.navy, rx: 8 });
  s += T(450, 517, '持续学习循环：识别任务变化 → 拆解技能差距 → 小项目实践 → 获取反馈 → 更新技能组合', { size: 12.4, fill: C.white, weight: 700, anchor: 'middle' });
  s += T(36, 550, '示意图：三层能力相互支撑；具体技能要求随行业、岗位与任务结构而变化。', { size: 11.2, fill: C.muted });
  return wrapSvg(900, 560, '未来技能结构示意图',
    '左侧为三个同心圆：内层核心人类能力、中层数字与 AI 素养、外层行业与场景知识；右侧分别解释三层能力；底部为持续学习循环。', s);
}

/* ======================================================================
   12. future-society-map.svg  (900×560)
   ====================================================================== */
function futureSocietyMap() {
  let s = header({
    kicker: 'SOCIETY SYSTEM MAP', title: '技术如何嵌入社会：四组力量与三重张力',
    subtitle: '技术不会悬空改变社会，它通过人口、城市、制度与信任发生作用',
  });
  const panels = [
    [36, 122, '01', '人口与家庭', C.blue, '变化：老龄化、少子化、家庭规模小型化', '影响：养老、医疗、照护与住房需求结构改变'],
    [504, 122, '02', '城市与基础设施', '#2C4A66', '变化：城市化、数字化、能源与交通转型', '影响：智慧城市、韧性设施与公共空间重构'],
    [36, 270, '03', '制度与治理', C.teal, '变化：数据规则、社会保障与公共服务压力', '影响：监管框架、财政可持续与治理方式调整'],
    [504, 270, '04', '信任与不平等', C.orangeDark, '变化：隐私担忧、信息真伪、数字鸿沟', '影响：社会信任、机会公平与风险分配'],
  ];
  panels.forEach(([x, y, num, title, accent, l1, l2]) => {
    s += rect(x, y, 360, 110, { fill: C.white, stroke: C.line, rx: 10 });
    s += `<path d="M${x + 10} ${y} h340 a10 10 0 0 1 10 10 v26 h-360 v-26 a10 10 0 0 1 10 -10 z" fill="${accent}"/>`;
    s += T(x + 18, y + 24, num, { size: 11.5, fill: C.white, weight: 700, opacity: 0.85, cls: 'serif' });
    s += T(x + 46, y + 24, title, { size: 14, fill: C.white, weight: 800 });
    s += T(x + 18, y + 62, l1, { size: 11.8, fill: C.text });
    s += T(x + 18, y + 84, l2, { size: 11.8, fill: C.muted });
  });
  // 中心
  s += circle(450, 252, 62, { stroke: C.blueLine, sw: 1.4, dash: '5 5' });
  s += circle(450, 252, 48, { fill: C.navy });
  s += T(450, 248, '技术', { size: 15, fill: C.white, weight: 800, anchor: 'middle' });
  s += T(450, 267, '嵌入社会', { size: 12.5, fill: '#DCE8F0', weight: 700, anchor: 'middle' });

  // 三重张力
  s += T(36, 398, '三重张力', { size: 12.5, fill: C.orangeDark, weight: 800, ls: 1.2 });
  const tensions = [
    ['效率与公平', C.blue, ['技术提升效率与新服务，也可能扩大', '数字鸿沟与机会差距。']],
    ['便利与隐私', C.teal, ['数据带来便利与个性化，也带来', '监控、滥用与隐私侵蚀风险。']],
    ['创新与韧性', C.orangeDark, ['新服务依赖复杂系统，需要防范', '系统性故障与供应链中断。']],
  ];
  tensions.forEach(([title, accent, ls], i) => {
    const x = 36 + i * 280, y = 408;
    s += rect(x, y, 268, 88, { fill: C.white, stroke: C.line, rx: 10 });
    s += rect(x, y, 5, 88, { fill: accent, rx: 2 });
    s += T(x + 22, y + 27, title, { size: 14.5, fill: C.navy, weight: 800 });
    s += lines(x + 22, y + 50, ls, { size: 11.6, fill: C.text, lh: 18 });
  });
  s += T(450, 524, '任何一重张力失衡，都会改变技术落地的社会结果。', { size: 12.4, fill: C.navy, weight: 700, anchor: 'middle' });
  s += T(36, 548, '示意图：四组力量相互作用，任一环节失衡都会改变技术扩散的速度与方式。', { size: 11.2, fill: C.muted });
  return wrapSvg(900, 560, '未来社会系统示意图',
    '中央为技术嵌入社会，四周为人口与家庭、城市与基础设施、制度与治理、信任与不平等四组力量，底部列出效率与公平、便利与隐私、创新与韧性三重张力。', s);
}

/* ======================================================================
   输出
   ====================================================================== */
const files = {
  'favicon.svg': favicon(),
  'global-tech-change-map.svg': globalTechChangeMap(),
  'future-energy-system.svg': futureEnergySystem(),
  'trend-to-opportunity-flow.svg': trendToOpportunityFlow(),
  'horizon-framework.svg': horizonFramework(),
  'ai-tech-structure.svg': aiTechStructure(),
  'robotics-industry-chain.svg': roboticsIndustryChain(),
  'biotech-pathway.svg': biotechPathway(),
  'tech-diffusion-curve.svg': techDiffusionCurve(),
  'value-chain-shift.svg': valueChainShift(),
  'future-skills-structure.svg': futureSkillsStructure(),
  'future-society-map.svg': futureSocietyMap(),
};

for (const [name, content] of Object.entries(files)) {
  fs.writeFileSync(path.join(OUT, name), content, 'utf8');
}
console.log(`已生成 ${Object.keys(files).length} 个 SVG：`);
for (const [name, content] of Object.entries(files)) {
  console.log(`  ${name.padEnd(32)} ${(Buffer.byteLength(content) / 1024).toFixed(1)} KB`);
}
