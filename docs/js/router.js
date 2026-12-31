/* 电脑被黑了吗 · HOSTCHECK —— 路由与渲染入口 */
'use strict';

/* =====================================================================
   路由与渲染入口
   ===================================================================== */

var VIEWS = ['home', 'report', 'findings', 'history', 'rules', 'settings', 'scan'];
var scanTimer = null;
var toastTimer = null;

function getF(id) {
  for (var i = 0; i < state.findings.length; i++) if (state.findings[i].id === id) return state.findings[i];
  return null;
}

function setTheme(t) {
  state.theme = t;
  document.documentElement.setAttribute('data-theme', t);
  store('hc-theme', t);
  updateThemeIcon();
}
function updateThemeIcon() {
  var b = $('[data-action="theme"]'); if (!b) return;
  b.innerHTML = state.theme === 'dark'
    ? '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="3.2" stroke="currentColor" stroke-width="1.4"></circle><path d="M8 1.6v1.6M8 12.8v1.6M1.6 8h1.6M12.8 8h1.6M3.5 3.5l1.1 1.1M11.4 11.4l1.1 1.1M12.5 3.5l-1.1 1.1M4.6 11.4l-1.1 1.1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"></path></svg>'
    : '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M13.2 9.6A5.4 5.4 0 1 1 6.4 2.8a4.2 4.2 0 0 0 6.8 6.8z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"></path></svg>';
}
function updateNav() {
  $$('[data-nav]').forEach(function (a) {
    a.classList.toggle('active', a.getAttribute('data-nav') === state.view);
  });
}

function render() {
  var app = $('#app');
  var v = state.view;
  if (v === 'home') app.innerHTML = viewHome();
  else if (v === 'report') app.innerHTML = viewReport();
  else if (v === 'findings') app.innerHTML = viewFindings();
  else if (v === 'history') app.innerHTML = viewHistory();
  else if (v === 'rules') app.innerHTML = viewRules();
  else if (v === 'settings') app.innerHTML = viewSettings();
  else if (v === 'scan') app.innerHTML = viewScan();
  if (state._renderedView !== v) {
    app.classList.remove('view-in');
    void app.offsetWidth;
    app.classList.add('view-in');
    state._renderedView = v;
  }
  updateNav();
  setTimeout(function () {
    $$('[data-offset]').forEach(function (el) {
      el.style.strokeDashoffset = el.getAttribute('data-offset');
    });
  }, 90);
  if (v === 'findings') bindFindings();
  else if (v === 'rules') bindRules();
  else if (v === 'history') bindHistory();
  else if (v === 'scan') runScan();
  else if (v === 'report') fillReportDigest();
  updateScrollUi();
}

function updateScrollUi() {
  var doc = document.documentElement;
  var max = doc.scrollHeight - window.innerHeight;
  var y = window.pageYOffset || doc.scrollTop || 0;
  var bar = $('#read-bar');
  if (bar) bar.style.width = (max > 0 ? Math.min(100, Math.max(0, y / max * 100)) : 0) + '%';
  var tt = $('#totop');
  if (tt) tt.classList.toggle('show', y > 520);
}

function saveState() {
  try {
    store('hc-findings', JSON.stringify(state.findings.map(function (f) { return { id: f.id, status: f.status }; })));
    store('hc-disabled', JSON.stringify(state.disabled));
    if (state.real) store('hc-real', JSON.stringify(serializeReal()));
    else { try { localStorage.removeItem('hc-real'); } catch (e) {} }
  } catch (e) {}
}
function loadState() {
  try {
    var rr = store('hc-real');
    if (rr) {
      try { applyRealReport(normalizeReport(JSON.parse(rr))); }
      catch (e) { try { localStorage.removeItem('hc-real'); } catch (e2) {} }
    }
    var raw = store('hc-findings');
    if (raw) {
      JSON.parse(raw).forEach(function (s) {
        var f = getF(s.id);
        if (f && s.status && STATUS_LABEL[s.status]) f.status = s.status;
      });
    }
    var d = store('hc-disabled');
    if (d) { var arr = JSON.parse(d); if (arr && arr.length !== undefined) state.disabled = arr; }
    var rc = store('hc-recheck');
    if (rc) {
      var rco = JSON.parse(rc);
      if (rco && typeof rco === 'object') state.recheck = { baseline: rco.baseline || null, result: rco.result || null, dismissed: !!rco.dismissed };
    }
  } catch (e) {}
}
function clearState() {
  try { localStorage.removeItem('hc-findings'); localStorage.removeItem('hc-disabled'); } catch (e) {}
}

function go(view) {
  closeDrawer();
  closeModal();
  hideToast();
  var h = '#/' + view;
  if (location.hash === h) {
    state.view = view;
    render();
    window.scrollTo(0, 0);
  } else {
    location.hash = h;
  }
}

function onHash() {
  var v = (location.hash || '').replace(/^#\/?/, '').split('?')[0] || 'home';
  if (VIEWS.indexOf(v) < 0) v = 'home';
  if (state.view === 'scan' && v !== 'scan') {
    state.scanToken++;
    if (scanTimer) clearTimeout(scanTimer);
  }
  state.view = v;
  render();
  window.scrollTo(0, 0);
}
