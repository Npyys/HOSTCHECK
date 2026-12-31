/* 电脑被黑了吗 · HOSTCHECK —— 扫描（演示模式） */
'use strict';

/* =====================================================================
   扫描
   ===================================================================== */

var SCAN_STEPS = [
  { name: '开机自启与持久化',      sub: '注册表 Run / RunOnce · 启动文件夹 · 计划任务 · 服务', count: 4, list: ['R-01', 'R-02', 'R-03', 'R-04'], reveal: ['f1', 'f3', 'f12'] },
  { name: '账号与登录配置',        sub: '本地账户 · 管理员组 · Winlogon 自动登录',              count: 2, list: ['R-05', 'R-06'], reveal: ['f8', 'f10'] },
  { name: '远程入口与放行规则',    sub: 'TermService · 防火墙规则 · 远程控制软件识别',          count: 2, list: ['R-07', 'R-08'], reveal: ['f4', 'f9'] },
  { name: '网络配置与 hosts 映射', sub: 'WinINET 代理 · hosts · 监听端口',                      count: 3, list: ['R-09', 'R-10', 'R-11'], reveal: ['f6', 'f7'] },
  { name: '进程、扩展与安全防护',  sub: '进程命令行 · 扩展权限 · Defender 排除项 · 证书存储',   count: 6, list: ['R-12', 'R-13', 'R-14', 'R-15', 'R-16', 'R-17'], reveal: ['f5', 'f2'] },
  { name: '系统痕迹与补丁核验',    sub: '更新历史 · 临时目录元数据',                            count: 1, list: ['R-18'], reveal: ['f11'] }
];

function recordSnapshot() {
  var now = new Date();
  function p(n) { return (n < 10 ? '0' : '') + n; }
  var c = openCounts();
  var last = HISTORY[HISTORY.length - 1];
  var entry = {
    date: state.scannedAt.slice(0, 10),
    time: p(now.getHours()) + ':' + p(now.getMinutes()),
    score: scoreOf(), high: c.high, medium: c.medium, low: c.low, info: c.info,
    note: '新一次体检完成：核对 18 条规则，待处理 ' + openList().length + ' 项。', current: true, fresh: true
  };
  if (last && last.fresh) {
    HISTORY[HISTORY.length - 1] = entry;
  } else {
    HISTORY.forEach(function (h) { h.current = false; h.fresh = false; });
    HISTORY.push(entry);
    if (HISTORY.length > 8) HISTORY.shift();
  }
  state.histIndex = HISTORY.length - 1;
}

function viewScan() {
  var steps = SCAN_STEPS.map(function (s, i) {
    return '<div class="scan-step" data-step="' + i + '">' +
      '<span class="s-idx">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>' +
      '<span style="flex:1;display:block"><span class="s-name">' + s.name + '</span><span class="s-sub">' + s.sub + '</span></span>' +
    '</div>';
  }).join('');
  return '' +
  '<div class="wrap">' +
    '<div class="scan">' +
      '<div class="scan-head">' +
        '<span class="eyebrow" style="justify-content:center"><span class="dot"></span>SCAN · ' + (state.depth === 'deep' ? '深度体检' : '快速体检') + '</span>' +
        '<h1>正在核对系统痕迹</h1>' +
        '<p>全部操作只读，不会修改任何系统配置，也不会上传数据。体检结束后可逐项查看证据并决定是否处理。</p>' +
      '</div>' +
      '<div class="scan-core">' +
        '<div class="scan-steps" id="scan-steps">' + steps + '</div>' +
        '<div class="scan-side">' +
          '<div class="scan-count"><span class="num"><span id="scan-count">0</span><small>/ 18 条规则</small></span><span class="lbl" id="scan-step-label">准备检查…</span></div>' +
          '<div class="scan-bar"><i id="scan-bar"></i></div>' +
          '<div class="scan-feed"><span class="scan-feed-title">检查记录</span><div id="scan-log" class="scan-log"></div></div>' +
          '<div class="scan-feed"><span class="scan-feed-title">实时发现</span><div id="scan-feed" style="display:flex;flex-direction:column;gap:8px;min-height:44px"></div></div>' +
          '<button class="btn btn-quiet btn-sm" data-action="cancel-scan" type="button" style="align-self:flex-start"><span>中止体检</span></button>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';
}

