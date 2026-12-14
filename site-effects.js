/**
 * Jagruti Steels — shared front-end polish
 * Subtle 3D tilt on card hover (.pcard, .cs, .app-card, .oem-cap).
 * Skips entirely on touch devices and when the visitor has requested
 * reduced motion. Pure enhancement — the site works identically without it.
 */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return;

  var MAX_TILT_DEG = 6;
  var SELECTOR = '.pcard, .cs, .app-card, .oem-cap, .mfg-card';

  function attach(el) {
    el.addEventListener('mousemove', function (e) {
      var r = el.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--tiltX', (-py * MAX_TILT_DEG).toFixed(2) + 'deg');
      el.style.setProperty('--tiltY', (px * MAX_TILT_DEG).toFixed(2) + 'deg');
    });
    el.addEventListener('mouseleave', function () {
      el.style.setProperty('--tiltX', '0deg');
      el.style.setProperty('--tiltY', '0deg');
    });
  }

  function init() {
    document.querySelectorAll(SELECTOR).forEach(attach);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/**
 * Scroll-reveal choreography — auto-stagger.
 * Each page's own inline script still owns the IntersectionObserver that
 * adds .visible (unchanged). This only assigns transition-delay ahead of
 * that, so sibling .fade-up/.fade-left/.fade-right elements that share a
 * parent cascade in sequence instead of popping in together — the gap
 * being that roughly half the site's fade elements were never given a
 * manual per-card delay. Elements that already carry an inline
 * transition-delay (hand-tuned earlier) are left untouched.
 */
(function () {
  var STEP_MS = 70;
  var MAX_STEPS = 6;

  function stagger() {
    var groups = new Map();
    document.querySelectorAll('.fade-up, .fade-left, .fade-right').forEach(function (el) {
      var parent = el.parentElement;
      if (!parent) return;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push(el);
    });
    // Index against the full sibling group (manually-delayed elements included)
    // so an auto-assigned delay lands at this element's real position in the
    // cascade instead of jumping to the front of it.
    groups.forEach(function (els) {
      if (els.length < 2) return;
      els.forEach(function (el, i) {
        if (el.style.transitionDelay) return; // respect hand-tuned delay
        el.style.transitionDelay = (Math.min(i, MAX_STEPS) * STEP_MS) + 'ms';
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', stagger);
  } else {
    stagger();
  }
})();

/**
 * Signature interaction layer — custom cursor, ambient cursor-spotlight,
 * film grain. Desktop + fine pointer + motion-OK only (same gate as the
 * tilt effect above) — skipped entirely, before touching the DOM, for
 * touch devices and prefers-reduced-motion. Every element it creates is
 * pointer-events:none, so it can never intercept a click; the real OS
 * cursor is only hidden (html.has-custom-cursor) after this successfully
 * initializes, so a script failure never leaves visitors without a cursor.
 */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return;

  var HOVER_SELECTOR = 'a, button, .pcard, .cs, .app-card, .oem-cap, .mfg-card, input, textarea, select, [role="button"], [role="tab"]';

  function init() {
    document.documentElement.classList.add('has-custom-cursor');

    var grain = document.createElement('div');
    grain.className = 'cx-grain';
    var spot = document.createElement('div');
    spot.className = 'cx-spotlight';
    var ring = document.createElement('div');
    ring.className = 'cx-ring';
    var dot = document.createElement('div');
    dot.className = 'cx-cursor';
    document.body.appendChild(grain);
    document.body.appendChild(spot);
    document.body.appendChild(ring);
    document.body.appendChild(dot);

    var mx = window.innerWidth / 2, my = window.innerHeight / 2;
    var rx = mx, ry = my; // ring trails the pointer with a soft lerp

    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.classList.add('cx-visible');
      ring.classList.add('cx-visible');
      spot.classList.add('cx-active');
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      spot.style.setProperty('--mx', mx + 'px');
      spot.style.setProperty('--my', my + 'px');
    }, {passive: true});

    document.addEventListener('mouseleave', function () {
      dot.classList.remove('cx-visible');
      ring.classList.remove('cx-visible');
      spot.classList.remove('cx-active');
    });

    document.addEventListener('mouseover', function (e) {
      if (e.target.closest && e.target.closest(HOVER_SELECTOR)) {
        dot.classList.add('cx-hover');
        ring.classList.add('cx-hover');
      }
    });
    document.addEventListener('mouseout', function (e) {
      if (!e.target.closest || !e.target.closest(HOVER_SELECTOR)) return;
      var to = e.relatedTarget;
      if (to && to.closest && to.closest(HOVER_SELECTOR)) return;
      dot.classList.remove('cx-hover');
      ring.classList.remove('cx-hover');
    });

    function tick() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/**
 * Magnetic buttons — primary CTAs drift a few px toward the cursor within
 * their own box, snapping back on leave. Feeds --magX/--magY custom
 * properties that styles.css composes with the existing hover-lift and
 * active-press transforms, rather than overwriting them — the magnetic
 * pull layers on top of, not instead of, the button's normal states.
 */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return;

  var STRENGTH = 0.3;

  function attach(el) {
    el.addEventListener('mousemove', function (e) {
      var r = el.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) * STRENGTH;
      var dy = (e.clientY - (r.top + r.height / 2)) * STRENGTH;
      el.style.setProperty('--magX', dx.toFixed(1) + 'px');
      el.style.setProperty('--magY', dy.toFixed(1) + 'px');
    });
    el.addEventListener('mouseleave', function () {
      el.style.setProperty('--magX', '0px');
      el.style.setProperty('--magY', '0px');
    });
  }

  function init() {
    document.querySelectorAll('.btn-blue, .btn-outline').forEach(attach);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/**
 * Reading-progress hairline — a 2px brand-blue line at the very top of the
 * viewport that fills as the page is scrolled. Transform-only, rAF-throttled,
 * passive listener; skipped for prefers-reduced-motion. Purely decorative
 * (aria-hidden), so nothing depends on it.
 */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function init() {
    var wrap = document.createElement('div');
    wrap.className = 'cx-progress';
    wrap.setAttribute('aria-hidden', 'true');
    var bar = document.createElement('div');
    bar.className = 'cx-progress-bar';
    wrap.appendChild(bar);
    document.body.appendChild(wrap);

    var ticking = false;
    function update() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, {passive: true});
    window.addEventListener('resize', update, {passive: true});
    update();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/**
 * FX2 — aurora hero, cursor-follow card glow,
 * product-image parallax, mask-reveal section headlines, section dot rail,
 * back-to-top. All DOM is injected here; pages need no markup changes.
 * Reduced-motion visitors get only the rail and back-to-top.
 */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var LANG = (document.documentElement.lang || 'en').slice(0, 2);
  var TOP = { en: 'Back to top', ru: 'Наверх', hi: 'ऊपर जाएँ', gu: 'ઉપર જાઓ' };

  function aurora() {
    var hero = document.getElementById('home');
    if (reduce || !hero) return;
    var a = document.createElement('div');
    a.className = 'fx-aurora';
    a.setAttribute('aria-hidden', 'true');
    a.innerHTML = '<i></i><i></i>';
    hero.insertBefore(a, hero.firstChild);
  }

  function glow() {
    if (reduce || !fine) return;
    document.querySelectorAll('.pcard, .cs, .app-card, .oem-cap, .mfg-card, .plate-card').forEach(function (el) {
      var g = document.createElement('span');
      g.className = 'fx-glow';
      g.setAttribute('aria-hidden', 'true');
      el.appendChild(g);
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        g.style.setProperty('--gx', (e.clientX - r.left) + 'px');
        g.style.setProperty('--gy', (e.clientY - r.top) + 'px');
      });
    });
  }

  function reveal() {
    if (reduce || !('IntersectionObserver' in window)) return;
    var hs = document.querySelectorAll('h2.sh');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('fx-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.2 });
    hs.forEach(function (h) {
      var r = h.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.9 && r.bottom > 0) return; // already on screen: leave visible
      h.classList.add('fx-h2');
      io.observe(h);
    });
    // Safety net: never leave a headline hidden
    setTimeout(function () { document.querySelectorAll('.fx-h2:not(.fx-in)').forEach(function (h) {
      var r = h.getBoundingClientRect(); if (r.top < window.innerHeight) h.classList.add('fx-in'); }); }, 4000);
  }

  function parallax() {
    if (reduce) return;
    var imgs = document.querySelectorAll('.pcard-img');
    if (!imgs.length) return;
    var t = false;
    function upd() {
      t = false;
      var vh = window.innerHeight;
      imgs.forEach(function (im) {
        var r = im.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var p = (r.top + r.height / 2) / vh - 0.5; // -0.5..0.5
        im.style.setProperty('--py', (p * -26).toFixed(1) + 'px');
      });
    }
    window.addEventListener('scroll', function () { if (!t) { t = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  function rail() {
    var secs = Array.prototype.slice.call(document.querySelectorAll('section[id]')).filter(function (s) { return s.querySelector('h2'); });
    if (secs.length < 4) return;
    var nav = document.createElement('div');
    nav.className = 'fx-rail';
    nav.setAttribute('role', 'navigation');
    nav.setAttribute('aria-label', 'Page sections');
    var links = secs.map(function (s) {
      var a = document.createElement('a');
      a.href = '#' + s.id;
      var label = s.querySelector('h2').textContent.replace(/\s+/g, ' ').trim();
      if (label.length > 34) label = label.slice(0, 32) + '…';
      a.setAttribute('aria-label', label);
      a.innerHTML = '<b>' + label.replace(/</g, '&lt;') + '</b>';
      nav.appendChild(a);
      return a;
    });
    document.body.appendChild(nav);
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          var i = secs.indexOf(e.target);
          links.forEach(function (l, j) { l.classList.toggle('on', i === j); });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { io.observe(s); });
  }

  function topBtn() {
    var b = document.createElement('button');
    b.className = 'fx-top';
    b.type = 'button';
    b.setAttribute('aria-label', TOP[LANG] || TOP.en);
    b.textContent = '↑';
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
    document.body.appendChild(b);
    var t = false;
    window.addEventListener('scroll', function () {
      if (t) return; t = true;
      requestAnimationFrame(function () { t = false; b.classList.toggle('on', window.scrollY > 900); });
    }, { passive: true });
  }

  function init() { aurora(); glow(); reveal(); parallax(); rail(); topBtn(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/**
 * Product photo viewer — click or press Enter on a product close-up to see it
 * large. Applies to Multi-Kadai photos and induction pattern close-ups.
 */
(function () {
  var SELECTOR = '#multi-kadai-components img, #induction .plate-card img';
  var CLOSE = { en: 'Close', ru: 'Закрыть', hi: 'बंद करें', gu: 'બંધ કરો' };

  function open(src) {
    var box = document.createElement('div');
    box.className = 'fx-lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', src.alt);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = '×';
    btn.setAttribute('aria-label', CLOSE[(document.documentElement.lang || 'en').slice(0, 2)] || CLOSE.en);
    var img = document.createElement('img');
    img.src = src.currentSrc || src.src;
    img.alt = src.alt;
    var cap = document.createElement('p');
    cap.textContent = src.alt;
    box.appendChild(btn); box.appendChild(img); box.appendChild(cap);
    document.body.appendChild(box);
    var prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    btn.focus();
    function close() {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = prevOverflow;
      box.remove();
      src.focus({ preventScroll: true });
    }
    function key(e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { e.preventDefault(); btn.focus(); } // only one control inside
    }
    document.addEventListener('keydown', key);
    box.addEventListener('click', function (e) { if (e.target !== img) close(); });
  }

  function init() {
    document.querySelectorAll(SELECTOR).forEach(function (im) {
      im.classList.add('fx-zoom');
      im.setAttribute('tabindex', '0');
      im.setAttribute('role', 'button');
      im.addEventListener('click', function () { open(im); });
      im.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(im); }
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
