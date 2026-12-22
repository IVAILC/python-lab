/* Python Lab: partea comună de aplicație instalabilă (pagina studenților și admin.html).
 * Instalare, butonul Înapoi al telefonului, ieșirea automată și anunțul „fără internet”. */
'use strict';
window.PWA = (function () {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () { /* site-ul merge și fără */ });

  // ---------- instalarea: <button data-install hidden>, <p data-ios hidden> ----------
  let installEvent = null;
  const each = function (sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); };
  function syncInstall() { each('[data-install]', function (b) { b.hidden = !installEvent; }); }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvent = e; syncInstall(); });
  window.addEventListener('appinstalled', function () { installEvent = null; syncInstall(); });
  document.addEventListener('click', function (e) {
    if (!installEvent || !e.target.closest || !e.target.closest('[data-install]')) return;
    const ev = installEvent; installEvent = null; syncInstall(); ev.prompt();
  });
  // pe iPhone browserul nu oferă instalarea, deci arătăm pașii
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && !navigator.standalone) each('[data-ios]', function (p) { p.hidden = false; });

  // ---------- fără internet ----------
  const bar = document.createElement('div');
  bar.className = 'offline'; bar.setAttribute('role', 'status'); bar.hidden = true;
  document.body.appendChild(bar);
  function syncNet() {
    bar.hidden = navigator.onLine !== false;
    bar.textContent = bar.hidden ? '' : (document.body.dataset.offline || 'Fără internet.');
  }
  window.addEventListener('online', syncNet); window.addEventListener('offline', syncNet); syncNet();

  // ---------- butonul Înapoi ----------
  // Pagina spune cât de „adânc” este (depth) și ce înseamnă un pas înapoi (back).
  // Istoricul browserului este ținut la aceeași adâncime, deci Înapoi închide fereastra, nu aplicația.
  let nav = null, timer = 0, pending = false;
  const level = function () { return (history.state && history.state.pl) || 0; };
  let have = level();
  function align() {
    timer = 0;
    if (!nav || pending) return;
    const want = nav.depth();
    while (have < want) { have++; history.pushState({ pl: have }, ''); }
    if (have > want) { pending = true; history.go(want - have); }
  }
  function sync() { if (!timer) timer = setTimeout(align, 0); }
  window.addEventListener('popstate', function () {
    const now = level(), back = now < have;
    have = now;
    if (pending) pending = false;
    else if (back && nav) nav.back();
    sync();
  });

  // ---------- ieșirea după o perioadă fără activitate ----------
  // Android oprește cronometrele în fundal, de aceea ora ultimei activități se verifică la revenire și la prima atingere.
  function idle(o) {
    const KEY = o.key, LIMIT = o.minutes * 60000;
    let last = Date.now();
    try { if (o.active()) last = +sessionStorage.getItem(KEY) || last; } catch (e) { /* nimic */ }
    function check() {
      if (!o.active()) { last = Date.now(); return; }
      if (Date.now() - last > LIMIT) { last = Date.now(); o.logout('Ai fost deconectat după ' + o.minutes + ' de minute fără activitate.'); return; }
      try { sessionStorage.setItem(KEY, String(last)); } catch (e) { /* nimic */ }
    }
    document.addEventListener('visibilitychange', check);
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) {
      window.addEventListener(ev, function () { check(); last = Date.now(); }, { passive: true, capture: true });
    });
    setInterval(check, 30000);
    check();
  }

  return { navigation: function (o) { nav = o; sync(); }, sync: sync, idle: idle };
})();
