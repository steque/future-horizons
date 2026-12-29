# 未来视界 Future Horizons

> 看见变化，理解未来，发现新机会。

「未来视界 Future Horizons」是一个面向普通人的中文未来趋势研究静态网站。它不追逐标题党式的“风口”，而是把正在发生的变化拆解成三件事：**已经发生的事实、正在形成的趋势、仍不确定的推测**，帮助读者建立自己的观察框架、判断方法和行动路线。

- 在线访问地址：<https://steque.github.io/future-horizons/>
- 网站类型：纯静态网站（无后端、无账号系统、无第三方统计与外部依赖）
- 界面语言：简体中文

> 本 README 中的 GitHub 地址仅用于说明部署与开发信息；网站前台页面不包含任何 GitHub 链接、Logo 或推广内容。

---

## 一、项目简介

互联网上关于“未来”的内容很多，但常见问题也很明显：把实验室成果写成成熟产品，把趋势预测写成确定结论，把复杂变化简化成“最赚钱职业榜”。

未来视界试图提供另一种写法：

- **区分事实、趋势与推测**：重要判断会标明证据强度与不确定性，不把推测包装成事实。
- **不夸大、不制造焦虑**：既讨论技术带来的机会，也讨论成本、监管、能耗、伦理与失败的可能。
- **不编造来源**：站内不虚构数据、引文、专家、顾问或读者评价；研究资料只列出真实存在的书籍、机构与报告，并附原始链接。
- **给普通人可执行的方法**：每篇文章尽量回答“这对普通人意味着什么、可以怎样观察和行动”。

全站为静态 HTML，由仓库内的 Node.js 脚本根据 `content/` 下的结构化数据生成。

## 二、品牌定位

| 项目 | 说明 |
| --- | --- |
| 中文名 | 未来视界 |
| 英文名 | Future Horizons |
| 一句话定位 | 一份写给普通人的未来趋势研究读物 |
| 核心方法 | 观察信号 → 评估成熟度 → 拆解产业链 → 设计情景 → 识别风险 → 落到个人能力 |
| 内容基调 | 克制、理性、可验证；拒绝炒作与“职业赚钱榜” |
| 目标读者 | 对未来变化好奇、希望理解趋势并做出更从容选择的普通人与职场人 |

## 三、九大栏目

| 编号 | 栏目 | 路径 | 定位 |
| --- | --- | --- | --- |
| 01 | 人工智能与智能革命 | `artificial-intelligence/` | 从生成式 AI 到智能体，理解智能技术如何进入真实产业 |
| 02 | 机器人与自动化 | `robotics-automation/` | 技术成熟度、成本结构、产业链与商业化难题 |
| 03 | 生物科技与未来健康 | `biotechnology-health/` | 区分基础研究、临床研究、获批应用与商业化阶段 |
| 04 | 能源、气候与未来材料 | `energy-climate-materials/` | 能源体系如何决定技术革命的速度与边界 |
| 05 | 空间科技与未来交通 | `space-mobility/` | 从近地轨道到城市低空，重新理解距离与连接 |
| 06 | 产业变迁与未来经济 | `industry-transformation/` | 技术如何重塑制造、供应链、企业组织与增长模式 |
| 07 | 未来工作与教育 | `future-work-education/` | 任务如何变化、技能如何重组、人如何持续学习 |
| 08 | 未来社会与人类生活 | `future-society/` | 人口、城市、治理与信任：技术嵌入社会的真实过程 |
| 09 | 未来机会与趋势研究 | `future-opportunities/` | 把趋势转化为可验证的问题、可执行的选择与可管理的不确定性 |

除九大栏目外，网站还提供：

- **趋势专题**（`trends/`）：6 个跨栏目趋势档案，包括 AI Agent 与智能体、人形机器人、储能与电网、AI 制药、商业航天与低轨星座、AI 算力与电力基础设施。
- **研究资料中心**（`research/`）：10 本延伸书籍、9 个长期跟踪机构、7 份公开报告。
- **未来工具箱**（`toolkit/`）：8 个可实际使用的交互工具。
- **全部文章**（`articles/`）：支持按栏目、关键词、标签筛选，筛选状态会同步到地址栏。
- **趋势方法、资料来源、关于本站**：`sources/`、`about/` 等页面，以及自定义 `404.html`。

