/* 未来视界 — 未来工具箱：八个本地交互工具 */
(function () {
  'use strict';

  var PREFIX = 'fh-tools-v1:';
  var KEY_OBSERVER = PREFIX + 'observer.records';
  var KEY_SCENARIOS = PREFIX + 'scenarios.v1';
  var KEY_CHAIN = PREFIX + 'valuechain.v1';
  var KEY_ROADMAP = PREFIX + 'roadmap.v1';

  /* ---------------- 通用辅助 ---------------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function trim(s) { return String(s == null ? '' : s).replace(/^\s+|\s+$/g, ''); }
  function nl2br(s) { return esc(s).replace(/\r?\n/g, '<br>'); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function dateStamp() {
    var d = new Date();
    return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
  }
  function fmtDateTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function nowIso() { return new Date().toISOString(); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  function toLines(text) {
    return String(text == null ? '' : text).split(/\r?\n/).map(trim).filter(function (s) { return s.length > 0; });
  }
  function splitSkills(text) {
    var seen = {};
    var out = [];
    String(text == null ? '' : text).split(/[,，、;；\n]+/).forEach(function (part) {
      var s = trim(part);
      if (!s) return;
      var k = s.toLowerCase();
      if (seen[k]) return;
      seen[k] = true;
      out.push(s);
    });
    return out;
  }

  function lsGet(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (raw == null) return fallback;
      return JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) { return false; }
  }
  function lsRemove(key) {
    try { window.localStorage.removeItem(key); } catch (e) {}
  }
  var STORAGE_WARN = '（浏览器未允许本地存储，本次修改仅在当前页面有效）';

  function downloadJson(filename, obj) {
    try {
      var blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
      if (window.navigator && window.navigator.msSaveOrOpenBlob) {
        window.navigator.msSaveOrOpenBlob(blob, filename);
        return true;
      }
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        if (a.parentNode) a.parentNode.removeChild(a);
        URL.revokeObjectURL(url);
      }, 400);
      return true;
    } catch (e) { return false; }
  }

  function setStatus(el, msg, isError) {
    if (!el) return;
    el.textContent = msg || '';
    if (isError) el.classList.add('is-error'); else el.classList.remove('is-error');
  }

  /* ---------------- 工具页签切换 ---------------- */
  function initTabs(rootEl) {
    var tabs = $$('.tool-tab', rootEl);
    var panels = $$('.tool-panel', rootEl);
    if (!tabs.length || !panels.length) return;

    var names = tabs.map(function (t) { return t.getAttribute('data-tool-tab'); });

    function activate(name, opts) {
      opts = opts || {};
      if (names.indexOf(name) < 0) return false;
      tabs.forEach(function (tab) {
        var on = tab.getAttribute('data-tool-tab') === name;
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function (panel) {
        var on = panel.getAttribute('data-tool') === name;
        if (on) panel.removeAttribute('hidden'); else panel.setAttribute('hidden', '');
      });
      if (opts.hash && window.history && window.history.replaceState) {
        try { window.history.replaceState(null, '', '#tool-' + name); } catch (e) {}
      }
      if (opts.scroll) {
        var panel = panels.filter(function (p) { return p.getAttribute('data-tool') === name; })[0];
        if (panel && panel.scrollIntoView) {
          window.setTimeout(function () {
            try { panel.scrollIntoView({ block: 'start' }); } catch (e) { panel.scrollIntoView(); }
          }, 0);
        }
      }
      return true;
    }

    function nameFromHash() {
      var h = '';
      try { h = decodeURIComponent(window.location.hash || ''); } catch (e) { h = window.location.hash || ''; }
      h = h.replace(/^#/, '');
      if (!h) return null;
      if (h.indexOf('tab-') === 0) h = h.slice(4);
      else if (h.indexOf('tool-') === 0) h = h.slice(5);
      return names.indexOf(h) >= 0 ? h : null;
    }

    tabs.forEach(function (tab, idx) {
      tab.addEventListener('click', function () {
        activate(tab.getAttribute('data-tool-tab'), { hash: true });
      });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'Right') next = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'Left') next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next === null) return;
        e.preventDefault();
        var target = tabs[next];
        target.focus();
        activate(target.getAttribute('data-tool-tab'), { hash: true });
      });
    });

    var initial = nameFromHash();
    if (initial) activate(initial, { scroll: true });

    window.addEventListener('hashchange', function () {
      var n = nameFromHash();
      if (n) activate(n, { scroll: true });
    });
  }

  /* ======================================================================
     工具 1：趋势观察记录器
     ====================================================================== */
  function initObserver(rootEl) {
    var form = $('[data-observer-form]', rootEl);
    if (!form) return;
    var listEl = $('[data-observer-list]', rootEl);
    var countEl = $('[data-observer-count]', rootEl);
    var statusEl = $('[data-observer-status]', rootEl);
    var searchEl = $('[data-observer-search]', rootEl);
    var submitBtn = $('[data-observer-submit]', rootEl);
    var idEl = $('#obs-id');
    var nameEl = $('#obs-name');
    var dateEl = $('#obs-date');
    var fieldEl = $('#obs-field');
    var signalEl = $('#obs-signal');
    var sourceEl = $('#obs-source');
    var judgmentEl = $('#obs-judgment');
    var uncertaintyEl = $('#obs-uncertainty');
    var watchEl = $('#obs-watch');

    var records = lsGet(KEY_OBSERVER, []);
    if (!Array.isArray(records)) records = [];
    records = records.filter(function (r) { return r && typeof r === 'object' && r.id; });

    function persist() {
      return lsSet(KEY_OBSERVER, records);
    }
    function resetForm() {
      form.reset();
      idEl.value = '';
      submitBtn.textContent = '保存记录';
      dateEl.value = todayStr();
      [nameEl, signalEl].forEach(function (el) {
        el.classList.remove('is-invalid');
        el.removeAttribute('aria-invalid');
      });
    }
    function sortedRecords() {
      return records.slice().sort(function (a, b) {
        var ta = new Date(a.createdAt || 0).getTime() || 0;
        var tb = new Date(b.createdAt || 0).getTime() || 0;
        return tb - ta;
      });
    }
    function itemHtml(r) {
      var meta = [];
      if (r.date) meta.push('观察日期：' + esc(r.date));
      if (r.field) meta.push('领域：' + esc(r.field));
      meta.push('更新于 ' + esc(fmtDateTime(r.updatedAt || r.createdAt)));

      var rows = '';
      var fields = [
        ['变化信号', r.signal],
        ['信息来源', r.source],
        ['当前判断', r.judgment],
        ['不确定性', r.uncertainty],
        ['后续观察', r.watch]
      ];
      fields.forEach(function (f) {
        if (trim(f[1])) {
          rows += '<p class="record-item__row"><strong>' + f[0] + '：</strong>' + nl2br(trim(f[1])) + '</p>';
        }
      });

      return '<li class="record-item" data-record-id="' + esc(r.id) + '">' +
        '<div class="record-item__head">' +
          '<p class="record-item__title">' + esc(r.name) + '</p>' +
          '<div class="record-item__actions">' +
            '<button type="button" class="mini-btn" data-observer-edit="' + esc(r.id) + '" aria-label="编辑记录：' + esc(r.name) + '">编辑</button>' +
            '<button type="button" class="mini-btn mini-btn--danger" data-observer-delete="' + esc(r.id) + '" aria-label="删除记录：' + esc(r.name) + '">删除</button>' +
          '</div>' +
        '</div>' +
        '<p class="record-item__meta">' + meta.join(' · ') + '</p>' +
        rows +
        '</li>';
    }
    function render() {
      var q = trim(searchEl ? searchEl.value : '').toLowerCase();
      var sorted = sortedRecords();
      var visible = sorted;
      if (q) {
        visible = sorted.filter(function (r) {
          var hay = [r.name, r.field, r.signal, r.source, r.judgment, r.uncertainty, r.watch, r.date].join(' ').toLowerCase();
          return hay.indexOf(q) >= 0;
        });
      }
      listEl.innerHTML = visible.map(itemHtml).join('');

      if (!sorted.length) {
        countEl.textContent = '还没有记录。填写左侧表单，保存第一条趋势观察。';
      } else if (!visible.length) {
        countEl.textContent = '没有找到匹配“' + trim(searchEl.value) + '”的记录（共 ' + sorted.length + ' 条）。';
      } else if (q) {
        countEl.textContent = '显示 ' + visible.length + ' / ' + sorted.length + ' 条匹配记录。';
      } else {
        countEl.textContent = '共 ' + sorted.length + ' 条记录（仅保存在本浏览器）。';
      }
    }
    function findRecord(id) {
      for (var i = 0; i < records.length; i++) {
        if (records[i].id === id) return records[i];
      }
      return null;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = trim(nameEl.value);
      var signal = trim(signalEl.value);
      var ok = true;
      if (!name) {
        nameEl.classList.add('is-invalid'); nameEl.setAttribute('aria-invalid', 'true'); ok = false;
      } else {
        nameEl.classList.remove('is-invalid'); nameEl.removeAttribute('aria-invalid');
      }
      if (!signal) {
        signalEl.classList.add('is-invalid'); signalEl.setAttribute('aria-invalid', 'true'); ok = false;
      } else {
        signalEl.classList.remove('is-invalid'); signalEl.removeAttribute('aria-invalid');
      }
      if (!ok) {
        setStatus(statusEl, '请填写趋势名称与变化信号（带 * 的必填项）。', true);
        if (!name) nameEl.focus(); else signalEl.focus();
        return;
      }

      var editingId = idEl.value;
      var stamp = nowIso();
      var saved;
      if (editingId && findRecord(editingId)) {
        saved = findRecord(editingId);
        saved.name = name;
        saved.date = dateEl.value;
        saved.field = fieldEl.value;
        saved.signal = signal;
        saved.source = trim(sourceEl.value);
        saved.judgment = trim(judgmentEl.value);
        saved.uncertainty = trim(uncertaintyEl.value);
        saved.watch = trim(watchEl.value);
        saved.updatedAt = stamp;
      } else {
        saved = {
          id: uid(),
          name: name,
          date: dateEl.value,
          field: fieldEl.value,
          signal: signal,
          source: trim(sourceEl.value),
          judgment: trim(judgmentEl.value),
          uncertainty: trim(uncertaintyEl.value),
          watch: trim(watchEl.value),
          createdAt: stamp,
          updatedAt: stamp
        };
        records.push(saved);
      }
      var okStore = persist();
      resetForm();
      render();
      if (editingId) {
        setStatus(statusEl, '已更新记录“' + name + '”。' + (okStore ? '' : STORAGE_WARN), !okStore);
      } else {
        setStatus(statusEl, '已保存记录“' + name + '”。' + (okStore ? '' : STORAGE_WARN), !okStore);
      }
      nameEl.focus();
    });

    var clearBtn = $('[data-observer-clear]', rootEl);
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        resetForm();
        setStatus(statusEl, '已清空表单。', false);
        nameEl.focus();
      });
    }

    listEl.addEventListener('click', function (e) {
      var editBtn = e.target.closest ? e.target.closest('[data-observer-edit]') : null;
      var delBtn = e.target.closest ? e.target.closest('[data-observer-delete]') : null;
      if (editBtn) {
        var rec = findRecord(editBtn.getAttribute('data-observer-edit'));
        if (!rec) return;
        idEl.value = rec.id;
        nameEl.value = rec.name || '';
        dateEl.value = rec.date || '';
        fieldEl.value = rec.field || fieldEl.options[0].value;
        signalEl.value = rec.signal || '';
        sourceEl.value = rec.source || '';
        judgmentEl.value = rec.judgment || '';
        uncertaintyEl.value = rec.uncertainty || '';
        watchEl.value = rec.watch || '';
        submitBtn.textContent = '更新记录';
        setStatus(statusEl, '正在编辑“' + rec.name + '”，修改后点击“更新记录”。', false);
        if (nameEl.scrollIntoView) {
          try { nameEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) { nameEl.scrollIntoView(); }
        }
        nameEl.focus();
        nameEl.select();
      } else if (delBtn) {
        var id = delBtn.getAttribute('data-observer-delete');
        var target = findRecord(id);
        if (!target) return;
        if (!window.confirm('确定删除记录“' + target.name + '”吗？此操作无法撤销。')) return;
        records = records.filter(function (r) { return r.id !== id; });
        if (idEl.value === id) resetForm();
        var okStore = persist();
        render();
        setStatus(statusEl, '已删除记录“' + target.name + '”。' + (okStore ? '' : STORAGE_WARN), !okStore);
      }
    });

    if (searchEl) searchEl.addEventListener('input', render);

    var exportBtn = $('[data-observer-export]', rootEl);
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        if (!records.length) {
          setStatus(statusEl, '还没有可导出的记录。', true);
          return;
        }
        var payload = {
          tool: 'observer',
          site: '未来视界 Future Horizons',
          exportedAt: nowIso(),
          count: records.length,
          records: sortedRecords()
        };
        var okDl = downloadJson('future-horizons-observer-' + dateStamp() + '.json', payload);
        setStatus(statusEl, okDl ? '已导出 ' + records.length + ' 条记录为 JSON 文件。' : '导出失败：当前浏览器不支持文件下载。', !okDl);
      });
    }

    var clearAllBtn = $('[data-observer-clear-all]', rootEl);
    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', function () {
        if (!records.length) {
          setStatus(statusEl, '当前没有记录可清空。', false);
          return;
        }
        if (!window.confirm('确定清空全部 ' + records.length + ' 条趋势观察记录吗？此操作无法撤销，建议先“导出 JSON”。')) return;
        records = [];
        lsRemove(KEY_OBSERVER);
        resetForm();
        if (searchEl) searchEl.value = '';
        render();
        setStatus(statusEl, '已清空全部记录。', false);
      });
    }

    resetForm();
    render();
  }

  /* ======================================================================
     工具 2：趋势机会评估器
     ====================================================================== */
  var OP_DIMS = [
    {
      key: 'maturity', label: '技术成熟度',
      notes: [
        '技术路径尚未收敛，距离可交付产品通常还有较长周期，需关注实验室结果能否被复现。',
        '关键原理已在受控条件下得到验证，但稳定性、一致性与真实环境表现仍待检验。',
        '可在真实或接近真实场景中运行，下一步瓶颈通常在成本、可靠性与可复制交付。',
        '已有付费客户，需观察客户是否复购、部署能否复制，以及单位经济模型是否改善。',
        '技术已进入规模应用，竞争重点转向成本、效率、渠道、服务与生态。'
      ],
      questions: [
        '该技术是否已有可重复的原理验证或同行评议结果？当前时间表是否偏乐观？',
        '实验能否在真实环境中复现？稳定性与良率如何？',
        '原型能否在真实场景连续运行？故障率、维护成本与交付周期是多少？',
        '早期客户是否续约或复购？单客户交付成本是否在下降？',
        '规模化后的毛利率与交付效率如何？增长是否依赖补贴或少数大客户？'
      ],
      signals: [
        '跟踪论文、专利与实验室合作动态，观察是否从概念走向可重复实验。',
        '关注试点公告、技术指标与第三方测试结果是否一致。',
        '留意首批客户名称、验收报告与真实运行时长。',
        '观察复购、增购、续约率与交付周期的变化。',
        '关注价格走势、行业集中度与头部企业毛利率变化。'
      ]
    },
    {
      key: 'demand', label: '市场需求',
      notes: [
        '使用者痛点与预算尚未被验证，早期访谈与付费意愿测试比继续打磨技术更关键。',
        '已有特定人群愿意尝试，需判断这是细分刚需还是暂时好奇，以及能否扩展到更广人群。',
        '问题真实存在但客户预算受限，需要关注替代方案价格、付费模式与价值量化。',
        '客户愿意为解决方案付费，后续关注预算持续性、采购周期与竞争者的进入。',
        '需求与预算都较确定，但需核实采购决策链、预算周期，以及热潮退去后需求是否仍在。'
      ],
      questions: [
        '谁最可能为它付费？你是否与至少 5 位潜在用户直接交流过？',
        '早期使用者为什么愿意尝试？是解决刚需还是出于新鲜感？',
        '客户的预算从哪里来？与现有方案相比，节省或增收能否量化？',
        '付费客户的决策周期多长？预算是否可持续？',
        '如果价格上涨或补贴退坡，需求是否依然存在？'
      ],
      signals: [
        '记录用户访谈中反复出现的痛点，以及他们目前如何解决。',
        '关注早期用户数量、留存与口碑传播是否增长。',
        '留意招投标、采购公告与预算科目中是否出现相关条目。',
        '跟踪付费客户数、客单价与续费率变化。',
        '观察行业采购规模、替代方案价格与客户预算周期。'
      ]
    },
    {
      key: 'cost', label: '成本变化',
      notes: [
        '当前成本可能限制规模化应用，需判断成本是暂时性（规模、供应链）还是结构性。',
        '降本速度温和，需观察学习曲线是否持续，以及是否足以打开新场景。',
        '成本不再是主要变量，竞争焦点可能转向性能、体验、渠道或服务。',
        '降本正在打开此前不经济的场景，需观察降本来源是否可持续、红利是否被上游截留。',
        '降本能迅速扩大市场，但也可能压低单价与利润，需关注价值捕获环节而非只看需求增长。'
      ],
      questions: [
        '成本高企主要来自规模不足，还是技术路线本身？',
        '过去 2–3 年单位成本下降了多少？依据是什么？',
        '在哪些场景下，成本已不再是客户决策的主要障碍？',
        '降本来自技术进步、规模效应还是补贴？是否可持续？',
        '降本红利有多少留在自己环节，有多少被客户或竞争者拿走？'
      ],
      signals: [
        '跟踪关键原材料、核心零部件与能耗价格变化。',
        '收集厂商公开报价、招投标价格与单位成本数据。',
        '关注客户是否开始把价格而非性能作为主要比较维度。',
        '留意产能扩张、供应链本地化或新工艺量产消息。',
        '观察行业单价、毛利率与上下游议价能力的变化。'
      ]
    },
    {
      key: 'comm', label: '商业化进度',
      notes: [
        '商业模式尚未验证，需先回答谁付费、为何付费、付多少。',
        '多为试点或示范项目，需区分真实付费与补贴、关系驱动的试点。',
        '已有付费验证，需关注客户集中度、续约率与交付成本。',
        '需求得到一定验证，需观察增长是否依赖补贴或大客户、毛利能否随规模改善。',
        '模式已跑通，后进入者需要回答差异化与切入位置的问题。'
      ],
      questions: [
        '有没有人为类似方案付过费？哪怕是小额或手工服务？',
        '试点项目是客户自费还是补贴驱动？复购意愿如何？',
        '付费客户有多少家？集中度如何？交付是否依赖大量定制？',
        '收入增长来自新客户还是老客户增购？毛利是否随规模改善？',
        '盈利来自主营业务，还是补贴或其他收入？'
      ],
      signals: [
        '关注首批付费客户公告与合同金额，而非只看合作意向。',
        '留意试点转为正式采购的比例与周期。',
        '跟踪客户数量、客单价、续约率与交付团队规模。',
        '关注收入增速、毛利率与经营性现金流变化。',
        '留意补贴退坡或大客户流失后的收入表现。'
      ]
    },
    {
      key: 'infra', label: '基础设施',
      notes: [
        '配套（供应链、算力、电力、标准、人才）缺口大，可能拖慢落地，也可能本身就是机会所在。',
        '关键配套正在建设中，需观察建设进度、投资主体与时间表。',
        '部分环节已经可用，瓶颈环节可能决定整体节奏。',
        '配套基本就绪，先发者正在形成规模优势，后来者需要找到细分切口。',
        '基础设施不再是约束，差异化更多来自应用、数据与服务。'
      ],
      questions: [
        '哪些关键配套（供应链、算力、电力、标准、人才）缺失？谁在补？',
        '在建项目的投资规模与预计投产时间是什么？',
        '现有配套中，哪个环节最容易成为瓶颈？',
        '配套完善后，先发者是否已形成成本或生态优势？',
        '基础设施成熟后，价值是否会从设施转向应用与服务？'
      ],
      signals: [
        '跟踪关键设备、材料与人才的供给和价格。',
        '关注重大基础设施投资、开工与投产时间表。',
        '留意交付延期、排队或产能利用率等瓶颈信号。',
        '观察头部企业的产能布局与长期协议。',
        '关注应用层公司数量与软件、服务收入占比。'
      ]
    },
    {
      key: 'comp', label: '竞争程度',
      notes: [
        '竞争者少可能是蓝海，也可能是需求尚未被验证；先确认需求与付费是否真实存在。',
        '窗口期存在，但需判断壁垒来自哪里、能否被快速复制。',
        '格局未定，需明确自身差异化与目标客户。',
        '需关注价格、获客成本与毛利压力，寻找细分场景或成本优势。',
        '利润空间通常被压缩，除非有显著的技术、成本或渠道优势，否则容易陷入消耗战。'
      ],
      questions: [
        '没有竞争是因为需求不存在，还是因为门槛高、市场太早？',
        '现有竞争者的壁垒是什么？能否被快速复制？',
        '目标客户目前选择谁？切换成本高不高？',
        '价格战是否已经出现？获客成本与毛利趋势如何？',
        '在过度竞争中，谁能靠成本、技术或渠道活下来？'
      ],
      signals: [
        '统计新进入者数量与融资情况。',
        '关注竞品价格、功能与客户案例的更新频率。',
        '留意客户对现有方案的不满与替换原因。',
        '跟踪行业价格、获客成本与销售人员流动。',
        '观察行业并购、退出与盈利分化情况。'
      ]
    },
    {
      key: 'reg', label: '监管影响',
      notes: [
        '合规风险高，落地路径与时间表高度依赖政策变化。',
        '需持续跟踪政策方向，预留合规成本与替代方案。',
        '监管暂不构成主要变量，但仍需关注行业标准与地方规则。',
        '政策可能加速需求与投资，但也需判断红利是否可持续、是否引发一哄而上。',
        '需区分政策信号与实际执行，关注补贴退坡后的真实需求。'
      ],
      questions: [
        '哪些法规直接限制或禁止该应用？政策是否有松动迹象？',
        '监管方向是趋严还是趋于明确？征求意见稿与试点政策有哪些？',
        '行业标准与地方规则是否可能改变？',
        '政策支持的具体形式是什么？补贴、试点还是政府采购？',
        '政策支持是否伴随考核指标与执行细则？退坡时间表如何？'
      ],
      signals: [
        '关注立法、监管处罚与行业禁令新闻。',
        '跟踪征求意见稿、试点名单与标准制定进展。',
        '留意行业协会与地方政府的规范文件。',
        '观察财政补贴、税收优惠与政府采购规模。',
        '关注政策文件中的时间表、考核指标与退坡机制。'
      ]
    },
    {
      key: 'self', label: '自身能力和资源',
      notes: [
        '进入门槛较高，可先通过小项目、合作或学习来降低试错成本。',
        '有一定认知但缺少作品与资源，适合从低成本实验开始验证。',
        '已有可迁移能力，需明确与目标机会之间的具体差距。',
        '具备可验证的能力或资源，可考虑更直接的切入点。',
        '需判断优势是否与机会的关键成功因素匹配，以及能否持续。'
      ],
      questions: [
        '你缺乏哪些关键知识、技能或资源？可以通过什么方式补齐？',
        '你是否做过与目标机会相关的小项目或作品？',
        '你的哪些经验可以迁移？还缺哪几块关键拼图？',
        '你的优势能被谁验证？有没有潜在合作者或客户愿意背书？',
        '你的优势是否匹配该机会的关键成功因素？是否可能被平台或大客户挤压？'
      ],
      signals: [
        '用一个月完成一个最小学习任务，检验兴趣与学习速度。',
        '争取一次小额付费或真实用户反馈，验证能力与市场需求。',
        '与 3 位目标领域的从业者交流，对照自己的能力差距。',
        '记录主动找上门的合作与咨询机会。',
        '定期复盘：你的优势是否仍在增值，是否形成了作品与口碑。'
      ]
    }
  ];

  function getSelectChoice(sel) {
    var opt = sel.options[sel.selectedIndex];
    var raw = opt ? opt.textContent : '';
    return {
      value: parseInt(sel.value, 10) || 1,
      text: trim(raw.replace(/^\s*\d+\s*·\s*/, ''))
    };
  }

  function initOpportunity(rootEl) {
    var form = $('[data-opportunity-form]', rootEl);
    if (!form) return;
    var outputEl = $('[data-opportunity-output]', rootEl);
    var statusEl = $('[data-opportunity-status]', rootEl);
    var nameEl = $('#opp-name');
    var placeholderHtml = outputEl ? outputEl.innerHTML : '';

    function build(choices, name) {
      var dimsHtml = '';
      var uncertainties = [];
      var questions = [];
      var signals = [];

      OP_DIMS.forEach(function (dim) {
        var ch = choices[dim.key];
        var idx = Math.max(1, Math.min(5, ch.value)) - 1;
        dimsHtml += '<li>' +
          '<strong>' + dim.label + '</strong>' +
          '<span class="op-choice">你的选择：' + ch.value + ' 分 · ' + esc(ch.text) + '</span>' +
          '<span class="op-note">' + dim.notes[idx] + '</span>' +
          '</li>';
        questions.push(dim.questions[idx]);
        signals.push(dim.signals[idx]);
      });

      var g = function (k) { return choices[k].value; };

      if (g('maturity') <= 2) uncertainties.push('技术成熟度仍偏低：关键性能能否在真实环境中稳定复现，以及何时达到可交付水平。');
      if (g('demand') <= 2) uncertainties.push('需求验证不足：付费意愿与预算是否真实存在，还是主要来自访谈中的礼貌性认可。');
      if (g('comm') <= 2) uncertainties.push('商业模式尚未验证：谁付费、付多少、能否复购，仍缺少真实交易数据。');
      if (g('cost') <= 2) uncertainties.push('成本走势：当前成本偏高是暂时性的还是结构性的，降本速度能否匹配客户预期。');
      if (g('infra') <= 2) uncertainties.push('基础设施进度：关键配套能否按时、按成本到位。');
      if (g('comp') === 1) uncertainties.push('低竞争的两面性：几乎无人进入既可能是蓝海，也可能是需求尚未被验证。');
      if (g('comp') >= 4) uncertainties.push('竞争格局：激烈竞争可能压缩利润空间，需关注价格战与获客成本。');
      if (g('reg') <= 2) uncertainties.push('监管不确定性：政策方向、合规成本与时间表可能显著改变落地节奏。');
      if (g('self') <= 2) uncertainties.push('自身能力缺口：从当前积累到可交付能力之间，需要多长的学习与实践周期。');
      if (g('maturity') >= 4 && g('comm') <= 2) uncertainties.push('技术进度快于商业化：“技术可行”并不等于“客户愿意付费”，需留意落地节奏。');
      if (g('maturity') <= 2 && g('demand') >= 4) uncertainties.push('需求强于技术供给：需关注技术瓶颈何时缓解，以及现有替代方案是否已足够好。');
      if (g('comp') >= 4 && g('cost') >= 4) uncertainties.push('降本与激烈竞争同时出现：市场可能扩大，但利润容易被竞争压缩。');

      uncertainties.push('以上分析基于你对 8 个维度的主观判断，关键假设可能随新信息而变化。');
      questions.push('如果 12 个月后回看，哪些证据会让你推翻当前判断？');
      questions.push('你目前掌握的信息中，哪些是可核查的事实，哪些只是他人的推断或预测？');
      signals.push('跟踪头部公司与新进入者的关键公告、融资与产品发布。');
      signals.push('每季度复盘一次：哪些假设被证实或被推翻，依据是什么？');

      function list(items) {
        return '<ul>' + items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul>';
      }

      var safeName = trim(name);
      return '<h3 class="result-title">分维度机会分析' + (safeName ? '：' + esc(safeName) : '') + '</h3>' +
        '<p class="result-lead">以下内容仅根据你填写的 8 个维度生成，用于梳理判断和发现问题。<strong>本工具不计算总分，也不判断该机会是否值得投入</strong>；请把每一条都当作待验证的假设。</p>' +
        '<ul class="op-dim">' + dimsHtml + '</ul>' +
        '<div class="op-block"><h4>关键不确定因素</h4>' + list(uncertainties) + '</div>' +
        '<div class="op-block"><h4>需要进一步验证的问题</h4>' + list(questions) + '</div>' +
        '<div class="op-block"><h4>建议观察的信号</h4>' + list(signals) + '</div>';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var choices = {};
      OP_DIMS.forEach(function (dim) {
        var sel = $('#opp-' + dim.key);
        choices[dim.key] = getSelectChoice(sel);
      });
      outputEl.innerHTML = build(choices, nameEl ? nameEl.value : '');
      setStatus(statusEl, '已生成分维度分析（不计算总分）。', false);
    });

    var resetBtn = $('[data-opportunity-reset]', rootEl);
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        if (nameEl) nameEl.value = '';
        outputEl.innerHTML = placeholderHtml;
        setStatus(statusEl, '已重置。', false);
      });
    }
  }

  /* ======================================================================
     工具 3：未来情景规划器
     ====================================================================== */
  var SC_DEFS = [
    ['base', '基准情景', '当前趋势延续，变化平稳，没有重大意外。'],
    ['optimistic', '乐观情景', '技术突破、成本快速下降、政策与市场接受度好于预期。'],
    ['conservative', '保守情景', '进展缓慢，成本高企，需求或政策支持不足。'],
    ['shock', '高冲击情景', '突发技术变化、监管转向或外部冲击，原有假设失效。']
  ];
  var SC_FIELDS = [
    ['tech', '技术发展'],
    ['demand', '市场需求'],
    ['industry', '产业影响'],
    ['self', '个人应对']
  ];

  function initScenarios(rootEl) {
    var panel = $('[data-tool="scenarios"]', rootEl);
    if (!panel) return;
    var form = $('[data-scenarios-form]', panel);
    var selectBtns = $$('[data-scenario-select]', panel);
    var hintEl = $('[data-scenario-hint]', panel);
    var topicEl = $('#sc-topic');
    var outputEl = $('[data-scenarios-output]', panel);
    var placeholderEl = $('[data-scenarios-placeholder]', panel);
    var statusEl = $('[data-scenarios-status]', panel);
    var placeholderHtml = placeholderEl ? placeholderEl.innerHTML : '';

    function blankFields() { return { tech: '', demand: '', industry: '', self: '' }; }
    function blankData() {
      return { base: blankFields(), optimistic: blankFields(), conservative: blankFields(), shock: blankFields() };
    }
    function normalizeState(raw) {
      var s = { topic: '', active: 'base', data: blankData() };
      if (!raw || typeof raw !== 'object') return s;
      s.topic = typeof raw.topic === 'string' ? raw.topic : '';
      var activeOk = SC_DEFS.some(function (d) { return d[0] === raw.active; });
      s.active = activeOk ? raw.active : 'base';
      if (raw.data && typeof raw.data === 'object') {
        SC_DEFS.forEach(function (d) {
          var src = raw.data[d[0]] || {};
          SC_FIELDS.forEach(function (f) {
            s.data[d[0]][f[0]] = typeof src[f[0]] === 'string' ? src[f[0]] : '';
          });
        });
      }
      return s;
    }

    var state = normalizeState(lsGet(KEY_SCENARIOS, null));

    function fieldEl(key) { return $('#sc-' + key); }
    function saveCurrentToState() {
      state.topic = topicEl ? topicEl.value : '';
      SC_FIELDS.forEach(function (f) {
        var el = fieldEl(f[0]);
        state.data[state.active][f[0]] = el ? el.value : '';
      });
    }
    function updateLabels() {
      var def = SC_DEFS.filter(function (d) { return d[0] === state.active; })[0] || SC_DEFS[0];
      SC_FIELDS.forEach(function (f) {
        var lab = $('[data-sc-label="' + f[0] + '"]', form);
        if (lab) lab.textContent = def[1] + ' · ' + f[1];
      });
      if (hintEl) hintEl.textContent = def[1] + '：' + def[2];
    }
    function fillForm() {
      selectBtns.forEach(function (btn) {
        var on = btn.getAttribute('data-scenario-select') === state.active;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (topicEl) topicEl.value = state.topic || '';
      SC_FIELDS.forEach(function (f) {
        var el = fieldEl(f[0]);
        if (el) el.value = state.data[state.active][f[0]] || '';
      });
      updateLabels();
    }
    function hasAnyContent() {
      if (trim(state.topic)) return true;
      return SC_DEFS.some(function (d) {
        return SC_FIELDS.some(function (f) { return trim(state.data[d[0]][f[0]]); });
      });
    }
    function cellHtml(text) {
      var t = trim(text);
      if (!t) return '<span class="op-choice">（未填写）</span>';
      return nl2br(t);
    }
    function renderTable() {
      var head = '<tr><th scope="col">维度</th>' + SC_DEFS.map(function (d) {
        return '<th scope="col">' + esc(d[1]) + '</th>';
      }).join('') + '</tr>';
      var rows = SC_FIELDS.map(function (f) {
        return '<tr><th scope="row">' + esc(f[1]) + '</th>' + SC_DEFS.map(function (d) {
          return '<td>' + cellHtml(state.data[d[0]][f[0]]) + '</td>';
        }).join('') + '</tr>';
      }).join('');
      var topic = trim(state.topic);
      var caption = '四种情景比较' + (topic ? '：' + esc(topic) : '');
      outputEl.innerHTML = '<table class="compare-table"><caption class="sr-only">' + caption + '</caption>' +
        '<thead>' + head + '</thead><tbody>' + rows + '</tbody></table>';
      if (placeholderEl) placeholderEl.hidden = true;
      outputEl.hidden = false;
    }
    function clearTable() {
      outputEl.innerHTML = '';
      outputEl.hidden = true;
      if (placeholderEl) {
        placeholderEl.hidden = false;
        placeholderEl.innerHTML = placeholderHtml;
      }
    }

    selectBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-scenario-select');
        if (next === state.active) return;
        saveCurrentToState();
        state.active = next;
        fillForm();
        var def = SC_DEFS.filter(function (d) { return d[0] === next; })[0] || SC_DEFS[0];
        setStatus(statusEl, '已切换到“' + def[1] + '”，已填内容保留在内存中，别忘了点击“保存”。', false);
      });
    });

    $('[data-scenarios-generate]', panel).addEventListener('click', function () {
      saveCurrentToState();
      if (!hasAnyContent()) {
        setStatus(statusEl, '请至少在一个情景中填写内容，再生成比较表。', true);
        return;
      }
      renderTable();
      var okStore = lsSet(KEY_SCENARIOS, state);
      setStatus(statusEl, '已生成情景比较表，并保存到本浏览器。' + (okStore ? '' : STORAGE_WARN), !okStore);
    });

    $('[data-scenarios-save]', panel).addEventListener('click', function () {
      saveCurrentToState();
      if (!hasAnyContent()) {
        setStatus(statusEl, '还没有可保存的内容。', true);
        return;
      }
      var okStore = lsSet(KEY_SCENARIOS, state);
      setStatus(statusEl, okStore ? '已保存到本浏览器。' : '浏览器未允许本地存储，内容仅保留在当前页面。', !okStore);
    });

    $('[data-scenarios-reset]', panel).addEventListener('click', function () {
      if (hasAnyContent() && !window.confirm('确定重置全部四种情景吗？未导出的内容将丢失。')) return;
      state = normalizeState(null);
      lsRemove(KEY_SCENARIOS);
      fillForm();
      clearTable();
      setStatus(statusEl, '已重置。', false);
    });

    fillForm();
    if (hasAnyContent()) renderTable();
  }

  /* ======================================================================
     工具 4：技术成熟度观察器
     ====================================================================== */
  var MAT_QS = [
    { id: 'q1', text: '这项技术是否仍主要处于研究或概念阶段？', rev: true },
    { id: 'q2', text: '是否已有可重复的实验结果？' },
    { id: 'q3', text: '是否已有在真实或接近真实环境中运行的工程原型？' },
    { id: 'q4', text: '是否具备规模化生产或部署的条件？' },
    { id: 'q5', text: '是否已有商业部署和付费客户？' },
    { id: 'q6', text: '是否存在持续且明确的市场需求？' }
  ];
  var MAT_STAGES = [
    { title: '研究 / 概念阶段', desc: '技术主要停留在论文、原理或概念验证阶段，离工程化和商业化还有较长距离。下一步的关键是获得可重复的实验结果。' },
    { title: '实验验证阶段', desc: '已有可重复的实验结果，但尚未看到在真实环境中运行的工程原型。下一步的关键是走出实验室，在接近真实的条件下验证稳定性。' },
    { title: '工程原型阶段', desc: '已有在真实或接近真实环境中运行的工程原型，但尚未形成商业部署。下一步的关键是可靠性、成本与可复制交付。' },
    { title: '早期商业化阶段', desc: '已有商业部署或付费客户，进入早期商业化。下一步的关键是复购、单位经济模型与可复制扩张。' },
    { title: '规模部署阶段', desc: '已具备规模化条件，并有商业部署与付费客户。下一步需关注竞争格局、毛利变化与需求的持续性。' }
  ];
  var MAT_MISSING = {
    q2: '尚未看到“可重复的实验结果”的确证',
    q3: '尚未看到“在真实或接近真实环境中运行的工程原型”',
    q4: '尚未确认“规模化生产或部署条件”（供应链、良率、成本、交付）',
    q5: '尚未确认“商业部署与付费客户”',
    q6: '尚未确认“持续且明确的市场需求”'
  };
  var MAT_SUPPORT = {
    q2: 'Q2 已有可重复的实验结果，支持“实验验证阶段”及以上的判断。',
    q3: 'Q3 已有真实或接近真实环境中的工程原型，支持“工程原型阶段”及以上的判断。',
    q4: 'Q4 已具备规模化生产或部署条件，是走向规模部署的重要基础。',
    q5: 'Q5 已有商业部署和付费客户，说明技术进入了真实市场检验。',
    q6: 'Q6 存在持续且明确的市场需求，为商业化提供需求基础。'
  };

  function initMaturity(rootEl) {
    var panel = $('[data-tool="maturity"]', rootEl);
    if (!panel) return;
    var form = $('[data-maturity-form]', panel);
    var outputEl = $('[data-maturity-output]', panel);
    if (!form || !outputEl) return;
    var placeholderHtml = outputEl.innerHTML;

    function answers() {
      var out = {};
      MAT_QS.forEach(function (q) {
        var checked = $('input[name="mat-' + q.id + '"]:checked', form);
        out[q.id] = checked ? checked.value : '';
      });
      return out;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = answers();
      var answeredCount = MAT_QS.filter(function (q) { return a[q.id]; }).length;
      if (!answeredCount) {
        outputEl.innerHTML = '<p class="form-status is-error">请至少回答一个问题，再查看阶段判断。</p>';
        var first = $('input[data-mat-q]', form);
        if (first) first.focus();
        return;
      }

      var yes = function (v) { return v === '是'; };
      var part = function (v) { return v === '部分是'; };
      var stage;
      if ((yes(a.q4) && yes(a.q5)) || (yes(a.q5) && yes(a.q6) && part(a.q4))) {
        stage = 4;
      } else if (yes(a.q5) || (part(a.q5) && (yes(a.q3) || yes(a.q4)))) {
        stage = 3;
      } else if (yes(a.q3) || (part(a.q3) && yes(a.q2))) {
        stage = 2;
      } else if (yes(a.q2) || part(a.q2)) {
        stage = 1;
      } else {
        stage = 0;
      }

      var support = [];
      if (yes(a.q1)) support.push('Q1 显示该技术仍主要处于研究或概念阶段。');
      else if (part(a.q1)) support.push('Q1 显示该技术部分仍处于研究或概念阶段。');
      ['q2', 'q3', 'q4', 'q5', 'q6'].forEach(function (id) {
        if (yes(a[id])) support.push(MAT_SUPPORT[id]);
        else if (part(a[id])) {
          support.push(id.toUpperCase() + ' 回答“部分是”，说明已有部分基础，但仍不稳定、不完整或尚未被验证。');
        }
      });

      var conflicts = [];
      if (yes(a.q1) && stage >= 1) {
        conflicts.push('Q1 回答“是”（仍主要处于研究或概念阶段），但其他回答显示已有超出研究阶段的证据，存在矛盾，建议复核后再下结论。');
      }
      if (a.q1 === '否' && stage === 0) {
        conflicts.push('Q1 回答“否”（认为已不处于研究阶段），但缺少可重复实验、原型或商业化的正向证据，暂按“研究 / 概念阶段”保守判断。');
      }

      var missing = [];
      ['q2', 'q3', 'q4', 'q5', 'q6'].forEach(function (id) {
        if (!yes(a[id])) {
          var ans = a[id] || '未回答';
          missing.push(MAT_MISSING[id] + '（当前回答：' + ans + '）。');
        }
      });
      if (!a.q1 || a.q1 === '不清楚' || a.q1 === '部分是') {
        missing.push('Q1 尚未确认“是否仍主要处于研究或概念阶段”（当前回答：' + (a.q1 || '未回答') + '）。');
      }
      var unanswered = MAT_QS.filter(function (q) { return !a[q.id]; }).length;
      var unclear = MAT_QS.filter(function (q) { return a[q.id] === '不清楚'; }).length;
      if (unanswered || unclear) {
        missing.push('有 ' + (unanswered + unclear) + ' 个问题回答为“不清楚”或未回答，判断可能随新证据改变。');
      }

      var answersHtml = MAT_QS.map(function (q, i) {
        var v = a[q.id];
        return '<li>Q' + (i + 1) + ' ' + esc(q.text) + ' —— <strong>' + esc(v || '未回答') + '</strong></li>';
      }).join('');

      outputEl.innerHTML =
        '<div class="stage-result">' +
          '<p class="stage-result__label">阶段性判断 · 简化观察，不是官方 TRL 认证</p>' +
          '<h3 class="stage-result__title">' + esc(MAT_STAGES[stage].title) + '</h3>' +
          '<p>' + esc(MAT_STAGES[stage].desc) + '</p>' +
          (stage === 4 && !yes(a.q4) ? '<p>说明：没有确认“具备规模化生产或部署条件”，严格来说也可能仍处于早期商业化后期，建议核实产能与交付能力。</p>' : '') +
        '</div>' +
        '<div class="result-section"><h3>判断依据</h3>' +
          (support.length ? '<ul>' + support.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' : '<p>没有回答为“是”或“部分是”的正向证据，因此暂按研究 / 概念阶段判断。</p>') +
        '</div>' +
        '<div class="result-section"><h3>仍缺少的证据与需复核之处</h3>' +
          (conflicts.length || missing.length ? '<ul>' + conflicts.concat(missing).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' : '<p>六个问题均有明确正向回答，未见明显证据缺口。仍建议用第三方测试与客户案例交叉验证。</p>') +
        '</div>' +
        '<div class="result-section"><h3>你的回答记录</h3><ul>' + answersHtml + '</ul></div>' +
        '<p class="tool-note">本结果由简化规则根据你的回答生成，不等同于官方技术成熟度（TRL）等级认证，也不评估商业价值或投资价值。</p>';
    });

    var resetBtn = $('[data-maturity-reset]', panel);
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        outputEl.innerHTML = placeholderHtml;
      });
    }
  }

  /* ======================================================================
     工具 5：产业链机会分析器
     ====================================================================== */
  var CHAIN_KEYS = ['upstream', 'equipment', 'midstream', 'downstream', 'support', 'needs'];
  var CHAIN_PRODUCT_HINTS = {
    upstream: '与“{product}”直接相关的基础材料、核心算法或零部件（待补充）',
    equipment: '“{product}”专用生产、测试或检测设备（待补充）',
    midstream: '“{product}”的产品化、模组化或系统集成（待补充）',
    downstream: '“{product}”的典型应用场景与首批客户（待补充）',
    support: '围绕“{product}”的运维、培训、认证或数据服务（待补充）',
    needs: '“{product}”规模化落地还缺什么？谁愿意付费？（待验证）'
  };
  var CHAIN_RULES = [
    ['humanoid', ['人形机器人', '人形', '双足']],
    ['industrial', ['工业机器人', '机械臂', '协作机器人', '六轴', '机器人']],
    ['aipharma', ['ai制药', 'ai 制药', '药物发现', '新药研发', '创新药', '制药']],
    ['synbio', ['合成生物', '生物制造', '发酵']],
    ['satellite', ['卫星互联网', '卫星通信', '低轨', '星座', '卫星']],
    ['space', ['商业航天', '运载火箭', '火箭', '航天', '发射服务']],
    ['storage', ['储能', '电池', '液流', '钠电', '锂电']],
    ['solarwind', ['光伏', '风电', '太阳能', '风机', '新能源发电']],
    ['semiconductor', ['半导体', '芯片', '晶圆', '集成电路', '封装']],
    ['autonomous', ['自动驾驶', '智能驾驶', '智驾', 'robotaxi', '无人驾驶']],
    ['ai', ['人工智能', 'ai', '大模型', '智能体', '机器学习', '生成式']],
    ['smarthome', ['智能家居', '智能家电', '全屋智能', '家居']]
  ];
  var CHAIN_TPL = {
    humanoid: {
      label: '人形机器人',
      fields: {
        upstream: ['高扭矩密度电机与关节模组', '精密减速器（行星、谐波等）', '力矩与视觉传感器', '轻量化结构材料（镁铝合金、碳纤维）', '运动控制与具身智能算法', '高能量密度电池与电源管理'],
        equipment: ['关节模组装配与测试设备', '电机绕线、充磁与检测设备', '减速器精密加工与检测设备', '整机耐久与可靠性测试台', '仿真与数据采集训练系统', '精密结构件加工设备'],
        midstream: ['整机设计与总装', '灵巧手与末端执行器', '运动控制与导航系统', '具身智能模型与数据平台', '核心零部件模组供应', '行业解决方案集成'],
        downstream: ['汽车与 3C 制造产线', '仓储物流搬运与分拣', '危险环境巡检与作业', '科研与教育实验室', '商业服务与导览场景', '家庭服务（中长期探索）'],
        support: ['数据采集与标注服务', '真机训练场与租赁', '维修保养与备件', '安全认证与标准检测', '技能培训与开发者社区', '融资租赁与保险'],
        needs: ['低成本高可靠关节模组', '高质量真机操作数据', '长时间续航与散热方案', '安全人机协作标准', '规模化量产工艺与良率', '可复制的场景落地方法']
      }
    },
    industrial: {
      label: '工业机器人',
      fields: {
        upstream: ['伺服电机与驱动器', '精密减速器', '运动控制器与芯片', '力觉与视觉传感器', '工业软件与算法', '铸件与精密加工件'],
        equipment: ['精密加工与铸造设备', '电机与减速器测试设备', '机器人整机装配线', '可靠性测试与标定设备', '视觉标定与检测设备'],
        midstream: ['多关节机器人本体', 'SCARA 与协作机器人', '控制器与示教系统', '行业工艺软件包', '自动化产线与系统集成'],
        downstream: ['汽车及零部件制造', '3C 电子与半导体', '金属加工与焊接', '食品与医药包装', '物流分拣与码垛', '新能源电池制造'],
        support: ['系统集成与产线改造', '维保、备件与再制造', '操作与编程培训', '安全评估与认证', '融资租赁', '二手设备交易'],
        needs: ['容易部署的免编程方案', '协作机器人的安全与成本平衡', '工艺数据与 AI 结合', '中小企业的低成本自动化', '核心部件自主可控', '设备互联与预测性维护']
      }
    },
    storage: {
      label: '储能',
      fields: {
        upstream: ['锂、钠、钒等矿产与材料', '正负极材料', '电解液与隔膜', '功率半导体与芯片', '结构件与热管理材料', '电池回收原料'],
        equipment: ['电极涂布与卷绕设备', '电芯装配与化成分容设备', '模组与 PACK 产线', '储能变流器（PCS）制造设备', '温控与消防设备', '检测与认证设备'],
        midstream: ['电芯与电池模组', 'PACK 与储能系统集成', '储能变流器（PCS）', '电池管理系统（BMS）与能量管理系统（EMS）', '温控与消防系统', 'EPC 工程与电站运营'],
        downstream: ['发电侧新能源配储', '电网侧调峰调频', '工商业用户侧储能', '家庭储能', '通信基站与数据中心备电', '微电网与离网场景'],
        support: ['电站运维与检测', '电池回收与梯次利用', '保险与安全认证', '碳资产与电力交易服务', '安装与培训', '融资租赁'],
        needs: ['更低度电成本与更高循环寿命', '长时储能技术路线验证', '本质安全与消防方案', '电池全生命周期溯源', '电力市场化交易机制', '回收利用经济性']
      }
    },
    ai: {
      label: '人工智能',
      fields: {
        upstream: ['算力芯片（GPU、ASIC 等）', '存储与高速互连', '云计算与数据中心', '数据采集、清洗与标注', '大模型与基础算法', '开发框架与工具链'],
        equipment: ['晶圆制造与先进封装设备', '服务器整机制造', '数据中心供配电与液冷设备', '网络交换设备', '测试与验证设备'],
        midstream: ['基础大模型', '云算力与 MaaS 平台', 'AI 开发平台与中间件', '行业模型与解决方案', 'AI 应用与智能体产品'],
        downstream: ['金融与保险', '制造与供应链', '医疗与生命科学', '零售与营销', '教育与内容', '政务与公共服务'],
        support: ['企业咨询与实施', '模型评测与安全审计', '数据合规与治理', 'AI 培训与认证', '算力交易与运营', '行业社区与媒体'],
        needs: ['更低推理成本与能耗', '高质量、合规的行业数据', 'AI 应用效果的可衡量性', '智能体的可靠性与权限治理', '中小企业可负担的部署方案', '专业人才与组织流程改造']
      }
    },
    aipharma: {
      label: 'AI 制药',
      fields: {
        upstream: ['生物医学数据与文献知识库', '靶点发现与组学数据', '分子模拟与物理计算', 'AI 算法与模型', '云计算与算力', '实验试剂与耗材'],
        equipment: ['高通量实验与自动化工作站', '冷冻电镜与结构解析设备', '测序与质谱设备', '实验室自动化与机器人', '化合物库管理设备'],
        midstream: ['AI 药物发现平台', '靶点与先导化合物筛选服务', '临床前研究 CRO', '临床试验设计与患者招募', '生物标志物与伴随诊断', '自研或合作药物管线'],
        downstream: ['大型制药企业研发合作', '生物科技公司', '高校与科研院所', '临床研究机构', '真实世界研究与药物警戒'],
        support: ['数据标注与生物信息分析', '湿实验验证服务', '算力租赁', '监管与合规咨询', '技术转让与许可', '专业投资与孵化'],
        needs: ['高质量、可复现的实验数据', '干湿实验闭环能力', 'AI 预测结果的可验证性', '临床成功率与研发效率的实际提升证据', '数据隐私与知识产权归属', '复合型人才']
      }
    },
    synbio: {
      label: '合成生物',
      fields: {
        upstream: ['基因合成与测序', '菌株与酶库', '生物基原料与培养基', '基因编辑与代谢通路设计', '生物信息与 AI 设计工具', '发酵辅料'],
        equipment: ['高通量筛选与自动化培养设备', '生物反应器与发酵罐', '分离纯化设备', '冻干与制剂设备', '在线检测与过程分析设备'],
        midstream: ['菌株构建与改造服务', '发酵工艺开发与放大', '生物基材料', '生物基化学品', '蛋白质与酶制剂', '食品配料与营养品'],
        downstream: ['化工与材料', '食品与饮料', '医药与化妆品', '农业与饲料', '纺织与消费品', '能源与环保'],
        support: ['中试放大与代工生产（CDMO）', '检测认证与法规咨询', '菌种保藏与知识产权', '工艺安全评估', '绿色认证与碳核算', '产业基金与孵化器'],
        needs: ['从实验室到量产的放大工艺', '低成本原料与培养基', '菌株稳定性与知识产权保护', '生物基产品的成本竞争力', '监管审批与公众接受度', '规模化产能与订单匹配']
      }
    },
    satellite: {
      label: '卫星互联网',
      fields: {
        upstream: ['卫星平台与载荷芯片', '相控阵天线与射频器件', '星间激光通信', '火箭发射与入轨服务', '地面站与测控设备', '频率与轨道资源'],
        equipment: ['卫星总装与测试设备', '环境试验设备', '火箭制造与发射设施', '地面终端生产设备', '测控与运控系统'],
        midstream: ['卫星制造与批产', '星座运营', '发射服务', '地面终端与网关', '网络运营与流量服务', '卫星应用解决方案'],
        downstream: ['偏远地区宽带接入', '航空航海与应急通信', '能源与海洋作业', '物联网与车联网', '政府与公共服务通信', '大众消费终端'],
        support: ['测控运维与保险', '终端安装与售后', '频谱协调与合规', '发射保险与融资', '应用开发与集成', '行业培训'],
        needs: ['更低成本的卫星批产与发射', '终端成本下降与易用性', '频谱与轨道协调', '星座组网与运维能力', '可持续的商业模式', '空间碎片治理']
      }
    },
    space: {
      label: '商业航天',
      fields: {
        upstream: ['火箭发动机与关键部件', '航天级芯片与电子元器件', '复合材料与特种金属', '卫星平台与载荷', '推进剂与地面保障', '测控与导航资源'],
        equipment: ['火箭总装与测试设施', '发动机试车台', '卫星 AIT 与试验设备', '发射场与回收设施', '地面测控天线'],
        midstream: ['运载火箭研制与发射', '商业卫星制造', '星座建设与运营', '亚轨道与太空实验服务', '太空旅游探索', '地面应用系统'],
        downstream: ['遥感数据与行业应用', '卫星通信与互联网', '导航增强与位置服务', '科研与教育载荷', '气象与防灾减灾', '商业深空探测探索'],
        support: ['发射保险与金融', '测控与数据服务', '检测认证与质量体系', '航天供应链服务', '人才培养与科普', '发射场地服务'],
        needs: ['可重复使用降低发射成本', '高频次发射与可靠性平衡', '卫星量产能力', '下游数据变现', '民营企业的资质与融资', '太空交通与碎片管理']
      }
    },
    semiconductor: {
      label: '半导体',
      fields: {
        upstream: ['硅片与化合物半导体材料', '光刻胶与电子特气', '靶材与湿电子化学品', 'EDA 工具与 IP 核', '半导体设备零部件', '封装基板与材料'],
        equipment: ['光刻、刻蚀、薄膜沉积设备', '离子注入与热处理设备', '清洗与 CMP 设备', '量测与检测设备', '封装与测试设备'],
        midstream: ['芯片设计（Fabless）', '晶圆制造（Foundry）', 'IDM', '封装与测试（OSAT）', '功率半导体与模拟芯片', '存储芯片'],
        downstream: ['消费电子与通信', '汽车电子与工业控制', '人工智能与数据中心', '物联网与智能家居', '医疗与航空航天', '新能源与电力电子'],
        support: ['设备维护与零部件服务', 'EDA 与设计服务', '失效分析与可靠性测试', '人才培训', '产业投资与并购', '供应链物流'],
        needs: ['先进制程与封装技术突破', '关键设备与材料本地化', 'EDA 工具生态', '高端芯片设计人才', '车规与工业级可靠性验证', '产能周期与供应链协同']
      }
    },
    autonomous: {
      label: '自动驾驶',
      fields: {
        upstream: ['车规级 AI 芯片', '激光雷达、毫米波雷达与摄像头', '高精度地图与定位', '线控底盘与执行器', '自动驾驶算法与数据回流', '车载操作系统与中间件'],
        equipment: ['传感器标定与检测设备', '域控制器与计算平台', '整车测试与仿真设备', '数据采集与标注设施', '车规认证检测设备'],
        midstream: ['自动驾驶软件与算法', '域控制器与计算平台', 'Robotaxi 运营平台', '辅助驾驶方案', '物流与配送方案', '车路云一体化系统'],
        downstream: ['乘用车辅助驾驶与自动驾驶', 'Robotaxi 出行服务', '干线物流与港口矿山', '末端配送与环卫', '公共交通与园区接驳', '农业与工程机械'],
        support: ['数据标注与仿真测试', '保险与事故责任', '高精度地图更新', '安全评估与认证', '运营维护与充电', '法规咨询与培训'],
        needs: ['长尾场景的数据与算法', '车规级芯片与传感器降本', '安全验证与责任界定', '规模化运营的单车经济模型', '高精地图与法规适配', '公众接受度']
      }
    },
    solarwind: {
      label: '光伏与风电',
      fields: {
        upstream: ['硅料与硅片', '银浆、边框与胶膜', '玻璃与背板', '风机叶片、齿轮箱与发电机', '稀土永磁材料', '塔筒与海缆'],
        equipment: ['拉晶、切片与电池片设备', '组件封装与检测设备', '风机整机装配与测试设备', '叶片模具与制造设备', '海上风电安装与施工设备'],
        midstream: ['硅片、电池片与组件', '逆变器与储能系统', '陆上风机与海上风机', '光伏支架与跟踪系统', '风电场与光伏电站开发', '智能运维系统'],
        downstream: ['集中式光伏电站', '分布式屋顶光伏', '陆上与海上风电场', '源网荷储一体化', '绿氢与绿氨', '工商业能源管理'],
        support: ['电站运维与清洗', '检测认证与保险', '退役组件与叶片回收', '绿色电力交易与碳资产', '投融资与电站资产交易', '安装培训'],
        needs: ['更高效率与更低度电成本', '储能与电网消纳', '退役设备回收', '海上风电施工与运维能力', '电力市场化交易', '供应链价格协同']
      }
    },
    smarthome: {
      label: '智能家居',
      fields: {
        upstream: ['芯片与模组（Wi-Fi、蓝牙、Matter）', '传感器', '面板、结构件与电机', '语音识别与 AI 算法', '云平台与操作系统', '电池与电源'],
        equipment: ['模组贴片与组装设备', '整机装配与老化测试设备', '检测认证设备', '模具与注塑设备', '无线性能测试设备'],
        midstream: ['智能音箱与中控屏', '智能门锁与安防', '智能照明与开关', '智能家电', '扫地机器人与服务机器人', '全屋智能解决方案与平台'],
        downstream: ['家庭用户与前装市场', '房地产与家装', '酒店与公寓', '养老与照护', '商用办公空间', '运营商与宽带增值服务'],
        support: ['安装调试与全屋设计', '品类互联与生态开放', '售后维修与备件', '数据安全与隐私合规', '内容与服务订阅', '装修渠道培训'],
        needs: ['跨品牌互联互通（Matter 等）', '隐私与数据安全', '更自然的语音与智能体交互', '老年人与无障碍体验', '设备长期维护与升级', '合理的付费与订阅模式']
      }
    },
    generic: {
      label: '通用产业链框架',
      fields: {
        upstream: ['关键原材料与零部件', '核心算法、软件或专利', '基础研究与实验设施', '核心元器件与芯片', '数据资源与数据集'],
        equipment: ['生产制造设备', '测试、检测与量测设备', '自动化产线与工装夹具', '实验与研发设备', '关键工艺设备'],
        midstream: ['核心部件与模组', '整机或主要产品', '软件平台与系统', '系统集成与解决方案', '代工与制造服务'],
        downstream: ['工业与制造企业', '消费与商业客户', '政府与公共服务', '能源与交通', '医疗与教育', '农业与环保'],
        support: ['运维与售后服务', '培训与咨询', '检测认证与标准', '金融与保险', '物流与供应链服务', '回收与再制造'],
        needs: ['成本下降与规模化路径', '关键技术与供应链风险', '客户付费意愿与商业模式', '标准与监管要求', '人才供给', '配套基础设施']
      }
    }
  };

  function matchChainKey(tech, product) {
    var hay = (tech + ' ' + product).toLowerCase();
    for (var i = 0; i < CHAIN_RULES.length; i++) {
      var rule = CHAIN_RULES[i];
      for (var j = 0; j < rule[1].length; j++) {
        if (hay.indexOf(rule[1][j]) >= 0) return rule[0];
      }
    }
    return null;
  }

  function initValuechain(rootEl) {
    var panel = $('[data-tool="valuechain"]', rootEl);
    if (!panel) return;
    var form = $('[data-chain-form]', panel);
    if (!form) return;
    var techEl = $('#chain-tech');
    var productEl = $('#chain-product');
    var statusEl = $('[data-chain-status]', panel);
    var fieldEls = $$('[data-chain-field]', panel);

    var state = { tech: '', product: '', fields: {} };

    function readFields() {
      var f = {};
      fieldEls.forEach(function (el) {
        f[el.getAttribute('data-chain-field')] = el.value;
      });
      return f;
    }
    function writeFields(fields) {
      fieldEls.forEach(function (el) {
        var key = el.getAttribute('data-chain-field');
        el.value = fields && typeof fields[key] === 'string' ? fields[key] : (Array.isArray(fields && fields[key]) ? fields[key].join('\n') : '');
      });
    }
    function normalizeSaved(raw) {
      if (!raw || typeof raw !== 'object') return null;
      var s = { tech: typeof raw.tech === 'string' ? raw.tech : '', product: typeof raw.product === 'string' ? raw.product : '', fields: {} };
      var src = raw.fields && typeof raw.fields === 'object' ? raw.fields : {};
      CHAIN_KEYS.forEach(function (k) {
        if (typeof src[k] === 'string') s.fields[k] = src[k];
        else if (Array.isArray(src[k])) s.fields[k] = src[k].join('\n');
        else s.fields[k] = '';
      });
      return s;
    }
    function hasContent() {
      return !!(trim(techEl.value) || trim(productEl.value) || fieldEls.some(function (el) { return trim(el.value); }));
    }
    function collect() {
      state.tech = trim(techEl.value);
      state.product = trim(productEl ? productEl.value : '');
      state.fields = readFields();
      return state;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var tech = trim(techEl.value);
      var product = trim(productEl ? productEl.value : '');
      if (!tech) {
        techEl.classList.add('is-invalid');
        techEl.setAttribute('aria-invalid', 'true');
        setStatus(statusEl, '请填写行业或技术领域。', true);
        techEl.focus();
        return;
      }
      techEl.classList.remove('is-invalid');
      techEl.removeAttribute('aria-invalid');

      var key = matchChainKey(tech, product);
      var tpl = CHAIN_TPL[key || 'generic'];
      var fields = {};
      CHAIN_KEYS.forEach(function (k) {
        var lines = (tpl.fields[k] || []).slice();
        if (product) {
          lines.push((CHAIN_PRODUCT_HINTS[k] || '').replace('{product}', product));
        }
        fields[k] = lines.join('\n');
      });
      writeFields(fields);
      state = { tech: tech, product: product, fields: readFields() };
      if (key) {
        setStatus(statusEl, '已生成“' + tpl.label + '”的产业链参考结构，可继续编辑并保存。', false);
      } else {
        setStatus(statusEl, '未找到“' + tech + '”的专用模板，已生成通用产业链框架，请结合资料补充。', false);
      }
    });

    var saveBtn = $('[data-chain-save]', panel);
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        var s = collect();
        if (!hasContent()) {
          setStatus(statusEl, '还没有可保存的内容。请先填写领域或生成结构。', true);
          return;
        }
        var okStore = lsSet(KEY_CHAIN, { tech: s.tech, product: s.product, fields: s.fields, savedAt: nowIso() });
        setStatus(statusEl, okStore ? '已保存“' + (s.tech || '未命名领域') + '”的产业链分析到本浏览器。' : '浏览器未允许本地存储，内容仅保留在当前页面。' + STORAGE_WARN, !okStore);
      });
    }

    var exportBtn = $('[data-chain-export]', panel);
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        if (!hasContent()) {
          setStatus(statusEl, '还没有可导出的内容。', true);
          return;
        }
        var s = collect();
        var payload = {
          tool: 'valuechain',
          site: '未来视界 Future Horizons',
          exportedAt: nowIso(),
          tech: s.tech,
          product: s.product,
          fields: s.fields,
          note: '结构由内置模板生成，仅作起点；请结合访谈与公开资料补充、删减，并标注每一项的证据来源。'
        };
        var okDl = downloadJson('future-horizons-valuechain-' + dateStamp() + '.json', payload);
        setStatus(statusEl, okDl ? '已导出产业链分析为 JSON 文件。' : '导出失败：当前浏览器不支持文件下载。', !okDl);
      });
    }

    var resetBtn = $('[data-chain-reset]', panel);
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (hasContent() && !window.confirm('确定重置产业链分析吗？未导出的修改将丢失。')) return;
        form.reset();
        writeFields({});
        techEl.classList.remove('is-invalid');
        techEl.removeAttribute('aria-invalid');
        state = { tech: '', product: '', fields: {} };
        lsRemove(KEY_CHAIN);
        setStatus(statusEl, '已重置。', false);
      });
    }

    var saved = normalizeSaved(lsGet(KEY_CHAIN, null));
    if (saved && (saved.tech || saved.product || CHAIN_KEYS.some(function (k) { return trim(saved.fields[k]); }))) {
      techEl.value = saved.tech;
      if (productEl) productEl.value = saved.product;
      writeFields(saved.fields);
      state = saved;
      setStatus(statusEl, '已载入上次保存的产业链分析，可继续编辑。', false);
    }
  }

  /* ======================================================================
     工具 6：未来技能规划器
     ====================================================================== */
  var SK_INDUSTRIES = {
    ai: {
      label: '人工智能与软件',
      skills: ['Python 与数据处理', '机器学习基础与模型评估', '大模型与智能体应用开发', '云平台与 MLOps', '提示词与 AI 工作流设计', 'AI 产品需求分析'],
      projects: [
        '用公开数据集完成一个端到端的分析或预测小项目，写清数据来源、指标与局限。',
        '用大模型接口或智能体工具为一个小流程做自动化，并记录效果与失败案例。'
      ]
    },
    robotics: {
      label: '机器人、制造与自动化',
      skills: ['机器人学与运动控制基础', 'PLC 与工业自动化', '机器视觉与传感器融合', 'ROS 或仿真工具', '工业数据分析', '产线集成与项目管理'],
      projects: [
        '用仿真工具搭建一个简单的机器人运动控制或视觉识别任务，并记录参数与结果。',
        '为一条模拟产线做节拍与瓶颈分析，提出可验证的自动化改造建议。'
      ]
    },
    energy: {
      label: '能源、储能与气候科技',
      skills: ['电力系统与储能基础', '能源数据分析', '电池与储能技术通识', '碳核算与 ESG 基础', '项目经济性测算', '电力市场与政策'],
      projects: [
        '用公开数据做一个区域发电或用电的简单分析，并对比不同储能配置情景。',
        '为一个小型园区或家庭做用能与光伏的经济性测算，标注全部假设。'
      ]
    },
    bio: {
      label: '生物科技与医疗健康',
      skills: ['生物医学基础与实验设计', '生物信息与数据分析', 'AI 辅助药物研发通识', '临床与法规基础', '研发项目管理', '科学文献检索与解读'],
      projects: [
        '复现一篇公开论文的数据分析流程或可视化，并写出自己的解读。',
        '梳理一个疾病领域或药物靶点的公开研发进展，形成带来源的摘要。'
      ]
    },
    space: {
      label: '空间科技与未来交通',
      skills: ['航天与卫星系统通识', '遥感与地理信息数据处理', '通信与网络基础', '嵌入式与软件', '项目管理与质量体系', '空天数据应用'],
      projects: [
        '用公开遥感或地理数据完成一个小型分析地图或应用。',
        '整理一份卫星通信或遥感应用的市场与产业链结构分析，并标注来源。'
      ]
    },
    service: {
      label: '金融、咨询与专业服务',
      skills: ['行业研究与数据分析', '财务建模与商业分析', 'AI 工具与自动化流程', '咨询方法与结构化表达', '客户与项目管理', '合规与风险管理'],
      projects: [
        '选一个行业做一次结构化解构报告，并给出 3 个可验证的假设。',
        '用 AI 工具自动化一个重复性分析流程，并评估其准确性与局限。'
      ]
    },
    education: {
      label: '教育与公共部门',
      skills: ['课程设计与学习科学', 'AI 教学工具应用', '数据分析与学习评估', '数字化内容制作', '教育政策与项目管理', '跨学科协作'],
      projects: [
        '设计一份融入 AI 工具的小型课程方案，并进行试讲或模拟评估。',
        '用公开数据做一份学习效果或教育资源的分析报告。'
      ]
    }
  };
  var SK_DIRECTIONS = {
    deepen: {
      label: '本行业纵深发展',
      skills: ['行业前沿跟踪', '复杂问题解决', '专业认证或资质', '带教与知识沉淀'],
      project: '围绕当前职业，把一个真实工作问题做成可量化的改进案例。'
    },
    adjacent: {
      label: '相邻行业转型',
      skills: ['可迁移能力梳理', '目标行业基础知识', '跨部门协作', '求职与转岗准备'],
      project: '完成一个目标行业的入门级小项目，并访谈 2–3 位从业者验证认知。'
    },
    combo: {
      label: '技术 + 行业复合',
      skills: ['行业场景理解', 'AI 或数据工具应用', '端到端项目交付', '跨界沟通与翻译能力'],
      project: '做一个“行业 + 数字工具”的小项目，明确你独有的复合价值。'
    },
    management: {
      label: '管理与协调',
      skills: ['项目与团队管理', '预算与资源协调', '跨部门沟通', '目标拆解与复盘'],
      project: '主导一次跨角色的小型协作，记录目标、分工、风险与复盘。'
    },
    independent: {
      label: '独立顾问或自由职业',
      skills: ['个人品牌与作品集', '客户获取与商务谈判', '定价与合同基础', '财务与时间管理'],
      project: '尝试提供一次小额付费或志愿的专业服务，验证需求与交付流程。'
    }
  };
  var SK_HOURS = {
    '2': { label: '每周 3 小时以下', hours: 3 },
    '4': { label: '每周 3–5 小时', hours: 4 },
    '8': { label: '每周 5–10 小时', hours: 8 },
    '12': { label: '每周 10 小时以上', hours: 12 }
  };

  function findSkillOverlap(rec, currentSkills) {
    var r = rec.toLowerCase().replace(/\s+/g, '');
    var tokens = rec.match(/[A-Za-z][A-Za-z0-9+#.]{1,}/g) || [];
    for (var i = 0; i < currentSkills.length; i++) {
      var orig = currentSkills[i];
      var c = orig.toLowerCase().replace(/\s+/g, '');
      if (!c) continue;
      if (r.indexOf(c) >= 0 || c.indexOf(r) >= 0) return orig;
      for (var j = 0; j < r.length - 1; j++) {
        var bg = r.slice(j, j + 2);
        if (/^[\u4e00-\u9fff]{2}$/.test(bg) && c.indexOf(bg) >= 0) return orig;
      }
      for (var k = 0; k < c.length - 1; k++) {
        var cbg = c.slice(k, k + 2);
        if (/^[\u4e00-\u9fff]{2}$/.test(cbg) && r.indexOf(cbg) >= 0) return orig;
      }
      for (var t = 0; t < tokens.length; t++) {
        if (c.indexOf(tokens[t].toLowerCase()) >= 0) return orig;
      }
    }
    return '';
  }

  function initSkills(rootEl) {
    var panel = $('[data-tool="skills"]', rootEl);
    if (!panel) return;
    var form = $('[data-skills-form]', panel);
    if (!form) return;
    var outputEl = $('[data-skills-output]', panel);
    var placeholderHtml = outputEl.innerHTML;
    var jobEl = $('#sk-job');
    var currentEl = $('#sk-current');
    var industryEl = $('#sk-industry');
    var directionEl = $('#sk-direction');
    var hoursEl = $('#sk-hours');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var job = trim(jobEl.value);
      if (!job) {
        jobEl.classList.add('is-invalid');
        jobEl.setAttribute('aria-invalid', 'true');
        outputEl.innerHTML = '<p class="form-status is-error">请先填写当前职业，再生成学习规划。</p>';
        jobEl.focus();
        return;
      }
      jobEl.classList.remove('is-invalid');
      jobEl.removeAttribute('aria-invalid');

      var ind = SK_INDUSTRIES[industryEl.value] || SK_INDUSTRIES.ai;
      var dir = SK_DIRECTIONS[directionEl.value] || SK_DIRECTIONS.deepen;
      var hrs = SK_HOURS[hoursEl.value] || SK_HOURS['4'];
      var currentSkills = splitSkills(currentEl.value);
      var recommended = ind.skills.slice();

      var matched = [];
      var gaps = [];
      recommended.forEach(function (rec) {
        var hit = findSkillOverlap(rec, currentSkills);
        if (hit) matched.push({ rec: rec, by: hit }); else gaps.push(rec);
      });

      var currentTags = currentSkills.length
        ? '<div class="skill-tags">' + currentSkills.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div>'
        : '<p>你还没有填写当前技能。</p>';

      var gapHtml;
      if (!currentSkills.length) {
        gapHtml = '<p>你还没有填写当前技能，暂时无法做对照。建议先列出 3–5 项你认为最熟练的技能，再重新生成。</p>' +
          '<p><strong>待你核对的方向：</strong></p><div class="skill-tags">' + recommended.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div>';
      } else {
        gapHtml = '';
        if (matched.length) {
          gapHtml += '<p><strong>可能有相关基础（按字面关键词粗略匹配，需你自行确认）：</strong></p><div class="skill-tags">' +
            matched.map(function (m) { return '<span>' + esc(m.rec) + '（相关：' + esc(m.by) + '）</span>'; }).join('') + '</div>';
        }
        if (gaps.length) {
          gapHtml += '<p><strong>建议优先补齐或确认：</strong></p><div class="skill-tags">' +
            gaps.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div>';
        } else {
          gapHtml += '<p>推荐方向都能与当前技能找到字面关联，建议把重点放在实战与作品上；如果某些方向只是“听说过”，仍应列为待补齐。</p>';
        }
        gapHtml += '<p class="tool-note">匹配只按字面关键词粗略判断，不能替代你对真实能力的评估。请对每个方向问自己：我是否能独立完成一个可展示的作品？</p>';
      }

      var focusPool = gaps.length ? gaps : recommended;
      var focusCount = hrs.hours <= 3 ? 1 : 2;
      var focus = focusPool.slice(0, focusCount);
      var focusText = focus.join('、');

      var phase1 = [
        '确定优先方向：' + focusText + (hrs.hours <= 3 ? '（时间有限，建议一次只聚焦 1 个方向）' : '（可同时推进 1–2 个方向，避免贪多）') + '。',
        '把学习时间固定下来：' + hrs.label + '，拆成每周 2–3 次、每次至少 45 分钟。',
        '完成一门入门课程或官方文档的系统学习，并用自己的话写下要点。',
        '加入 1 个相关社区，或找到 1 位可以请教的从业者。'
      ];
      var phase2 = [
        '完成 1 个小型练习或复现项目，写下目标、步骤、结果与遇到的问题。',
        '把练习成果整理成可展示的文档、代码或作品说明。',
        '找 1–2 位同行或前辈给出具体反馈，并据此修改。',
        '用 AI 工具辅助检索与练习，但关键结论要独立验证。'
      ];
      var phase3 = [
        '围绕“' + ind.label + '”完成 1 个可展示的小项目，具体主题可参考下方“实践项目建议”。',
        '在简历、作品集或内部分享中呈现这个项目，并记录他人反馈。',
        '对照 3–5 份目标岗位招聘描述，逐条核对技能与经验要求。',
        '复盘 90 天的投入与产出，决定下一阶段继续深入还是调整方向。'
      ];
      var phase4 = [
        '每月至少花 1 小时回看目标岗位与行业变化，更新技能清单。',
        '每季度完成一个难度略高的项目，或主动承担一项更有挑战的任务。',
        '把学到的内容沉淀为笔记、分享或作品，形成可验证的积累。'
      ];

      function phaseHtml(title, items) {
        return '<div class="plan-phase"><h4>' + esc(title) + '</h4><ul>' +
          items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul></div>';
      }
      function tagHtml(list) {
        return '<div class="skill-tags">' + list.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div>';
      }

      var projects = ind.projects.concat([dir.project]);

      outputEl.innerHTML =
        '<h3 class="result-title">90 天学习规划：' + esc(job) + '</h3>' +
        '<p class="result-lead">目标产业：' + esc(ind.label) + ' · 发展方向：' + esc(dir.label) + ' · 学习节奏：' + esc(hrs.label) + '。<strong>本工具不能准确预测未来岗位需求</strong>，以下规划仅作为起点，请结合招聘信息与一线交流验证。</p>' +
        '<div class="result-section"><h3>你填写的当前技能</h3>' + currentTags + '</div>' +
        '<div class="result-section"><h3>技能差距</h3>' + gapHtml + '</div>' +
        '<div class="result-section"><h3>推荐学习方向</h3>' +
          '<p><strong>' + esc(ind.label) + '：</strong></p>' + tagHtml(recommended) +
          '<p><strong>' + esc(dir.label) + '：</strong></p>' + tagHtml(dir.skills) +
        '</div>' +
        '<div class="result-section"><h3>90 天学习计划</h3>' +
          phaseHtml('第 1–30 天 · 打基础', phase1) +
          phaseHtml('第 31–60 天 · 动手实践', phase2) +
          phaseHtml('第 61–90 天 · 项目与验证', phase3) +
          phaseHtml('90 天之后 · 持续迭代', phase4) +
        '</div>' +
        '<div class="result-section"><h3>实践项目建议</h3><ul>' +
          projects.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') +
        '</ul></div>' +
        '<div class="result-section"><h3>如何验证这份规划</h3><ul>' +
          '<li>每月查看 3–5 份目标岗位招聘描述，记录反复出现的要求与自己的差距。</li>' +
          '<li>每阶段至少与一位从业者交流，用一手信息校正学习重点。</li>' +
          '<li>用作品、反馈和实际产出衡量进展，而不是只用课程完成数量。</li>' +
        '</ul></div>';
    });

    var resetBtn = $('[data-skills-reset]', panel);
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        jobEl.classList.remove('is-invalid');
        jobEl.removeAttribute('aria-invalid');
        outputEl.innerHTML = placeholderHtml;
        jobEl.focus();
      });
    }
  }

  /* ======================================================================
     工具 7：趋势可信度检查器
     ====================================================================== */
  var CRED_QS = [
    {
      id: 'q1', rev: false, text: '信息来源是否可信、可核查（机构、媒体、作者明确）？',
      follow: '查找原始发布机构、作者与发布时间，确认信息是否被二手转述或断章取义。',
      exp: {
        ok: '来源主体明确，可进一步核对原文。',
        mid: '来源可查但不够明确，建议找到一手发布。',
        warn: '来源不清或无法核查，采信前应先确认出处。',
        unk: '尚未确认来源，需先找到原始发布。'
      }
    },
    {
      id: 'q2', rev: false, text: '是否提供了原始数据或一手材料？',
      follow: '查找原始数据、调研方法、样本量与统计口径。',
      exp: {
        ok: '提供了原始数据或一手材料，可核对口径。',
        mid: '有部分数据，但可能经过转述或缺少口径说明。',
        warn: '没有原始数据支撑，结论更多依赖观点。',
        unk: '尚未确认是否提供原始数据。'
      }
    },
    {
      id: 'q3', rev: false, text: '是否有多个独立来源交叉印证？',
      follow: '至少寻找两个相互独立的来源（不同机构、不同立场）进行对照。',
      exp: {
        ok: '有多个独立来源交叉印证，可信度较高。',
        mid: '有部分交叉印证，但来源可能同源或相互引用。',
        warn: '仅有单一来源，需警惕单点信息偏差。',
        unk: '尚未确认是否存在其他独立来源。'
      }
    },
    {
      id: 'q4', rev: true, text: '是否存在明显的商业宣传、推广或立场动机？',
      follow: '查明发布者是否销售相关产品或服务、是否持有相关资产，区分事实与推广话术。',
      exp: {
        ok: '未见明显商业宣传或立场动机。',
        mid: '可能存在一定立场或推广动机，需区分事实与话术。',
        warn: '存在明显商业宣传或利益动机，需警惕夸大表述。',
        unk: '尚不清楚发布者是否存在利益相关。'
      }
    },
    {
      id: 'q5', rev: false, text: '是否清楚区分事实、推断与预测？',
      follow: '把文中的事实、作者推断与未来预测分别标注，检查预测是否被当作事实表述。',
      exp: {
        ok: '能清楚区分事实、推断与预测。',
        mid: '部分区分，但个别表述可能把推断当成事实。',
        warn: '事实、推断与预测混在一起，容易误导。',
        unk: '尚未确认是否区分事实与预测。'
      }
    },
    {
      id: 'q6', rev: false, text: '是否讨论了反面证据、成本或限制？',
      follow: '主动搜索反面证据、失败案例、成本与副作用。',
      exp: {
        ok: '讨论了反面证据、成本或限制。',
        mid: '提到部分限制，但反面证据不够充分。',
        warn: '只呈现有利一面，缺少反面证据与成本讨论。',
        unk: '尚未确认是否讨论反面证据。'
      }
    },
    {
      id: 'q7', rev: false, text: '是否给出了明确的时间范围？',
      follow: '确认预测或结论对应的时间范围、适用条件与前提假设。',
      exp: {
        ok: '给出了明确的时间范围。',
        mid: '有时间范围但较模糊，或未说明前提条件。',
        warn: '没有明确时间范围，预测难以检验。',
        unk: '尚未确认时间范围。'
      }
    }
  ];
  var CRED_MARKS = {
    ok: ['通过', 'cred-mark--ok'],
    mid: ['部分', 'cred-mark--mid'],
    warn: ['不足', 'cred-mark--warn'],
    unk: ['未知', 'cred-mark--unk']
  };

  function initCredibility(rootEl) {
    var panel = $('[data-tool="credibility"]', rootEl);
    if (!panel) return;
    var form = $('[data-credibility-form]', panel);
    if (!form) return;
    var outputEl = $('[data-credibility-output]', panel);
    var placeholderHtml = outputEl.innerHTML;
    var claimEl = $('#cred-claim');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var answers = {};
      var answered = 0;
      var unansweredQuestions = [];
      CRED_QS.forEach(function (q, i) {
        var checked = $('input[name="cred-' + q.id + '"]:checked', form);
        answers[q.id] = checked ? checked.value : '';
        if (answers[q.id]) answered += 1;
        else unansweredQuestions.push('C' + (i + 1) + ' ' + q.text);
      });
      if (!answered) {
        outputEl.innerHTML = '<p class="form-status is-error">请至少回答一个问题，再检查可信度。</p>';
        outputEl.scrollIntoView({ block: 'nearest' });
        return;
      }

      var counts = { ok: 0, mid: 0, warn: 0, unk: 0 };
      var checkHtml = '';
      var followUps = [];
      CRED_QS.forEach(function (q, i) {
        var ans = answers[q.id];
        var level;
        if (!ans) level = 'unk';
        else if (q.rev) {
          level = ans === '是' ? 'warn' : ans === '部分是' ? 'mid' : ans === '否' ? 'ok' : 'unk';
        } else {
          level = ans === '是' ? 'ok' : ans === '部分是' ? 'mid' : ans === '否' ? 'warn' : 'unk';
        }
        counts[level] += 1;
        if (level !== 'ok') followUps.push(q.follow);
        var mark = CRED_MARKS[level];
        var ansText = ans ? '你的回答：' + ans : '未回答';
        checkHtml += '<li>' +
          '<span class="cred-mark ' + mark[1] + '">' + mark[0] + '</span>' +
          '<span><strong>C' + (i + 1) + ' ' + esc(q.text) + '</strong><br>' + esc(ansText) + '——' + esc(q.exp[level]) + '</span>' +
          '</li>';
      });

      var overall;
      if (counts.warn >= 2 || (counts.warn >= 1 && counts.ok <= 2)) {
        overall = '基于你的回答，这条信息的证据基础较薄弱，不建议直接作为决策依据；建议先完成下列待验证问题，再决定是否采信。';
      } else if (counts.ok >= 5 && counts.warn === 0) {
        overall = '基于你的回答，这条信息在来源、数据与表述上相对完整，可以作为参考；但仍建议核对关键数据与时间范围，并持续观察后续证据。';
      } else {
        overall = '基于你的回答，这条信息部分可信，但仍有若干关键问题需要核实；建议交叉验证后再决定是否采信。';
      }

      var claim = trim(claimEl ? claimEl.value : '');
      var summary = '7 项中：' + counts.ok + ' 项通过、' + counts.mid + ' 项部分满足、' + counts.warn + ' 项不足、' + counts.unk + ' 项未知。';
      if (unansweredQuestions.length && unansweredQuestions.length < CRED_QS.length) {
        followUps.unshift('以下问题尚未回答，建议补充后再判断：' + unansweredQuestions.map(function (t) { return t.replace(/？$/, ''); }).join('；') + '。');
      }
      if (!followUps.length) {
        followUps.push('七个方面均通过：仍建议记录关键数据出处，并在后续出现新证据时重新检查。');
      }

      outputEl.innerHTML =
        '<h3 class="result-title">可信度检查结果</h3>' +
        (claim ? '<p class="result-lead">待检查的信息或观点：“' + nl2br(claim) + '”</p>' : '') +
        '<ul class="cred-check">' + checkHtml + '</ul>' +
        '<div class="op-block"><h4>综合提示</h4><p>' + esc(overall) + '</p><p>' + esc(summary) + '</p></div>' +
        '<div class="op-block"><h4>待验证问题</h4><ul>' +
          followUps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') +
        '</ul></div>' +
        '<p class="tool-note">本结果只反映你根据检查清单给出的回答，不等于对信息真实性的最终裁定。可把结论记录到“趋势观察记录器”，并写下后续观察事项。</p>';
    });

    var resetBtn = $('[data-credibility-reset]', panel);
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        outputEl.innerHTML = placeholderHtml;
      });
    }
  }

  /* ======================================================================
     工具 8：个人未来行动路线图
     ====================================================================== */
  function initRoadmap(rootEl) {
    var panel = $('[data-tool="roadmap"]', rootEl);
    if (!panel) return;
    var form = $('[data-roadmap-form]', panel);
    if (!form) return;
    var outputEl = $('[data-roadmap-output]', panel);
    var statusEl = $('[data-roadmap-status]', panel);
    var placeholderHtml = outputEl.innerHTML;

    var f = {
      year1: $('#rm-year1'), year3: $('#rm-year3'), skills: $('#rm-skills'),
      industries: $('#rm-industries'), network: $('#rm-network'), projects: $('#rm-projects'),
      monthly: $('#rm-monthly')
    };
    var state = normalizeState(lsGet(KEY_ROADMAP, null));

    function normalizeState(raw) {
      var s = { year1: '', year3: '', skills: [], industries: [], network: [], projects: [], monthly: [], updatedAt: '' };
      if (!raw || typeof raw !== 'object') return s;
      ['year1', 'year3'].forEach(function (k) { s[k] = typeof raw[k] === 'string' ? raw[k] : ''; });
      ['skills', 'industries', 'network', 'projects'].forEach(function (k) {
        s[k] = Array.isArray(raw[k]) ? raw[k].filter(function (x) { return typeof x === 'string' && trim(x); }) : [];
      });
      if (Array.isArray(raw.monthly)) {
        s.monthly = raw.monthly.map(function (m) {
          if (typeof m === 'string') return { text: m, done: false };
          return { text: typeof m.text === 'string' ? m.text : '', done: !!(m && m.done) };
        }).filter(function (m) { return trim(m.text); });
      }
      s.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : '';
      return s;
    }
    function hasContent(s) {
      return !!(trim(s.year1) || trim(s.year3) || s.skills.length || s.industries.length || s.network.length || s.projects.length || s.monthly.length);
    }
    function collect() {
      var prevMonthly = state.monthly || [];
      var monthly = toLines(f.monthly ? f.monthly.value : '').map(function (text) {
        var hit = null;
        for (var i = 0; i < prevMonthly.length; i++) {
          if (prevMonthly[i].text === text) { hit = prevMonthly[i]; break; }
        }
        return { text: text, done: !!(hit && hit.done) };
      });
      return {
        year1: trim(f.year1 ? f.year1.value : ''),
        year3: trim(f.year3 ? f.year3.value : ''),
        skills: toLines(f.skills ? f.skills.value : ''),
        industries: toLines(f.industries ? f.industries.value : ''),
        network: toLines(f.network ? f.network.value : ''),
        projects: toLines(f.projects ? f.projects.value : ''),
        monthly: monthly,
        updatedAt: nowIso()
      };
    }
    function fillForm(s) {
      if (f.year1) f.year1.value = s.year1 || '';
      if (f.year3) f.year3.value = s.year3 || '';
      if (f.skills) f.skills.value = (s.skills || []).join('\n');
      if (f.industries) f.industries.value = (s.industries || []).join('\n');
      if (f.network) f.network.value = (s.network || []).join('\n');
      if (f.projects) f.projects.value = (s.projects || []).join('\n');
      if (f.monthly) f.monthly.value = (s.monthly || []).map(function (m) { return m.text; }).join('\n');
    }
    function box(title, bodyHtml, emptyText) {
      return '<div class="roadmap-box"><h3>' + esc(title) + '</h3>' + (bodyHtml || '<p>' + esc(emptyText || '未填写') + '</p>') + '</div>';
    }
    function listBox(title, items, emptyText) {
      var body = items && items.length ? '<ul>' + items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul>' : '';
      return box(title, body, emptyText);
    }
    function summaryHtml(s) {
      return '<div class="roadmap-summary">' +
        box('未来 1 年目标', trim(s.year1) ? '<p>' + esc(s.year1) + '</p>' : '', '未填写') +
        box('未来 3 年目标', trim(s.year3) ? '<p>' + esc(s.year3) + '</p>' : '', '未填写') +
        listBox('需要学习的技能', s.skills, '未填写') +
        listBox('需要观察的行业', s.industries, '未填写') +
        listBox('需要建立的人际网络', s.network, '未填写') +
        listBox('需要完成的项目', s.projects, '未填写') +
        '</div>';
    }
    function monthlyHtml(s) {
      var monthly = s.monthly || [];
      if (!monthly.length) {
        return '<p class="tool-note">还没有每月行动计划。在左侧“每月行动计划”中每行填写一项后重新生成，即可得到可勾选的进度清单。</p>';
      }
      var done = monthly.filter(function (m) { return m.done; }).length;
      var pct = Math.round(done / monthly.length * 100);
      var checks = monthly.map(function (m, i) {
        var cid = 'rm-check-' + i;
        return '<li><label for="' + cid + '"><input type="checkbox" id="' + cid + '" data-roadmap-check="' + i + '"' + (m.done ? ' checked' : '') + '><span>' + esc(m.text) + '</span></label></li>';
      }).join('');
      return '<div class="progress-wrap">' +
          '<div class="progress-meta"><span>每月行动计划进度</span><span data-roadmap-progress-text>' + done + ' / ' + monthly.length + ' 已完成（' + pct + '%）</span></div>' +
          '<div class="progress-track" role="progressbar" aria-label="每月行动计划完成进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
        '</div>' +
        '<ul class="plan-check">' + checks + '</ul>';
    }
    function render() {
      outputEl.innerHTML =
        '<h3 class="result-title">个人未来行动路线图</h3>' +
        '<p class="result-lead">最后更新：' + esc(fmtDateTime(state.updatedAt) || '刚刚') + '。勾选进度会自动保存在本浏览器；也建议定期“导出 JSON”做备份。</p>' +
        summaryHtml(state) +
        '<div class="result-section"><h3>每月行动计划</h3>' + monthlyHtml(state) + '</div>' +
        '<p class="tool-note">路线图是行动假设，不是承诺。建议每季度回看并调整目标、技能与行动计划。</p>';
    }
    function updateProgress() {
      var monthly = state.monthly || [];
      var total = monthly.length;
      var done = monthly.filter(function (m) { return m.done; }).length;
      var pct = total ? Math.round(done / total * 100) : 0;
      var txt = $('[data-roadmap-progress-text]', outputEl);
      if (txt) txt.textContent = done + ' / ' + total + ' 已完成（' + pct + '%）';
      var fill = $('.progress-fill', outputEl);
      if (fill) fill.style.width = pct + '%';
      var track = $('.progress-track', outputEl);
      if (track) track.setAttribute('aria-valuenow', String(pct));
      return { done: done, total: total };
    }
    function saveState(okMsg) {
      var okStore = lsSet(KEY_ROADMAP, state);
      if (okStore) setStatus(statusEl, okMsg, false);
      else setStatus(statusEl, okMsg + '；但浏览器未允许本地存储，刷新后可能丢失。', true);
      return okStore;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var next = collect();
      if (!hasContent(next)) {
        setStatus(statusEl, '请至少填写一项内容（目标、技能、项目或每月行动计划等），再生成路线图。', true);
        return;
      }
      state = next;
      render();
      saveState('已生成 / 更新路线图，并保存到本浏览器。');
    });

    var saveBtn = $('[data-roadmap-save]', panel);
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        var next = collect();
        if (!hasContent(next)) {
          setStatus(statusEl, '还没有可保存的内容。', true);
          return;
        }
        state = next;
        render();
        saveState('已保存到本浏览器。');
      });
    }

    var exportBtn = $('[data-roadmap-export]', panel);
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var next = collect();
        if (!hasContent(next)) {
          setStatus(statusEl, '还没有可导出的内容。', true);
          return;
        }
        var payload = {
          tool: 'roadmap',
          site: '未来视界 Future Horizons',
          exportedAt: nowIso(),
          updatedAt: next.updatedAt,
          year1: next.year1,
          year3: next.year3,
          skills: next.skills,
          industries: next.industries,
          network: next.network,
          projects: next.projects,
          monthly: next.monthly
        };
        var okDl = downloadJson('future-horizons-roadmap-' + dateStamp() + '.json', payload);
        setStatus(statusEl, okDl ? '已导出路线图为 JSON 文件。' : '导出失败：当前浏览器不支持文件下载。', !okDl);
      });
    }

    var resetBtn = $('[data-roadmap-reset]', panel);
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        var existing = collect();
        if (hasContent(existing) || hasContent(state)) {
          if (!window.confirm('确定重置路线图吗？已勾选的进度也会被清除，且未导出的内容将丢失。')) return;
        }
        state = normalizeState(null);
        lsRemove(KEY_ROADMAP);
        form.reset();
        outputEl.innerHTML = placeholderHtml;
        setStatus(statusEl, '已重置。', false);
      });
    }

    outputEl.addEventListener('change', function (e) {
      var cb = e.target;
      if (!cb || !cb.getAttribute || cb.getAttribute('data-roadmap-check') === null) return;
      var idx = parseInt(cb.getAttribute('data-roadmap-check'), 10);
      if (isNaN(idx) || !state.monthly[idx]) return;
      state.monthly[idx].done = !!cb.checked;
      state.updatedAt = nowIso();
      var p = updateProgress();
      saveState('已保存进度：' + p.done + ' / ' + p.total + ' 项完成。');
    });

    if (hasContent(state)) {
      fillForm(state);
      render();
      setStatus(statusEl, '已载入上次保存的路线图。', false);
    }
  }

  /* ---------------- 初始化 ---------------- */
  var rootEl = $('[data-toolkit]');
  if (!rootEl) return;
  initTabs(rootEl);
  initObserver(rootEl);
  initOpportunity(rootEl);
  initScenarios(rootEl);
  initMaturity(rootEl);
  initValuechain(rootEl);
  initSkills(rootEl);
  initCredibility(rootEl);
  initRoadmap(rootEl);
})();
