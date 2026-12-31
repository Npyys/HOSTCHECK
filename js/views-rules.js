/* 电脑被黑了吗 · HOSTCHECK —— 视图：规则库 */
'use strict';

/* =====================================================================
   视图：规则库
   ===================================================================== */

function filterRules() {
  var f = state.ruleFilter, q = (f.q || '').trim().toLowerCase();
  return RULES.filter(function (r) {
    if (f.cat !== 'all' && r.cat !== f.cat) return false;
    var hits = state.findings.filter(function (x) { return x.rule === r.id; });
    if (f.hitOnly && !hits.length) return false;
    if (q) {
      var hay = (r.id + ' ' + r.name + ' ' + r.desc + ' ' + r.source + ' ' + catName(r.cat)).toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });
}

function ruleRowHTML(r) {
  var hits = state.findings.filter(function (x) { return x.rule === r.id; });
  var hitChips = hits.map(function (f) {
    return '<button class="rl-link" type="button" data-open="' + f.id + '"><span>' + esc(f.title) + '</span><span aria-hidden="true">→</span></button>';
  }).join(' ');
  return '<div class="rule-row" data-rule="' + r.id + '">' +
    '<div class="rule-top">' +
      '<span class="rule-id">' + r.id + '</span>' +
      '<div class="rule-main">' +
        '<span class="rule-name"><span>' + esc(r.name) + '</span><span class="sev-badge ' + SEV[r.sev].cls + '">' + SEV[r.sev].label + '</span></span>' +
        '<span class="rule-desc">' + esc(r.desc) + '</span>' +
      '</div>' +
      '<div class="rule-right">' + ruleBadgeHTML(r, hits) + '<span class="rule-caret" aria-hidden="true">›</span></div>' +
    '</div>' +
    '<div class="rule-more">' +
      '<div class="kv">' +
        '<em>数据来源</em><span>' + esc(r.source) + '</span>' +
        '<em>规则编号</em><span class="mono">' + r.id + '</span>' +
        '<em>所属类别</em><span>' + catName(r.cat) + '（' + catById(r.cat).code + '）</span>' +
        '<em>采集方式</em><span>只读调用，不修改系统设置</span>' +
        '<em>ATT&amp;CK</em><span>' + (r.attack ? esc(r.attack) : '<span style="color:var(--ink-3)">无直接对应 · 属配置或维护类规则</span>') + '</span>' +
      '</div>' +
      (hits.length ? '<div style="margin-top:6px">' + hitChips + '</div>' : emptyRuleNote(r)) +
    '</div>' +
  '</div>';
}

function viewRules() {
  var f = state.ruleFilter;
  var catOpts = '<option value="all">全部类别</option>' + CATS.map(function (c) {
    return '<option value="' + c.id + '"' + (f.cat === c.id ? ' selected' : '') + '>' + c.name + '（' + c.count + '）</option>';
  }).join('');
  return '' +
  '<div class="wrap">' +
    '<div class="page-head">' +
      '<a class="back-link" href="#/home">← 返回概览</a>' +
      '<div class="eyebrow"><span class="dot"></span>RULES · 规则库</div>' +
      '<h1 class="page-title">检测规则库</h1>' +
      '<p class="page-lead">' + rulesLead() + '</p>' +
    '</div>' +
    '<div class="filters">' +
      '<button class="chip' + (f.hitOnly ? ' on' : '') + '" type="button" id="r-hit"><span>仅看本次命中</span><b>' + RULES.filter(function (r) { return state.findings.some(function (x) { return x.rule === r.id; }); }).length + '</b></button>' +
      '<select class="select" id="r-cat" aria-label="按类别筛选规则">' + catOpts + '</select>' +
      '<div class="search"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><circle cx="6" cy="6" r="4.6" stroke="currentColor" stroke-width="1.4"/><path d="M9.6 9.6L12.6 12.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg><input id="r-q" type="search" placeholder="搜索规则名称、编号或数据来源（按 / 聚焦）" value="' + esc(f.q) + '" aria-label="搜索规则"></div>' +
    '</div>' +
    '<div class="list-head"><span id="r-count"></span><span><button class="text-btn" type="button" id="r-expand" data-action="toggle-rules"><span>展开全部</span></button></span></div>' +
    '<div id="r-list"></div>' +
  '</div>';
}

function renderRulesList() {
  var list = $('#r-list'); if (!list) return;
  var arr = filterRules();
  list.innerHTML = arr.length ? arr.map(ruleRowHTML).join('') : '<div class="empty"><b>没有匹配的规则</b><span>请调整筛选条件或清空搜索关键词。</span></div>';
  var c = $('#r-count'); if (c) c.textContent = '显示 ' + arr.length + ' / ' + RULES.length + ' 条规则';
}
