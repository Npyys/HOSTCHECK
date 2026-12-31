/* 电脑被黑了吗 · HOSTCHECK —— 视图：体检报告 / 风险明细 / 历史记录 */
'use strict';

/* =====================================================================
   视图：体检报告
   ===================================================================== */

function viewReport() {
  var score = scoreOf(), lv = levelOf(score), oc = openCounts(), all = countsAll();
  var open = sortBySev(openList());
  var total = state.findings.length;
  var C = 2 * Math.PI * 92;
  var off = C * (1 - score / 100);
  var stroke = levelStroke(lv.cls);

  var riskOpen = open.filter(function (f) { return f.sev !== 'info'; });
  var infoOpen = open.length - riskOpen.length;
  var allInfo = total > 0 && infoOpen === total;
  var title;
  if (oc.high > 0) title = '检查完成：发现 ' + oc.high + ' 项高危风险，' + oc.medium + ' 项中危';
  else if (riskOpen.length > 0) title = '检查完成：暂无高危，仍有 ' + riskOpen.length + ' 项待核查';
  else if (allInfo) title = '检查完成：未发现风险项，' + infoOpen + ' 条提示供核对';
  else if (infoOpen > 0) title = '检查完成：风险项均已处置，另有 ' + infoOpen + ' 条提示供核对';
  else title = '检查完成：所有发现均已处置';
  var lead = '综合评分 ' + score + '，处于“' + lv.t + '”区间。' +
    (oc.high > 0 ? '建议优先处理与持久化和安全防护相关的 ' + oc.high + ' 项高危发现，其余项目可在核对来源后逐项处置。'
      : (riskOpen.length > 0 ? '剩余项目以配置类与提示类为主，可结合个人使用习惯决定是否处理。'
        : (allInfo ? '已执行的规则未命中高危、中危或低危条目；' + infoOpen + ' 条提示类发现仅用于核对，不参与扣分。'
          : (infoOpen > 0 ? '已处置的项目不计入评分；' + infoOpen + ' 条提示类发现仅用于核对。' : '本次体检记录的发现均已处理、加白或确认，评分已恢复。')))) +
    '全部结论均来自本机只读数据，未上传任何信息。';

  var segs = ['high', 'medium', 'low', 'info'].map(function (k) {
    if (!all[k]) return '';
    return '<button type="button" class="' + SEV[k].cls + '" style="flex:' + all[k] + '" data-sev="' + k + '" data-action="goto-sev" aria-label="查看' + SEV[k].label + '发现" title="' + SEV[k].label + ' ' + all[k] + ' 项"></button>';
  }).join('');

  var legend = ['high', 'medium', 'low', 'info'].map(function (k) {
    return '<button type="button" class="legend-item" data-sev="' + k + '" data-action="goto-sev">' +
      '<i style="background:var(--' + (k === 'medium' ? 'med' : k) + ')"></i><span>' + SEV[k].label + '</span><b>' + all[k] + '</b></button>';
  }).join('');

  var dims = CATS.map(function (c, i) {
    var hits = sortBySev(state.findings.filter(function (f) { return f.cat === c.id; }));
    var openHits = hits.filter(function (f) { return f.status === 'open'; });
    var dots = hits.length
      ? hits.map(function (f) { return '<span class="dim-dot ' + SEV[f.sev].cls + '"></span>'; }).join('')
      : '<span class="dim-dot none"></span>';
    var stateTxt = '未发现异常', stateCls = 'ok';
    if (openHits.some(function (f) { return f.sev === 'high'; })) { stateTxt = '优先处理'; stateCls = 'risk'; }
    else if (openHits.some(function (f) { return f.sev === 'medium'; })) { stateTxt = '待核查'; stateCls = 'warn'; }
    else if (openHits.length > 0) { stateTxt = '待查看'; stateCls = 'warn'; }
    else if (hits.length > 0) { stateTxt = '已处置'; stateCls = 'ok'; }
    return '<button class="dim-row" type="button" data-open-cat="' + c.id + '">' +
      '<span class="dim-idx">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>' +
      '<span><span class="dim-name">' + c.name + '</span><span class="dim-code">' + c.code + '</span></span>' +
      '<span class="dim-desc">' + c.desc + '</span>' +
      '<span class="dim-dots" style="justify-content:flex-end">' + dots + '<span class="dim-state ' + stateCls + '" style="margin-left:8px">' + stateTxt + '</span></span>' +
      '<span class="dim-arrow" aria-hidden="true">→</span>' +
    '</button>';
  }).join('');

  var prios = open.slice(0, 3).map(function (f) {
    return '<button class="prio-item" type="button" data-open="' + f.id + '">' +
      '<span style="display:block;min-width:0">' +
        '<span class="sev-badge ' + SEV[f.sev].cls + '">' + SEV[f.sev].label + '</span>' +
        '<span class="prio-title">' + esc(f.title) + '</span>' +
        '<span class="prio-brief">' + esc(f.brief) + '</span>' +
      '</span>' +
      '<span class="prio-go">查看详情 →</span>' +
    '</button>';
  }).join('');

  return '' +
  '<div class="wrap">' +
    '<div class="page-head">' +
      '<a class="back-link" href="#/home">← 返回概览</a>' +
      reportEyeHTML() +
      '<h1 class="page-title">' + title + '</h1>' +
      '<p class="page-lead">' + lead + '</p>' +
      realBannerHTML() +
    '</div>' +

    '<section class="report-top">' +
      '<div class="ring-wrap">' +
        '<svg viewBox="0 0 220 220" aria-hidden="true">' +
          '<circle class="r-bg" cx="110" cy="110" r="92"></circle>' +
          '<circle class="r-fg" cx="110" cy="110" r="92" style="stroke:' + stroke + '" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" data-offset="' + off.toFixed(1) + '"></circle>' +
        '</svg>' +
        '<div class="ring-in"><b>' + score + '</b><span>综合评分 / 100</span></div>' +
      '</div>' +
      '<div>' +
        '<div class="dist-title"><span class="t">风险分布</span><span class="s">共 ' + total + ' 项发现 · 待处理 ' + open.length + ' 项</span></div>' +
        '<div class="dist-bar">' + segs + '</div>' +
        '<div class="dist-legend">' + legend + '</div>' +
        '<p class="dist-note">点击色条或图例可筛选对应发现。当前待处理：<strong>高危 ' + oc.high + '</strong> · <strong>中危 ' + oc.medium + '</strong> · <strong>低危 ' + oc.low + '</strong> · <strong>提示 ' + oc.info + '</strong>；已处理、已加白或已确认的项目不计入评分。</p>' +
        '<div class="progress-row"><span>处置进度</span><span class="pr-bar"><i style="width:' + (total ? Math.round((total - open.length) / total * 100) : 0) + '%"></i></span><span class="pr-num">' + (total - open.length) + ' / ' + total + '</span></div>' +
      '</div>' +
    '</section>' +

    recheckHTML() +
    pendingRecheckHTML() +

    '<section class="sec" style="padding-top:44px">' +
      '<div class="sec-head">' +
        '<div><span class="kicker">Breakdown / 分项结果</span><h2 class="sec-title">八类位置逐一核对</h2></div>' +
        '<p class="sec-note">圆点代表该类别下命中的发现，按严重程度着色。点击任一行查看该类别的全部条目。</p>' +
      '</div>' +
      '<div class="report-block">' + dims + '</div>' +
    '</section>' +

    '<section class="sec">' +
      '<div class="sec-head">' +
        '<div><span class="kicker">Priority / 优先处理</span><h2 class="sec-title">建议先看的 ' + Math.min(3, open.length) + ' 项</h2></div>' +
        '<p class="sec-note">按严重程度与待处理状态排序。处置前可先在详情中核对证据位置，确认属于本人操作后再执行。</p>' +
      '</div>' +
      '<div class="report-block pad">' + (prios || '<div class="cmp-empty" style="border:0">当前没有待处理的发现。</div>') + '</div>' +
      '<div class="report-actions">' +
        '<button class="btn btn-primary" data-action="export" type="button"><span>导出报告</span><span aria-hidden="true">↗</span></button>' +
        '<button class="btn btn-ghost" data-go="history" type="button"><span>查看历史对比</span></button>' +
        reportScanBtnHTML() +
      '</div>' +
      '<p class="report-foot">评分规则：基础 100 分，高危 −8、中危 −3、低危 −1、提示 0；已处理、已加白或已确认的项目不计入扣分。评分仅反映本机配置与痕迹，不构成安全鉴定。</p>' +
      '<p class="report-foot report-fp">报告完整性标识：HOSTCHECK v' + esc((state.real && state.real.version) || ((window.__HC_LOCAL__ && window.__HC_LOCAL__.version) || '—')) + ' · 规则 ' + RULES.length + ' 条 · 采集 ' + esc(state.scannedAt) + ' · <span id="report-digest">SHA-256 计算中…</span></p>' +
    '</section>' +
  '</div>';
}

