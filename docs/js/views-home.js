/* 电脑被黑了吗 · HOSTCHECK —— 视图：首页（待检查首页 / 概览） */
'use strict';

/* =====================================================================
   视图：首页
   ===================================================================== */

function sealSVG(score) {
  var R = 152, C = 2 * Math.PI * R;
  var off = C * (1 - score / 100);
  var ticks = '';
  for (var i = 0; i < 72; i++) {
    var a = (i / 72) * Math.PI * 2;
    var major = i % 6 === 0;
    var r1 = major ? 192 : 196, r2 = 204;
    var x1 = (240 + Math.cos(a) * r1).toFixed(1), y1 = (240 + Math.sin(a) * r1).toFixed(1);
    var x2 = (240 + Math.cos(a) * r2).toFixed(1), y2 = (240 + Math.sin(a) * r2).toFixed(1);
    ticks += '<line class="ring-tick' + (major ? ' major' : '') + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"></line>';
  }
  return '' +
    '<svg class="seal" viewBox="0 0 480 480" aria-hidden="true">' +
      '<defs><path id="sealPath" d="M240,240 m-186,0 a186,186 0 1,1 372,0 a186,186 0 1,1 -372,0"></path></defs>' +
      '<circle class="ring-outer" cx="240" cy="240" r="226"></circle>' +
      '<circle class="ring-dash" cx="240" cy="240" r="214"></circle>' +
      ticks +
      '<text class="around"><textPath href="#sealPath" startOffset="0">HOSTCHECK · LOCAL READ-ONLY INSPECTION · 本地只读检测 · 不替代杀毒软件 · </textPath></text>' +
      '<circle class="halo" cx="240" cy="240" r="132"></circle>' +
      '<circle class="track" cx="240" cy="240" r="' + R + '"></circle>' +
      '<circle class="prog" cx="240" cy="240" r="' + R + '" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" data-offset="' + off.toFixed(1) + '"></circle>' +
    '</svg>';
}

function localEnvCheckHTML() {
  var e = (window.__HC_LOCAL__ && window.__HC_LOCAL__.env) || {};
  if (!e || !e.python) return '';
  var admin = !!e.elevated;
  return '<div class="env-check" role="status">' +
    '<span class="env-check-title">检查前环境自检</span>' +
    '<span class="env-chip">Python ' + esc(e.python) + '</span>' +
    '<span class="env-chip">' + esc(e.os || 'Windows') + (e.arch ? ' · ' + esc(e.arch) : '') + '</span>' +
    '<span class="env-chip ' + (admin ? 'ok' : 'warn') + '">' + (admin ? '管理员 · 18 条完整采集' : '普通用户 · R-16 排除项可能受限') + '</span>' +
    '<span class="env-note">' + (admin
      ? '当前权限可读取 Defender 排除项等受保护位置。'
      : '其余 17 条规则可正常执行；受限项会标记“未完成检查”，不扣分。') + '</span>' +
  '</div>';
}

