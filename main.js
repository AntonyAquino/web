/* Antony Aquino — portafolio. Vanilla JS + GSAP 3.12.5 + ScrollTrigger + Lenis 1.1.20 */
(function () {
  'use strict';
  var D = document, R = D.documentElement;
  var rm = R.classList.contains('rm');
  if (rm) { var p0 = D.getElementById('pre'); if (p0) p0.style.display = 'none'; }
  var $ = function (s, c) { return (c || D).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || D).querySelectorAll(s)); };
  var hover = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var COL = ['#ECECE8', '#B5251D', '#3A4FA3', '#1E7B5E', '#E2A82B']; // hueso, grana, añil, jade, maíz
  var ua = navigator.userAgent;
  var chromium = /Chrome|Chromium|Edg\//.test(ua) && !/Firefox|FxiOS/.test(ua);
  var refract = false;
  try { refract = chromium && hover && innerWidth >= 900 && CSS.supports('backdrop-filter', 'url(#lens-refract)'); } catch (e) {}
  if (refract) R.classList.add('refract');

  /* ---------- aviso de copiado ---------- */
  var toast = $('#toast'), tT;
  function say(msg) {
    toast.textContent = msg; toast.classList.add('on');
    clearTimeout(tT); tT = setTimeout(function () { toast.classList.remove('on'); }, 2200);
  }
  function fb(v) {
    var t = D.createElement('textarea'); t.value = v; t.style.cssText = 'position:fixed;opacity:0';
    D.body.appendChild(t); t.select(); try { D.execCommand('copy'); } catch (e) {} t.remove();
  }
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-copy'), ok = function () { say('Copiado al portapapeles'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(ok, function () { fb(v); ok(); });
      else { fb(v); ok(); }
    });
  });

  /* ---------- menú móvil ---------- */
  var mb = $('#menu-btn'), menu = $('#menu'), lenis = null;
  function setMenu(open) {
    R.classList.toggle('menu-open', open);
    mb.setAttribute('aria-expanded', open ? 'true' : 'false');
    mb.querySelector('.menu-lb').textContent = open ? 'Cerrar' : 'Menú';
    if (lenis) open ? lenis.stop() : lenis.start();
    D.body.style.overflow = open ? 'hidden' : '';
    if (open) { var a = menu.querySelector('a'); a && setTimeout(function () { a.focus({ preventScroll: true }); }, 60); }
  }
  mb.addEventListener('click', function () { setMenu(!R.classList.contains('menu-open')); });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && R.classList.contains('menu-open')) { setMenu(false); mb.focus(); } });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  matchMedia('(min-width:900px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });

  /* =========================================================
     LIQUID GLASS — mapas de desplazamiento (se generan una vez)
     Perfil de bisel convexo (squircle) + Snell (n=1.5)
     ========================================================= */
  var NS = 'http://www.w3.org/2000/svg', defs = $('#lens-defs'), mapCache = {}, fid = 0;
  var PROF = (function () { // desplazamiento normalizado 0..1 a lo ancho del bisel (x=0 borde, 1 interior)
    var N = 64, a = [], mx = 0, i;
    for (i = 0; i <= N; i++) {
      var x = Math.max(i / N, 0.002), y = Math.pow(1 - Math.pow(1 - x, 4), 0.25);
      var sl = Math.min(Math.pow(1 - x, 3) * Math.pow(Math.max(1 - Math.pow(1 - x, 4), 1e-6), -0.75), 8);
      var th = Math.atan(sl), thr = Math.asin(Math.sin(th) / 1.5), d = Math.tan(th - thr);
      a.push(d); if (d > mx) mx = d;
    }
    return a.map(function (d) { return d / mx; });
  })();
  function prof(x) { x = Math.min(Math.max(x, 0), 1); var f = x * 64, i = Math.floor(f); if (i >= 64) return PROF[64]; return PROF[i] + (PROF[i + 1] - PROF[i]) * (f - i); }

  function makeMap(w, h, r, bez, zoom) {
    var key = [w, h, r, bez, zoom].join('|'); if (mapCache[key]) return mapCache[key];
    var s = Math.min(1, 280 / Math.max(w, h)), cw = Math.max(2, Math.round(w * s)), ch = Math.max(2, Math.round(h * s));
    var c = D.createElement('canvas'); c.width = cw; c.height = ch;
    var g = c.getContext('2d'), im = g.createImageData(cw, ch), d8 = im.data, hw = w / 2, hh = h / 2, i, j;
    for (j = 0; j < ch; j++) for (i = 0; i < cw; i++) {
      var px = (i + 0.5) / s - hw, py = (j + 0.5) / s - hh;
      var qx = Math.abs(px) - (hw - r), qy = Math.abs(py) - (hh - r);
      var ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.sqrt(ox * ox + oy * oy);
      var dist = -(len + Math.min(Math.max(qx, qy), 0) - r); // >=0 dentro
      var vx = 0, vy = 0;
      if (dist >= 0) {
        var nx, ny;
        if (qx > 0 && qy > 0) { nx = (px < 0 ? -1 : 1) * qx / len; ny = (py < 0 ? -1 : 1) * qy / len; }
        else if (qx > qy) { nx = px < 0 ? -1 : 1; ny = 0; } else { nx = 0; ny = py < 0 ? -1 : 1; }
        var m = dist < bez ? prof(dist / bez) : 0;
        if (zoom) { var nd = Math.min(1, Math.sqrt(px * px + py * py) / hw); m = Math.min(1, m + zoom * nd); }
        // hacia dentro (muestrea el contenido interior)
        vx = -nx * m; vy = -ny * m;
        if (zoom && !(m > 0)) { vx = vy = 0; }
        if (zoom) { var L = Math.sqrt(px * px + py * py) || 1; var mm = Math.min(1, (dist < bez ? prof(dist / bez) : 0) + zoom * Math.min(1, L / hw)); vx = -px / L * mm; vy = -py / L * mm; }
      }
      var k = (j * cw + i) * 4;
      d8[k] = Math.round(128 + 127 * vx); d8[k + 1] = Math.round(128 + 127 * vy); d8[k + 2] = 128; d8[k + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return (mapCache[key] = c.toDataURL('image/png'));
  }
  function makeFilter(id, w, h, url, scale) {
    var old = D.getElementById(id); if (old) old.remove();
    var f = D.createElementNS(NS, 'filter'); f.setAttribute('id', id);
    f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('primitiveUnits', 'userSpaceOnUse');
    f.setAttribute('x', 0); f.setAttribute('y', 0); f.setAttribute('width', w); f.setAttribute('height', h);
    f.setAttribute('color-interpolation-filters', 'sRGB');
    var im = D.createElementNS(NS, 'feImage'); im.setAttribute('href', url); im.setAttribute('x', 0); im.setAttribute('y', 0);
    im.setAttribute('width', w); im.setAttribute('height', h); im.setAttribute('preserveAspectRatio', 'none'); im.setAttribute('result', 'm');
    var dm = D.createElementNS(NS, 'feDisplacementMap'); dm.setAttribute('in', 'SourceGraphic'); dm.setAttribute('in2', 'm');
    dm.setAttribute('scale', scale); dm.setAttribute('xChannelSelector', 'R'); dm.setAttribute('yChannelSelector', 'G');
    f.appendChild(im); f.appendChild(dm); defs.appendChild(f);
  }
  function makeLensMap(S) {
    var c = D.createElement('canvas'); c.width = c.height = S;
    var g = c.getContext('2d'), im = g.createImageData(S, S), d8 = im.data, R0 = S / 2, i, j2;
    var sm = function (a, b, x) { x = Math.min(Math.max((x - a) / (b - a), 0), 1); return x * x * (3 - 2 * x); };
    for (j2 = 0; j2 < S; j2++) for (i = 0; i < S; i++) {
      var px = i + 0.5 - R0, py = j2 + 0.5 - R0, L = Math.sqrt(px * px + py * py), nd = L / R0, vx = 0, vy = 0;
      if (nd < 1 && L > 0) {
        var m = 0.36 * nd * (1 - sm(0.78, 1, nd));
        vx = -px / L * m; vy = -py / L * m;
      }
      var k = (j2 * S + i) * 4; d8[k] = Math.round(128 + 127 * vx); d8[k + 1] = Math.round(128 + 127 * vy); d8[k + 2] = 128; d8[k + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c.toDataURL('image/png');
  }
  var glassEls = [];
  function glassBuild(el) {
    var b = el.getBoundingClientRect(), w = Math.round(b.width), h = Math.round(b.height);
    if (w < 8 || h < 8 || el._w === w && el._h === h) return;
    el._w = w; el._h = h;
    var r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0; r = Math.min(r, w / 2, h / 2);
    var bez = Math.max(6, Math.min(h * 0.4, 24, r || 24));
    if (!el._id) el._id = 'lgf' + (++fid);
    makeFilter(el._id, w, h, makeMap(w, h, r, bez, 0), h > 120 ? 30 : 36);
    el.style.setProperty('--lf', 'url(#' + el._id + ')');
  }
  if (refract) {
    glassEls = $$('.lg').filter(function (e) { return !e.classList.contains('lens'); });
    var rt, ro = new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(function () { glassEls.forEach(glassBuild); }, 150); });
    var idle = window.requestIdleCallback || function (f) { return setTimeout(function () { f({ timeRemaining: function () { return 8; } }); }, 60); };
    var qi = 0;
    var work = function (dl) {
      while (qi < glassEls.length && dl.timeRemaining() > 4) { glassBuild(glassEls[qi]); ro.observe(glassEls[qi]); qi++; }
      if (qi < glassEls.length) idle(work);
    };
    requestAnimationFrame(function () { setTimeout(function () {
      makeFilter('lens-hero', 210, 210, makeLensMap(210), 44);
      idle(work);
    }, 0); });
  }
  /* reflejo especular dinámico: se mueve con el cursor */
  if (hover && !rm) {
    var lt = 0, lx = -0.6, ly = -0.6, tx = -0.6, ty = -0.6, lraf = 0;
    var lstep = function () {
      lx += (tx - lx) * 0.12; ly += (ty - ly) * 0.12;
      R.style.setProperty('--lx', lx.toFixed(3)); R.style.setProperty('--ly', ly.toFixed(3));
      lraf = (Math.abs(tx - lx) + Math.abs(ty - ly) > 0.01) ? requestAnimationFrame(lstep) : 0;
    };
    addEventListener('pointermove', function (e) {
      tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2;
      if (!lraf) lraf = requestAnimationFrame(lstep);
    }, { passive: true });
  }

  /* =========================================================
     PUNTO DE CRUZ — un solo canvas 2D, pausado fuera de pantalla
     ========================================================= */
  var hero = $('.hero');
  var Stitch = (function () {
    var cv = $('#stitch'); if (!cv) return null;
    var ctx = cv.getContext('2d');
    var WEAVE = [0, 0, 0, 0], ALPHA = [0.15, 0.45, 0.45, 0.45, 0.45];
    var cell, cols, rows, dpr, base, appear, spr, order, st1, st2, t0 = 0, introOn = false, running = false, visible = true, stg;
    var ov, ovT, active = [], trail = 1100, lastC = -1, lastR = -1, wi = 0, auto = false, autoT = 0, hole;

    function sprites() {
      var s = Math.max(1, Math.round(cell * dpr)); spr = { half: [], full: [], hi: [] };
      for (var k = 0; k < COL.length; k++) for (var f = 0; f < 3; f++) {
        var c = D.createElement('canvas'); c.width = c.height = s;
        var g = c.getContext('2d'); g.strokeStyle = COL[k]; g.lineWidth = s * 0.26; g.globalAlpha = f === 2 ? 0.7 : ALPHA[k];
        var m = s * 0.17;
        g.beginPath(); g.moveTo(m, m); g.lineTo(s - m, s - m); g.stroke();
        if (f) { g.beginPath(); g.moveTo(s - m, m); g.lineTo(m, s - m); g.stroke(); }
        [spr.half, spr.full, spr.hi][f].push(c);
      }
      hole = D.createElement('canvas'); hole.width = hole.height = s;
      var h = hole.getContext('2d'); h.fillStyle = 'rgba(255,255,255,.07)';
      var q = Math.max(1, Math.round(s * 0.12)); h.fillRect(Math.round(s / 2 - q / 2), Math.round(s / 2 - q / 2), q, q);
    }
    function pattern(x, y) {
      var B = rows - 8;
      if (y < 8) return -1;
      if (y >= B) {
        var lx = x % 8, ly = y - B, d = Math.abs(lx - 3.5) + Math.abs(ly - 3.5);
        if (d < 2) return 4; if (d < 4) return 2; if (d < 6) return 3;
        return -1;
      }
      var cx = (cols - 1) / 2, cy = (8 + B - 2) / 2;
      var mr = Math.min(Math.floor(cols / 2) - 1, Math.floor((B - 8 - 2) / 2));
      var s = Math.floor((Math.abs(x - cx) + 0.5) / 2) + Math.floor((Math.abs(y - cy) + 0.5) / 2);
      if (s * 2 <= mr) { var k = s % 6; return (k === 0 || k === 3 || ((k === 1 || k === 4) && ((x + y) & 1))) ? 0 : -1; }
      if (x % 6 === 3 && y % 6 === 3) return 0;
      return -1;
    }
    function build() {
      var host = hero.getBoundingClientRect();
      cell = host.width < 700 ? 10 : 12;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cols = Math.max(20, Math.min(160, Math.floor(host.width / cell)));
      rows = Math.max(26, Math.min(90, Math.floor(host.height / cell)));
      cv.width = Math.round(cols * cell * dpr); cv.height = Math.round(rows * cell * dpr);
      cv.style.width = cols * cell + 'px'; cv.style.height = rows * cell + 'px';
      sprites();
      var n = cols * rows; base = new Int8Array(n); appear = new Float32Array(n); ov = new Int8Array(n); ovT = new Float32Array(n);
      order = []; active = []; stg = new Uint8Array(n);
      var mx = cols / 2 + rows / 2;
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
        var i = y * cols + x; base[i] = pattern(x, y); ov[i] = -1;
        if (base[i] >= 0) { appear[i] = (Math.abs(x - cols / 2) + Math.abs(y - rows / 2)) * (1100 / mx) + Math.random() * 260; order.push(i); }
      }
      order.sort(function (a, b) { return appear[a] - appear[b]; });
    }
    function px(i, now) {
      var s = spr.full[0].width, x = Math.round((i % cols) * cell * dpr), y = Math.round(((i / cols) | 0) * cell * dpr);
      ctx.clearRect(x, y, s, s); ctx.drawImage(hole, x, y);
      var b = base[i];
      if (b >= 0 && stg[i] >= 1) ctx.drawImage(stg[i] === 1 ? spr.half[b] : spr.full[b], x, y);
      if (ov[i] >= 0) {
        var a = 1 - (now - ovT[i]) / trail;
        if (a > 0) { ctx.globalAlpha = a; ctx.drawImage(spr.hi[ov[i]], x, y); ctx.globalAlpha = 1; }
      }
    }
    function paintAll() { ctx.clearRect(0, 0, cv.width, cv.height); for (var i = 0; i < cols * rows; i++) px(i, 0); }
    function weave(c, r, now) {
      if (c < 0 || r < 0 || c >= cols || r >= rows) return;
      var i = r * cols + c; if (ov[i] < 0) active.push(i);
      ov[i] = WEAVE[wi % 4]; ovT[i] = now; px(i, now);
    }
    function line(c0, r0, c1, r1, now) {
      var dx = Math.abs(c1 - c0), dy = Math.abs(r1 - r0), sx = c0 < c1 ? 1 : -1, sy = r0 < r1 ? 1 : -1, e = dx - dy, n = 0;
      while (n++ < 80) {
        weave(c0, r0, now); wi += ((c0 + r0) & 3) === 0 ? 1 : 0;
        if (c0 === c1 && r0 === r1) break;
        var e2 = 2 * e; if (e2 > -dy) { e -= dy; c0 += sx; } if (e2 < dx) { e += dx; r0 += sy; }
      }
    }
    function frame(now) {
      running = false; if (!visible) return;
      var keep = false;
      if (introOn) {
        var el = now - t0;
        while (st1 < order.length && appear[order[st1]] <= el) { var i1 = order[st1++]; stg[i1] = 1; px(i1, now); }
        while (st2 < order.length && appear[order[st2]] + 90 <= el) { var i2 = order[st2++]; stg[i2] = 2; px(i2, now); }
        if (st2 >= order.length) introOn = false; else keep = true;
      }
      if (auto && !introOn) {
        autoT += 0.026;
        var c = Math.round((0.5 + 0.46 * Math.sin(autoT * 0.9)) * (cols - 1)), r = Math.round((0.5 + 0.44 * Math.sin(autoT * 1.37 + 1)) * (rows - 1));
        if (lastC >= 0) line(lastC, lastR, c, r, now); lastC = c; lastR = r; keep = true;
      }
      if (active.length) {
        for (var k = active.length - 1; k >= 0; k--) {
          var i = active[k];
          if (now - ovT[i] >= trail) { ov[i] = -1; px(i, now); active.splice(k, 1); } else px(i, now);
        }
        keep = keep || active.length > 0;
      }
      if (keep) kick();
    }
    function kick() { if (!running && visible) { running = true; requestAnimationFrame(frame); } }
    function stitchIn(delay) {
      if (rm) { stg.fill(2); introOn = false; paintAll(); return; }
      introOn = true; st1 = st2 = 0; t0 = performance.now() + (delay || 0); kick();
    }
    function init() {
      build();
      if (rm) { stg.fill(2); paintAll(); return; }
      if (hover) {
        hero.addEventListener('pointermove', function (e) {
          if (introOn) return;
          var r = cv.getBoundingClientRect(), c = Math.floor((e.clientX - r.left) / cell), rw = Math.floor((e.clientY - r.top) / cell);
          if (c < 0 || rw < 0 || c >= cols || rw >= rows) { lastC = -1; return; }
          var now = performance.now();
          if (lastC < 0) weave(c, rw, now); else line(lastC, lastR, c, rw, now);
          lastC = c; lastR = rw; kick();
        });
        hero.addEventListener('pointerleave', function () { lastC = -1; });
      } else auto = true;
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) kick(); }, { threshold: 0 }).observe(hero);
      var rw0 = innerWidth, tmr;
      addEventListener('resize', function () {
        if (innerWidth === rw0) return; rw0 = innerWidth; clearTimeout(tmr);
        tmr = setTimeout(function () { build(); stg.fill(2); introOn = false; paintAll(); }, 220);
      });
    }
    init();
    return { start: stitchIn };
  })();

  /* =========================================================
     LENTE DEL HERO — 1 elemento; sigue al cursor con inercia
     ========================================================= */
  var Lens = (function () {
    var w = $('#lens'); if (!w) return null;
    if (rm || !hover || innerWidth < 900) { w.remove(); return null; }
    var h1 = $('#h1'), tx = 0, ty = 0, x = 0, y = 0, vis = true, started = false, t = 0;
    function home() { var b = h1.getBoundingClientRect(), hb = hero.getBoundingClientRect(); tx = x = b.left + b.width * 0.30 - hb.left; ty = y = b.top + b.height * 0.5 - hb.top; }
    home();
    if (hover) hero.addEventListener('pointermove', function (e) { var hb = hero.getBoundingClientRect(); tx = e.clientX - hb.left; ty = e.clientY - hb.top; }, { passive: true });
    new IntersectionObserver(function (en) { vis = en[0].isIntersecting; }, { threshold: 0 }).observe(hero);
    var hid = false;
    hero.addEventListener('pointerover', function (e) {
      var on = !!(e.target.closest && e.target.closest('a,button')); if (on === hid || !started || !window.gsap) return; hid = on;
      gsap.to(w, { opacity: on ? 0 : 1, duration: 0.3, overwrite: 'auto' });
    });
    function tick(now) {
      requestAnimationFrame(tick);
      if (!vis || !started) return;
      if (!hover) {
        t += 0.012; var hb = hero.getBoundingClientRect(), b = h1.getBoundingClientRect();
        tx = hb.width * (0.5 + 0.36 * Math.sin(t * 0.8)); ty = (b.top - hb.top) + b.height * (0.5 + 0.35 * Math.sin(t * 1.3 + 1));
      }
      x += (tx - x) * 0.11; y += (ty - y) * 0.11;
      w.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    }
    requestAnimationFrame(tick);
    return { show: function () { started = true; w.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; if (window.gsap) gsap.fromTo(w, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'power3.out' }), gsap.fromTo('.lens', { scale: 0.6 }, { scale: 1, duration: 1.1, ease: 'expo.out' }); else w.style.opacity = 1; } };
  })();

  /* ---------- sin librerías: todo visible ---------- */
  if (!window.gsap || !window.ScrollTrigger) {
    R.classList.remove('js'); R.classList.add('rm');
    if (Stitch) Stitch.start(0);
    if (Lens) Lens.show();
    return;
  }
  var gsap = window.gsap, ST = window.ScrollTrigger;
  gsap.registerPlugin(ST);

  if (rm) {
    if (Stitch) Stitch.start(0);
    var rl = $$('.nav a'), ri = $('.nav-i'), rc = null;
    var rp = function () {
      var s = $$('.hero,.sec').filter(function (e) { var r = e.getBoundingClientRect(); return r.top <= innerHeight * 0.5 && r.bottom > innerHeight * 0.5; })[0];
      var a = s && rl.filter(function (l) { return (l.getAttribute('data-s') || '').split(',').indexOf(s.id) > -1; })[0];
      if (a === rc) return; rc = a;
      rl.forEach(function (l) { l.setAttribute('aria-current', l === a ? 'true' : 'false'); });
      if (a) { ri.style.cssText = 'opacity:1;width:' + a.offsetWidth + 'px;transform:translateX(' + (a.offsetLeft - 5) + 'px)'; } else ri.style.opacity = 0;
    };
    addEventListener('scroll', rp, { passive: true }); addEventListener('resize', rp); rp();
    return;
  }

  /* ---------- Lenis ---------- */
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
  lenis.on('scroll', ST.update);
  gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
  var ease = function (x) { return x === 1 ? 1 : 1 - Math.pow(2, -10 * x); };
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); if (id.length < 2) return;
      var t = $(id); if (!t) return;
      e.preventDefault(); lenis.scrollTo(id === '#inicio' ? 0 : t, { duration: 1.4, easing: ease });
    });
  });

  /* ---------- preparar textos ---------- */
  $$('.hw').forEach(function (l) {
    var txt = l.textContent; l.textContent = '';
    for (var i = 0; i < txt.length; i++) {
      var o = D.createElement('span'); o.className = 'ch'; var n = D.createElement('span'); n.textContent = txt[i]; o.appendChild(n); l.appendChild(o);
    }
  });
  gsap.set('.ch>span', { yPercent: 115 });
  gsap.set('.ln>span', { yPercent: 115 });
  gsap.set('#hd', { yPercent: -160 });
  $$('.sw,.tl-i').forEach(function (e) { e.setAttribute('data-in', ''); });
  gsap.set('[data-in]', { opacity: 0 });
  var words = [];
  $$('.big p').forEach(function (p) {
    var parts = p.textContent.split(/(\s+)/); p.textContent = '';
    parts.forEach(function (s) {
      if (!s) return;
      if (/^\s+$/.test(s)) { p.appendChild(D.createTextNode(' ')); return; }
      var sp = D.createElement('span'); sp.className = 'w'; sp.textContent = s; p.appendChild(sp); words.push(sp);
    });
  });
  gsap.set(words, { opacity: 0.18 });

  /* ---------- preloader (≤0.9s) + intro ---------- */
  var pre = $('#pre'), introDone = false, cells = $$('.pre-st i');
  function endPre() { if (pre) pre.style.display = 'none'; lenis.start(); }
  var fail = setTimeout(function () { endPre(); revealHero(); }, 3500);
  var fontsReady = Promise.race([D.fonts && D.fonts.ready ? D.fonts.ready : Promise.resolve(), new Promise(function (r) { setTimeout(r, 450); })]);
  var barDone = new Promise(function (r) {
    gsap.to({}, { duration: 0.5, ease: 'none', onUpdate: function () { var n = Math.round(this.progress() * cells.length); cells.forEach(function (c, i) { c.classList.toggle('on', i < n); }); }, onComplete: r });
  });
  Promise.all([fontsReady, barDone]).then(function () {
    gsap.to(pre, { yPercent: -100, duration: 0.55, ease: 'power3.inOut', onComplete: function () { endPre(); clearTimeout(fail); } });
    setTimeout(revealHero, 220);
  });
  function revealHero() {
    if (introDone) return; introDone = true;
    if (Stitch) Stitch.start(100);
    var t = gsap.timeline({ defaults: { ease: 'expo.out' } });
    t.to('.ch>span', { yPercent: 0, duration: 1, stagger: 0.04 }, 0)
      .fromTo('[data-h]', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.07, clearProps: 'transform' }, 0.25)
      .to('#hd', { yPercent: 0, duration: 0.9 }, 0.3);
    if (Lens) gsap.delayedCall(0.6, Lens.show);
    rotate();
  }
  function rotate() {
    var w = $$('.rot>span'); if (w.length < 2) return;
    gsap.set(w, { yPercent: 110 }); gsap.set(w[0], { yPercent: 0 });
    var i = 0;
    gsap.delayedCall(2.4, function nx() {
      var a = w[i], b = w[(i + 1) % w.length]; i = (i + 1) % w.length;
      gsap.timeline({ onComplete: function () { gsap.delayedCall(2.4, nx); } })
        .to(a, { yPercent: -110, duration: 0.6, ease: 'power3.inOut' }, 0)
        .fromTo(b, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'power3.inOut' }, 0);
    });
  }

  /* reveal en escalones (clip-path poligonal) */
  function stairPath(p) {
    var N = 6, k = 0.4, pts = ['0% 0%'], i;
    for (i = 0; i < N; i++) {
      var w = Math.max(0, Math.min(1, p * (1 + (N - 1) * k) - i * k)) * 100;
      pts.push(w.toFixed(2) + '% ' + (i * 100 / N).toFixed(2) + '%', w.toFixed(2) + '% ' + ((i + 1) * 100 / N).toFixed(2) + '%');
    }
    pts.push('0% 100%'); return 'polygon(' + pts.join(',') + ')';
  }
  function stairs(el, dur, delay) {
    if (!el || el._st) return; el._st = 1;
    var o = { p: 0 }; el.style.clipPath = stairPath(0);
    gsap.to(o, { p: 1, duration: dur || 0.9, delay: delay || 0, ease: 'power3.inOut',
      onUpdate: function () { el.style.clipPath = stairPath(o.p); }, onComplete: function () { el.style.clipPath = 'none'; } });
  }

  /* ---------- hilo, nudos ---------- */
  $$('.sec').forEach(function (s) {
    var line = $('.seg i', s), knot = $('.knot', s);
    if (line) gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: s, start: 'top 62%', end: 'bottom 62%', scrub: true } });
    if (knot) {
      gsap.set(knot, { scale: 0 });
      ST.create({ trigger: s, start: 'top 72%', once: true, onEnter: function () { gsap.to(knot, { scale: 1, duration: 0.7, ease: 'back.out(2.5)' }); } });
    }
  });
  var tb = $('.tbar i');
  ST.create({ start: 0, end: 'max', onUpdate: function (s) { gsap.set(tb, { scaleX: s.progress }); } });

  /* ---------- nav: pastilla deslizante + compactar ---------- */
  var hd = $('#hd'), navEl = $('#nav'), ind = $('.nav-i'), links = $$('.nav a'), cur = null;
  function place(a, instant) {
    if (!a) { gsap.to(ind, { opacity: 0, duration: 0.3, overwrite: 'auto' }); return; }
    var p = { x: a.offsetLeft - 5, width: a.offsetWidth, opacity: 1 };
    if (instant || +gsap.getProperty(ind, 'opacity') === 0) gsap.set(ind, p);
    else gsap.to(ind, { x: p.x, width: p.width, opacity: 1, duration: 0.65, ease: 'expo.out', overwrite: 'auto' });
  }
  function setActive(id) {
    var a = links.filter(function (l) { return (l.getAttribute('data-s') || '').split(',').indexOf(id) > -1; })[0] || null;
    if (a === cur) return; cur = a;
    links.forEach(function (l) { l.setAttribute('aria-current', l === a ? 'true' : 'false'); });
    place(a);
  }
  $$('.hero,.sec').forEach(function (s) {
    ST.create({ trigger: s, start: 'top 50%', end: 'bottom 50%', onToggle: function (self) { if (self.isActive) setActive(s.id); } });
  });
  addEventListener('resize', function () { if (cur) place(cur, true); });
  ST.create({ start: 0, end: 'max', onUpdate: function (s) { var sm = s.scroll() > 80; if (sm !== hd._sm) { hd._sm = sm; hd.classList.toggle('sm', sm); } } });
  setActive('inicio');

  /* ---------- bandas de greca ---------- */
  $$('.band').forEach(function (b) {
    var sv = $('svg', b);
    gsap.set(sv, { clipPath: 'inset(0 100% 0 0)' });
    ST.create({ trigger: b, start: 'top 94%', once: true, onEnter: function () {
      gsap.to(sv, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'power3.inOut', onComplete: function () { sv.style.clipPath = 'none'; } });
    } });
  });

  /* ---------- titulares y bloques ---------- */
  $$('.h2').forEach(function (h) {
    ST.create({ trigger: h, start: 'top 88%', once: true, onEnter: function () { gsap.to($$('.ln>span', h), { yPercent: 0, duration: 0.95, stagger: 0.09, ease: 'expo.out' }); } });
  });
  ST.batch('[data-in]', { start: 'top 92%', once: true, onEnter: function (b) {
    gsap.fromTo(b, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08, ease: 'expo.out', overwrite: true, clearProps: 'transform' });
  } });
  gsap.to(words, { opacity: 1, ease: 'none', stagger: 0.12, scrollTrigger: { trigger: '#big', start: 'top 80%', end: 'bottom 60%', scrub: true } });
  $$('[data-count]').forEach(function (el) {
    var v = +el.getAttribute('data-count'), o = { n: 0 };
    ST.create({ trigger: el, start: 'top 92%', once: true, onEnter: function () {
      gsap.to(o, { n: v, duration: 1.4, ease: 'power3.out', onUpdate: function () { el.textContent = Math.round(o.n); } });
    } });
  });
  $$('.tl-c').forEach(function (c) {
    gsap.fromTo(c, { '--sy': 0 }, { '--sy': 1, ease: 'none', scrollTrigger: { trigger: c, start: 'top 75%', end: 'bottom 70%', scrub: true } });
  });

  /* ---------- proyectos: stack sticky ---------- */
  var mm = gsap.matchMedia();
  var cards = $$('.pc');
  mm.add('(min-width:900px)', function () {
    cards.forEach(function (pc, i) {
      var img = $('.pc-img', pc), pan = $('.pc-pan', pc);
      gsap.set(pan, { opacity: 0, y: 24 });
      ST.create({ trigger: pc, start: 'top 82%', once: true, onEnter: function () {
        stairs(img, 1, 0); gsap.to(pan, { opacity: 1, y: 0, duration: 0.9, delay: 0.45, ease: 'expo.out', clearProps: 'transform' });
      } });
      var next = cards[i + 1];
      if (next) {
        var inner = $('.pc-in', pc), shade = $('.pc-shade', pc);
        var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: next, start: 'top 94%',
          end: function () { return 'top ' + (parseFloat(getComputedStyle(next).top) + 20) + 'px'; }, scrub: true, invalidateOnRefresh: true } });
        tl.to(inner, { scale: 0.92 }, 0).to(shade, { opacity: 0.55 }, 0);
      }
    });
  });
  mm.add('(max-width:899px)', function () {
    cards.forEach(function (pc) {
      ST.create({ trigger: pc, start: 'top 88%', once: true, onEnter: function () { stairs($('.pc-img', pc), 1, 0); } });
    });
  });

  /* ---------- botones magnéticos ---------- */
  if (hover) $$('[data-mag]').forEach(function (el) {
    var mx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'expo.out' }), my = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'expo.out' });
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      mx((e.clientX - (r.left + r.width / 2)) * 0.2); my((e.clientY - (r.top + r.height / 2)) * 0.26);
    });
    el.addEventListener('pointerleave', function () { mx(0); my(0); });
  });

  /* ---------- refrescar medidas ---------- */
  var rf = function () { ST.refresh(); };
  addEventListener('load', function () { setTimeout(rf, 60); });
  $$('img').forEach(function (im) { if (!im.complete) im.addEventListener('load', function () { clearTimeout(rf._t); rf._t = setTimeout(rf, 150); }, { once: true }); });
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { setTimeout(rf, 80); if (cur) place(cur, true); });
})();
