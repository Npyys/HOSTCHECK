/* 在线演示模式：仅调整标识文案，不改变原有交互逻辑 */
(function () {
  'use strict';
  function patchPill() {
    var pill = document.querySelector('.local-pill span:last-child');
    if (pill) pill.textContent = '在线演示 · 示例数据';
    var sub = document.querySelector('.brand-sub');
    if (sub) sub.textContent = 'HOSTCHECK · DEMO';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', patchPill);
  else patchPill();
})();