## 四、文章内容架构

- **63 篇原创文章**，九大栏目各 7 篇，每篇正文约 1,700–3,000 个汉字（平均约 2,000 字，全站正文约 8.3 万字）。
- 每篇文章包含：所属栏目与标签、发布/更新日期、面包屑、核心要点、带编号的正文小节（`h2`）、情景推演、值得关注的信号、普通人的行动建议、参考资料与延伸阅读；与趋势专题关联的文章还会附趋势档案。文章头部与末尾标明证据状态、可信度与主要不确定性，帮助区分事实、趋势与推测。
- 文章详情页还提供：右侧/移动端目录（TOC）、阅读进度条、相关文章、上一篇/下一篇、复制链接按钮，以及文章类型的 JSON-LD 结构化数据。
- 文章中的数据与事实性表述以公开、可查的资料为基础；无法确认的内容以“推测/尚不确定”标注，不虚构具体统计数字。生物科技与健康相关内容不构成医疗建议，文章中的方法性内容不构成投资建议。

内容全部以 `.mjs` 数据文件保存在 `content/` 目录中，便于审校与批量维护：

```text
content/
├── sections.mjs          # 九大栏目定义（名称、路径、导语、关注方向、配图）
├── trends.mjs            # 6 个趋势专题档案
├── research.mjs          # 书籍、机构、报告
├── images.mjs            # 本地图片来源元数据（供页面与 IMAGE_SOURCES.md 共用）
└── articles/
    ├── ai.mjs            # 7 篇
    ├── robotics.mjs      # 7 篇
    ├── biotech.mjs       # 7 篇
    ├── energy.mjs        # 7 篇
    ├── space.mjs         # 7 篇
    ├── industry.mjs      # 7 篇
    ├── work.mjs          # 7 篇
    ├── society.mjs       # 7 篇
    └── opportunities.mjs # 7 篇
```

## 五、技术架构

- **构建方式**：零依赖 Node.js 静态站点生成器。`scripts/build.mjs` 读取 `content/`、`scripts/lib/core.mjs` 与 `scripts/templates/toolkit.mjs`，生成 86 个 HTML 页面、`data/search-index.json`、`sitemap.xml`、`robots.txt`。
- **SVG 生成**：`scripts/gen_svgs.mjs` 生成 12 个矢量文件到 `assets/svg/`（其中信息图 11 张、站点图标 1 个）。
- **前端**：原生 HTML + CSS + JavaScript，无框架、无 jQuery、无外部字体、无 CDN、无第三方脚本。
  - `assets/css/main.css`：全站视觉系统与响应式布局。
  - `assets/js/app.js`：站内搜索、移动端导航抽屉、阅读进度条、目录高亮、全部文章筛选、复制链接、回到顶部。
  - `assets/js/tools.js`：8 个交互工具的完整逻辑（校验、状态提示、LocalStorage、导出、重置）。
- **搜索**：构建时生成 `data/search-index.json`（74 条：63 篇文章 + 9 个栏目 + 研究资料/工具箱），前端按标题、摘要、标签做本地匹配；支持 `/` 与 `Ctrl+K` 打开，`Esc` 关闭并归还焦点。
- **数据持久化**：所有工具均优先使用浏览器 LocalStorage，不向任何服务器发送数据。
- **子路径兼容**：站内资源与链接均为相对路径，适配 GitHub Pages 的 `/future-horizons/` 子路径；`404.html` 使用绝对路径 `/future-horizons/`。
- **SEO 与可访问性**：每页独立 `title`、`meta description`、`canonical`、Open Graph、favicon、JSON-LD 结构化数据；语义化标题层级、跳转主内容链接、面包屑、图片 `alt`/`width`/`height`、`prefers-reduced-motion` 支持；图片懒加载与 WebP。
- **质量校验脚本**：`scripts/check.mjs` 对生成后的整站做结构、链接、资源、SEO、数据、文档与截图的一致性检查。