function startScan() {
  closeDrawer(); closeModal(); hideToast();
  if (realMode()) { openImportReal(); return; }
  state.view = 'scan';
  if (location.hash === '#/scan') { render(); window.scrollTo(0, 0); }
  else location.hash = '#/scan';
}

function runScan() {
  if (realMode()) {
    // 真机报告模式下不播放演示动画，直接回到报告
    state.view = 'report';
    if (location.hash === '#/report') render(); else location.hash = '#/report';
    return;
  }
  if (scanTimer) clearTimeout(scanTimer);
  var token = ++state.scanToken;
  var totalRules = 18;
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { reduce = false; }
  var stepMs = reduce ? 140 : (state.depth === 'deep' ? 1120 : 860);
  var steps = $$('#scan-steps .scan-step');
  var bar = $('#scan-bar'), countEl = $('#scan-count'), lbl = $('#scan-step-label'), feed = $('#scan-feed');
  var checked = 0;

  function alive() { return token === state.scanToken && state.view === 'scan'; }

  function tick(i) {
    if (!alive()) return;
    if (i >= SCAN_STEPS.length) { finish(); return; }
    steps.forEach(function (el, k) {
      el.classList.toggle('active', k === i);
      el.classList.toggle('done', k < i);
    });
    var s = SCAN_STEPS[i];
    if (lbl) lbl.textContent = '正在检查：' + s.name;
    var from = checked, to = checked + s.count, subs = 6, sub = 0;
    var subTimer = setInterval(function () {
      if (!alive()) { clearInterval(subTimer); return; }
      sub++;
      var v = Math.round(from + (to - from) * Math.min(1, sub / subs));
      if (countEl) countEl.textContent = v;
      if (bar) bar.style.width = Math.min(100, v / totalRules * 100) + '%';
      if (sub >= subs) clearInterval(subTimer);
    }, Math.max(50, Math.round(stepMs / subs)));
    checked = to;

    var logEl = $('#scan-log');
    if (logEl && s.list) {
      s.list.forEach(function (rid, k) {
        var rule = null;
        for (var j = 0; j < RULES.length; j++) if (RULES[j].id === rid) rule = RULES[j];
        if (!rule) return;
        var delay = Math.round(stepMs * 0.1) + k * Math.round(stepMs * 0.82 / s.list.length);
        setTimeout(function () {
          if (!alive() || !logEl) return;
          var any = state.findings.filter(function (x) { return x.rule === rid; });
          var hits = any.filter(function (x) { return x.status === 'open'; });
          var res = '未命中', cls = '';
          if (hits.length) { res = '命中 · ' + SEV[hits[0].sev].label; cls = 'hit'; }
          else if (any.length) { res = '已处置'; cls = 'ok'; }
          var line = document.createElement('div');
          if (cls) line.className = cls;
          line.innerHTML = '<span class="lg-id">' + rid + '</span><span class="lg-name">' + esc(rule.name) + '</span><span class="lg-res">' + res + '</span>';
          logEl.appendChild(line);
          while (logEl.children.length > 5) logEl.removeChild(logEl.firstChild);
        }, delay);
      });
    }

    s.reveal.forEach(function (fid, k) {
      var f = getF(fid);
      if (!f || f.status !== 'open') return;
      var delay = Math.round(stepMs * 0.38) + k * Math.round(stepMs * 0.3);
      setTimeout(function () {
        if (!alive() || !feed) return;
        var el = document.createElement('div');
        el.className = 'feed-item';
        el.innerHTML = '<span class="feed-dot ' + SEV[f.sev].cls + '"></span><b>' + esc(f.title) + '</b><span>' + SEV[f.sev].label + '</span>';
        feed.appendChild(el);
        while (feed.children.length > 3) feed.removeChild(feed.firstChild);
      }, delay);
    });

    scanTimer = setTimeout(function () { tick(i + 1); }, stepMs);
  }

  function finish() {
    steps.forEach(function (el) { el.classList.remove('active'); el.classList.add('done'); });
    if (bar) bar.style.width = '100%';
    if (countEl) countEl.textContent = totalRules;
    if (lbl) lbl.textContent = '汇总评分并生成报告…';
    scanTimer = setTimeout(function () {
      if (!alive()) return;
      recordSnapshot();
      state.view = 'report';
      if (location.hash === '#/report') { render(); window.scrollTo(0, 0); }
      else location.hash = '#/report';
    }, reduce ? 240 : 1000);
  }

  tick(0);
}
