/* Antony Aquino — portafolio. GSAP 3.12.5 + ScrollTrigger + Lenis 1.1.20 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var animate = hasGsap && !reduced;
  if (!animate) root.classList.remove('js');

  /* ---------- Refracción: solo Chromium con soporte de url() en backdrop-filter ---------- */
  (function () {
    try {
      var brands = (navigator.userAgentData && navigator.userAgentData.brands) || [];
      var chromium = brands.some(function (b) { return /Chromium/i.test(b.brand); }) || (!!window.chrome && /Chrome\//.test(navigator.userAgent));
      if (chromium && window.CSS && CSS.supports && CSS.supports('backdrop-filter', 'url(#glass) blur(2px)')) {
        root.classList.add('refract');
      }
    } catch (e) { /* respaldo: blur normal */ }
  })();

  /* ---------- Scroll suave (Lenis) ---------- */
  var lenis = null;
  if (animate && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  function scrollToEl(el) {
    if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.3 });
    else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---------- Navegación: anclas, compacto, progreso, sección activa ---------- */
  var nav = $('#nav');
  var bar = $('#progressBar');
  var atmos = $('#atmos');
  var menu = $('#menu');
  var menuBtn = $('#menuBtn');

  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) menu.removeAttribute('inert'); else menu.setAttribute('inert', '');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
    root.style.overflow = open && !lenis ? 'hidden' : '';
  }
  menuBtn.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (id.length < 2) return;
    var target = document.getElementById(id.slice(1));
    if (!target) return;
    e.preventDefault();
    var wasOpen = menu.classList.contains('is-open');
    if (wasOpen) setMenu(false);
    setTimeout(function () { scrollToEl(id === '#inicio' ? document.body : target); }, wasOpen ? 60 : 0);
    history.replaceState(null, '', id);
  });

  var ticking = false;
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0).toFixed(4) + ')';
    nav.classList.toggle('is-compact', y > 60);
    if (!reduced && atmos) atmos.style.setProperty('--sy', y.toFixed(0));
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* Indicador deslizante + sección activa */
  var links = $$('.nav__links a');
  var ind = $('#navInd');
  var active = null;
  function moveInd(a) {
    if (!a) { ind.style.opacity = '0'; return; }
    ind.style.width = a.offsetWidth + 'px';
    ind.style.transform = 'translateX(' + a.offsetLeft + 'px)';
    ind.style.opacity = '1';
  }
  function setActive(id) {
    if (id === active) return;
    active = id;
    var cur = null;
    links.forEach(function (l) {
      var on = l.getAttribute('data-sec') === id;
      l.classList.toggle('is-active', on);
      if (on) { l.setAttribute('aria-current', 'true'); cur = l; } else l.removeAttribute('aria-current');
    });
    moveInd(cur);
  }
  var secs = ['sobre-mi', 'proyectos', 'skills', 'trayectoria', 'contacto'].map(function (id) { return document.getElementById(id); });
  function updateActive() {
    var probe = window.innerHeight * 0.4, found = null;
    secs.forEach(function (s) {
      var r = s.getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) found = s.id;
    });
    setActive(found);
  }
  window.addEventListener('scroll', updateActive, { passive: true });
  window.addEventListener('resize', function () { var c = active; active = null; setActive(c); });
  updateActive();

  /* ---------- Brillo especular que sigue al cursor ---------- */
  if (canHover) {
    var raf = 0, lastEv = null;
    document.addEventListener('pointermove', function (e) {
      lastEv = e;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var t = lastEv.target.closest && lastEv.target.closest('.glass, .btn');
        if (!t) return;
        var r = t.getBoundingClientRect();
        t.style.setProperty('--mx', (lastEv.clientX - r.left).toFixed(0) + 'px');
        t.style.setProperty('--my', (lastEv.clientY - r.top).toFixed(0) + 'px');
      });
    }, { passive: true });
  }

  /* ---------- Copiar + toast ---------- */
  var toast = $('#toast');
  var toastTimer = 0;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 2200);
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? res() : rej(); } catch (err) { rej(err); }
      document.body.removeChild(ta);
    });
  }
  $$('.copy').forEach(function (b) {
    b.addEventListener('click', function () {
      copyText(b.getAttribute('data-copy')).then(function () {
        b.textContent = 'Copiado'; b.classList.add('is-done');
        showToast('Copiado al portapapeles');
        setTimeout(function () { b.textContent = 'Copiar'; b.classList.remove('is-done'); }, 1800);
      }, function () { showToast('No se pudo copiar'); });
    });
  });

  /* ---------- Sin animación: dejar todo visible y terminar ---------- */
  if (!animate) {
    var pre0 = $('#pre'); if (pre0) pre0.style.display = 'none';
    return;
  }

  /* =======================================================
     Animaciones (GSAP)
     ======================================================= */
  var EXPO = 'expo.out', P3 = 'power3.out';

  /* Palabra rotante del hero */
  var rotItems = $$('#rot span');
  var rotIdx = 0, rotTimer = null;
  function startRot() {
    if (rotItems.length < 2) return;
    gsap.set(rotItems.slice(1), { yPercent: 110, opacity: 0 });
    rotTimer = setInterval(function () {
      var from = rotItems[rotIdx];
      rotIdx = (rotIdx + 1) % rotItems.length;
      var to = rotItems[rotIdx];
      gsap.fromTo(from, { yPercent: 0, opacity: 1 }, { yPercent: -110, opacity: 0, duration: .7, ease: 'power3.inOut' });
      gsap.fromTo(to, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, ease: EXPO });
    }, 2600);
  }

  /* Preloader + intro del hero */
  var pre = $('#pre');
  function heroIntro() {
    var tl = gsap.timeline({ defaults: { ease: EXPO } });
    tl.fromTo('#navPill', { opacity: 0, y: -22, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .9, clearProps: 'filter' }, 0)
      .fromTo('.pill[data-hero]', { opacity: 0, y: 20, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .8, clearProps: 'filter' }, .05)
      .fromTo('.hero__h1 .ln > span', { yPercent: 105, opacity: 0, filter: 'blur(8px)' }, { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: .95, stagger: .12, clearProps: 'filter' }, .15)
      .fromTo('.hero__rot', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .8 }, .5)
      .fromTo('.hero__p', { opacity: 0, y: 18, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .8, clearProps: 'filter' }, .6)
      .fromTo('.hero__btns', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .8 }, .7)
      .fromTo('.hero__visual', { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 1 }, .8);
    startRot();
  }
  function runPre() {
    var tl = gsap.timeline({
      onComplete: function () { pre.style.display = 'none'; ScrollTrigger.refresh(); }
    });
    tl.fromTo('#preLogo', { opacity: 0, filter: 'blur(14px)', scale: .94 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: .55, ease: P3 }, 0)
      .to('#preBar', { scaleX: 1, duration: .6, ease: 'power2.inOut' }, 0.05)
      .to(pre, { opacity: 0, duration: .3, ease: 'power2.out' }, .62)
      .add(heroIntro, .6);
  }
  runPre();

  /* Mover mini tarjetas del hero con el mouse (máx 10px) */
  if (canHover) {
    var visual = $('#heroVisual');
    var minis = $$('.mini');
    var qx = minis.map(function (m) { return gsap.quickTo(m, 'x', { duration: .9, ease: P3 }); });
    var qy = minis.map(function (m) { return gsap.quickTo(m, 'y', { duration: .9, ease: P3 }); });
    visual.addEventListener('pointermove', function (e) {
      var r = visual.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width - .5;
      var ny = (e.clientY - r.top) / r.height - .5;
      minis.forEach(function (m, i) {
        var d = Math.min(10, parseFloat(m.getAttribute('data-depth')) || 8);
        qx[i](-nx * 2 * d); qy[i](-ny * 2 * d);
      });
    });
    visual.addEventListener('pointerleave', function () { minis.forEach(function (m, i) { qx[i](0); qy[i](0); }); });
  }

  /* Botones magnéticos (leve) */
  if (canHover) {
    $$('.magnetic').forEach(function (el) {
      var mx = gsap.quickTo(el, 'x', { duration: .6, ease: P3 });
      var my = gsap.quickTo(el, 'y', { duration: .6, ease: P3 });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * .22);
        my((e.clientY - (r.top + r.height / 2)) * .28);
      });
      el.addEventListener('pointerleave', function () { mx(0); my(0); });
    });
  }

  /* Revelado escalonado de bloques [data-r] */
  ScrollTrigger.batch('[data-r]', {
    start: 'top 90%',
    once: true,
    onEnter: function (els) {
      gsap.to(els, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .9, ease: EXPO, stagger: .09, overwrite: true, clearProps: 'filter,transform' });
    }
  });
  gsap.set('[data-r]', { y: 28, filter: 'blur(8px)' });

  /* Sobre mí: párrafo palabra por palabra + contadores */
  (function () {
    var paras = $$('#aboutText p');
    var words = [];
    paras.forEach(function (p) {
      var parts = p.textContent.trim().split(/\s+/);
      p.textContent = '';
      parts.forEach(function (w, i) {
        var s = document.createElement('span');
        s.className = 'w'; s.textContent = w;
        p.appendChild(s);
        if (i < parts.length - 1) p.appendChild(document.createTextNode(' '));
        words.push(s);
      });
    });
    if (words.length) {
      gsap.to(words, {
        color: '#F5F7FB', ease: 'none', stagger: .12,
        scrollTrigger: { trigger: '#aboutText', start: 'top 78%', end: 'bottom 52%', scrub: true }
      });
    }

    $$('.num[data-to]').forEach(function (el) {
      var to = parseFloat(el.getAttribute('data-to')), suf = el.getAttribute('data-suffix') || '';
      var o = { v: 0 };
      el.textContent = '0' + suf;
      ScrollTrigger.create({
        trigger: el, start: 'top 92%', once: true,
        onEnter: function () {
          gsap.to(o, { v: to, duration: 1.6, ease: 'power3.out', onUpdate: function () { el.textContent = Math.round(o.v) + suf; } });
        }
      });
    });
  })();

  /* Proyectos: reveal por clip-path, parallax interno, apilado, tilt */
  var mmProj = gsap.matchMedia();
  mmProj.add('(min-width: 861px)', function () {
    var cards = $$('.pcard');
    cards.forEach(function (card, i) {
      var inner = $('.pcard__inner', card);
      var media = $('.pmedia', card);
      var img = $('.pmedia img, .pmedia__svg', card);
      var body = $$('.pbody > *', card);

      gsap.set(media, { clipPath: 'inset(0 0 100% 0 round 20px)' });
      gsap.set(body, { opacity: 0, y: 24, filter: 'blur(6px)' });
      ScrollTrigger.create({
        trigger: card, start: 'top 82%', once: true,
        onEnter: function () {
          gsap.to(media, { clipPath: 'inset(0 0 0% 0 round 20px)', duration: 1.1, ease: EXPO, clearProps: 'clipPath' });
          gsap.to(body, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .9, ease: EXPO, stagger: .07, delay: .12, clearProps: 'filter,transform' });
        }
      });

      if (img) {
        gsap.fromTo(img, { scale: 1.08, yPercent: -3 }, {
          scale: 1.08, yPercent: 3, ease: 'none',
          scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true }
        });
      }

      var next = cards[i + 1];
      if (next) {
        var dim = $('.pcard__dim', card);
        var tl = gsap.timeline({
          scrollTrigger: {
            trigger: next, scrub: true,
            start: 'top bottom-=60',
            end: function () { return 'top ' + (parseFloat(getComputedStyle(next).top) + 40) + 'px'; }
          }
        });
        tl.to(inner, { scale: .94, ease: 'none' }, 0).to(dim, { opacity: .5, ease: 'none' }, 0);
      }

      /* Tilt 3D (máx 4°) solo con hover real */
      if (canHover) {
        var cardEl = $('.pcard__card', card);
        var rx = gsap.quickTo(cardEl, 'rotationX', { duration: .8, ease: P3 });
        var ry = gsap.quickTo(cardEl, 'rotationY', { duration: .8, ease: P3 });
        gsap.set(cardEl, { transformPerspective: 1400 });
        card.addEventListener('pointermove', function (e) {
          var r = cardEl.getBoundingClientRect();
          var nx = (e.clientX - r.left) / r.width - .5;
          var ny = (e.clientY - r.top) / r.height - .5;
          ry(nx * 8); rx(-ny * 8);
        });
        card.addEventListener('pointerleave', function () { rx(0); ry(0); });
      }
    });
  });
  mmProj.add('(max-width: 860px)', function () {
    $$('.pcard').forEach(function (card) {
      var body = $$('.pbody > *, .pmedia', card);
      gsap.set(card, { opacity: 0, y: 28, filter: 'blur(8px)' });
      ScrollTrigger.create({
        trigger: card, start: 'top 90%', once: true,
        onEnter: function () { gsap.to(card, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .9, ease: EXPO, clearProps: 'filter,transform' }); }
      });
    });
  });

  /* Trayectoria: línea que se dibuja y puntos que se encienden */
  $$('.tl').forEach(function (tl) {
    var fill = $('.tl__fill', tl);
    var dots = $$('.tl__dot', tl);
    var list = $('.tl__list', tl);
    function dotPos(d) { return (d.offsetTop + d.offsetParent.offsetTop) / list.offsetHeight; }
    ScrollTrigger.create({
      trigger: tl, start: 'top 70%', end: 'bottom 62%', scrub: .4,
      onUpdate: function (self) {
        gsap.set(fill, { scaleY: self.progress });
        dots.forEach(function (d) {
          var p = dotPos(d);
          d.classList.toggle('is-on', self.progress >= Math.max(0, p - .02));
        });
      }
    });
  });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
