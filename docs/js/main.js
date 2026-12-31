/* 电脑被黑了吗 · HOSTCHECK —— 视图绑定 / 事件代理 / 启动 */
'use strict';

/* =====================================================================
   视图绑定
   ===================================================================== */

function bindFindings() {
  var q = $('#f-q');
  if (q) q.addEventListener('input', function () { state.filter.q = q.value; renderFindingsList(); });
  var c = $('#f-cat');
  if (c) c.addEventListener('change', function () { state.filter.cat = c.value; renderFindingsList(); });
  var s = $('#f-status');
  if (s) s.addEventListener('change', function () { state.filter.status = s.value; renderFindingsList(); });
  var so = $('#f-sort');
  if (so) so.addEventListener('change', function () { state.filter.sort = so.value; renderFindingsList(); });
  renderFindingsList();
}

function bindRules() {
  var q = $('#r-q');
  if (q) q.addEventListener('input', function () { state.ruleFilter.q = q.value; renderRulesList(); });
  var c = $('#r-cat');
  if (c) c.addEventListener('change', function () { state.ruleFilter.cat = c.value; renderRulesList(); });
  var h = $('#r-hit');
  if (h) h.addEventListener('click', function () {
    state.ruleFilter.hitOnly = !state.ruleFilter.hitOnly;
    h.classList.toggle('on', state.ruleFilter.hitOnly);
    renderRulesList();
  });
  renderRulesList();
}

function setHistIndex(i) {
  if (isNaN(i) || i === state.histIndex || i < 0 || i >= HISTORY.length) return;
  state.histIndex = i;
  var svg = $('#hist-svg');
  if (svg) svg.outerHTML = histSVG();
  var d = $('#hist-detail');
  if (d) d.innerHTML = histDetailHTML(state.histIndex);
  bindHistory();
}
function histHover(e) {
  var g = e.target && e.target.closest ? e.target.closest('[data-hi]') : null;
  if (!g) return;
  setHistIndex(parseInt(g.getAttribute('data-hi'), 10));
}
function histMove(e) {
  var svg = $('#hist-svg'); if (!svg) return;
  var r = svg.getBoundingClientRect();
  if (!r.width) return;
  var rel = (e.clientX - r.left) / r.width * H_W;
  var step = (H_W - H_PL - H_PR) / (HISTORY.length - 1);
  var i = Math.round((rel - H_PL) / step);
  if (i < 0) i = 0; if (i > HISTORY.length - 1) i = HISTORY.length - 1;
  setHistIndex(i);
}
function bindHistory() {
  var sel = $('#hist-host');
  if (sel && !sel.getAttribute('data-bound')) {
    sel.setAttribute('data-bound', '1');
    sel.addEventListener('change', function () {
      state.histHost = sel.value;
      store('hc-hist-host', sel.value);
      syncRealHistory();
      render();
    });
  }
  var svg = $('#hist-svg'); if (!svg) return;
  svg.addEventListener('click', histHover);
  svg.addEventListener('mousemove', histMove);
}

/* =====================================================================
   事件代理
   ===================================================================== */

function handleAction(action, el) {
  if (action === 'theme') { setTheme(state.theme === 'dark' ? 'light' : 'dark'); return; }
  if (action === 'start-scan') { startScan(); return; }
  if (action === 'import-real') { openImportReal(); return; }
  if (action === 'exit-real') { exitRealMode(); return; }
  if (action === 'cancel-scan') { state.scanToken++; if (scanTimer) clearTimeout(scanTimer); go('home'); return; }
  if (action === 'export') { openExportModal(); return; }
  if (action === 'about') { openAboutModal(); return; }
  if (action === 'shortcuts') { openShortcutsModal(); return; }
  if (action === 'to-top') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (action === 'reset-self') { state.self = [null, null, null, null, null]; updateSelf(); return; }
  if (action === 'toggle-rules') {
    var rows = $$('.rule-row');
    var anyClosed = rows.some(function (r) { return !r.classList.contains('open'); });
    rows.forEach(function (r) { r.classList.toggle('open', anyClosed); });
    var btn = $('#r-expand');
    if (btn) { var bs = btn.querySelector('span'); if (bs) bs.textContent = anyClosed ? '收起全部' : '展开全部'; }
    return;
  }
  if (action === 'reset') { resetAll(); return; }
  if (action === 'goto-sev') {
    closeDrawer();
    resetFilter({ sev: el.getAttribute('data-sev') });
    go('findings');
    return;
  }
  if (action === 'close-drawer') { closeDrawer(); return; }
  if (action === 'ask-fix') { askFix(el.getAttribute('data-id')); return; }
  if (action === 'confirm-fix') { confirmFix(el.getAttribute('data-id')); return; }
  if (action === 'ask-whitelist') { askWhitelist(el.getAttribute('data-id')); return; }
  if (action === 'confirm-whitelist') { confirmWhitelist(el.getAttribute('data-id')); return; }
  if (action === 'ack') { ackFinding(el.getAttribute('data-id')); return; }
  if (action === 'restore-finding') { restoreFinding(el.getAttribute('data-id')); return; }
  if (action === 'rescan') { realRescan(); return; }
  if (action === 'dismiss-recheck') { dismissRecheck(); return; }
  if (action === 'load-report') { loadRealReport(parseInt(el.getAttribute('data-idx'), 10)); return; }
  if (action === 'print-report') { printReport(); return; }
  if (action === 'export-md') { exportChecklist(); return; }
  if (action === 'export-json') { exportJSON(); return; }
  if (action === 'export-html-redacted') { exportRedactedHTML(); return; }
  if (action === 'export-share') { exportShare(); return; }
  if (action === 'save-share') { saveShare(); return; }
}

