/* Site chrome behaviour + conversion analytics — shared by every page (see assets/site-chrome.css). */
(function () {
  var header = document.getElementById('mc-header');
  if (header) {
    var burger = header.querySelector('.mc-burger');
    var panel = document.getElementById('mc-panel');

    function setOpen(open) {
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      panel.hidden = !open;
    }
    burger.addEventListener('click', function () { setOpen(panel.hidden); });
    panel.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); burger.focus(); } });
    window.addEventListener('resize', function () { if (window.innerWidth >= 960 && !panel.hidden) setOpen(false); });

    // Where am I: highlight the section the current page belongs to.
    var path = location.pathname.replace(/\/+$/, '') || '/';
    header.querySelectorAll('a[data-match]').forEach(function (a) {
      var hit = a.getAttribute('data-match').split(' ').some(function (p) { return path === p || path.indexOf(p + '/') === 0; });
      if (hit) { a.classList.add('mc-active'); a.setAttribute('aria-current', 'page'); }
    });

    function onScroll() { header.classList.toggle('mc-scrolled', window.scrollY > 8); }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Cookieless Vercel Web Analytics custom event helper.
  // Queues onto window.vaq when the deferred script hasn't booted yet.
  window.mcmTrack = function (name, props) {
    try {
      var payload = Object.assign({ page: location.pathname || '/' }, props || {});
      if (typeof window.va === 'function') {
        window.va('event', Object.assign({ name: name }, payload));
      } else {
        window.vaq = window.vaq || [];
        window.vaq.push(['event', Object.assign({ name: name }, payload)]);
      }
    } catch (e) {}
  };

  // Automatic funnel tracking across every page for signup, login, audit & contact links.
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('a[href], button[data-track]') : null;
    if (!el) return;
    var explicit = el.getAttribute('data-track');
    var href = el.getAttribute('href') || '';
    if (explicit) {
      window.mcmTrack(explicit, { label: (el.textContent || '').trim().slice(0, 60) });
      return;
    }
    if (href.indexOf('app.my-comind.com/signup') !== -1) {
      window.mcmTrack('cta_signup_click', { label: (el.textContent || '').trim().slice(0, 60) });
    } else if (href.indexOf('app.my-comind.com/login') !== -1) {
      window.mcmTrack('cta_login_click', { label: (el.textContent || '').trim().slice(0, 60) });
    } else if (href === '/context-audit' || href.indexOf('/context-audit') === 0) {
      window.mcmTrack('cta_audit_click', { label: (el.textContent || '').trim().slice(0, 60) });
    }
  });

  // Optional Microsoft Clarity session-recording loader: drop your project ID
  // into <meta name="clarity-id" content="YOUR_ID"> (or window.MCM_CLARITY_ID)
  // and it activates automatically with zero extra code changes.
  var clarityMeta = document.querySelector('meta[name="clarity-id"]');
  var clarityId = window.MCM_CLARITY_ID || (clarityMeta && clarityMeta.getAttribute('content')) || '';
  if (clarityId && /^[a-zA-Z0-9]+$/.test(clarityId)) {
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', clarityId);
  }
})();
