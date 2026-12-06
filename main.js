/* Antony Aquino — portafolio. Vanilla JS + GSAP/ScrollTrigger + Lenis (opcional). */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var lenis = null;

  /* ============ 1. Funciones que no dependen de GSAP ============ */

  // Hora de Guatemala en vivo
  var clock = $('#clock');
  if (clock) {
    var fmt = new Intl.DateTimeFormat('es-GT', { timeZone: 'America/Guatemala', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    var tick = function () { clock.textContent = fmt.format(new Date()); };
    tick();
    setInterval(tick, 1000);
  }

  // Aviso discreto
  var toast = $('#toast'), toastT;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toast.classList.remove('is-on'); }, 1800);
  }

  // Botones Copiar
  $$('.copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      var done = function () { showToast('Copiado: ' + text); };
      var fallback = function () {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { showToast('No se pudo copiar'); }
        document.body.removeChild(ta);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
    });
  });

  // Skills: acordeón (hover en escritorio, toque en móvil, teclado con Enter/Espacio)
  var skillList = $('#skillList');
  if (skillList) {
    root.classList.add('acc');
    var skills = $$('.skill', skillList);
    var setOpen = function (li, open) {
      li.classList.toggle('is-open', open);
      $('.skill__btn', li).setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    var closeAll = function (except) { skills.forEach(function (s) { if (s !== except) setOpen(s, false); }); };
    skills.forEach(function (li) {
      var btn = $('.skill__btn', li);
      btn.addEventListener('click', function () {
        var open = !li.classList.contains('is-open');
        closeAll(li); setOpen(li, open);
      });
      li.addEventListener('mouseenter', function () {
        if (!finePointer) return;
        closeAll(li); setOpen(li, true);
      });
    });
    skillList.addEventListener('mouseleave', function () { if (finePointer) closeAll(null); });
  }

  // Menú móvil
  var menuBtn = $('#menuBtn'), menu = $('#menu');
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.textContent = open ? 'Cerrar' : 'Menú';
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (lenis) { open ? lenis.stop() : lenis.start(); }
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); } });
    window.matchMedia('(min-width:1100px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  // Enlace activo en el encabezado
  if ('IntersectionObserver' in window) {
    var links = $$('.hdr__nav a');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) {
          var on = a.getAttribute('data-sec') === en.target.id;
          a.classList.toggle('is-active', on);
          if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { io.observe(s); });
  }

  /* ============ 2. Animaciones (solo si hay movimiento y GSAP) ============ */

  function bail() {
    root.classList.remove('js');
    var pre = $('#pre'); if (pre) pre.style.display = 'none';
  }
  if (reduce || !window.gsap || !window.ScrollTrigger) { bail(); return; }

  try { init(); } catch (err) {
    if (window.console) console.error(err);
    bail();
    root.classList.remove('is-h');
    if (lenis) { try { lenis.destroy(); } catch (e) {} }
  }

  function init() {
    gsap.registerPlugin(ScrollTrigger);

    /* ---- Lenis ---- */
    if (window.Lenis) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
      $$('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
          var id = a.getAttribute('href');
          if (id.length < 2) return;
          var el = $(id); if (!el) return;
          e.preventDefault();
          lenis.scrollTo(el, { offset: id === '#inicio' ? 0 : 0, duration: 1.4 });
        });
      });
    }

    /* ---- Título gigante: dividir en letras y ajustar al ancho ---- */
    var name = $('#nombre');
    var words = $$('.name__w', name);
    var chars = [];
    words.forEach(function (w) {
      var txt = w.textContent; w.textContent = '';
      txt.split('').forEach(function (c) {
        var m = document.createElement('span'); m.className = 'ch';
        var i = document.createElement('span'); i.className = 'ch__i'; i.textContent = c;
        m.appendChild(i); w.appendChild(m); chars.push(i);
      });
    });
    function fitName() {
      var avail = name.clientWidth - parseFloat(getComputedStyle(name).paddingLeft) * 2;
      var stacked = getComputedStyle(name).flexDirection === 'column';
      name.style.fontSize = '100px';
      var w1 = words[0].getBoundingClientRect().width, w2 = words[1].getBoundingClientRect().width;
      var total = stacked ? Math.max(w1, w2) : (w1 + w2 + 100 * 0.2);
      name.style.fontSize = Math.floor(avail / total * 100 * 0.995 * 10) / 10 + 'px';
    }
    fitName();
    window.addEventListener('resize', fitName);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitName(); ScrollTrigger.refresh(); });
    gsap.set(chars, { yPercent: 115 });

    /* ---- Palabra rotatoria ---- */
    var rotItems = $$('#rot span');
    var rotTween = null;
    function startRot() {
      var idx = 0;
      gsap.set(rotItems, { yPercent: 0, y: 0 });
      gsap.set(rotItems.slice(1), { yPercent: 110 });
      var loop = function () {
        var cur = rotItems[idx], nxt = rotItems[(idx + 1) % rotItems.length];
        gsap.set(nxt, { yPercent: 110 });
        gsap.to(cur, { yPercent: -110, duration: 0.7, ease: 'expo.inOut' });
        gsap.to(nxt, { yPercent: 0, duration: 0.7, ease: 'expo.inOut' });
        idx = (idx + 1) % rotItems.length;
        rotTween = gsap.delayedCall(2.4, loop);
      };
      rotTween = gsap.delayedCall(2.4, loop);
    }
    // el CSS deja transform:translateY(110%) en los no-primeros; gsap lo reemplaza
    gsap.set(rotItems.slice(1), { yPercent: 110, y: 0 });
    gsap.set(rotItems[0], { yPercent: 0 });

    /* ---- Intro del hero ---- */
    var heroDone = false;
    function heroIntro() {
      if (heroDone) return; heroDone = true;
      var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.to(chars, { yPercent: 0, duration: 1.1, stagger: 0.045 }, 0)
        .to('#heroPhoto', { clipPath: 'inset(0% 0 0% 0)', duration: 1.1, ease: 'power3.inOut' }, 0.25)
        .to('.hero__data li', { opacity: 1, duration: 0.7, stagger: 0.1, ease: 'power3.out' }, 0.5)
        .to('.hero__sub', { opacity: 1, duration: 0.7, ease: 'power3.out' }, 0.7)
        .to('.hero__rot', { opacity: 1, duration: 0.7, ease: 'power3.out' }, 0.8)
        .to('.hero__down', { opacity: 1, duration: 0.7, ease: 'power3.out' }, 0.9)
        .add(startRot, 1.2);
    }

    /* ---- Preloader (≤1.2 s, saltable) ---- */
    var pre = $('#pre'), count = $('#preCount'), preDone = false;
    function endPre() {
      if (preDone) return; preDone = true;
      count.textContent = '100';
      gsap.to(pre, { yPercent: -100, duration: 0.55, ease: 'expo.inOut', onComplete: function () { pre.style.display = 'none'; if (lenis) lenis.start(); document.body.style.overflow = ''; } });
      heroIntro();
    }
    if (lenis) lenis.stop();
    document.body.style.overflow = 'hidden';
    var obj = { v: 0 };
    var preTween = gsap.to(obj, {
      v: 100, duration: 0.8, ease: 'power2.inOut',
      onUpdate: function () { count.textContent = String(Math.round(obj.v)).padStart(3, '0'); },
      onComplete: endPre
    });
    var skipPre = function () { preTween.kill(); endPre(); };
    pre.addEventListener('click', skipPre);
    window.addEventListener('keydown', function k(e) { if (!preDone && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { skipPre(); } });
    setTimeout(function () { if (!preDone) skipPre(); }, 2500); // seguridad

    /* ---- Sobre mí: revelado palabra por palabra con scroll ---- */
    var about = $('#aboutText');
    var aboutWords = [];
    $$('p', about).forEach(function (p) {
      var parts = p.textContent.split(/(\s+)/);
      p.textContent = '';
      parts.forEach(function (t) {
        if (!t) return;
        if (/^\s+$/.test(t)) { p.appendChild(document.createTextNode(' ')); return; }
        var s = document.createElement('span'); s.className = 'w'; s.textContent = t; p.appendChild(s); aboutWords.push(s);
      });
    });
    gsap.to(aboutWords, {
      opacity: 1, ease: 'none', stagger: 0.12,
      scrollTrigger: { trigger: about, start: 'top 80%', end: 'bottom 55%', scrub: 0.5 }
    });

    /* ---- Títulos con máscara ---- */
    $$('.big .mask > span').forEach(function (el) {
      gsap.fromTo(el, { y: 0, yPercent: 105 }, { yPercent: 0, duration: 1.1, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    /* ---- Trayectoria: línea que se dibuja ---- */
    var tl = $('#tl');
    gsap.to('#tlFill', {
      scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: tl, start: 'top 70%', end: 'bottom 70%', scrub: 0.4 }
    });
    $$('.tl__item').forEach(function (it) {
      ScrollTrigger.create({ trigger: it, start: 'top 70%', onEnter: function () { it.classList.add('is-on'); }, onLeaveBack: function () { it.classList.remove('is-on'); } });
    });

    /* ---- Proyectos ---- */
    var mm = gsap.matchMedia();
    var imgReveal = function (fig, extra) {
      var box = $('.panel__imglink', fig);
      gsap.fromTo(box, { clipPath: 'inset(0 0 100% 0)' }, Object.assign({ clipPath: 'inset(0 0 0% 0)', duration: 1.1, ease: 'expo.out' }, extra || {}));
    };

    mm.add('(min-width: 900px)', function () {
      root.classList.add('is-h');
      var pin = $('#projPin'), track = $('#projTrack'), panels = $$('.panel', track);
      var bar = $('#projBar'), now = $('#projNow');
      var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };

      panels.forEach(function (p) { gsap.set($('.panel__imglink', p), { clipPath: 'inset(0 0 100% 0)' }); });

      var tween = gsap.to(track, {
        x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: {
          trigger: pin, pin: true, scrub: 0.6, start: 'top top',
          end: function () { return '+=' + dist(); },
          invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: function (self) {
            gsap.set(bar, { scaleX: self.progress });
            var i = Math.min(panels.length, Math.floor(self.progress * (panels.length - 1) + 0.5) + 1);
            now.textContent = String(i).padStart(2, '0');
          }
        }
      });

      panels.forEach(function (p, i) {
        var fig = $('.panel__fig', p), img = $('.panel__img', p), n = $('.panel__n', p);
        if (i === 0) {
          ScrollTrigger.create({ trigger: pin, start: 'top 65%', once: true, onEnter: function () { imgReveal(fig); } });
        } else {
          ScrollTrigger.create({ trigger: p, containerAnimation: tween, start: 'left 78%', once: true, onEnter: function () { imgReveal(fig); } });
        }
        if (img && !img.classList.contains('panel__img--svg')) {
          gsap.fromTo(img, { xPercent: 2 }, { xPercent: -2, ease: 'none',
            scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
        }
        gsap.fromTo(n, { xPercent: 12 }, { xPercent: -12, ease: 'none',
          scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
      });

      return function () { root.classList.remove('is-h'); };
    });

    mm.add('(max-width: 899.98px)', function () {
      $$('.panel').forEach(function (p) {
        var fig = $('.panel__fig', p);
        ScrollTrigger.create({ trigger: fig, start: 'top 88%', once: true, onEnter: function () { imgReveal(fig, { duration: 0.9 }); } });
      });
    });

    /* ---- Contacto: CTA magnético ---- */
    var cta = $('#cta');
    if (cta && finePointer) {
      var inner = $('.cta__in', cta);
      var qx = gsap.quickTo(cta, 'x', { duration: 0.5, ease: 'power3.out' });
      var qy = gsap.quickTo(cta, 'y', { duration: 0.5, ease: 'power3.out' });
      var ix = gsap.quickTo(inner, 'x', { duration: 0.5, ease: 'power3.out' });
      var iy = gsap.quickTo(inner, 'y', { duration: 0.5, ease: 'power3.out' });
      cta.addEventListener('mousemove', function (e) {
        var r = cta.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        qx(dx * 0.18); qy(dy * 0.28); ix(dx * 0.08); iy(dy * 0.12);
      });
      cta.addEventListener('mouseleave', function () { qx(0); qy(0); ix(0); iy(0); });
    }

    /* ---- Cursor personalizado ---- */
    var cur = $('#cursor');
    if (cur && finePointer) {
      var cx = gsap.quickTo(cur, 'x', { duration: 0.25, ease: 'power3.out' });
      var cy = gsap.quickTo(cur, 'y', { duration: 0.25, ease: 'power3.out' });
      window.addEventListener('mousemove', function (e) {
        cur.classList.add('is-on'); cx(e.clientX); cy(e.clientY);
        var t = e.target.closest ? e.target : null;
        var ver = t && t.closest('[data-cursor="ver"]');
        var link = t && t.closest('a, button, .skill__btn');
        cur.classList.toggle('is-ver', !!ver);
        cur.classList.toggle('is-link', !ver && !!link);
      }, { passive: true });
      document.addEventListener('mouseleave', function () { cur.classList.remove('is-on'); });
    }

    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }
})();
