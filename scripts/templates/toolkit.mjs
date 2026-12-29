// 未来工具箱页面主体（8 个交互工具的 HTML 结构）
// 交互逻辑见 assets/js/tools.js
export function toolkitContent(rel) {
  const tabs = [
    ['observer', '01', '趋势观察记录器'],
    ['opportunity', '02', '趋势机会评估器'],
    ['scenarios', '03', '未来情景规划器'],
    ['maturity', '04', '技术成熟度观察器'],
    ['valuechain', '05', '产业链机会分析器'],
    ['skills', '06', '未来技能规划器'],
    ['credibility', '07', '趋势可信度检查器'],
    ['roadmap', '08', '个人未来行动路线图'],
  ];

  const tabBar = `<div class="tool-tabs" role="tablist" aria-label="选择工具">
    ${tabs.map((t, i) => `<button class="tool-tab${i === 0 ? ' is-active' : ''}" type="button" role="tab" id="tab-${t[0]}" aria-selected="${i === 0 ? 'true' : 'false'}" aria-controls="tool-${t[0]}" data-tool-tab="${t[0]}" tabindex="${i === 0 ? '0' : '-1'}"><span class="tool-tab__num">${t[1]}</span><span>${t[2]}</span></button>`).join('')}
  </div>`;

  // ---------------- 工具 1：趋势观察记录器 ----------------
  const observer = `<section class="tool-panel" id="tool-observer" data-tool="observer" role="tabpanel" aria-labelledby="tab-observer">
    <header class="tool-panel__head">
      <p class="tool-panel__index">工具 01</p>
      <h2 class="tool-panel__title">趋势观察记录器</h2>
      <p class="tool-panel__desc">记录你观察到的趋势信号、信息来源与当前判断，区分事实与推断。数据保存在本浏览器，可搜索、编辑、删除并导出 JSON。</p>
    </header>
    <div class="tool-grid-2">
      <form class="tool-form" data-observer-form novalidate>
        <input type="hidden" id="obs-id" name="id">
        <div class="field">
          <label for="obs-name">趋势名称 <span class="req">*</span></label>
          <input id="obs-name" name="name" type="text" required maxlength="80" placeholder="例如：AI 智能体进入企业客服流程">
        </div>
        <div class="field-row">
          <div class="field">
            <label for="obs-date">观察日期</label>
            <input id="obs-date" name="date" type="date">
          </div>
          <div class="field">
            <label for="obs-field">技术领域</label>
            <select id="obs-field" name="field">
              <option>人工智能</option><option>机器人与自动化</option><option>生物科技与健康</option>
              <option>能源与气候</option><option>空间与交通</option><option>产业与经济</option>
              <option>未来工作与教育</option><option>未来社会</option><option>其他</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label for="obs-signal">变化信号 <span class="req">*</span></label>
          <textarea id="obs-signal" name="signal" rows="3" required placeholder="你观察到了什么具体变化？例如：某公司公布智能体产品付费客户数，或行业招聘岗位描述出现新要求。"></textarea>
        </div>
        <div class="field">
          <label for="obs-source">信息来源</label>
          <input id="obs-source" name="source" type="text" maxlength="160" placeholder="报告名称、机构、链接或访谈对象">
        </div>
        <div class="field">
          <label for="obs-judgment">当前判断</label>
          <textarea id="obs-judgment" name="judgment" rows="2" placeholder="这是事实、推断还是预测？你的判断是什么？"></textarea>
        </div>
        <div class="field">
          <label for="obs-uncertainty">不确定性</label>
          <textarea id="obs-uncertainty" name="uncertainty" rows="2" placeholder="哪些因素可能让你的判断出错？"></textarea>
        </div>
        <div class="field">
          <label for="obs-watch">后续观察事项</label>
          <textarea id="obs-watch" name="watch" rows="2" placeholder="接下来要跟踪什么指标、事件或时间点？"></textarea>
        </div>
        <div class="tool-actions">
          <button class="btn btn--primary" type="submit" data-observer-submit>保存记录</button>
          <button class="btn btn--ghost" type="button" data-observer-clear>清空表单</button>
        </div>
        <p class="form-status" data-observer-status role="status" aria-live="polite"></p>
      </form>
      <div class="tool-output">
        <div class="record-toolbar">
          <div class="field field--inline">
            <label for="obs-search">搜索记录</label>
            <input id="obs-search" type="search" placeholder="按名称、信号、来源筛选…" data-observer-search>
          </div>
          <div class="tool-actions tool-actions--tight">
            <button class="btn btn--ghost btn--sm" type="button" data-observer-export>导出 JSON</button>
            <button class="btn btn--ghost btn--sm btn--danger" type="button" data-observer-clear-all>清空全部</button>
          </div>
        </div>
        <p class="record-count" data-observer-count aria-live="polite">还没有记录。填写左侧表单，保存第一条趋势观察。</p>
        <ul class="record-list" data-observer-list></ul>
      </div>
    </div>
  </section>`;

  // ---------------- 工具 2：趋势机会评估器 ----------------
  const scale = (id, label, opts) => `<div class="field">
      <label for="${id}">${label}</label>
      <select id="${id}" name="${id}">${opts.map((o, i) => `<option value="${i + 1}">${i + 1} · ${o}</option>`).join('')}</select>
    </div>`;
  const opportunity = `<section class="tool-panel" id="tool-opportunity" data-tool="opportunity" role="tabpanel" aria-labelledby="tab-opportunity" hidden>
    <header class="tool-panel__head">
      <p class="tool-panel__index">工具 02</p>
      <h2 class="tool-panel__title">趋势机会评估器</h2>
      <p class="tool-panel__desc">从八个维度梳理一项趋势或机会，输出分维度分析、关键不确定因素、需要进一步验证的问题与建议观察信号。<strong>不给单一总分，也不替你判断机会是否成立。</strong></p>
    </header>
    <div class="tool-grid-2">
      <form class="tool-form" data-opportunity-form>
        <div class="field">
          <label for="opp-name">趋势或机会名称</label>
          <input id="opp-name" type="text" maxlength="80" placeholder="例如：面向中小工厂的设备预测性维护">
        </div>
        ${scale('opp-maturity', '技术成熟度', ['仍处研究/概念阶段', '已有实验验证', '有工程原型或试点', '早期商业化', '规模化部署'])}
        ${scale('opp-demand', '市场需求', ['需求不明确', '小众或早期使用者', '需求明确但支付能力有限', '需求明确且付费意愿强', '刚需且有充足预算'])}
        ${scale('opp-cost', '成本变化', ['成本高企或上升', '成本缓慢下降', '成本基本稳定', '成本明显下降', '成本快速下降'])}
        ${scale('opp-comm', '商业化进度', ['尚无商业案例', '有试验项目', '有早期付费客户', '收入增长中', '规模化且盈利'])}
        ${scale('opp-infra', '基础设施', ['严重缺失', '刚起步', '部分具备', '比较完善', '成熟可用'])}
        ${scale('opp-comp', '竞争程度', ['几乎无人进入（可能无市场）', '竞争者很少', '竞争适中', '竞争激烈', '过度竞争'])}
        ${scale('opp-reg', '监管影响', ['严格限制或禁止', '趋严或不确定', '中性', '政策支持', '强力支持'])}
        ${scale('opp-self', '自身能力和资源', ['几乎没有积累', '有少量了解', '有相关经验', '有明显优势', '有核心优势'])}
        <div class="tool-actions">
          <button class="btn btn--primary" type="submit">生成分析</button>
          <button class="btn btn--ghost" type="button" data-opportunity-reset>重置</button>
        </div>
        <p class="form-status" data-opportunity-status role="status" aria-live="polite"></p>
      </form>
      <div class="tool-output" data-opportunity-output aria-live="polite">
        <div class="output-placeholder">
          <p>填写左侧维度后点击“生成分析”。</p>
          <p>结果会逐项解释每个维度的含义、列出需要验证的问题和观察信号，不会给出“是否值得做”的总分。</p>
        </div>
      </div>
    </div>
  </section>`;

  // ---------------- 工具 3：未来情景规划器 ----------------
  const scDefs = [
    ['base', '基准情景', '当前趋势延续，变化平稳，没有重大意外。'],
    ['optimistic', '乐观情景', '技术突破、成本快速下降、政策与市场接受度好于预期。'],
    ['conservative', '保守情景', '进展缓慢，成本高企，需求或政策支持不足。'],
    ['shock', '高冲击情景', '突发技术变化、监管转向或外部冲击，原有假设失效。'],
  ];
  const scenariosTool = `<section class="tool-panel" id="tool-scenarios" data-tool="scenarios" role="tabpanel" aria-labelledby="tab-scenarios" hidden>
    <header class="tool-panel__head">
      <p class="tool-panel__index">工具 03</p>
      <h2 class="tool-panel__title">未来情景规划器</h2>
      <p class="tool-panel__desc">分别设想基准、乐观、保守与高冲击四种情景，写下每种情况下的技术发展、市场需求、产业影响与个人应对，再生成情景比较表。情景不是预测，而是帮助你在不确定中做准备。</p>
    </header>
    <div class="scenario-switch" role="group" aria-label="选择要填写的情景">
      ${scDefs.map((d, i) => `<button type="button" class="scenario-btn${i === 0 ? ' is-active' : ''}" data-scenario-select="${d[0]}" aria-pressed="${i === 0 ? 'true' : 'false'}">${d[1]}</button>`).join('')}
    </div>
    <p class="scenario-hint" data-scenario-hint>${scDefs[0][2]}</p>
    <div class="tool-grid-2">
      <form class="tool-form" data-scenarios-form>
        <div class="field">
          <label for="sc-topic">分析主题</label>
          <input id="sc-topic" type="text" maxlength="80" placeholder="例如：未来五年 AI 对我所在行业的影响">
        </div>
        <div class="field">
          <label for="sc-tech"><span data-sc-label="tech">技术发展</span></label>
          <textarea id="sc-tech" rows="3" placeholder="技术能力、成本、可靠性会如何变化？"></textarea>
        </div>
        <div class="field">
          <label for="sc-demand"><span data-sc-label="demand">市场需求</span></label>
          <textarea id="sc-demand" rows="3" placeholder="客户需求、付费意愿、市场结构会如何变化？"></textarea>
        </div>
        <div class="field">
          <label for="sc-industry"><span data-sc-label="industry">产业影响</span></label>
          <textarea id="sc-industry" rows="3" placeholder="哪些环节受益、哪些环节被替代？竞争格局如何？"></textarea>
        </div>
        <div class="field">
          <label for="sc-self"><span data-sc-label="self">个人应对</span></label>
          <textarea id="sc-self" rows="3" placeholder="如果这种情况发生，你准备学习什么、做什么、保留什么选择？"></textarea>
        </div>
        <div class="tool-actions">
          <button class="btn btn--primary" type="button" data-scenarios-generate>生成情景比较表</button>
          <button class="btn btn--ghost" type="button" data-scenarios-save>保存</button>
          <button class="btn btn--ghost btn--danger" type="button" data-scenarios-reset>重置</button>
        </div>
        <p class="form-status" data-scenarios-status role="status" aria-live="polite"></p>
      </form>
      <div class="tool-output">
        <div class="output-placeholder" data-scenarios-placeholder>
          <p>为四种情景填写内容后，点击“生成情景比较表”。</p>
          <p>提示：同一组问题横向对比，更容易发现“无论哪种情景都值得做”的行动。</p>
        </div>
        <div class="table-wrap" data-scenarios-output hidden></div>
      </div>
    </div>
  </section>`;

  // ---------------- 工具 4：技术成熟度观察器 ----------------
  const matQ = [
    ['q1', '这项技术是否仍主要处于研究或概念阶段？', true, '若仍以论文、实验室原理为主，说明离应用还较远。'],
    ['q2', '是否已有可重复的实验结果？', false, '可重复的实验是走出偶然发现的第一步。'],
    ['q3', '是否已有在真实或接近真实环境中运行的工程原型？', false, '原型需要在真实环境中验证，而不只是演示。'],
    ['q4', '是否具备规模化生产或部署的条件？', false, '供应链、良率、成本与交付能力决定能否规模化。'],
    ['q5', '是否已有商业部署和付费客户？', false, '真实付费是商业化的重要证据。'],
    ['q6', '是否存在持续且明确的市场需求？', false, '需求是否长期存在，决定商业化能否持续。'],
  ];
  const maturity = `<section class="tool-panel" id="tool-maturity" data-tool="maturity" role="tabpanel" aria-labelledby="tab-maturity" hidden>
    <header class="tool-panel__head">
      <p class="tool-panel__index">工具 04</p>
      <h2 class="tool-panel__title">技术成熟度观察器</h2>
      <p class="tool-panel__desc">通过六个问题，快速判断一项技术大致处于研究、实验验证、工程原型、早期商业化还是规模部署阶段。这是简化观察工具，<strong>不是官方技术成熟度（TRL）等级认证</strong>，也不评估商业价值。</p>
    </header>
    <form class="tool-form tool-form--wide" data-maturity-form>
      <fieldset class="maturity-set">
        <legend class="sr-only">技术成熟度观察问题</legend>
        ${matQ.map(([id, text], i) => `<div class="maturity-q">
          <p class="maturity-q__text"><span class="maturity-q__num">Q${i + 1}</span>${text}</p>
          <div class="segmented" role="radiogroup" aria-label="${text}">
            ${['是', '部分是', '否', '不清楚'].map(v => `<label class="segmented__opt"><input type="radio" name="mat-${id}" value="${v}" data-mat-q="${id}"><span>${v}</span></label>`).join('')}
          </div>
        </div>`).join('')}
      </fieldset>
      <div class="tool-actions">
        <button class="btn btn--primary" type="submit">查看阶段判断</button>
        <button class="btn btn--ghost" type="button" data-maturity-reset>重置</button>
      </div>
    </form>
    <div class="tool-output tool-output--full" data-maturity-output aria-live="polite">
      <div class="output-placeholder"><p>回答六个问题后，这里会显示阶段性判断、依据与仍缺少的证据。</p></div>
    </div>
  </section>`;

  // ---------------- 工具 5：产业链机会分析器 ----------------
  const chainDefs = [
    ['upstream', '上游基础技术', '基础研究、材料、算法、零部件与核心专利。'],
    ['equipment', '核心设备', '生产、测试、检测与关键工艺设备。'],
    ['midstream', '中游产品', '整机、模组、软件平台与系统集成。'],
    ['downstream', '下游应用', '主要应用行业与典型场景。'],
    ['support', '配套服务', '运维、培训、认证、金融、回收与数据服务。'],
    ['needs', '可能的新需求', '产业链扩张带来的新需求与待验证问题。'],
  ];
  const valuechain = `<section class="tool-panel" id="tool-valuechain" data-tool="valuechain" role="tabpanel" aria-labelledby="tab-valuechain" hidden>
    <header class="tool-panel__head">
      <p class="tool-panel__index">工具 05</p>
      <h2 class="tool-panel__title">产业链机会分析器</h2>
      <p class="tool-panel__desc">输入行业或技术领域，生成可编辑的产业链结构：上游基础技术、核心设备、中游产品、下游应用、配套服务与可能的新需求。内置常见领域的参考结构，生成后可自由修改与保存。</p>
    </header>
    <form class="chain-form" data-chain-form novalidate>
      <div class="field-row">
        <div class="field">
          <label for="chain-tech">行业或技术领域 <span class="req">*</span></label>
          <input id="chain-tech" type="text" list="chain-suggest" maxlength="60" placeholder="例如：人形机器人、储能、卫星互联网、半导体" required>
          <datalist id="chain-suggest">
            <option value="人形机器人"></option><option value="工业机器人"></option><option value="储能"></option>
            <option value="人工智能"></option><option value="AI 制药"></option><option value="合成生物"></option>
            <option value="卫星互联网"></option><option value="商业航天"></option><option value="半导体"></option>
            <option value="自动驾驶"></option><option value="光伏与风电"></option><option value="智能家居"></option>
          </datalist>
        </div>
        <div class="field">
          <label for="chain-product">具体产品、环节或问题（可选）</label>
          <input id="chain-product" type="text" maxlength="80" placeholder="例如：灵巧手、长时储能、冷链物流">
        </div>
      </div>
      <div class="tool-actions">
        <button class="btn btn--primary" type="submit">生成 / 更新产业链结构</button>
        <button class="btn btn--ghost" type="button" data-chain-save>保存</button>
        <button class="btn btn--ghost btn--sm" type="button" data-chain-export>导出 JSON</button>
        <button class="btn btn--ghost btn--danger" type="button" data-chain-reset>重置</button>
      </div>
      <p class="form-status" data-chain-status role="status" aria-live="polite"></p>
    </form>
    <div class="chain-grid" data-chain-output aria-live="polite">
      ${chainDefs.map(([key, label, hint]) => `<div class="chain-card">
        <label for="chain-${key}"><span class="chain-card__num" aria-hidden="true">${String(chainDefs.findIndex(c => c[0] === key) + 1).padStart(2, '0')}</span>${label}</label>
        <p class="chain-card__hint">${hint}</p>
        <textarea id="chain-${key}" data-chain-field="${key}" rows="5" placeholder="每行填写一项，可自由编辑"></textarea>
      </div>`).join('')}
    </div>
    <p class="tool-note">结构由内置模板生成，仅作起点。请结合访谈与公开资料补充、删减，并标注每一项的证据来源。</p>
  </section>`;

  // ---------------- 工具 6：未来技能规划器 ----------------
  const skills = `<section class="tool-panel" id="tool-skills" data-tool="skills" role="tabpanel" aria-labelledby="tab-skills" hidden>
    <header class="tool-panel__head">
      <p class="tool-panel__index">工具 06</p>
      <h2 class="tool-panel__title">未来技能规划器</h2>
      <p class="tool-panel__desc">根据你的当前职业、技能、目标产业与发展方向，梳理技能差距，生成推荐学习方向、90 天学习计划与实践项目建议。<strong>本工具不能准确预测未来岗位需求</strong>，建议仅作为规划起点，并结合招聘信息与一线交流验证。</p>
    </header>
    <div class="tool-grid-2">
      <form class="tool-form" data-skills-form novalidate>
        <div class="field">
          <label for="sk-job">当前职业 <span class="req">*</span></label>
          <input id="sk-job" type="text" maxlength="60" required placeholder="例如：制造业工艺工程师、财务分析师、在校学生">
        </div>
        <div class="field">
          <label for="sk-current">当前技能（用逗号或顿号分隔）</label>
          <textarea id="sk-current" rows="2" placeholder="例如：Excel、数据分析、工艺流程、跨部门沟通"></textarea>
        </div>
        <div class="field">
          <label for="sk-industry">感兴趣的产业</label>
          <select id="sk-industry">
            <option value="ai">人工智能与软件</option>
            <option value="robotics">机器人、制造与自动化</option>
            <option value="energy">能源、储能与气候科技</option>
            <option value="bio">生物科技与医疗健康</option>
            <option value="space">空间科技与未来交通</option>
            <option value="service">金融、咨询与专业服务</option>
            <option value="education">教育与公共部门</option>
          </select>
        </div>
        <div class="field">
          <label for="sk-direction">未来发展方向</label>
          <select id="sk-direction">
            <option value="deepen">本行业纵深发展</option>
            <option value="adjacent">相邻行业转型</option>
            <option value="combo">技术 + 行业复合</option>
            <option value="management">管理与协调</option>
            <option value="independent">独立顾问或自由职业</option>
          </select>
        </div>
        <div class="field">
          <label for="sk-hours">每周可投入学习时间</label>
          <select id="sk-hours">
            <option value="2">3 小时以下</option>
            <option value="4" selected>3–5 小时</option>
            <option value="8">5–10 小时</option>
            <option value="12">10 小时以上</option>
          </select>
        </div>
        <div class="tool-actions">
          <button class="btn btn--primary" type="submit">生成学习规划</button>
          <button class="btn btn--ghost" type="button" data-skills-reset>重置</button>
        </div>
      </form>
      <div class="tool-output" data-skills-output aria-live="polite">
        <div class="output-placeholder"><p>填写左侧信息后点击“生成学习规划”，结果包括技能差距、推荐学习方向、90 天计划与实践项目建议。</p></div>
      </div>
    </div>
  </section>`;

  // ---------------- 工具 7：趋势可信度检查器 ----------------
  const credQ = [
    ['q1', '信息来源是否可信、可核查（机构、媒体、作者明确）？', false],
    ['q2', '是否提供了原始数据或一手材料？', false],
    ['q3', '是否有多个独立来源交叉印证？', false],
    ['q4', '是否存在明显的商业宣传、推广或立场动机？', true],
    ['q5', '是否清楚区分事实、推断与预测？', false],
    ['q6', '是否讨论了反面证据、成本或限制？', false],
    ['q7', '是否给出了明确的时间范围？', false],
  ];
  const credibility = `<section class="tool-panel" id="tool-credibility" data-tool="credibility" role="tabpanel" aria-labelledby="tab-credibility" hidden>
    <header class="tool-panel__head">
      <p class="tool-panel__index">工具 07</p>
      <h2 class="tool-panel__title">趋势可信度检查器</h2>
      <p class="tool-panel__desc">面对一条趋势信息、报告或新闻，从来源、数据、利益动机、事实与预测区分、反面证据和时间范围七个角度检查。输出检查结果与待验证问题，帮助你决定是否继续采信。</p>
    </header>
    <form class="tool-form tool-form--wide" data-credibility-form>
      <div class="field">
        <label for="cred-claim">待检查的信息或观点（可选）</label>
        <textarea id="cred-claim" rows="2" placeholder="粘贴或概括你看到的趋势说法，例如：“某技术将在三年内全面取代现有方案”"></textarea>
      </div>
      <fieldset class="cred-set">
        <legend class="sr-only">可信度检查问题</legend>
        ${credQ.map(([id, text], i) => `<div class="cred-q">
          <p class="cred-q__text"><span class="maturity-q__num">C${i + 1}</span>${text}</p>
          <div class="segmented" role="radiogroup" aria-label="${text}">
            ${['是', '部分是', '否', '不清楚'].map(v => `<label class="segmented__opt"><input type="radio" name="cred-${id}" value="${v}" data-cred-q="${id}"><span>${v}</span></label>`).join('')}
          </div>
        </div>`).join('')}
      </fieldset>
      <div class="tool-actions">
        <button class="btn btn--primary" type="submit">检查可信度</button>
        <button class="btn btn--ghost" type="button" data-credibility-reset>重置</button>
      </div>
    </form>
    <div class="tool-output tool-output--full" data-credibility-output aria-live="polite">
      <div class="output-placeholder"><p>回答七个问题后，这里会显示逐项检查结果、综合提示与待验证问题。</p></div>
    </div>
  </section>`;

  // ---------------- 工具 8：个人未来行动路线图 ----------------
  const roadmap = `<section class="tool-panel" id="tool-roadmap" data-tool="roadmap" role="tabpanel" aria-labelledby="tab-roadmap" hidden>
    <header class="tool-panel__head">
      <p class="tool-panel__index">工具 08</p>
      <h2 class="tool-panel__title">个人未来行动路线图</h2>
      <p class="tool-panel__desc">制定未来 1 年与 3 年目标、要学习的技能、要观察的行业、要完成的项目、要建立的人际网络与每月行动计划。可勾选进度、保存、导出 JSON 与重置。</p>
    </header>
    <div class="tool-grid-2">
      <form class="tool-form" data-roadmap-form>
        <div class="field">
          <label for="rm-year1">未来 1 年目标</label>
          <textarea id="rm-year1" rows="2" placeholder="例如：完成一个数据分析项目并争取内部转岗机会"></textarea>
        </div>
        <div class="field">
          <label for="rm-year3">未来 3 年目标</label>
          <textarea id="rm-year3" rows="2" placeholder="例如：成为具备行业知识与数据能力的复合型人才"></textarea>
        </div>
        <div class="field">
          <label for="rm-skills">需要学习的技能</label>
          <textarea id="rm-skills" rows="2" placeholder="每行一项，例如：SQL、数据可视化、AI 工具使用"></textarea>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="rm-industries">需要观察的行业</label>
            <textarea id="rm-industries" rows="3" placeholder="每行一个行业"></textarea>
          </div>
          <div class="field">
            <label for="rm-network">需要建立的人际网络</label>
            <textarea id="rm-network" rows="3" placeholder="每行一类人或一个渠道"></textarea>
          </div>
        </div>
        <div class="field">
          <label for="rm-projects">需要完成的项目</label>
          <textarea id="rm-projects" rows="2" placeholder="每行一个可展示成果的项目"></textarea>
        </div>
        <div class="field">
          <label for="rm-monthly">每月行动计划（每行一项，将生成可勾选清单）</label>
          <textarea id="rm-monthly" rows="5" placeholder="例如：&#10;第 1 月：完成技能盘点，选一门基础课&#10;第 2 月：完成一个小练习并请同事反馈&#10;第 3 月：启动一个真实项目"></textarea>
        </div>
        <div class="tool-actions">
          <button class="btn btn--primary" type="submit">生成 / 更新路线图</button>
          <button class="btn btn--ghost" type="button" data-roadmap-save>保存</button>
          <button class="btn btn--ghost btn--sm" type="button" data-roadmap-export>导出 JSON</button>
          <button class="btn btn--ghost btn--danger" type="button" data-roadmap-reset>重置</button>
        </div>
        <p class="form-status" data-roadmap-status role="status" aria-live="polite"></p>
      </form>
      <div class="tool-output" data-roadmap-output aria-live="polite">
        <div class="output-placeholder"><p>填写左侧内容并点击“生成 / 更新路线图”，这里会显示你的目标、清单与进度。</p></div>
      </div>
    </div>
  </section>`;

  return `<div class="toolkit" data-toolkit>
    <div class="toolkit-note-bar"><span>本地运行</span> 所有工具的数据仅保存在当前浏览器（LocalStorage），不会上传到服务器。清除浏览器数据或更换设备前，请先使用各工具的“导出 JSON”。</div>
    ${tabBar}
    <div class="tool-panels">
      ${observer}
      ${opportunity}
      ${scenariosTool}
      ${maturity}
      ${valuechain}
      ${skills}
      ${credibility}
      ${roadmap}
    </div>
  </div>`;
}
