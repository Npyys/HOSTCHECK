/* 电脑被黑了吗 · HOSTCHECK —— 发现详情抽屉 / 弹窗 */
'use strict';

/* =====================================================================
   发现详情抽屉
   ===================================================================== */

function statusNote(f) {
  if (f.status === 'fixed') return f.fixNote || '已处理，原始配置已备份。';
  if (f.status === 'whitelist') return '已加入白名单。该项目不再计入综合评分，可在「设置 → 白名单」中移出。';
  if (f.status === 'ack') return '已确认。该项目不再计入综合评分，记录仍保留在明细中，可随时恢复为待处理。';
  return '';
}

function drawerHTML(f) {
  var open = f.status === 'open';
  var note = statusNote(f);
  var ev = f.evidence.map(function (row) {
    return '<div class="d-ev-row"><em>' + esc(row[0]) + '</em><span>' + esc(row[1]) + '</span></div>';
  }).join('');
  var acts = f.actions.map(function (a) { return '<li><span>' + esc(a) + '</span></li>'; }).join('');
  var guide = ruleGuide(f.rule);
  var fp = f.falsePositive || guide.falsePositive || '';
  var checks = (f.manualCheck && f.manualCheck.length) ? f.manualCheck : (guide.manualCheck || []);
  var manual = checks.map(function (a) { return '<li><span>' + esc(a) + '</span></li>'; }).join('');
  var rel = (f.related || []).map(function (rid) {
    var r = getF(rid); if (!r) return '';
    return '<button class="rel-item" type="button" data-open="' + r.id + '"><span class="sev-badge ' + SEV[r.sev].cls + '">' + SEV[r.sev].label + '</span><span class="rel-t">' + esc(r.title) + '</span><span class="prio-go">查看 →</span></button>';
  }).join('');
  var foot = '';
  if (open) {
    if (f.fix) foot += '<button class="btn btn-primary btn-sm" type="button" data-action="ask-fix" data-id="' + f.id + '"><span>' + esc(f.fixLabel) + '</span></button>';
    foot += '<button class="btn btn-ghost btn-sm" type="button" data-action="ask-whitelist" data-id="' + f.id + '"><span>加入白名单</span></button>';
    foot += '<button class="btn btn-quiet btn-sm" type="button" data-action="ack" data-id="' + f.id + '"><span>标记已确认</span></button>';
  } else {
    foot += '<button class="btn btn-ghost btn-sm" type="button" data-action="restore-finding" data-id="' + f.id + '"><span>恢复为待处理</span></button>';
  }
  foot += '<button class="btn btn-quiet btn-sm" type="button" data-action="close-drawer" style="margin-left:auto"><span>关闭</span></button>';

  return '' +
    '<button class="drawer-close" type="button" data-action="close-drawer" aria-label="关闭详情"><span aria-hidden="true">✕</span></button>' +
    '<div class="drawer-body">' +
      '<div class="d-eyebrow"><span class="sev-badge ' + SEV[f.sev].cls + '">' + SEV[f.sev].label + '</span><span>' + f.rule + ' · ' + catName(f.cat) + '</span><span>·</span><span>' + STATUS_LABEL[f.status] + '</span></div>' +
      '<h2 class="d-title" id="drawer-title">' + esc(f.title) + '</h2>' +
      '<p class="d-brief">' + esc(f.brief) + '</p>' +
      '<div class="d-status-note ' + f.status + (note ? ' show' : '') + '">' + esc(note) + '</div>' +
      '<div class="d-sec"><div class="d-sec-h"><span>结论</span><span>记录时间 · ' + esc(f.time) + '</span></div><p class="d-text">' + esc(f.conclusion) + '</p></div>' +
      '<div class="d-sec"><div class="d-sec-h"><span>证据 · 只读采集</span><button class="text-btn" type="button" data-copy-ev="' + f.id + '"><span>复制证据</span></button></div><div class="d-ev">' + ev + '</div></div>' +
      '<div class="d-sec"><div class="d-sec-h"><span>判定依据</span><span>Why this is flagged</span></div><p class="d-text">' + esc(f.basis) + '</p></div>' +
      (fp ? '<div class="d-sec"><div class="d-sec-h"><span>误报说明</span><span>False positive notes</span></div><p class="d-text">' + esc(fp) + '</p></div>' : '') +
      (manual ? '<div class="d-sec"><div class="d-sec-h"><span>人工复核（只读）</span><span>' + checks.length + ' 步</span></div><ol class="d-actions">' + manual + '</ol></div>' : '') +
      '<div class="d-sec"><div class="d-sec-h"><span>处置建议</span><span>' + f.actions.length + ' 步</span></div><ol class="d-actions">' + acts + '</ol></div>' +
      (rel ? '<div class="d-sec"><div class="d-sec-h"><span>关联发现</span><span>Related</span></div><div class="rel-list">' + rel + '</div></div>' : '') +
      '<div class="d-sec"><a class="d-rule-link" href="#/rules" data-go="rules"><span>查看规则 ' + f.rule + ' 的数据来源与判定逻辑</span><span aria-hidden="true">→</span></a></div>' +
    '</div>' +
    '<div class="drawer-foot">' + foot + '</div>';
}