function viewLocalReady() {
  var scanning = !!state.localScanning;
  var actions = scanning
    ? '<button class="btn btn-primary" type="button" disabled style="opacity:.72;cursor:progress"><span>正在检查本机配置…</span></button>' +
      '<span class="btn btn-quiet" style="pointer-events:none;opacity:.5"><span>只读采集中</span></span>'
    : '<button class="btn btn-primary" data-action="rescan" type="button"><span>开始检查</span><span aria-hidden="true">→</span></button>' +
      '<button class="btn btn-quiet" data-action="import-real" type="button"><span>导入已有报告</span></button>';
  var meta = scanning
    ? '<span>读取注册表与计划任务</span><span>核验文件数字签名</span><span>通常 3–10 秒</span><span>请保持页面打开</span>'
    : '<span>只读采集</span><span>不修改系统配置</span><span>不联网、不上传</span><span>约 3–10 秒</span>';
  var eyebrow = scanning
    ? '<span class="pulse"></span><span>正在检查本机 · 只读采集</span>'
    : '<span class="pulse"></span><span>本地体检 · Windows</span>';
  var sealCenter = scanning
    ? '<span class="seal-score" style="letter-spacing:3px">···</span><span class="seal-unit">正在检查 · Scanning</span><span class="seal-level">读取本机配置中</span>'
    : '<span class="seal-score" style="font-size:38px;letter-spacing:6px;padding-left:6px">待检</span><span class="seal-unit">等待检查 · Ready</span><span class="seal-level">尚未采集</span>';
  var sealTags = scanning
    ? '<span class="orbit-tag t1"><i style="background:var(--med)"></i><span>采集阶段</span></span>' +
      '<span class="orbit-tag t2"><i style="background:var(--low)"></i><span>签名核验</span></span>' +
      '<span class="orbit-tag t3"><i style="background:var(--high)"></i><span>规则判定</span></span>'
    : '<span class="orbit-tag t1"><i style="background:var(--high)"></i><span>8 类位置</span></span>' +
      '<span class="orbit-tag t2"><i style="background:var(--med)"></i><span>' + RULES.length + ' 条规则</span></span>' +
      '<span class="orbit-tag t3"><i style="background:var(--low)"></i><span>只读 · 不联网</span></span>';
  var catsHTML = CATS.map(function (c, i) {
    return '<button class="cat-item" data-go="rules" type="button">' +
      '<span class="cat-idx"><span>' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span><span class="cat-en">查看 →</span></span>' +
      '<span class="cat-name">' + c.name + '</span>' +
      '<span class="cat-desc">' + c.desc + '</span>' +
      '<span class="cat-count">' + c.count + ' 条规则</span>' +
    '</button>';
  }).join('');

  return '' +
  '<div class="wrap">' +
    '<section class="hero">' +
      '<div class="hero-copy">' +
        '<span class="eyebrow-pill">' + eyebrow + '</span>' +
        '<h1>这台电脑，<br>有没有留下<em>入侵痕迹</em>？</h1>' +
        '<p class="hero-lead">「电脑被黑了吗」检查开机自启、账号、远程入口、网络与防护配置中的异常迹象。点击「开始检查」，由本机只读采集并逐条判定；每条结论都附带<strong>证据位置</strong>与<strong>判定依据</strong>，不修改系统，不上传数据。</p>' +
        '<div class="hero-actions">' + actions + '</div>' +
        '<div class="hero-meta">' + meta + '</div>' +
        localEnvCheckHTML() +
      '</div>' +
      '<div class="seal-zone" style="pointer-events:none;cursor:default" aria-label="等待检查">' +
        sealSVG(100) +
        '<div class="seal-center">' + sealCenter + '</div>' +
        sealTags +
      '</div>' +
    '</section>' +

    '<section class="sec" id="sec-cats">' +
      '<div class="sec-head">' +
        '<div><span class="kicker">Scope / 检测范围</span><h2 class="sec-title">八类位置，逐项核对</h2></div>' +
        '<p class="sec-note">从会随开机自动运行的位置，到会改变网络走向的配置，都是入侵后常被改动的地方。点击任一类别可查看该类规则的数据来源与判定条件。</p>' +
      '</div>' +
      '<div class="cat-grid">' + catsHTML + '</div>' +
    '</section>' +

    '<section class="sec">' +
      '<div class="sec-head">' +
        '<div><span class="kicker">Method / 判定依据</span><h2 class="sec-title">结论是怎么得出的</h2></div>' +
        '<p class="sec-note">每条规则都有明确的判定条件与数据来源，结论附证据位置，可逐项复核。</p>' +
      '</div>' +
      '<div class="basis-grid">' +
        '<div class="basis-item"><span class="basis-no">01</span><h3>只读采集</h3><p>全部数据取自本机只读来源：注册表、计划任务 XML、进程快照、本地管理员组、hosts 文件与 Chrome / Edge 配置。不做内存扫描，不写入系统配置，不联网。</p></div>' +
        '<div class="basis-item"><span class="basis-no">02</span><h3>多条件判定</h3><p>每条规则都有明确的判定条件：例如计划任务需脚本宿主与编码或隐藏参数同时出现，Defender 排除项需位于用户可写目录或磁盘根目录。单一进程名或关键词不会触发高危；配置类问题单独分级。</p></div>' +
        '<div class="basis-item"><span class="basis-no">03</span><h3>可解释，可复核</h3><p>每条结论附带证据位置、判定依据与处置步骤；处置后点击「重新采集」即可复核。本工具为只读模式，不自动修改系统，所有处置由使用者确认后手动执行。</p></div>' +
      '</div>' +
    '</section>' +
  '</div>';
}

