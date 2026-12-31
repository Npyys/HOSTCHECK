/* 电脑被黑了吗 · HOSTCHECK —— 状态与工具 */
'use strict';


var state = {
  view: 'home',
  theme: 'light',
  depth: 'quick',
  findings: clone(BASE_FINDINGS),
  filter: { sev: 'all', cat: 'all', status: 'all', q: '', sort: 'sev' },
  ruleFilter: { cat: 'all', q: '', hitOnly: false },
  self: [null, null, null, null, null],
  histIndex: HISTORY.length - 1,
  lastAction: null,
  disabled: [],
  scannedAt: '2026-12-16 22:18',
  real: null,
  recheck: { baseline: null, result: null },
  histHost: null,
  activeFinding: null,
  scanToken: 0
};

function store(key, val) {
  try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) { return null; }
}
function $(sel, root) { return (root || document).querySelector(sel); }
function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function catById(id) {
  for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i];
  return { name: id, code: '', idx: '' };
}
function catName(id) { return catById(id).name; }
function catIndex(id) {
  for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return (i + 1 < 10 ? '0' : '') + (i + 1);
  return '';
}
function openList() {
  return state.findings.filter(function (f) { return f.status === 'open'; });
}
function scoreOf() {
  var d = 0;
  state.findings.forEach(function (f) { if (f.status === 'open') d += SEV[f.sev].deduct; });
  return Math.max(0, Math.min(100, 100 - d));
}
function levelOf(score) {
  if (score >= 85) return { t: '良好', cls: 'ok' };
  if (score >= 70) return { t: '需留意', cls: 'warn' };
  if (score >= 50) return { t: '存在风险', cls: 'bad' };
  return { t: '高风险', cls: 'bad' };
}
function countsAll() {
  var c = { high: 0, medium: 0, low: 0, info: 0 };
  state.findings.forEach(function (f) { c[f.sev]++; });
  return c;
}
function openCounts() {
  var c = { high: 0, medium: 0, low: 0, info: 0 };
  state.findings.forEach(function (f) { if (f.status === 'open') c[f.sev]++; });
  return c;
}
function sortBySev(arr) {
  return arr.slice().sort(function (a, b) {
    var d = SEV_ORDER[a.sev] - SEV_ORDER[b.sev];
    return d !== 0 ? d : (a.id < b.id ? -1 : 1);
  });
}
function resetFilter(patch) {
  state.filter = { sev: 'all', cat: 'all', status: 'all', q: '', sort: 'sev' };
  if (patch) for (var k in patch) state.filter[k] = patch[k];
}
function catOrder(id) {
  for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return i;
  return 99;
}
function statusOrder(s) {
  return { open: 0, fixed: 1, whitelist: 2, ack: 3 }[s] || 9;
}

var SELF_Q = [
  { q: '最近一个月内，是否安装过来源不明的软件或“破解补丁”？', cats: ['persist', 'protect'] },
  { q: '浏览器主页、默认搜索引擎或系统代理是否被无端修改？', cats: ['browser', 'network'] },
  { q: '安全软件是否曾被关闭、被添加排除项，或出现“防护已关闭”的提示？', cats: ['protect', 'persist'] },
  { q: '是否出现陌生账户、异常远程连接，或电脑异常变慢、风扇长时间高转？', cats: ['account', 'remote', 'process'] },
  { q: '是否经常直接从公共下载目录或陌生链接运行可执行文件？', cats: ['trace', 'persist'] }
];

function selfResultHTML() {
  var ans = state.self;
  var answered = ans.filter(function (v) { return v !== null; }).length;
  var yes = ans.filter(function (v) { return v === true; }).length;
  if (!answered) {
    return '<span class="ss-k">Self-check / 初步提示</span>' +
      '<p class="self-verdict">尚未作答</p>' +
      '<p class="self-desc">五道题均为是 / 否选择，不记录、不上传任何信息。作答后会给出建议重点查看的检测类别；你也可以随时直接开始体检。</p>' +
      '<div class="self-cats"></div>' +
      '<div class="self-actions"><button class="btn btn-primary btn-sm" type="button" data-action="start-scan"><span>直接开始体检</span><span aria-hidden="true">→</span></button></div>';
  }
  var lvl, verdict, desc;
  if (yes === 0) {
    lvl = 'ok'; verdict = '暂无明显指向';
    desc = '已作答的 ' + answered + ' 项中均未出现风险迹象。仍建议定期体检，确认没有遗漏的配置变更。';
  } else if (yes <= 2) {
    lvl = 'warn'; verdict = '建议做一次完整体检';
    desc = '已作答的 ' + answered + ' 项中有 ' + yes + ' 项值得留意。建议运行一次完整体检，并优先查看下列类别。';
  } else {
    lvl = 'bad'; verdict = '建议尽快体检并优先处理高危项';
    desc = '已作答的 ' + answered + ' 项中有 ' + yes + ' 项值得留意。这类组合常见于持久化与防护被同时改动的情形，建议尽快体检。';
  }
  var set = {}, order = [];
  ans.forEach(function (v, i) {
    if (v === true) SELF_Q[i].cats.forEach(function (c) { if (!set[c]) { set[c] = true; order.push(c); } });
  });
  var catsHTML = order.map(function (c) {
    return '<button class="self-cat" type="button" data-open-cat="' + c + '"><span>' + catName(c) + '</span><span aria-hidden="true">→</span></button>';
  }).join('');
  var remain = 5 - answered;
  return '<span class="ss-k">Self-check / 初步提示</span>' +
    '<p class="self-verdict ' + lvl + '">' + verdict + '</p>' +
    '<p class="self-desc">' + desc + (remain ? '（还有 ' + remain + ' 题未作答）' : '') + '</p>' +
    (catsHTML ? '<div class="self-cats">' + catsHTML + '</div>' : '<div class="self-cats"><span class="self-desc" style="min-height:0">没有需要特别指出的类别。</span></div>') +
    '<div class="self-actions"><button class="btn btn-primary btn-sm" type="button" data-action="start-scan"><span>开始体检</span><span aria-hidden="true">→</span></button>' +
    '<button class="btn btn-quiet btn-sm" type="button" data-action="reset-self"><span>重新作答</span></button></div>';
}

function selfInnerHTML() {
  var qs = SELF_Q.map(function (item, i) {
    var v = state.self[i];
    return '<div class="self-q">' +
      '<span class="sq-text"><span class="sq-no">Q' + (i + 1) + '</span><span>' + esc(item.q) + '</span></span>' +
      '<span class="yn" role="group" aria-label="第 ' + (i + 1) + ' 题">' +
        '<button type="button" data-self="' + i + '" data-v="yes" class="' + (v === true ? 'on' : '') + '" aria-pressed="' + (v === true) + '"><span>是</span></button>' +
        '<button type="button" data-self="' + i + '" data-v="no" class="' + (v === false ? 'on' : '') + '" aria-pressed="' + (v === false) + '"><span>否</span></button>' +
      '</span>' +
    '</div>';
  }).join('');
  return '<div class="self-list">' + qs + '</div><div class="self-side" id="self-result">' + selfResultHTML() + '</div>';
}

function updateSelf() {
  var z = $('#self-zone');
  if (z) z.innerHTML = selfInnerHTML();
}
function levelStroke(cls) {
  if (cls === 'warn') return 'var(--med)';
  if (cls === 'bad') return 'var(--high)';
  return 'var(--accent)';
}