/* =====================================================================
   视图：风险明细
   ===================================================================== */

function filterFindings() {
  var f = state.filter;
  var q = (f.q || '').trim().toLowerCase();
  return state.findings.filter(function (x) {
    if (f.sev !== 'all' && x.sev !== f.sev) return false;
    if (f.cat !== 'all' && x.cat !== f.cat) return false;
    if (f.status !== 'all' && x.status !== f.status) return false;
    if (q) {
      var hay = (x.title + ' ' + x.brief + ' ' + x.id + ' ' + x.rule + ' ' + catName(x.cat)).toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  }).sort(function (a, b) {
    if (f.sort === 'cat') {
      var dc = catOrder(a.cat) - catOrder(b.cat);
      if (dc) return dc;
    } else if (f.sort === 'status') {
      var ds = statusOrder(a.status) - statusOrder(b.status);
      if (ds) return ds;
    }
    var dv = SEV_ORDER[a.sev] - SEV_ORDER[b.sev];
    return dv !== 0 ? dv : (a.id < b.id ? -1 : 1);
  });
}

function findingRowHTML(f) {
  return '<article class="frow" data-open="' + f.id + '" tabindex="0" role="button" aria-label="查看详情：' + esc(f.title) + '">' +
    '<span class="sev-badge ' + SEV[f.sev].cls + '">' + SEV[f.sev].label + '</span>' +
    '<span class="fmain">' +
      '<span class="ftitle">' + esc(f.title) + '</span>' +
      '<span class="fbrief">' + esc(f.brief) + '</span>' +
      '<span class="fmeta"><span class="mono">' + f.rule + '</span><span>' + catName(f.cat) + '</span></span>' +
    '</span>' +
    '<span class="fright"><span class="st-badge ' + f.status + '">' + STATUS_LABEL[f.status] + '</span><span class="fchev" aria-hidden="true">→</span></span>' +
  '</article>';
}

function viewFindings() {
  var f = state.filter, all = state.findings, open = openList();
  var sevKeys = ['all', 'high', 'medium', 'low', 'info'];
  var chips = sevKeys.map(function (k) {
    var n = k === 'all' ? all.length : all.filter(function (x) { return x.sev === k; }).length;
    var label = k === 'all' ? '全部' : SEV[k].label;
    return '<button class="chip' + (f.sev === k ? ' on' : '') + '" type="button" data-fsev="' + k + '"><span>' + label + '</span><b>' + n + '</b></button>';
  }).join('');
  var catOpts = '<option value="all">全部类别</option>' + CATS.map(function (c) {
    return '<option value="' + c.id + '"' + (f.cat === c.id ? ' selected' : '') + '>' + c.name + '</option>';
  }).join('');
  var stOpts = [['all', '全部状态'], ['open', '待处理'], ['fixed', '已处理'], ['whitelist', '已加白'], ['ack', '已确认']].map(function (o) {
    return '<option value="' + o[0] + '"' + (f.status === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
  }).join('');
  var sortOpts = [['sev', '按严重程度'], ['cat', '按类别'], ['status', '按状态']].map(function (o) {
    return '<option value="' + o[0] + '"' + (f.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
  }).join('');

  return '' +
  '<div class="wrap">' +
    '<div class="page-head">' +
      '<a class="back-link" href="#/home">← 返回概览</a>' +
      '<div class="eyebrow"><span class="dot"></span>FINDINGS · 风险明细</div>' +
      '<h1 class="page-title">风险明细</h1>' +
      '<p class="page-lead">共记录 ' + all.length + ' 项发现，其中 ' + open.length + ' 项待处理。条目默认按严重程度排序，可切换为按类别或状态；点击任一条目可查看证据位置、判定依据与处置步骤。</p>' +
    '</div>' +
    '<div class="filters">' + chips +
      '<select class="select" id="f-cat" aria-label="按类别筛选">' + catOpts + '</select>' +
      '<select class="select" id="f-status" aria-label="按状态筛选">' + stOpts + '</select>' +
      '<select class="select" id="f-sort" aria-label="排序方式">' + sortOpts + '</select>' +
      '<div class="search"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><circle cx="6" cy="6" r="4.6" stroke="currentColor" stroke-width="1.4"/><path d="M9.6 9.6L12.6 12.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg><input id="f-q" type="search" placeholder="搜索标题、规则编号或位置（按 / 聚焦）" value="' + esc(f.q) + '" aria-label="搜索发现"></div>' +
    '</div>' +
    '<div class="list-head"><span id="f-count"></span><span>点击条目查看详情</span></div>' +
    '<div id="f-list"></div>' +
  '</div>';
}

function renderFindingsList() {
  var list = $('#f-list'); if (!list) return;
  var arr = filterFindings();
  list.innerHTML = arr.length
    ? arr.map(findingRowHTML).join('')
    : '<div class="empty"><b>没有匹配的条目</b><span>请调整筛选条件或清空搜索关键词。</span></div>';
  var c = $('#f-count');
  if (c) c.textContent = '显示 ' + arr.length + ' / ' + state.findings.length + ' 项';
}

/* =====================================================================
   视图：历史记录
   ===================================================================== */

var H_W = 880, H_H = 280, H_PL = 48, H_PR = 28, H_PT = 28, H_PB = 42, H_MIN = 60, H_MAX = 100;
function hx(i) { if (HISTORY.length < 2) return H_W / 2; return H_PL + i * (H_W - H_PL - H_PR) / (HISTORY.length - 1); }
function hy(v) { return H_PT + (H_MAX - v) / (H_MAX - H_MIN) * (H_H - H_PT - H_PB); }

function histSVG() {
  var grid = '', i, v;
  for (v = 60; v <= 100; v += 10) {
    grid += '<line class="grid" x1="' + H_PL + '" y1="' + hy(v).toFixed(1) + '" x2="' + (H_W - H_PR) + '" y2="' + hy(v).toFixed(1) + '"></line>';
    grid += '<text class="ylab" x="' + (H_PL - 12) + '" y="' + (hy(v) + 3.5).toFixed(1) + '" text-anchor="end">' + v + '</text>';
  }
  var linePts = HISTORY.map(function (h, idx) { return hx(idx).toFixed(1) + ',' + hy(h.score).toFixed(1); }).join(' ');
  var areaPath = 'M' + hx(0).toFixed(1) + ',' + (H_H - H_PB) + ' ' +
    HISTORY.map(function (h, idx) { return 'L' + hx(idx).toFixed(1) + ',' + hy(h.score).toFixed(1); }).join(' ') +
    ' L' + hx(HISTORY.length - 1).toFixed(1) + ',' + (H_H - H_PB) + ' Z';
  var xlabs = HISTORY.map(function (h, idx) {
    var lab = h.date.slice(5) + (h.idx !== undefined && h.time ? ' ' + h.time : '') + (h.current ? ' · 本次' : '');
    return '<text class="xlab" x="' + hx(idx).toFixed(1) + '" y="' + (H_H - 14) + '" text-anchor="middle">' + lab + '</text>';
  }).join('');
  var pts = HISTORY.map(function (h, idx) {
    var active = idx === state.histIndex;
    var x = hx(idx).toFixed(1), y = hy(h.score).toFixed(1);
    return '<g data-hi="' + idx + '">' +
      (active ? '<line class="vline" x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (H_H - H_PB) + '"></line>' : '') +
      '<text class="xlab" x="' + x + '" y="' + (hy(h.score) - 14).toFixed(1) + '" text-anchor="middle" style="fill:' + (active ? 'var(--ink)' : 'var(--ink-3)') + ';font-size:11.5px">' + h.score + '</text>' +
      '<circle class="hp' + (active ? ' active' : '') + '" cx="' + x + '" cy="' + y + '" r="' + (active ? 6 : 4.5) + '"></circle>' +
      '<circle class="hp-hit" cx="' + x + '" cy="' + y + '" r="22"></circle>' +
    '</g>';
  }).join('');
  return '<svg class="chart-svg" id="hist-svg" viewBox="0 0 ' + H_W + ' ' + H_H + '" role="img" aria-label="历史综合评分折线图">' +
    '<defs><linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="var(--accent)" stop-opacity=".22"></stop>' +
      '<stop offset="100%" stop-color="var(--accent)" stop-opacity="0"></stop>' +
    '</linearGradient></defs>' +
    grid +
    '<path class="area" d="' + areaPath + '"></path>' +
    '<polyline class="line" points="' + linePts + '"></polyline>' +
    xlabs + pts +
  '</svg>';
}

function histDetailHTML(i) {
  var h = HISTORY[i];
  var lv = levelOf(h.score);
  return '' +
    '<div class="hd-score"><b>' + h.score + '</b><span>综合评分 · ' + lv.t + '</span></div>' +
    '<div class="hd-mid">' +
      '<span class="hd-date">' + h.date + ' · ' + h.time + (h.current ? ' · ' + (realMode() ? '本次采集' : '本次体检') : '') + '</span>' +
      '<span class="hd-note">' + esc(h.note) + '</span>' +
      '<span class="hd-chips">' +
        '<span class="hd-chip"><i style="background:var(--high)"></i><span>高危 ' + h.high + '</span></span>' +
        '<span class="hd-chip"><i style="background:var(--med)"></i><span>中危 ' + h.medium + '</span></span>' +
        '<span class="hd-chip"><i style="background:var(--low)"></i><span>低危 ' + h.low + '</span></span>' +
        '<span class="hd-chip"><i style="background:var(--info)"></i><span>提示 ' + h.info + '</span></span>' +
      '</span>' +
    '</div>' +
    '<div>' + ((h.current && realMode())
      ? '<button class="btn btn-dark btn-sm" data-go="report" type="button"><span>查看完整报告</span></button>'
      : (h.idx !== undefined
        ? '<button class="btn btn-ghost btn-sm" data-action="load-report" data-idx="' + h.idx + '" type="button"><span>' + (h.current ? '查看本次完整报告' : '切换查看该次报告') + '</span></button>'
        : '<span class="cmp-empty" style="border:0;padding:0">历史快照仅保留摘要</span>')) + '</div>';
}

function viewHistory() {
  if (realMode() || (serverHistoryOn() && REAL_LIST && REAL_LIST.length)) return realHistoryHTML();
  if (HISTORY.length < 2) return singleHistoryHTML();
  var last = HISTORY[HISTORY.length - 1], prev = HISTORY[HISTORY.length - 2];
  var delta = last.score - prev.score;
  var added = ['f2', 'f5'];
  var addedRows = added.map(function (id) {
    var f = state.findings.filter(function (x) { return x.id === id; })[0];
    if (!f) return '';
    return '<button class="cmp-item" type="button" data-open="' + f.id + '">' +
      '<span class="sev-badge ' + SEV[f.sev].cls + '">' + SEV[f.sev].label + '</span>' +
      '<span class="cmp-t">' + esc(f.title) + '</span>' +
      '<span class="prio-go">查看 →</span>' +
    '</button>';
  }).join('');
  return '' +
  '<div class="wrap">' +
    '<div class="page-head">' +
      '<a class="back-link" href="#/home">← 返回概览</a>' +
      '<div class="eyebrow"><span class="dot"></span>HISTORY · 历史记录</div>' +
      '<h1 class="page-title">历史记录</h1>' +
      '<p class="page-lead">共保留 ' + HISTORY.length + ' 次体检记录。折线表示综合评分的变化趋势；将指针移到节点上或点击节点，可查看当次摘要。</p>' +
    '</div>' +

    '<section style="padding:26px 0 8px">' +
      '<div class="chart-panel">' +
        '<div class="chart-top"><span class="t">综合评分变化 · ' + HISTORY[0].date.slice(5) + ' 至 ' + last.date.slice(5) + '</span><span class="v">' + (delta === 0 ? '与上次持平' : '最近变化 ' + (delta > 0 ? '+' : '') + delta + ' 分') + '</span></div>' +
        histSVG() +
        '<div class="chart-hint">将指针移到节点上查看当次摘要</div>' +
      '</div>' +
      '<div class="hist-detail" id="hist-detail">' + histDetailHTML(state.histIndex) + '</div>' +
    '</section>' +

    '<section class="sec">' +
      '<div class="sec-head">' +
        '<div><span class="kicker">Compare / 与上次对比</span><h2 class="sec-title">较 ' + prev.date.slice(5) + ' 的变化</h2></div>' +
        '<p class="sec-note">评分由 ' + prev.score + ' 变为 ' + last.score + '（' + (delta === 0 ? '持平' : (delta > 0 ? '上升 ' : '下降 ') + Math.abs(delta) + ' 分') + '）。以下仅列出两次体检之间的差异项。</p>' +
      '</div>' +
      '<div class="compare">' +
        '<div class="cmp-col"><h3><span>新增的发现</span><b>' + added.length + ' 项</b></h3>' + addedRows + '</div>' +
        '<div class="cmp-col"><h3><span>已消除的发现</span><b>0 项</b></h3><div class="cmp-empty">与上次相比，没有项目被消除。</div></div>' +
      '</div>' +
    '</section>' +
  '</div>';
}