function onClick(e) {
  var t;
  if ((t = e.target.closest('[data-toast-action]'))) {
    var fn = state.toastAction;
    hideToast();
    if (fn) fn();
    return;
  }
  if ((t = e.target.closest('[data-close]'))) { closeModal(); return; }
  if ((t = e.target.closest('[data-action]'))) { handleAction(t.getAttribute('data-action'), t); return; }
  if ((t = e.target.closest('[data-go]'))) { e.preventDefault(); go(t.getAttribute('data-go')); return; }
  if ((t = e.target.closest('[data-open]'))) { openFinding(t.getAttribute('data-open')); return; }
  if ((t = e.target.closest('[data-open-cat]'))) {
    resetFilter({ cat: t.getAttribute('data-open-cat') });
    go('findings');
    return;
  }
  if ((t = e.target.closest('[data-fsev]'))) {
    resetFilter({ sev: t.getAttribute('data-fsev') });
    state.view = 'findings';
    if (location.hash === '#/findings') { render(); window.scrollTo(0, 0); } else location.hash = '#/findings';
    return;
  }
  if ((t = e.target.closest('[data-self]'))) {
    var si = parseInt(t.getAttribute('data-self'), 10);
    if (!isNaN(si)) { state.self[si] = t.getAttribute('data-v') === 'yes'; updateSelf(); }
    return;
  }
  if ((t = e.target.closest('[data-set-theme]'))) { setTheme(t.getAttribute('data-set-theme')); render(); return; }
  if ((t = e.target.closest('[data-set-depth]'))) { state.depth = t.getAttribute('data-set-depth'); store('hc-depth', state.depth); render(); showToast('扫描深度已切换为' + (state.depth === 'deep' ? '深度体检' : '快速体检')); return; }
  if ((t = e.target.closest('[data-toggle-cat]'))) { toggleCat(t.getAttribute('data-toggle-cat')); return; }
  if ((t = e.target.closest('[data-unwhitelist]'))) { restoreFinding(t.getAttribute('data-unwhitelist')); return; }
  if ((t = e.target.closest('[data-copy-ev]'))) { copyEvidence(t.getAttribute('data-copy-ev')); return; }
  if ((t = e.target.closest('.rule-row'))) { t.classList.toggle('open'); return; }
}

function onKeydown(e) {
  if (e.key === 'Escape') {
    if ($('#modal-root').innerHTML) { closeModal(); return; }
    if (state.activeFinding) { closeDrawer(); return; }
    return;
  }
  var typing = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
    if (e.key === '/') {
      var s = $('#f-q') || $('#r-q');
      if (s) { e.preventDefault(); s.focus(); if (s.select) s.select(); }
      return;
    }
    if (e.key === '?') { e.preventDefault(); openShortcutsModal(); return; }
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') {
    if (e.target.matches('[data-open]')) { e.preventDefault(); openFinding(e.target.getAttribute('data-open')); return; }
    if (e.target.matches('[data-go]')) { e.preventDefault(); go(e.target.getAttribute('data-go')); return; }
  }
}

/* =====================================================================
   启动
   ===================================================================== */

function init() {
  var t = store('hc-theme');
  setTheme(t === 'dark' ? 'dark' : 'light');
  var d = store('hc-depth');
  state.depth = d === 'deep' ? 'deep' : 'quick';
  var hh = store('hc-hist-host');
  if (hh) state.histHost = hh;
  if (window.__HC_REPORT__) {
    try {
      var lr = normalizeReport(window.__HC_REPORT__);
      applyRealReport(lr);
      saveState();
    } catch (e) {}
  }
  loadState();

  var fi = $('#real-file');
  if (!fi) {
    fi = document.createElement('input');
    fi.type = 'file'; fi.id = 'real-file'; fi.accept = '.json,application/json'; fi.style.display = 'none';
    document.body.appendChild(fi);
    fi.addEventListener('change', function () { if (fi.files && fi.files[0]) handleRealFile(fi.files[0]); });
  }
  document.addEventListener('dragover', function (e) {
    if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) e.preventDefault();
  });
  document.addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      e.preventDefault();
      handleRealFile(e.dataTransfer.files[0]);
    }
  });

  window.addEventListener('hashchange', onHash);
  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('scroll', updateScrollUi, { passive: true });
  window.addEventListener('resize', updateScrollUi);

  var homeView = (localMode() && window.__HC_REPORT__) ? 'report' : 'home';
  var v = (location.hash || '').replace(/^#\/?/, '').split('?')[0] || homeView;
  if (VIEWS.indexOf(v) < 0) v = homeView;
  if (!location.hash) { try { history.replaceState(null, '', '#/' + homeView); } catch (e) { location.hash = '#/' + homeView; } }
  state.view = v;
  render();
  if (serverHistoryOn()) {
    refreshHistoryFromServer(function () {
      if (state.view === 'history') render();
    });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
