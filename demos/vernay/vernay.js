(function () {
  "use strict";

  const SPLASH_MS = 1100;

  // ───────────────────────────────────────────────────────────
  // Splash : doors opening (page index.html uniquement)
  // ───────────────────────────────────────────────────────────
  const splash = document.getElementById("splash");
  const enterBtn = document.getElementById("splash-enter");

  // Le splash s'affiche par défaut. Seule la présence d'un hash dans l'URL
  // (ex. arrivée depuis Réalisations via index.html#hero ou #contact) le
  // bypasse, sinon la navigation inter-pages obligerait à recliquer Entrer.
  // Refresh sur l'URL nue → splash s'affiche à chaque fois.
  const hashTarget = window.location.hash && window.location.hash.length > 1
    ? window.location.hash
    : "";
  const skipSplash = !!hashTarget;

  if (splash && enterBtn) {
    if (skipSplash) {
      splash.classList.add("gone");
      enterBtn.disabled = true;
      // Différé : le diaporama est défini plus bas dans ce fichier (sinon le script plantait
      // et la page restait vide en arrivant par un lien avec ancre, ex. « Prendre rendez-vous »)
      setTimeout(startHeroSlideshow, 0);
      if (hashTarget) {
        // Force un scroll après le layout pour viser l'ancre proprement
        requestAnimationFrame(() => {
          const el = document.querySelector(hashTarget);
          if (el) el.scrollIntoView({ behavior: "auto", block: "start" });
        });
      }
    } else {
      document.documentElement.classList.add("splash-locked");
      document.body.classList.add("splash-locked");

      enterBtn.addEventListener("click", () => {
        splash.classList.add("opening");
        enterBtn.disabled = true;
        startHeroSlideshow();
        setTimeout(() => {
          splash.classList.add("gone");
          document.documentElement.classList.remove("splash-locked");
          document.body.classList.remove("splash-locked");
          window.scrollTo({ top: 0, behavior: "auto" });
        }, SPLASH_MS + 200);
      });
    }
  }

  // ───────────────────────────────────────────────────────────
  // Hero slideshow : 9 slides, 3 s par image, fondu
  // (auto-démarre si pas de splash sur la page)
  // ───────────────────────────────────────────────────────────
  const heroSlides = document.querySelectorAll(".hero-slide");
  const metaName = document.getElementById("meta-name");
  const metaLoc = document.getElementById("meta-loc");
  const metaYear = document.getElementById("meta-year");
  let heroIdx = 0;
  let heroTimer;

  const HERO_FADE_MS = 1400;
  function _updateHeroMeta(s) {
    if (metaName && s.dataset.name) metaName.textContent = s.dataset.name;
    if (metaLoc && s.dataset.loc) metaLoc.textContent = s.dataset.loc;
    if (metaYear && s.dataset.year) metaYear.textContent = s.dataset.year;
  }
  function setHeroSlide(n) {
    if (!heroSlides.length) return;
    const prevIdx = heroIdx;
    heroIdx = (n + heroSlides.length) % heroSlides.length;
    if (prevIdx === heroIdx && heroSlides[heroIdx].classList.contains("active")) {
      return;
    }

    heroSlides.forEach((s, i) => {
      if (i === heroIdx) {
        // Slide entrant : fade-in + démarre/redémarre le zoom à scale(1)
        s.classList.add("active");
        s.classList.remove("zooming");
        void s.offsetWidth; // force le navigateur à reset l'animation
        s.classList.add("zooming");
      } else if (s.classList.contains("active")) {
        // Slide sortant : on coupe son opacité (fade out), MAIS on garde
        // .zooming pour que son transform continue son cours pendant que
        // l'image s'efface. Le retrait de .zooming est planifié après le
        // fade out, donc le snap-back se passe hors écran.
        s.classList.remove("active");
        if (s._zoomTimeout) clearTimeout(s._zoomTimeout);
        s._zoomTimeout = setTimeout(() => {
          s.classList.remove("zooming");
          s._zoomTimeout = null;
        }, HERO_FADE_MS + 80);
      }
    });

    _updateHeroMeta(heroSlides[heroIdx]);
  }
  function startHeroSlideshow() {
    if (heroTimer || heroSlides.length < 2) return;
    // Reset complet : nettoie tous les slides et démarre frais sur le 0.
    heroSlides.forEach((s) => {
      if (s._zoomTimeout) { clearTimeout(s._zoomTimeout); s._zoomTimeout = null; }
      s.classList.remove("active", "zooming");
    });
    heroIdx = 0;
    const first = heroSlides[0];
    first.classList.add("active");
    void first.offsetWidth;
    first.classList.add("zooming");
    _updateHeroMeta(first);
    heroTimer = setInterval(() => setHeroSlide(heroIdx + 1), 3000);
  }
  // Si on n'est pas sur la page index (pas de splash), démarrer immédiatement
  if (!splash && heroSlides.length > 1) {
    startHeroSlideshow();
  }

  // ───────────────────────────────────────────────────────────
  // Sticky header : scrolled + on-dark detection
  // ───────────────────────────────────────────────────────────
  const header = document.getElementById("site-header");
  const darkSelector = ".hero, .realisations-hero, .services, .testimonials, .contact, .realisations-outro";

  if (header) {
    function updateHeader() {
      const scrolled = window.scrollY > 60;
      header.classList.toggle("scrolled", scrolled);

      const probeY = 30;
      const els = document.elementsFromPoint(window.innerWidth / 2, probeY);
      const overDark = els.some((el) => el.matches && el.matches(darkSelector));
      header.classList.toggle("on-dark", overDark);
    }
    window.addEventListener("scroll", updateHeader, { passive: true });
    window.addEventListener("resize", updateHeader);
    updateHeader();
  }

  // ───────────────────────────────────────────────────────────
  // Project filters (index + realisations.html)
  // ───────────────────────────────────────────────────────────
  const filterBtns = document.querySelectorAll(".projects-filters button[data-filter]");
  const cards = document.querySelectorAll(".project-card");
  const countEl = document.getElementById("projects-count");

  if (filterBtns.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = btn.dataset.filter;
        filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
        let visible = 0;
        cards.forEach((c) => {
          const match = f === "Tous" || c.dataset.cat === f;
          c.classList.toggle("hidden", !match);
          if (match) visible++;
        });
        if (countEl) {
          countEl.textContent = visible + (visible > 1 ? " projets" : " projet");
        }
      });
    });
  }

  // ───────────────────────────────────────────────────────────
  // Testimonials carousel (index.html uniquement)
  // ───────────────────────────────────────────────────────────
  const slides = document.querySelectorAll(".testi-slide");
  const dots = document.querySelectorAll(".testi-dots button");
  const testiPrev = document.getElementById("testi-prev");
  const testiNext = document.getElementById("testi-next");
  let testiIdx = 0;
  let testiTimer;

  function setTesti(n) {
    testiIdx = (n + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle("active", i === testiIdx));
    dots.forEach((d, i) => d.classList.toggle("active", i === testiIdx));
  }
  function autoplay() {
    clearInterval(testiTimer);
    testiTimer = setInterval(() => setTesti(testiIdx + 1), 8000);
  }
  if (slides.length && testiPrev && testiNext) {
    dots.forEach((d) => d.addEventListener("click", () => { setTesti(parseInt(d.dataset.idx, 10)); autoplay(); }));
    testiPrev.addEventListener("click", () => { setTesti(testiIdx - 1); autoplay(); });
    testiNext.addEventListener("click", () => { setTesti(testiIdx + 1); autoplay(); });
    autoplay();
  }

  // ───────────────────────────────────────────────────────────
  // Contact form (index.html uniquement)
  // ───────────────────────────────────────────────────────────
  const radios = document.querySelectorAll("#form-radios .form-radio");
  const form = document.getElementById("contact-form");
  const submitLabel = document.getElementById("submit-label");

  if (radios.length) {
    radios.forEach((r) => {
      r.addEventListener("click", () => {
        radios.forEach((b) => b.classList.toggle("active", b === r));
      });
    });
  }
  if (form && submitLabel) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      submitLabel.textContent = "Message reçu — merci";
      setTimeout(() => { submitLabel.textContent = "Envoyer la demande"; form.reset(); radios[0].click(); }, 4000);
    });
  }

  // ───────────────────────────────────────────────────────────
  // Reveal on scroll (les deux pages)
  // ───────────────────────────────────────────────────────────
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("in")),
    { threshold: 0.08, rootMargin: "0px 0px -10% 0px" }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // ───────────────────────────────────────────────────────────
  // Lightbox — clic sur une carte = image plein écran
  // ───────────────────────────────────────────────────────────
  const lightbox = document.getElementById("lightbox");
  if (lightbox) {
    const lbImage = document.getElementById("lightbox-image");
    const lbTitle = document.getElementById("lightbox-title");
    const lbLoc = document.getElementById("lightbox-loc");
    const lbCat = document.getElementById("lightbox-cat");
    const lbDetail = document.getElementById("lightbox-detail");
    const lbClose = document.getElementById("lightbox-close");

    const openLightbox = (card) => {
      const bgEl = card.querySelector(".project-img .bg");
      const bgStyle = bgEl ? bgEl.getAttribute("style") || "" : "";
      const m = bgStyle.match(/url\(['"]?(.+?)['"]?\)/);
      const url = m ? m[1] : "";
      const title = card.querySelector(".o-title")?.textContent.trim() || "";
      const loc = card.querySelector(".project-meta .left .loc")?.textContent.trim() || "";
      const cat = card.querySelector(".project-meta .right .cat")?.textContent.trim() || "";
      const detail = card.querySelector(".project-meta .right div:last-child")?.textContent.trim() || "";

      lbImage.src = url;
      lbImage.alt = title;
      lbTitle.textContent = title;
      lbLoc.textContent = loc;
      lbCat.textContent = cat;
      lbDetail.textContent = detail;

      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      document.documentElement.style.overflow = "hidden";
    };

    const closeLightbox = () => {
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
      document.documentElement.style.overflow = "";
    };

    document.querySelectorAll(".project-card").forEach((card) => {
      card.addEventListener("click", () => openLightbox(card));
    });
    lbClose.addEventListener("click", closeLightbox);
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && lightbox.classList.contains("is-open")) closeLightbox();
    });
  }

  // ═══════════════════════════════════════════════════════════════
  // EFFETS WOUAH (révélations · compteurs · parallaxe · magnétisme · curseur)
  // ═══════════════════════════════════════════════════════════════

  // ─── (1) Révélation ligne par ligne : split du texte par <br> ──
  function splitTextReveal(el) {
    if (el.classList.contains("tr-split")) return;
    const html = el.innerHTML.trim();
    const parts = html.split(/<br\s*\/?>/i);
    el.innerHTML = parts
      .map((p, i) =>
        `<span class="tr-line" style="--tr-i:${i}"><span class="tr-inner">${p.trim()}</span></span>`
      )
      .join("");
    el.classList.add("tr-split");
  }
  document.querySelectorAll(".text-reveal").forEach(splitTextReveal);

  const textRevealIo = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("tr-in");
        textRevealIo.unobserve(e.target);
      }
    });
  }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });

  // ─── (2) Révélation d'image par drapé ───────────────────────
  const imageRevealIo = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("ir-in");
        imageRevealIo.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });

  // ─── (3) Compteurs animés sur les stats ─────────────────────
  function animateCounter(el, from, to, duration) {
    const start = performance.now();
    function step(now) {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 4); // easeOutQuart
      el.textContent = Math.round(from + (to - from) * eased);
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  const counterIo = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting && !e.target.dataset.counted) {
        e.target.dataset.counted = "1";
        const target = parseInt(e.target.textContent.trim(), 10);
        if (!isNaN(target)) animateCounter(e.target, 0, target, 2400);
        counterIo.unobserve(e.target);
      }
    });
  }, { threshold: 0.5 });

  // Lancement des trois observers ─ si splash, on attend que l'utilisateur
  // ait cliqué "Entrer" et que le rideau commence à s'écarter pour que le
  // grand moment soit visible.
  function startReveal() {
    document.querySelectorAll(".text-reveal").forEach((el) => textRevealIo.observe(el));
    document.querySelectorAll(".image-reveal").forEach((el) => imageRevealIo.observe(el));
    document.querySelectorAll(".about-stats .stat .n").forEach((el) => counterIo.observe(el));
  }
  const _splashStillBlocking = splash && enterBtn && !skipSplash && !splash.classList.contains("gone");
  if (_splashStillBlocking) {
    enterBtn.addEventListener("click", () => {
      // ~400ms après le clic : les deux moitiés du splash sont mi-chemin,
      // le hero devient visible et les titres montent en silence.
      setTimeout(startReveal, 420);
    });
  } else {
    startReveal();
  }

  // ─── (4) Parallaxe verticale sur le Hero ────────────────────
  const heroSlidesEl = document.querySelector(".hero-slides");
  if (heroSlidesEl) {
    let _ticking = false;
    function _updateHeroParallax() {
      const y = window.scrollY;
      // Limite l'amplitude pour ne pas exposer le bord bas de l'image
      const offset = Math.min(y * 0.14, 160);
      heroSlidesEl.style.transform = `translate3d(0, ${offset}px, 0)`;
      _ticking = false;
    }
    window.addEventListener("scroll", () => {
      if (!_ticking) {
        requestAnimationFrame(_updateHeroParallax);
        _ticking = true;
      }
    }, { passive: true });
  }

  // ─── (6) CTAs magnétiques ──────────────────────────────────
  const MAGNET_STRENGTH = 0.22;
  document.querySelectorAll(".magnetic").forEach((btn) => {
    btn.addEventListener("mousemove", (e) => {
      const rect = btn.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      btn.style.setProperty("--mx", `${dx * MAGNET_STRENGTH}px`);
      btn.style.setProperty("--my", `${dy * MAGNET_STRENGTH}px`);
      btn.classList.add("is-magnetizing");
    });
    btn.addEventListener("mouseleave", () => {
      btn.style.setProperty("--mx", "0px");
      btn.style.setProperty("--my", "0px");
      btn.classList.remove("is-magnetizing");
    });
  });

  // ─── (7) Curseur signature (point + anneau) ─────────────────
  const _canCursor = matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (_canCursor) {
    document.documentElement.classList.add("has-cursor");

    const dot = document.createElement("div");
    dot.className = "cursor-dot";
    document.body.appendChild(dot);
    const ring = document.createElement("div");
    ring.className = "cursor-ring";
    document.body.appendChild(ring);

    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    let rx = mx, ry = my;
    let cursorReady = false;
    let lastDarkSample = 0;
    const darkSel = ".hero, .services, .testimonials, .contact, .splash, .footer, .lightbox.is-open, .realisations-outro";

    document.addEventListener("mousemove", (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
      if (!cursorReady) {
        cursorReady = true;
        document.body.classList.add("cursor-ready");
      }
      // Sample dark backdrop max 5x / sec
      const now = performance.now();
      if (now - lastDarkSample > 200) {
        lastDarkSample = now;
        const els = document.elementsFromPoint(mx, my);
        const onDark = els.some((el) => el.matches && el.matches(darkSel));
        document.body.classList.toggle("cursor-on-dark", onDark);
      }
    });

    (function _tickCursor() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
      requestAnimationFrame(_tickCursor);
    })();

    const _hoverSel = "a, button, [role='button'], .project-card, input, textarea, label, .form-radio";
    document.addEventListener("mouseover", (e) => {
      if (e.target.closest && e.target.closest(_hoverSel)) {
        document.body.classList.add("cursor-hover");
      }
    });
    document.addEventListener("mouseout", (e) => {
      if (e.target.closest && e.target.closest(_hoverSel)) {
        const goingTo = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(_hoverSel);
        if (!goingTo) document.body.classList.remove("cursor-hover");
      }
    });

    document.addEventListener("mouseleave", () => document.body.classList.remove("cursor-ready"));
    document.addEventListener("mouseenter", () => document.body.classList.add("cursor-ready"));
  }
})();