## 六、目录结构

```text
future-horizons/
├── index.html                  # 首页（构建产物）
├── 404.html                    # 自定义 404（构建产物）
├── sitemap.xml / robots.txt    # SEO（构建产物）
├── data/search-index.json      # 全站搜索索引（构建产物）
├── artificial-intelligence/ … future-opportunities/  # 九大栏目首页（构建产物）
├── articles/                   # 全部文章列表与 63 篇文章详情（构建产物）
├── trends/                     # 趋势专题列表与 6 个专题（构建产物）
├── research/                   # 研究资料中心（构建产物）
├── toolkit/                    # 未来趋势交互工具箱（构建产物）
├── sources/ · about/           # 资料来源 · 关于本站（构建产物）
├── assets/
│   ├── css/main.css
│   ├── js/app.js · tools.js
│   ├── images/                 # 19 组本地 WebP 图片（共 38 个文件）
│   └── svg/                    # 12 个 SVG 文件（信息图 + favicon）
├── content/                    # 结构化内容源（栏目、文章、趋势、研究资料、图片元数据）
├── scripts/
│   ├── build.mjs               # 静态站点生成器
│   ├── gen_svgs.mjs            # SVG 信息图生成
│   ├── check.mjs               # 全站校验
│   ├── fetch_images.py         # 图片下载与 WebP 转换（开发时使用）
│   ├── lib/core.mjs            # 页面布局与公共组件
│   └── templates/toolkit.mjs   # 工具箱页面模板
├── tests/
│   ├── e2e-site.cjs            # 站点端到端测试（真实浏览器）
│   ├── e2e-tools.cjs           # 八个工具端到端测试（真实浏览器）
│   └── screenshots.cjs         # 真实网页截图脚本
├── docs/
│   ├── screenshots/            # 10 张真实浏览器截图
│   └── ACCEPTANCE_PROMPT.md    # 验收提示词（可在新会话中直接执行验收）
├── .github/workflows/deploy.yml # GitHub Pages 自动部署
├── PROJECT_PROMPT.md           # 原始开发提示词（原文保存）
├── IMAGE_SOURCES.md            # 图片与授权记录
├── README.md
├── LICENSE
├── .gitignore
├── .nojekyll
└── package.json                # 仅提供 npm scripts，无运行时依赖
```

## 七、本地运行方式

环境要求：Node.js ≥ 18；本地预览需要任意静态文件服务器（如 Python 3 自带的 `http.server`）。项目没有任何 npm 依赖，无需 `npm install`。

```bash
# 1. 重新生成 SVG 与全站 HTML（已有构建产物时可直接跳过）
node scripts/gen_svgs.mjs
node scripts/build.mjs
# 或：npm run build

# 2. 启动本地静态服务器
python -m http.server 8000
# 或：npm run serve

# 3. 浏览器访问
# http://localhost:8000/
```

> 不要直接双击 `index.html` 以 `file://` 方式打开：搜索索引通过 `fetch` 加载，在 `file://` 下会被浏览器拦截。

可选校验与测试（测试脚本需要本机已安装 Chrome 与 Playwright；可通过环境变量 `CHROME_PATH`、`PLAYWRIGHT_MODULE` 指定路径）：

```bash
node scripts/check.mjs        # 全站静态校验（无需浏览器）
node tests/e2e-site.cjs       # 站点端到端测试：全部页面、搜索、筛选、目录、移动端抽屉、视口溢出
node tests/e2e-tools.cjs      # 八个工具的端到端测试
node tests/screenshots.cjs    # 重新生成 docs/screenshots/ 下的真实网页截图
```

## 八、GitHub Pages 部署方式

目标地址：<https://steque.github.io/future-horizons/>，`base path` 为 `/future-horizons/`。

工作流文件：`.github/workflows/deploy.yml`

