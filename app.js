(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.body;
  var qs = new URLSearchParams(location.search);
  var noIntro = !!qs.get('nointro');

  /* ---------- entrada ---------- */
  var intro = document.getElementById('intro');
  function openSite() {
    body.classList.remove('is-locked');
    body.classList.add('is-ready');
    if (intro) {
      intro.classList.add('is-done');
      setTimeout(function () { if (intro && intro.parentNode) intro.parentNode.removeChild(intro); }, 1600);
    }
    maybeShowCookie();
  }
  if (reduced || !intro || noIntro) {
    if (intro && intro.parentNode) intro.parentNode.removeChild(intro);
    body.classList.remove('is-locked');
    body.classList.add('is-ready');
    maybeShowCookie();
  } else {
    requestAnimationFrame(function () { body.classList.add('go'); });
    setTimeout(openSite, 2950);
    // rede de segurança: se algo falhar, o site abre mesmo assim
    window.addEventListener('load', function () { setTimeout(openSite, 3600); });
  }

  /* ---------- cookies ---------- */
  var cookie = document.getElementById('cookie');
  function maybeShowCookie() {
    if (!cookie) return;
    var saved = null;
    try { saved = localStorage.getItem('vs-cookie'); } catch (e) {}
    if (!saved) setTimeout(function () { cookie.classList.add('is-up'); }, 1200);
  }
  if (cookie) {
    cookie.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cookie]');
      if (!b) return;
      try { localStorage.setItem('vs-cookie', b.getAttribute('data-cookie')); } catch (err) {}
      cookie.classList.remove('is-up');
    });
  }

  /* ---------- nav ---------- */
  var nav = document.getElementById('nav');
  function onNav() {
    if (!nav) return;
    nav.classList.toggle('is-stuck', window.scrollY > 40);
  }
  window.addEventListener('scroll', onNav, { passive: true });
  onNav();

  /* ---------- reveals ---------- */
  var reveals = [].slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    reveals.forEach(function (el, i) {
      el.style.transitionDelay = (Math.min(i % 4, 3) * 70) + 'ms';
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- debug: pular para uma posição (?scroll=NNN) ---------- */
  if (qs.get('scroll')) {
    var target = parseInt(qs.get('scroll'), 10) || 0;
    setTimeout(function () { window.scrollTo({top:target,behavior:'instant'}); }, noIntro ? 350 : 2500);
  }


  /* ---------- hero: movimento contínuo (ken burns) + parallax ---------- */
  var heroSection = document.getElementById('hero');
  var heroImgEl = document.querySelector('.hero__media img');
  var heroContent = document.querySelector('.hero__content');
  var heroT0 = 0, heroOn = false;

  function heroTick(now) {
    if (!heroOn || reduced || !heroImgEl) { heroOn = false; return; }
    if (!body.classList.contains('is-ready')) { requestAnimationFrame(heroTick); return; }
    if (!heroT0) heroT0 = now;
    var t = (now - heroT0) / 1000;
    var vh = window.innerHeight || 1;
    var h = clamp(window.scrollY / vh, 0, 1.2);
    var enter = Math.max(0, 1 - t / 2.8); enter = enter * enter;
    var kb = Math.sin(t / 2.6), kb2 = Math.cos(t / 5.1);
    var scale = 1.045 + kb * 0.028 + enter * 0.035 + h * 0.045;
    var ty = kb2 * 7 + h * 62;
    var tx = kb * 8;
    heroImgEl.style.transform = 'scale(' + scale.toFixed(4) + ') translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0)';
    if (heroContent) {
      heroContent.style.transform = 'translate3d(0,' + (h * 34).toFixed(1) + 'px,0)';
      heroContent.style.opacity = Math.max(0, 1 - h * 0.35).toFixed(3);
    }
    requestAnimationFrame(heroTick);
  }

  function heroStart() {
    if (heroOn || reduced || !heroImgEl) return;
    heroOn = true;
    requestAnimationFrame(heroTick);
  }

  if (heroImgEl && !reduced) {
    if ('IntersectionObserver' in window && heroSection) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { heroStart(); } else { heroOn = false; } });
      }, { threshold: 0 }).observe(heroSection);
    } else {
      heroStart();
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { heroOn = false; } else { heroStart(); }
    });
  }

  /* ---------- numeros que sobem ate o valor certo ---------- */
  var statNums = [].slice.call(document.querySelectorAll('.stats b[data-count]'));
  var statsList = document.querySelector('.stats');
  var statState = 0;

  function statRender(el, v) {
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    el.innerHTML = prefix + String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (suffix ? '<span>' + suffix + '</span>' : '');
  }
  function statRun(el, delay) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    if (reduced) { statRender(el, target); return; }
    statRender(el, 0);
    setTimeout(function () {
      var t0 = null, dur = 2000;
      requestAnimationFrame(function tick(now) {
        if (t0 === null) t0 = now;
        var p = Math.min(1, (now - t0) / dur);
        var e = 1 - Math.pow(1 - p, 3);
        statRender(el, p < 1 ? Math.round(target * e) : target);
        if (p < 1) requestAnimationFrame(tick);
      });
    }, delay);
  }
  function statPlay() { statNums.forEach(function (el, i) { statRun(el, i * 120); }); }
  function statReset() { statNums.forEach(function (el) { statRender(el, 0); }); }

  if (statNums.length) {
    if ('IntersectionObserver' in window && statsList) {
      new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (en.isIntersecting && statState === 0) { statState = 1; statPlay(); }
          else if (!en.isIntersecting && statState === 1) { statState = 0; statReset(); }
        });
      }, { threshold: 0.2 }).observe(statsList);
    } else {
      statNums.forEach(function (el) { statRender(el, parseInt(el.getAttribute('data-count'), 10) || 0); });
    }
  }

  /* ---------- scroll cinematográfico ---------- */
  var galeria = document.querySelector('.galeria');
  var track = document.getElementById('track');
  var bar = document.getElementById('bar');
  var heroImg = document.querySelector('.hero__media img');
  var gview = document.querySelector('.galeria__viewport');
  var gsticky = document.querySelector('.galeria__sticky');
  var legado = document.querySelector('.legado');
  var legadoImgs = [].slice.call(document.querySelectorAll('.legado__img'));
  var legadoFrame = document.querySelector('.legado__frame');
  var wide = window.matchMedia('(min-width: 821px)');
  var ticking = false;

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function frame() {
    ticking = false;
    var y = window.scrollY;
    var vh = window.innerHeight;

    if (galeria && track && gview) {
      var rect = galeria.getBoundingClientRect();
      var total = galeria.offsetHeight - (gsticky ? gsticky.offsetHeight : vh);
      var p = clamp(-rect.top / (total || 1), 0, 1);
      var dist = Math.max(0, track.scrollWidth - gview.clientWidth);
      track.style.transform = 'translate3d(' + (-p * dist) + 'px,0,0)';
      if (bar) bar.style.transform = 'scaleX(' + p + ')';
    }

    if (legado && legadoImgs.length && !reduced) {
      var lp;
      if (wide.matches) {
        var lr = legado.getBoundingClientRect();
        var span = legado.offsetHeight - vh;
        lp = clamp(-lr.top / (span || 1), 0, 0.999);
      } else {
        return;
      }
      var idx = Math.min(legadoImgs.length - 1, Math.floor(lp * legadoImgs.length));
      legadoImgs.forEach(function (im, i) { im.classList.toggle('is-on', i === idx); });
    }
  }

  /* ---------- celular: a galeria descansa sempre com um quadro inteiro ---------- */
  var snapT = null, touching = false;
  function snapGaleria() {
    if (!galeria || !track || !gview || wide.matches) return;
    var docTop = galeria.getBoundingClientRect().top + window.scrollY;
    var total = galeria.offsetHeight - (gsticky ? gsticky.offsetHeight : window.innerHeight);
    if (total <= 0) return;
    var raw = (window.scrollY - docTop) / total;
    if (raw < -0.001 || raw > 1.001) return;
    var box = gview.getBoundingClientRect();
    var meio = box.left + box.width / 2;
    var cards = track.querySelectorAll('.card');
    if (cards.length < 2) return;
    var off = 0, best = Infinity;
    for (var i = 0; i < cards.length; i++) {
      var r = cards[i].getBoundingClientRect();
      var d = r.left + r.width / 2 - meio;
      if (Math.abs(d) < best) { best = Math.abs(d); off = d; }
    }
    if (!(best > 2)) return;
    var top = Math.round(window.scrollY + off);
    top = Math.max(docTop, Math.min(docTop + total, top));
    window.scrollTo({ top: top, behavior: 'smooth' });
  }
  function queueSnap() {
    if (wide.matches || touching) return;
    if (snapT) clearTimeout(snapT);
    snapT = setTimeout(snapGaleria, 220);
  }
  if (galeria && track && gview) {
    galeria.addEventListener('touchstart', function () { touching = true; if (snapT) clearTimeout(snapT); }, { passive: true });
    galeria.addEventListener('touchend', function () { touching = false; queueSnap(); }, { passive: true });
    window.addEventListener('scroll', queueSnap, { passive: true });
  }

  function galeriaSize() {
    if (!galeria) return;
    if (wide.matches || !track || !gview) { galeria.style.height = ''; if (track) { track.style.paddingLeft = ''; track.style.removeProperty('--pad'); } return; }
    var card = track.querySelector('.card');
    if (card) {
      var pad = Math.max(0, Math.round((gview.clientWidth - card.getBoundingClientRect().width) / 2));
      track.style.paddingLeft = pad + 'px';
      track.style.setProperty('--pad', pad + 'px');
    }
    var dist = Math.max(0, track.scrollWidth - gview.clientWidth);
    var sh = gsticky ? gsticky.offsetHeight : window.innerHeight;
    galeria.style.height = Math.round(sh + dist) + 'px';
  }

  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }
  function onResize() { galeriaSize(); onScroll(); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  window.addEventListener('load', onResize);
  galeriaSize();
  frame();

  /* ---------- celular: as pinturas do Senna alternam enquanto a seção está na tela ---------- */
  if (legadoFrame && legadoImgs.length > 1 && !reduced) {
    var cycling = false;
    var ci = 0;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { cycling = e.isIntersecting; });
      }, { threshold: 0.35 }).observe(legadoFrame);
    } else {
      cycling = true;
    }
    setInterval(function () {
      if (!cycling || window.matchMedia('(min-width: 821px)').matches) return;
      ci = (ci + 1) % legadoImgs.length;
      legadoImgs.forEach(function (im, i) { im.classList.toggle('is-on', i === ci); });
    }, 2800);
  }
})();
