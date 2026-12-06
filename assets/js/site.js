/* ═══════════════════════════════════════════════════════════
   Synoûs — comportements communs à toutes les pages
   Langues (FR/NL/EN), menu, intro de l'accueil, animations, formulaire.
   Les textes traduits viennent de /assets/js/i18n.js (window.T).
   ═══════════════════════════════════════════════════════════ */
(function(){
'use strict';
var T = window.T || {fr:{}};
var html = document.documentElement;
var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
var LANG = 'fr';
html.classList.remove('no-js');

function icons(root){ if (window.syIcons) window.syIcons(root); }

/* ── LANGUES ─────────────────────────────────────────────── */
function setLang(lang, initial){
  if (!T[lang]) lang = 'fr';
  LANG = lang;
  try { localStorage.setItem('sl', lang); } catch(e) {}
  html.lang = lang;
  var tr = T[lang];
  // Au chargement en français, les textes sont déjà dans la page : rien à réécrire
  var rewrite = !(initial && lang === 'fr');
  if (rewrite) document.querySelectorAll('[data-i18n]').forEach(function(el){
    var k = el.getAttribute('data-i18n');
    if (tr[k] !== undefined) el.innerHTML = tr[k];
  });
  if (rewrite) document.querySelectorAll('[data-i18n-ph]').forEach(function(el){
    var k = el.getAttribute('data-i18n-ph');
    if (tr[k] !== undefined) el.placeholder = tr[k];
  });
  if (rewrite) document.querySelectorAll('[data-i18n-aria]').forEach(function(el){
    var k = el.getAttribute('data-i18n-aria');
    if (tr[k] !== undefined) el.setAttribute('aria-label', tr[k]);
  });
  var page = document.body.getAttribute('data-page');
  if (tr['meta.' + page + '.title']) document.title = tr['meta.' + page + '.title'];
  document.querySelectorAll('.lang-btn').forEach(function(b){
    var on = b.getAttribute('data-lang') === lang;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  // Blocs écrits dans une seule langue (mentions légales)
  document.querySelectorAll('[data-lang-block]').forEach(function(el){
    el.hidden = el.getAttribute('data-lang-block') !== lang;
  });
  // Liens WhatsApp : message pré-rempli dans la langue choisie
  if (tr['wa.msg']) document.querySelectorAll('a[data-wa]').forEach(function(a){
    a.href = 'https://wa.me/' + a.getAttribute('data-wa') + '?text=' + encodeURIComponent(tr['wa.msg']);
  });
  if (rewrite) icons();
  // Slogan du logo de l'accueil (une version par langue)
  var slo = document.getElementById('xslogan');
  if (slo){
    var src = '/assets/img/logo/slogan-' + lang + '.svg';
    if (slo.getAttribute('src') !== src) slo.setAttribute('src', src);
    var xl = document.getElementById('xlogo');
    if (xl) xl.style.setProperty('--slo', 'url(' + src + ')');
  }
  if (quizRender) quizRender();
  if (window.syVideosLang) window.syVideosLang(lang);
  bindCursorTargets();
}
window.setLang = setLang;

/* ── ACCUEIL : ASSEMBLAGE DU LOGO ────────────────────────────
   Les pièces du logo des vidéos Synoûs s'emboîtent (fondu, petits
   déplacements), SYNOÛS se dévoile, puis le slogan ; un éclat
   de lumière et quelques particules ; enfin le logo glisse à droite
   et le slogan des 3 piliers apparaît. Environ 2,3 s, une seule fois
   par visite ; ensuite, entrée courte. */
function initHero(){
  var hero = document.querySelector('.xhero');
  if (!hero) return;
  var logo = document.getElementById('xlogo');
  var intro = html.classList.contains('sy-intro'), quick = html.classList.contains('sy-quick');
  function seen(){ try { sessionStorage.setItem('sy-intro', '1'); } catch(e) {} }
  if (!intro && !quick){ hero.classList.add('revealed', 'ready'); seen(); return; }
  if (quick){
    requestAnimationFrame(function(){ requestAnimationFrame(function(){
      hero.classList.add('revealed');
      setTimeout(function(){ html.classList.remove('sy-quick'); hero.classList.add('ready'); }, 1200);
    }); });
    return;
  }
  runIntro(hero, logo, seen);
}

function runIntro(hero, logo, seen){
  var fx = logo.querySelector('.xl-fx');
  var imgs = Array.prototype.slice.call(logo.querySelectorAll('.xp')), P = {};
  imgs.forEach(function(im){ P[im.getAttribute('data-p')] = im; });
  var anims = [], timers = [], LW = 0, started = false, shifted = false;

  function finishNow(){
    hero.classList.add('revealed', 'ready'); html.classList.remove('sy-intro'); seen();
  }
  // Page rechargée plus bas, ou navigateur trop ancien : pas d'intro
  if (window.scrollY > 40 || !logo.animate){ finishNow(); return; }

  // Point de départ : logo plus grand, centré dans l'écran
  function place(){
    logo.style.transition = 'none'; logo.style.transform = 'none';
    var r = logo.getBoundingClientRect(), h = hero.getBoundingClientRect();
    var visH = Math.min(h.height, window.innerHeight) - Math.max(h.top, 0);
    var W0 = Math.min(h.width * (h.width < 700 ? .9 : .66), 900, visH * .58 * 1408 / 768);
    var s = Math.max(W0 / r.width, 1);
    var dx = (h.left + h.width / 2) - (r.left + r.width / 2);
    var dy = (Math.max(h.top, 0) + visH / 2) - (r.top + r.height / 2);
    logo.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
    LW = r.width;
  }
  function at(ms, fn){ timers.push(setTimeout(fn, ms)); }
  var OUT = 'cubic-bezier(.16,1,.3,1)';
  function play(el, frames, opts){ if (!el) return null; var a = el.animate(frames, opts); anims.push(a); return a; }
  function dot(css){ var d = document.createElement('i'); d.style.cssText = css; fx.appendChild(d); return d; }

  function assemble(){
    // 1. Les trois pièces du symbole arrivent de près et s'emboîtent
    [['s1', '-6%,-5%', 0], ['s2', '-5%,6%', 110], ['n', '6%,-5%', 220]].forEach(function(p){
      play(P[p[0]], [
        {opacity: 0, transform: 'translate(' + p[1] + ') scale(.9)'},
        {opacity: 1, transform: 'translate(0,0) scale(1)'}
      ], {duration: 720, delay: p[2], easing: OUT, fill: 'both'});
    });
    // 2. SYNOÛS se dévoile de gauche à droite
    play(P.txt, [
      {opacity: 0, clipPath: 'inset(0 79% 0 19%)'},
      {opacity: 1, clipPath: 'inset(0 0% 0 0%)'}
    ], {duration: 640, delay: 430, easing: OUT, fill: 'both'});
    // 3. Le slogan apparaît
    play(P.slo, [
      {opacity: 0, transform: 'translateY(3%)'},
      {opacity: 1, transform: 'translateY(0)'}
    ], {duration: 520, delay: 660, easing: OUT, fill: 'both'});
    // Halo mauve qui s'allume derrière le logo
    at(120, function(){ logo.style.setProperty('--glow', '1'); });
    // 4. Éclat de lumière, reflet et quelques particules
    at(1000, function(){
      var b = LW * .9;
      play(dot('width:' + b + 'px;height:' + b + 'px;margin:' + (-b / 2) + 'px 0 0 ' + (-b / 2) + 'px;opacity:0;background:radial-gradient(circle,rgba(255,255,255,.75) 0%,rgba(196,181,253,.35) 38%,transparent 68%)'),
        [{opacity: 0, transform: 'scale(.6)'}, {opacity: .9, transform: 'scale(1)', offset: .35}, {opacity: 0, transform: 'scale(1.25)'}],
        {duration: 760, easing: 'ease-out', fill: 'both'});
      play(logo.querySelector('.xshine i'), [{transform: 'translateX(-110%)'}, {transform: 'translateX(235%)'}], {duration: 760, easing: 'cubic-bezier(.45,0,.55,1)'});
      for (var i = 0; i < 14; i++){
        var a = (i / 14) * Math.PI * 2 + (i % 2 ? .2 : -.15);
        var x0 = Math.cos(a) * LW * .40, y0 = Math.sin(a) * LW * .24;
        var dx = Math.cos(a) * (18 + (i * 7) % 26), dy = Math.sin(a) * (12 + (i * 5) % 18) - (10 + (i * 3) % 14);
        var r = 1.6 + (i % 3) * .7;
        play(dot('width:' + 2 * r + 'px;height:' + 2 * r + 'px;margin:' + (-r) + 'px 0 0 ' + (-r) + 'px;opacity:0;background:' + (i % 2 ? '#fff' : '#C4B5FD') + ';box-shadow:0 0 8px 2px rgba(196,181,253,.7)'),
          [{opacity: 0, transform: 'translate(' + x0 + 'px,' + y0 + 'px)'},
           {opacity: 1, offset: .2},
           {opacity: 0, transform: 'translate(' + (x0 + dx) + 'px,' + (y0 + dy) + 'px)'}],
          {duration: 1100 + (i % 4) * 120, delay: (i % 5) * 50, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both'});
      }
    });
    // 5. Le logo glisse à droite, le slogan apparaît à gauche
    at(1450, function(){ shift(false); });
  }

  function shift(fast){
    if (shifted) return;
    shifted = true;
    timers.forEach(clearTimeout);
    if (fast){ anims.forEach(function(a){ try { a.finish(); } catch(e) {} }); fx.innerHTML = ''; logo.style.setProperty('--glow', '1'); }
    logo.style.transition = fast ? 'transform .45s cubic-bezier(.65,0,.35,1)' : '';
    void logo.offsetWidth;
    logo.style.transform = '';
    html.classList.add('nav-in');
    setTimeout(function(){ hero.classList.add('revealed'); html.classList.remove('sy-intro', 'nav-in'); }, fast ? 80 : 200);
    seen();
    setTimeout(function(){
      anims.forEach(function(a){ try { a.cancel(); } catch(e) {} });
      fx.innerHTML = '';
      logo.style.transition = ''; logo.style.removeProperty('--glow');
      hero.classList.add('ready');
    }, fast ? 500 : 900);
  }
  function skip(){ if (!shifted) shift(true); }
  function start(){ if (started || shifted) return; started = true; imgs.forEach(function(im){ im.style.opacity = ''; }); assemble(); }

  place();
  logo.style.setProperty('--glow', '0');
  // Les pièces sont dessinées une première fois (invisibles) pour que l'animation démarre sans à-coup
  imgs.forEach(function(im){ im.style.opacity = '.01'; });
  // Un clic, un défilement ou une touche : on passe directement au résultat
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(function(ev){ window.addEventListener(ev, skip, {passive: true, once: true}); });
  // On attend que les 5 pièces soient prêtes (2 s maximum)
  var loads = imgs.map(function(im){
    if (im.decode) return im.decode().catch(function(){});
    return new Promise(function(res){ if (im.complete) res(); else { im.onload = im.onerror = res; } });
  });
  Promise.all(loads).then(function(){ requestAnimationFrame(function(){ requestAnimationFrame(function(){ setTimeout(start, 40); }); }); });
  setTimeout(start, 2000);
}

/* ── ACCUEIL : LA MAQUETTE SE CONSTRUIT AU DÉFILEMENT ─────── */
function initBuild(){
  var mock = document.getElementById('mock');
  if (!mock) return;
  var steps = Array.prototype.slice.call(document.querySelectorAll('.bstep'));
  var labels = document.querySelectorAll('.mock-steps > span[data-s]');
  var bar = document.querySelector('.ms-bar i'), stage = document.querySelector('.bld-stage');
  var cur = 1, ticking = false;
  function set(n){
    if (n === cur) return;
    cur = n;
    mock.setAttribute('data-state', n);
    steps.forEach(function(s){ s.classList.toggle('on', +s.getAttribute('data-step') === n); });
    labels.forEach(function(l){ l.classList.toggle('on', +l.getAttribute('data-s') === n); });
    if (bar) bar.style.width = (n * 25) + '%';
  }
  function update(){
    ticking = false;
    var mobile = window.innerWidth <= 900;
    var line = mobile ? (stage.getBoundingClientRect().bottom + window.innerHeight) / 2 : window.innerHeight * .5;
    var best = 1;
    steps.forEach(function(s){ if (s.getBoundingClientRect().top < line) best = +s.getAttribute('data-step'); });
    set(best);
  }
  window.addEventListener('scroll', function(){ if (!ticking){ ticking = true; requestAnimationFrame(update); } }, {passive: true});
  window.addEventListener('resize', update);
  update();
}

/* ── ACCUEIL : CARTES DES RÉALISATIONS (inclinaison 3D) ───── */
function initTilt(){
  if (!finePointer || reduced) return;
  document.querySelectorAll('.shw-card').forEach(function(card){
    var b = card.querySelector('.shw-browser'), g = card.querySelector('.shw-glare');
    if (!b) return;
    card.addEventListener('mousemove', function(e){
      var r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      b.style.setProperty('--ry', ((x - .5) * 7).toFixed(2) + 'deg');
      b.style.setProperty('--rx', ((.5 - y) * 5).toFixed(2) + 'deg');
      if (g){ g.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); g.style.setProperty('--gy', (y * 100).toFixed(1) + '%'); }
    });
    card.addEventListener('mouseleave', function(){ b.style.setProperty('--rx', '0deg'); b.style.setProperty('--ry', '0deg'); });
  });
}

/* ── TRANSITIONS DE PAGE (navigateurs sans View Transitions) ─ */
function initPageTransitions(){
  if (!html.classList.contains('no-vt') || reduced) return;
  document.addEventListener('click', function(e){
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    var url;
    try { url = new URL(a.href, location.href); } catch(err) { return; }
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    e.preventDefault();
    html.classList.add('leaving');
    setTimeout(function(){ location.href = url.href; }, 240);
  });
  window.addEventListener('pageshow', function(e){ if (e.persisted) html.classList.remove('leaving'); });
}

/* ── ACCUEIL : TEST « VOTRE PRÉSENCE EN LIGNE EN 1 MINUTE » ── */
var quizRender = null;
function initQuiz(){
  var q = document.getElementById('quiz');
  if (!q) return;
  var intro = q.querySelector('.qz-intro'), step = q.querySelector('.qz-step'), res = q.querySelector('.qz-res');
  var answers = [], cur = 0;
  function tr(k){ return (T[LANG] && T[LANG][k]) || (T.fr && T.fr[k]) || ''; }
  function show(which){
    intro.hidden = which !== 'intro'; step.hidden = which !== 'step'; res.hidden = which !== 'res';
    q.setAttribute('data-step', which);
  }
  function pop(el){ el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
  function render(){
    if (!step.hidden){
      q.querySelector('.qz-count').textContent = tr('quiz.count').replace('{n}', cur + 1);
      q.querySelector('.qz-q').textContent = tr('quiz.q' + (cur + 1));
      q.querySelector('.qz-bar i').style.width = (cur / 5 * 100) + '%';
    }
    if (!res.hidden){
      var score = answers.filter(Boolean).length, miss = [];
      answers.forEach(function(a, i){ if (!a) miss.push(i + 1); });
      q.querySelector('.qz-n').textContent = score;
      q.querySelector('.qz-verdict').textContent = tr(score === 5 ? 'quiz.v2' : score >= 3 ? 'quiz.v1' : 'quiz.v0');
      q.querySelector('.qz-tipsh').textContent = miss.length ? tr('quiz.tipsh') : tr('quiz.tips5');
      q.querySelector('.qz-tips').innerHTML = miss.slice(0, 3).map(function(n){ return '<li><i data-lucide="check"></i><span>' + tr('quiz.t' + n) + '</span></li>'; }).join('');
      icons(q.querySelector('.qz-tips'));
      var msg = miss.length ? tr('quiz.msg').replace('{s}', score).replace('{l}', miss.map(function(n){ return tr('quiz.s' + n); }).join(', ')) : tr('quiz.msg5');
      q.querySelector('.qz-cta').href = '/contact/?sujet=site&test=' + encodeURIComponent(msg);
      var arc = q.querySelector('.qz-arc');
      requestAnimationFrame(function(){ arc.style.strokeDashoffset = (327 * (1 - score / 5)).toFixed(1); });
    }
  }
  quizRender = render;
  q.addEventListener('click', function(e){
    var b = e.target.closest('[data-qz]');
    if (!b) return;
    var v = b.getAttribute('data-qz');
    if (v === 'start' || v === 'restart'){
      answers = []; cur = 0; q.querySelector('.qz-arc').style.strokeDashoffset = '327';
      show('step'); pop(step);
    } else {
      answers.push(v === '1'); cur++;
      if (cur >= 5){ show('res'); pop(res); } else pop(step);
    }
    render();
    // Au clavier, le focus suit la question suivante (ou le bouton final)
    var f = q.querySelector(cur >= 5 ? '.qz-cta' : '.qz-yes');
    if (f && e.detail === 0) f.focus();
  });
}

/* ── MENU MOBILE ─────────────────────────────────────────── */
var mOpen = false;
function openMenu(){ mOpen = true; var mm = document.getElementById('mm'); mm.classList.remove('closing'); mm.classList.add('open'); document.getElementById('hb').classList.add('open'); document.getElementById('hb').setAttribute('aria-expanded','true'); document.body.style.overflow = 'hidden'; }
function closeMenu(){
  if (!mOpen) return; mOpen = false;
  var mm = document.getElementById('mm'), hb = document.getElementById('hb');
  hb.classList.remove('open'); hb.setAttribute('aria-expanded','false');
  document.body.style.overflow = '';
  mm.classList.remove('open'); mm.classList.add('closing');
  setTimeout(function(){ mm.classList.remove('closing'); }, 260);
}
window.closeMenu = closeMenu;

/* ── APPARITIONS AU DÉFILEMENT ───────────────────────────── */
function initScrollReveal(){
  var els = document.querySelectorAll('.sr');
  if (!('IntersectionObserver' in window) || reduced){ els.forEach(function(el){ el.classList.add('on'); }); return; }
  ['.sc','.ac','.cc','.sbi','.pillar','.fi','.tp','.ps','.pcard','.work','.jstep','.ex','.nstep','.shw-card','.eng-i'].forEach(function(sel){
    document.querySelectorAll(sel).forEach(function(el){
      var sib = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.transitionDelay = (Math.min(sib, 6) * 0.06).toFixed(2) + 's';
    });
  });
  var obs = new IntersectionObserver(function(entries){
    entries.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add('on'); obs.unobserve(e.target); } });
  }, {threshold: 0.06, rootMargin: '0px 0px -24px 0px'});
  els.forEach(function(el){ if (el.getBoundingClientRect().bottom < 0) el.classList.add('on'); else obs.observe(el); });
}

/* ── COMPTEURS ANIMÉS ────────────────────────────────────── */
function initCountUp(){
  document.querySelectorAll('.sbn[data-stat]').forEach(function(el){
    var target = parseFloat(el.getAttribute('data-stat')), suffix = el.getAttribute('data-suffix') || '';
    if (isNaN(target)) return;
    if (reduced || !('IntersectionObserver' in window)){ el.textContent = target + suffix; return; }
    el.textContent = '0' + suffix;
    var obs = new IntersectionObserver(function(entries){
      if (!entries[0].isIntersecting) return; obs.disconnect();
      var start = performance.now(), dur = 1600;
      (function step(now){
        var t = Math.min((now - start) / dur, 1), ease = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(ease * target) + suffix;
        if (t < 1) requestAnimationFrame(step);
      })(start);
    }, {threshold: 0.5});
    obs.observe(el);
  });
}

/* ── PARTICULES (héros des pages intérieures) ────────────── */
function initParticles(){
  if (reduced) return;
  document.querySelectorAll('canvas.hero-particles').forEach(function(canvas){
    var ctx = canvas.getContext('2d'), parts = [], COUNT = window.innerWidth < 700 ? 30 : 55, visible = true;
    function resize(){ canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; }
    function seed(){ parts = []; for (var i = 0; i < COUNT; i++) parts.push({x: Math.random()*canvas.width, y: Math.random()*canvas.height, r: 1 + Math.random(), vx: (Math.random()-.5)*.5, vy: (Math.random()-.5)*.5, a: .15 + Math.random()*.4}); }
    function draw(){
      if (visible){
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        parts.forEach(function(p){
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0) p.x = canvas.width; if (p.x > canvas.width) p.x = 0;
          if (p.y < 0) p.y = canvas.height; if (p.y > canvas.height) p.y = 0;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fillStyle = 'rgba(196,181,253,' + p.a + ')'; ctx.fill();
        });
      }
      requestAnimationFrame(draw);
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function(e){ visible = e[0].isIntersecting; }).observe(canvas);
    resize(); seed(); draw();
    window.addEventListener('resize', function(){ resize(); seed(); });
  });
}

/* ── CURSEUR PERSONNALISÉ ────────────────────────────────── */
var ring = null;
function bindCursorTargets(){
  if (!ring) return;
  document.querySelectorAll('a, button, select, [role="button"]').forEach(function(el){
    if (el._cur) return; el._cur = true;
    el.addEventListener('mouseenter', function(){ ring.classList.add('expanded'); });
    el.addEventListener('mouseleave', function(){ ring.classList.remove('expanded'); });
  });
}
function initCursor(){
  if (reduced || !finePointer) return;
  var dot = document.getElementById('cursor-dot'); ring = document.getElementById('cursor-ring');
  if (!dot || !ring) return;
  document.body.classList.add('has-cursor');
  var mx = -40, my = -40, rx = -40, ry = -40;
  document.addEventListener('mousemove', function(e){ mx = e.clientX; my = e.clientY; dot.style.left = mx + 'px'; dot.style.top = my + 'px'; });
  (function anim(){ rx += (mx - rx) * .12; ry += (my - ry) * .12; ring.style.left = rx + 'px'; ring.style.top = ry + 'px'; requestAnimationFrame(anim); })();
  document.addEventListener('mouseleave', function(){ dot.style.opacity = ring.style.opacity = '0'; });
  document.addEventListener('mouseenter', function(){ dot.style.opacity = ring.style.opacity = '1'; });
  bindCursorTargets();
}

/* ── FORMULAIRE DE CONTACT ───────────────────────────────── */
function initForm(){
  var form = document.getElementById('cform');
  if (!form) return;
  // Sujet pré-sélectionné depuis l'URL (ex. /contact/?sujet=ia)
  var m = /[?&]sujet=([a-z-]+)/.exec(location.search), sel = document.getElementById('fsujet');
  if (m && sel){ for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === m[1]) sel.selectedIndex = i; }
  // Résultat du test « présence en ligne » repris dans le message (ex. /contact/?sujet=site&test=…)
  var tm = /[?&]test=([^&]+)/.exec(location.search), fmsg = document.getElementById('fmsg');
  if (tm && fmsg && !fmsg.value){ try { fmsg.value = decodeURIComponent(tm[1].replace(/\+/g, ' ')).slice(0, 600); } catch(e) {} }
  var msg = form.querySelector('.form-msg');
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var tr = T[LANG] || T.fr, btn = form.querySelector('.bsub');
    var captcha = window.hcaptcha ? window.hcaptcha.getResponse() : '';
    if (!captcha){ msg.textContent = tr['fm.captcha'] || 'Veuillez cocher la case « Je suis un humain ».'; return; }
    var body = new URLSearchParams({
      'form-name': 'contact',
      'nom': document.getElementById('fname').value || '',
      'contact': document.getElementById('femail').value || '',
      'sujet': sel ? sel.value : '',
      'message': document.getElementById('fmsg').value || '',
      'langue': LANG,
      'bot-field': ''
    }).toString();
    btn.disabled = true; msg.textContent = '';
    fetch('/', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: body})
      .then(function(r){
        if (!r.ok) throw new Error(r.status);
        form.innerHTML = '<div class="form-ok"><i data-lucide="circle-check"></i><p>' + (tr['fm.ok'] || 'Message envoyé !') + '</p><small>' + (tr['fm.ok2'] || '') + '</small></div>';
        icons(form);
      })
      .catch(function(){ btn.disabled = false; if (window.hcaptcha) window.hcaptcha.reset(); msg.textContent = tr['fm.err'] || "Erreur lors de l'envoi. Réessayez ou écrivez-nous à contact@synous.be."; });
  });
}