1. 触发条件：推送到 `main` 分支，或在 Actions 页面手动执行 `workflow_dispatch`。
2. 权限：`contents: read`、`pages: write`、`id-token: write`，并使用 `concurrency` 保证同一时间只有一次 Pages 部署。
3. 构建任务（`build`）：`actions/checkout@v4` → `actions/setup-node@v4`（Node 22）→ `actions/configure-pages@v5` → 依次执行 `node scripts/gen_svgs.mjs`、`node scripts/build.mjs`、`node scripts/check.mjs` → `actions/upload-pages-artifact@v3` 上传整个仓库根目录（`path: .`）。
4. 部署任务（`deploy`）：`environment: github-pages`，使用官方 `actions/deploy-pages@v4` 发布。

在 GitHub 仓库的 **Settings → Pages → Build and deployment** 中将来源设为 **GitHub Actions** 即可。由于站内全部使用相对路径，部署到 `/future-horizons/` 子路径后 CSS、JS、图片与内部链接均能正常加载，校验脚本也会检查所有本地资源与锚点是否存在。

## 九、图片来源与授权

- **照片**：19 张，全部来自 [Pexels](https://www.pexels.com/)，采用 [Pexels License](https://www.pexels.com/license/)；已下载并压缩为 WebP 存放在 `assets/images/`，每张同时生成移动端小图（`-sm.webp`），不存在仅引用远程图片 URL 的情况。
- **SVG 信息图**：12 个文件（11 张信息图 + `favicon.svg`），由 `scripts/gen_svgs.mjs` 自行绘制生成，无第三方素材与字体依赖。
- **逐张记录**：每张图片的文件名、描述、作者、来源页面、授权类型、下载日期（2026-12-30）与使用位置，见 [IMAGE_SOURCES.md](IMAGE_SOURCES.md)。
- 页面中的研究资料仅以文字引用书籍、机构与报告名称并附公开链接，未使用第三方封面或标识。

## 十、未来趋势工具说明

工具箱页面：`toolkit/index.html`。共 8 个工具，均为纯前端原生 JavaScript 实现，支持键盘操作、表单校验、状态提示、LocalStorage 保存、导出与重置（破坏性操作前会弹出确认）。

| 编号 | 工具 | 作用 | 本地存储键 |
| --- | --- | --- | --- |
| 01 | 趋势观察记录器 | 记录观察到的趋势信号，支持新增、编辑、删除、搜索、排序，导出为 JSON | `fh-tools-v1:observer.records` |
| 02 | 趋势机会评估器 | 从 8 个维度逐项分析一个机会，输出各维度分析、不确定性与待回答问题；**不给出单一总分** | 不存储（即时分析，可重置） |
| 03 | 未来情景规划器 | 围绕一个主题填写 4 个情景（基准/乐观/保守/高冲击）并生成对比表 | `fh-tools-v1:scenarios.v1` |
| 04 | 技术成熟度观察器 | 通过 6 个问题给出 5 个阶段的简化判断，并列出证据、缺失信息与矛盾之处；不是官方 TRL 评级 | 不存储（即时判断） |
| 05 | 产业链机会分析器 | 内置 12 个行业/产业链模板，未匹配时按关键词生成通用产业链框架；各环节可编辑并导出 | `fh-tools-v1:valuechain.v1` |
| 06 | 未来技能规划器 | 结合 7 个行业方向、5 个发展方向与每周学习时长，对照现有技能给出差距、推荐与 90 天计划；不预测岗位需求 | 不存储（即时生成） |
| 07 | 趋势可信度检查器 | 7 项检查（含 1 项反向计分）帮助判断一条趋势说法的可信程度，并生成追问清单 | 不存储（即时检查） |
| 08 | 个人未来行动路线图 | 生成阶段式行动清单，可勾选完成项并显示进度、保存进度、导出与重置 | `fh-tools-v1:roadmap.v1` |

工具输出均为辅助思考的参考，不构成投资、医疗或职业决策建议。

## 十一、原始开发提示词文件说明

[PROJECT_PROMPT.md](PROJECT_PROMPT.md) 保存了本项目完整的原始开发提示词全文（不是摘要），包括项目目标、内容架构、文章要求、设计规范、图片要求、8 个工具要求、部署要求、测试要求与 Git 要求，用于追溯站点的建设标准与验收依据。

- 它是项目开发指令文件，**不是网站前台页面**，完整提示词不会展示在网站的任何一个页面中。
- 后续修改项目时请勿覆盖或删除该文件；如未来更新提示词，应保留此原始版本并另行记录更新版本。

另外，[docs/ACCEPTANCE_PROMPT.md](docs/ACCEPTANCE_PROMPT.md) 是从原始提示词中整理出的**验收提示词**，可在新的 AI 编程会话中直接读取并逐项执行验收。

## 十二、网站截图

以下截图均由 `tests/screenshots.cjs` 使用真实 Chrome 浏览器打开本地构建后的网站生成，未做合成或伪造。桌面端视口为 1440px 宽，移动端为 390×844（2x）。

### PC 首页

![PC 首页：未来视界首页首屏，含主标题、导语、双按钮、数据概览与导航栏](docs/screenshots/pc-home.png)

### 手机首页

<img src="docs/screenshots/mobile-home.png" alt="手机首页：390px 宽度下的首页首屏与导航按钮" width="300">

### 手机导航菜单

<img src="docs/screenshots/mobile-menu.png" alt="手机导航菜单：右侧滑出的栏目导航抽屉与半透明遮罩" width="300">

### AI 栏目

![AI 栏目首页：人工智能与智能革命栏目的导语、信息图与文章列表](docs/screenshots/ai-section.png)

### 产业变迁栏目

![产业变迁栏目首页：产业变迁与未来经济栏目页面](docs/screenshots/industry-section.png)

### 深度文章详情

![深度文章详情页：文章头部、关键要点与目录导航](docs/screenshots/article-detail.png)

### 深度文章阅读状态

![深度文章阅读状态：滚动后的正文小节与目录高亮、阅读进度条](docs/screenshots/article-reading.png)

### 趋势专题页

![趋势专题页：AI Agent 与智能体趋势档案](docs/screenshots/trend-detail.png)

### 趋势机会评估工具

![趋势机会评估工具：填写评估表单后生成的分维度分析与不确定性问题](docs/screenshots/toolkit-opportunity.png)

### 未来技能规划工具

![未来技能规划工具：技能差距、学习方向与 90 天行动计划](docs/screenshots/toolkit-skills.png)

## 十三、维护与更新方式

1. **修改或新增内容**：编辑 `content/` 下对应的 `.mjs` 文件（文章位于 `content/articles/`，栏目、趋势、研究资料与图片元数据位于 `content/` 根目录）。
2. **重新构建**：执行 `node scripts/build.mjs`；若改动了 SVG 相关脚本则同时执行 `node scripts/gen_svgs.mjs`。构建会同步更新全部 HTML、`data/search-index.json`、`sitemap.xml`、`robots.txt`。
3. **校验与测试**：执行 `node scripts/check.mjs` 做全站一致性检查；在装有 Chrome 与 Playwright 的环境下执行 `node tests/e2e-site.cjs`、`node tests/e2e-tools.cjs`。
4. **更新截图**：界面有可见改动时，执行 `node tests/screenshots.cjs` 重新生成 `docs/screenshots/` 下的截图，并确认 README 中的展示仍然准确。
5. **更新图片**：新增 Pexels 等来源的照片时，同步更新 `content/images.mjs` 与 `IMAGE_SOURCES.md`（文件名、描述、作者、来源页面、授权、下载日期、用途），将图片下载到 `assets/images/` 并生成 WebP 及 `-sm.webp`。
6. **提交与发布**：修改完成后提交到 `main` 分支并推送；GitHub Actions 会自动重新构建、校验并部署到 GitHub Pages。提交前请确认没有把 `.env`、密钥、令牌或 `.tmp-*` 临时目录纳入版本管理（`.gitignore` 已覆盖）。

---

## 许可

本站原创文章、信息图与代码的使用说明见 [LICENSE](LICENSE)；Pexels 照片遵循 Pexels License，逐张记录见 [IMAGE_SOURCES.md](IMAGE_SOURCES.md)。
