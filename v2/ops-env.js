// v01.00.38: marks this build as staging. Adds a STAGING tag and a [STAGING] title prefix. Changes no data.
(function () {
  window.OPS_ENV = { name: 'staging', label: 'STAGING' };
  function mark() {
    if (document.title.indexOf('[STAGING]') !== 0) document.title = '[STAGING] ' + document.title;
    if (!document.body || document.getElementById('ops-env-banner')) return;
    var b = document.createElement('div');
    b.id = 'ops-env-banner';
    b.setAttribute('role', 'status');
    b.textContent = 'STAGING. Test copy, not the live dashboard.';
    b.style.cssText = 'position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:2147483647;padding:2px 14px 3px;background:#141413;color:#ffffff;font-weight:700;font-size:12px;line-height:16px;font-family:inherit;border:2px dashed #ffffff;border-top:0;outline:2px solid #141413;border-radius:0 0 8px 8px;pointer-events:none;white-space:nowrap';
    document.body.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mark); else mark();
  setInterval(mark, 2000);
})();