function openFinding(id) {
  var f = getF(id); if (!f) return;
  state.activeFinding = id;
  var d = $('#drawer');
  d.innerHTML = drawerHTML(f);
  d.classList.add('open');
  d.setAttribute('aria-hidden', 'false');
  $('#scrim').classList.add('show');
  document.body.classList.add('locked');
  var body = d.querySelector('.drawer-body'); if (body) body.scrollTop = 0;
}

function refreshDrawer() {
  if (!state.activeFinding) return;
  var f = getF(state.activeFinding);
  if (!f) { closeDrawer(); return; }
  var d = $('#drawer');
  var old = d.querySelector('.drawer-body');
  var st = old ? old.scrollTop : 0;
  d.innerHTML = drawerHTML(f);
  var nb = d.querySelector('.drawer-body'); if (nb) nb.scrollTop = st;
}

function closeDrawer() {
  var d = $('#drawer');
  if (!d) return;
  d.classList.remove('open');
  d.setAttribute('aria-hidden', 'true');
  $('#scrim').classList.remove('show');
  state.activeFinding = null;
  if (!$('#modal-root').innerHTML) document.body.classList.remove('locked');
}

/* =====================================================================
   弹窗
   ===================================================================== */

function modal(html, cls) {
  $('#modal-root').innerHTML = '<div class="modal" role="dialog" aria-modal="true"><div class="modal-scrim" data-close></div><div class="modal-panel' + (cls ? ' ' + cls : '') + '">' + html + '</div></div>';
  document.body.classList.add('locked');
}
function closeModal() {
  var root = $('#modal-root');
  if (!root || !root.innerHTML) return;
  root.innerHTML = '';
  if (!state.activeFinding) document.body.classList.remove('locked');
}

function askFix(id) {
  var f = getF(id); if (!f) return;
  modal(
    '<span class="m-eyebrow">确认处理 · ' + f.rule + '</span>' +
    '<h2 class="m-title">' + esc(f.fixLabel || '处理该项') + '？</h2>' +
    '<p class="m-text">即将对以下项目执行处理。执行前会自动备份原始配置，处理后可在提示条中撤销，也可通过重新体检复核结果。</p>' +
    '<ul class="m-list">' +
      '<li><span>' + esc(f.title) + '</span></li>' +
      '<li><span>修改前备份：' + (f.id === 'f5' ? '导出扩展清单与浏览器设置' : '保存原始注册表值或配置文件') + '</span></li>' +
      '<li><span>处理后状态：已处理，不再计入综合评分</span></li>' +
    '</ul>' +
    '<p class="m-note">若你不确定该来源是否由本人操作，可先关闭弹窗并导出报告留档。</p>' +
    '<div class="m-actions"><button class="btn btn-quiet btn-sm" type="button" data-close><span>取消</span></button><button class="btn btn-primary btn-sm" type="button" data-action="confirm-fix" data-id="' + f.id + '"><span>确认执行</span></button></div>'
  );
}

function askWhitelist(id) {
  var f = getF(id); if (!f) return;
  modal(
    '<span class="m-eyebrow">加入白名单 · ' + f.rule + '</span>' +
    '<h2 class="m-title">确认这是可信项目？</h2>' +
    '<p class="m-text">加入白名单后，该项目不再计入综合评分，但会保留在风险明细与规则库的命中记录中，方便之后复查。</p>' +
    '<ul class="m-list">' +
      '<li><span>' + esc(f.title) + '</span></li>' +
      '<li><span>综合评分将相应恢复 ' + SEV[f.sev].deduct + ' 分（' + SEV[f.sev].label + '权重）</span></li>' +
      '<li><span>可随时在「设置 → 白名单」中移出</span></li>' +
    '</ul>' +
    '<div class="m-actions"><button class="btn btn-quiet btn-sm" type="button" data-close><span>取消</span></button><button class="btn btn-primary btn-sm" type="button" data-action="confirm-whitelist" data-id="' + f.id + '"><span>确认加入</span></button></div>'
  );
}