/* ── VIDÉOS DES SITES PILOTES (page Création de site web) ────
   Un film par métier, en onglets. Le format suit l'appareil et se décide
   une fois pour toutes au chargement : téléphone → 9:16 (même tourné en
   paysage), ordinateur ou tablette → 16:9. Le 16:9 et le 9:16 sont deux
   films différents (vue ordinateur / vue téléphone du site) : jamais de
   changement de format pendant la lecture. La langue, elle, suit le site :
   FR, NL et EN sont le même film traduit, même durée à l'image près, donc
   un changement de langue reprend à la même seconde. Rien ne se charge
   avant un clic sur Lecture (preload="none"), sauf l'image d'affiche. */
function initVideos(){
  var players = document.querySelectorAll('.vplayer');
  if (!players.length) return;
  var FORMAT = Math.min(screen.width, screen.height) < 600 ? '9x16' : '16x9';
  function fichier(p, lang, ext){
    var langs = (p.getAttribute('data-langs') || 'fr').split(',');
    if (langs.indexOf(lang) < 0) lang = 'fr';
    return (p.getAttribute('data-base') || '/assets/video/') + p.getAttribute('data-v') + '-' + FORMAT + '-' + lang + '.' + ext;
  }
  function langue(p, lang){
    var v = p.querySelector('video'), src = fichier(p, lang, 'mp4');
    v.poster = fichier(p, lang, 'webp');
    if (!p.classList.contains('started') || v.getAttribute('src') === src) return;
    var t = v.currentTime, enCours = !v.paused && !v.ended;
    v.src = src;
    v.addEventListener('loadedmetadata', function(){
      try { v.currentTime = Math.min(t, v.duration || t); } catch(e) {}
      if (enCours) v.play().catch(function(){});
    }, {once: true});
    v.load();
  }
  window.syVideosLang = function(lang){ players.forEach(function(p){ langue(p, lang); }); };
  function bulle(){  // bulle WhatsApp masquée tant qu'un film joue
    var joue = Array.prototype.some.call(players, function(p){ var v = p.querySelector('video'); return !v.paused && !v.ended; });
    document.body.classList.toggle('v-lecture', joue);
  }
  players.forEach(function(p){
    var v = p.querySelector('video'), btn = p.querySelector('.vplay');
    ['play', 'pause', 'ended'].forEach(function(e){ v.addEventListener(e, bulle); });
    if (FORMAT === '9x16') p.classList.add('v');
    langue(p, document.documentElement.lang || 'fr');
    btn.addEventListener('click', function(){
      p.classList.add('started');
      v.controls = true;
      v.src = fichier(p, document.documentElement.lang || 'fr', 'mp4');
      v.play().catch(function(){});
    });
  });
  // Onglets : un seul film visible, les autres en pause
  var tabs = document.querySelectorAll('.vtab');
  tabs.forEach(function(tab){
    tab.addEventListener('click', function(){
      tabs.forEach(function(t){ var on = t === tab; t.classList.toggle('active', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
      players.forEach(function(p){
        var on = p.getAttribute('data-v') === tab.getAttribute('data-v');
        if (!on) p.querySelector('video').pause();
        p.hidden = !on;
      });
    });
  });
  // Film hors de l'écran (on continue à faire défiler la page) : pause
  if ('IntersectionObserver' in window){
    var o = new IntersectionObserver(function(es){
      es.forEach(function(e){
        var v = e.target.querySelector('video');
        if (!e.isIntersecting && !v.paused && !document.fullscreenElement && !document.webkitFullscreenElement) v.pause();
      });
    }, {threshold: .15});
    players.forEach(function(p){ o.observe(p); });
  }
}

/* ── INITIALISATION ──────────────────────────────────────── */
function init(){
  icons();
  var saved = ''; try { saved = localStorage.getItem('sl') || ''; } catch(e) {}
  var br = (navigator.language || '').toLowerCase();
  setLang(saved || (br.indexOf('nl') === 0 ? 'nl' : br.indexOf('en') === 0 ? 'en' : 'fr'), true);

  document.querySelectorAll('.lang-btn').forEach(function(b){
    b.addEventListener('click', function(){ setLang(b.getAttribute('data-lang')); if (b.closest('#mm')) closeMenu(); });
  });
  var hb = document.getElementById('hb');
  if (hb) hb.addEventListener('click', function(e){ e.stopPropagation(); mOpen ? closeMenu() : openMenu(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape'){ closeMenu(); document.querySelectorAll('.nav-drop.open').forEach(function(d){ d.classList.remove('open'); }); } });

  // Sous-menu « Services » : ouverture au clic (écrans tactiles, clavier)
  document.querySelectorAll('.nav-drop-btn').forEach(function(btn){
    btn.addEventListener('click', function(e){
      e.stopPropagation();
      var d = btn.closest('.nav-drop'), open = !d.classList.contains('open');
      d.classList.toggle('open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
  document.addEventListener('click', function(){ document.querySelectorAll('.nav-drop.open').forEach(function(d){ d.classList.remove('open'); }); });

  // Ancres internes : défilement doux sous la barre de navigation
  document.querySelectorAll('a[href^="#"]').forEach(function(a){
    a.addEventListener('click', function(e){
      var t = document.querySelector(a.getAttribute('href')); if (!t) return;
      e.preventDefault();
      window.scrollTo({top: t.getBoundingClientRect().top + window.scrollY - document.querySelector('nav').offsetHeight - 10, behavior: reduced ? 'auto' : 'smooth'});
    });
  });

  // FAQ en accordéon
  document.querySelectorAll('.fq').forEach(function(btn){
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function(){
      var item = btn.closest('.fi'), was = item.classList.contains('open');
      item.parentNode.querySelectorAll('.fi.open').forEach(function(i){ i.classList.remove('open'); i.querySelector('.fq').setAttribute('aria-expanded','false'); });
      if (!was){ item.classList.add('open'); btn.setAttribute('aria-expanded','true'); }
    });
  });

  // Effet d'onde sur les boutons principaux
  document.querySelectorAll('.btn-p,.bsub').forEach(function(btn){
    btn.addEventListener('click', function(e){
      var r = document.createElement('span'), rect = btn.getBoundingClientRect(), size = Math.max(rect.width, rect.height) * 2;
      r.className = 'ripple';
      r.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + ((e.clientX || rect.left + rect.width/2) - rect.left - size/2) + 'px;top:' + ((e.clientY || rect.top + rect.height/2) - rect.top - size/2) + 'px';
      btn.appendChild(r); setTimeout(function(){ r.remove(); }, 600);
    });
  });

  // Parallaxe légère de la grille des héros intérieurs
  if (!reduced){
    var grids = document.querySelectorAll('.hero-grid'), k = window.innerWidth <= 900 ? .05 : .1;
    if (grids.length) window.addEventListener('scroll', function(){ if (window.scrollY < 900) grids.forEach(function(g){ g.style.transform = 'translateY(' + (window.scrollY * k) + 'px)'; }); }, {passive: true});
  }

  // Trait animé entre les étapes
  document.querySelectorAll('.psteps').forEach(function(ps){
    if (reduced || !('IntersectionObserver' in window)){ ps.classList.add('line-on'); return; }
    var o = new IntersectionObserver(function(e){ if (e[0].isIntersecting){ ps.classList.add('line-on'); o.disconnect(); } }, {threshold: .3});
    o.observe(ps);
  });

  initHero();
  initBuild();
  initQuiz();
  initTilt();
  initPageTransitions();
  initParticles();
  initCursor();
  initForm();
  initVideos();
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ initScrollReveal(); initCountUp(); }); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