function viewHome() {
  if (localMode() && !realMode()) return viewLocalReady();
  var score = scoreOf(), lv = levelOf(score), oc = openCounts();
  var open = sortBySev(openList());
  var top = open.slice(0, 3);

  var catsHTML = CATS.map(function (c, i) {
    return '<button class="cat-item" data-open-cat="' + c.id + '" type="button">' +
      '<span class="cat-idx"><span>' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span><span class="cat-en">查看 →</span></span>' +
      '<span class="cat-name">' + c.name + '</span>' +
      '<span class="cat-desc">' + c.desc + '</span>' +
      '<span class="cat-count">' + c.count + ' 条规则</span>' +
    '</button>';
  }).join('');

  var latestRows = top.map(function (f) {
    return '<button class="latest-row" data-open="' + f.id + '" type="button">' +
      '<span class="sev-badge ' + SEV[f.sev].cls + '">' + SEV[f.sev].label + '</span>' +
      '<span style="flex:1;min-width:0;display:block">' +
        '<span class="lr-title">' + esc(f.title) + '</span>' +
        '<span class="lr-sub">' + esc(f.brief) + '</span>' +
      '</span>' +
      '<span class="prio-go">查看 →</span>' +
    '</button>';
  }).join('');

  return '' +
  '<div class="wrap">' +
    '<section class="hero">' +
      '<div class="hero-copy">' +
        '<span class="eyebrow-pill"><span class="pulse"></span><span>本地只读体检 · Windows</span></span>' +
        '<h1>你的电脑，<br>有没有留下<em>入侵痕迹</em>？</h1>' +
        '<p class="hero-lead">「电脑被黑了吗」检查开机自启、账号、远程入口、网络与防护配置中的异常迹象。每条结论都附带<strong>证据位置</strong>与<strong>判定依据</strong>；全部检测在本机完成，不修改系统，不上传数据。</p>' +
        '<div class="hero-actions">' + heroActionsHTML() + '</div>' +
        '<div class="hero-meta">' + heroMetaHTML() + '</div>' +
      '</div>' +
      '<div class="seal-zone" data-go="report" role="button" tabindex="0" aria-label="查看体检报告">' +
        sealSVG(score) +
        '<div class="seal-center">' +
          '<span class="seal-score">' + score + '</span>' +
          '<span class="seal-unit">综合评分 · Score</span>' +
          '<span class="seal-level ' + lv.cls + '">' + lv.t + '</span>' +
        '</div>' +
        '<span class="orbit-tag t1"><i style="background:var(--high)"></i><span>高危 · ' + oc.high + ' 项待处理</span></span>' +
        '<span class="orbit-tag t2"><i style="background:var(--med)"></i><span>中危 · ' + oc.medium + ' 项待核查</span></span>' +
        '<span class="orbit-tag t3"><i style="background:var(--low)"></i><span>低危与提示 · ' + (oc.low + oc.info) + ' 项</span></span>' +
      '</div>' +
    '</section>' +

    '<section class="sec" id="sec-cats">' +
      '<div class="sec-head">' +
        '<div><span class="kicker">Scope / 检测范围</span><h2 class="sec-title">八类位置，逐项核对</h2></div>' +
        '<p class="sec-note">从会随开机自动运行的位置，到会改变网络走向的配置，都是入侵后常被改动的地方。点击任一类别可直接查看对应发现。</p>' +
      '</div>' +
      '<div class="cat-grid">' + catsHTML + '</div>' +
    '</section>' +

    (realMode() ? '' : '<section class="sec" id="sec-self">' +
      '<div class="sec-head">' +
        '<div><span class="kicker">Self-check / 30 秒自检</span><h2 class="sec-title">先凭直觉回答五个问题</h2></div>' +
        '<p class="sec-note">这不是检测结果，只用于帮你判断该重点查看哪一类。任一项回答“是”，都建议做一次完整体检。</p>' +
      '</div>' +
      '<div id="self-zone" class="self">' + selfInnerHTML() + '</div>' +
    '</section>') +

    '<section class="sec">' +
      '<div class="sec-head">' +
        '<div><span class="kicker">Method / 判定依据</span><h2 class="sec-title">结论是怎么得出的</h2></div>' +
        '<p class="sec-note">每条规则都有明确的判定条件与数据来源，结论附证据位置，可逐项复核。</p>' +
      '</div>' +
      '<div class="basis-grid">' +
        '<div class="basis-item"><span class="basis-no">01</span><h3>只读采集</h3><p>全部数据取自本机只读来源：注册表、计划任务 XML、进程快照、本地管理员组、hosts 文件与 Chrome / Edge 配置。不做内存扫描，不写入系统配置，不联网。</p></div>' +
        '<div class="basis-item"><span class="basis-no">02</span><h3>多条件判定</h3><p>每条规则都有明确的判定条件：例如计划任务需脚本宿主与编码或隐藏参数同时出现，Defender 排除项需位于用户可写目录或磁盘根目录。单一进程名或关键词不会触发高危；配置类问题单独分级。</p></div>' +
        '<div class="basis-item"><span class="basis-no">03</span><h3>可解释，可复核</h3><p>每条结论附带证据位置、判定依据与处置步骤；处置后' + (localMode() ? '点击「重新采集」' : '重新运行 HOSTCHECK 采集并导入新报告') + '即可复核。本工具为只读模式，不自动修改系统，所有处置由使用者确认后手动执行。</p></div>' +
      '</div>' +
    '</section>' +

    '<section class="sec">' +
      '<div class="sec-head">' +
        '<div><span class="kicker">Last check / 最近一次</span><h2 class="sec-title">上次体检摘要</h2></div>' +
        '<p class="sec-note">' + homeDataNote() + '</p>' +
      '</div>' +
      '<div class="latest">' +
        '<div class="latest-score">' +
          '<span class="latest-num">' + score + '<small>/100</small></span>' +
          '<span class="latest-meta">' + state.scannedAt + '<br>综合评分 · ' + lv.t + '</span>' +
        '</div>' +
        '<div>' +
          '<div class="latest-list">' + (latestRows || '<span class="cmp-empty" style="border:0">当前没有待处理的发现。</span>') + '</div>' +
          '<div class="latest-actions">' +
            '<button class="btn btn-dark btn-sm" data-go="report" type="button"><span>查看完整报告</span></button>' +
            '<button class="btn btn-ghost btn-sm" data-go="findings" type="button"><span>全部 ' + state.findings.length + ' 项发现</span></button>' +
            homeScanBtnHTML() +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>' +
  '</div>';
}