function openAboutModal() {
  modal(
    '<span class="m-eyebrow">BOUNDARY · 检测边界</span>' +
    '<h2 class="m-title">它查什么，不查什么</h2>' +
    '<p class="m-text">「电脑被黑了吗」回答一个具体问题：这台 Windows 电脑的系统配置与痕迹中，是否存在与入侵或异常远程访问相符的迹象。</p>' +
    '<ul class="m-list">' +
      '<li><span><b style="font-weight:500;color:var(--ink)">它做：</b>只读采集自启项、计划任务、账号、远程入口、网络配置、浏览器扩展、防护设置与系统痕迹，并给出可解释的结论。</span></li>' +
      '<li><span><b style="font-weight:500;color:var(--ink)">它不做：</b>病毒查杀、内存扫描、实时行为拦截与网络流量分析；不替代杀毒软件或 EDR。</span></li>' +
      '<li><span><b style="font-weight:500;color:var(--ink)">如何判定：</b>每条高危规则都要求明确的特征组合（例如脚本宿主与编码或隐藏参数同时出现）；配置类风险单独分级，不与入侵证据混同。</span></li>' +
      '<li><span><b style="font-weight:500;color:var(--ink)">隐私：</b>检测在本机完成，数据不会上传。分享长图仅包含评分与风险标题。</span></li>' +
    '</ul>' +
    '<p class="m-note">' + (realMode() ? '当前显示的是 HOSTCHECK 的真实采集结果。若怀疑凭据已泄露，请优先修改相关账户密码并开启二次验证。' : '当前展示的数据为交互示例。在 Windows 上运行 HOSTCHECK 本机采集程序即可查看本机真实结果。若怀疑凭据已泄露，请优先修改相关账户密码并开启二次验证。') + '</p>' +
    '<div class="m-actions"><button class="btn btn-primary btn-sm" type="button" data-close><span>我知道了</span></button></div>'
  );
}

function openShortcutsModal() {
  modal(
    '<span class="m-eyebrow">SHORTCUTS · 快捷键</span>' +
    '<h2 class="m-title">键盘操作</h2>' +
    '<p class="m-text">页面不依赖鼠标即可完成主要操作。在输入框中键入时，以下单键快捷键不会触发。</p>' +
    '<ul class="kbd-list">' +
      '<li><span>聚焦搜索框（风险明细 / 规则库）</span><span><span class="kbd">/</span></span></li>' +
      '<li><span>打开快捷键说明</span><span><span class="kbd">?</span></span></li>' +
      '<li><span>关闭抽屉、弹窗或提示</span><span><span class="kbd">Esc</span></span></li>' +
      '<li><span>打开当前聚焦的条目或卡片</span><span><span class="kbd">Enter</span></span></li>' +
      '<li><span>在可交互条目之间移动</span><span><span class="kbd">Tab</span></span></li>' +
    '</ul>' +
    '<div class="m-actions"><button class="btn btn-primary btn-sm" type="button" data-close><span>知道了</span></button></div>'
  );
}

function openExportModal() {
  var rm = realMode();
  var btns = '<button class="btn btn-primary btn-sm" type="button" data-action="export-html-redacted"><span>脱敏离线报告</span></button>' +
    '<button class="btn btn-ghost btn-sm" type="button" data-action="export-json"><span>下载 JSON 报告</span></button>' +
    '<button class="btn btn-ghost btn-sm" type="button" data-action="print-report"><span>打印 / 存为 PDF</span></button>' +
    '<button class="btn btn-ghost btn-sm" type="button" data-action="export-md"><span>导出处置清单</span></button>' +
    '<button class="btn btn-ghost btn-sm" type="button" data-action="export-share"><span>生成分享长图</span></button>' +
    '<button class="btn btn-quiet btn-sm" type="button" data-close style="margin-left:auto"><span>关闭</span></button>';
  modal(
    '<span class="m-eyebrow">EXPORT · 导出</span>' +
    '<h2 class="m-title">导出体检报告</h2>' +
    '<p class="m-text">报告包含综合评分、全部发现、证据位置与当前处理状态。' + (rm ? 'JSON 保持 HOSTCHECK 报告结构，可再次导入本页面留档查看；' : '') + '脱敏离线报告为单文件 HTML，隐藏主机名、用户名与个人目录路径，并附报告摘要；处置清单为 Markdown，适合留档、打印与逐项复核；分享长图仅包含评分与风险标题，不含账户名与本机路径。</p>' +
    '<ul class="m-list">' +
      '<li><span>脱敏离线报告（HTML）：单文件、可直接打开或打印，已隐藏主机名/用户名/个人路径，含误报说明、人工复核步骤与 SHA-256 摘要</span></li>' +
      '<li><span>JSON 报告：' + state.findings.length + ' 项发现，含证据与判定依据</span></li>' +
      '<li><span>打印 / 存为 PDF：调用浏览器打印，自动隐藏导航与按钮</span></li>' +
      '<li><span>处置清单（Markdown）：' + openList().length + ' 项待处理项的证据、判定依据与处置步骤</span></li>' +
      '<li><span>分享长图：720 × 1040，仅摘要</span></li>' +
    '</ul>' +
    '<div class="m-actions" style="justify-content:flex-start; flex-wrap:wrap; gap:8px">' + btns + '</div>' +
    '<div id="share-zone"></div>'
  );
}
