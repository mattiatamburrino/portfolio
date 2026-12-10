/* ==========================================================================
   Portfolio – Mattia Tamburrino
   Script caricato con "defer": il DOM è già pronto quando viene eseguito.
   ========================================================================== */
(() => {
  'use strict';

  window.__portfolioReady = true;
  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  const storage = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage non disponibile */ } },
  };

  /* ---------- Avvio animazioni d'ingresso ---------- */
  requestAnimationFrame(() => root.classList.add('is-loaded'));

  /* ---------- Anno nel footer ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Tema chiaro / scuro ---------- */
  const metaTheme = $('meta[name="theme-color"]');
  const syncMeta = () => metaTheme?.setAttribute('content',
    root.getAttribute('data-theme') === 'light' ? '#f5faf7' : '#070a08');
  syncMeta();

  $('.theme-toggle')?.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    const apply = () => { root.setAttribute('data-theme', next); syncMeta(); };
    // Transizione morbida dove supportata
    if (document.startViewTransition && !reduceMotion) document.startViewTransition(apply);
    else apply();
    storage.set('theme', next);
  });

  /* ---------- Menu mobile ---------- */
  const toggle = $('.nav__toggle');
  const links = $('#nav-links');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    links.classList.toggle('is-open', open);
  };
  toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  links?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Barra di avanzamento + header allo scroll ---------- */
  const progress = $('.progress');
  const header = $('.site-header');
  let ticking = false;
  const onScroll = () => {
    const max = root.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    header.classList.toggle('is-scrolled', scrollY > 10);
    ticking = false;
  };
  addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  /* ---------- Link attivo nel menu ---------- */
  const navLinks = $$('.nav__links a');
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('is-active', a.hash === `#${entry.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => spy.observe(s));

  /* ---------- Comparsa elementi allo scroll ---------- */
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('is-visible');
      reveal.unobserve(el);
      // A fine animazione tolgo "reveal" così gli effetti hover non ereditano il ritardo
      el.addEventListener('transitionend', () => el.classList.remove('reveal'), { once: true });
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => reveal.observe(el));

  /* ---------- Testo che si scrive da solo (ruolo nella hero) ---------- */
  const typed = $('.typed');
  if (typed && !reduceMotion) {
    const words = JSON.parse(typed.dataset.words);
    let w = 0, c = words[0].length, deleting = true;
    const tick = () => {
      const word = words[w];
      typed.textContent = word.slice(0, c);
      if (deleting) {
        if (c > 0) { c--; return setTimeout(tick, 45); }
        deleting = false; w = (w + 1) % words.length;
        return setTimeout(tick, 250);
      }
      if (c < words[w].length) { c++; return setTimeout(tick, 85); }
      deleting = true;
      return setTimeout(tick, 2200);
    };
    setTimeout(tick, 2600);
  }

  /* ---------- Codice che si scrive da solo (riquadro About) ---------- */
  // Il codice con i colori resta nell'HTML (leggibile anche senza JS);
  // qui lo svuoto e lo riscrivo carattere per carattere quando entra nello schermo.
  const codeEl = $('.code-card__body code');
  if (codeEl && !reduceMotion) {
    const pre = codeEl.parentElement;
    const caret = $('.code-caret', codeEl);
    const walker = document.createTreeWalker(codeEl, NodeFilter.SHOW_TEXT);
    const parts = [];
    while (walker.nextNode()) parts.push({ node: walker.currentNode, text: walker.currentNode.textContent });

    // misure fisse: il riquadro non cambia dimensione mentre si scrive
    pre.style.minHeight = `${pre.offsetHeight}px`;
    parts.forEach((p) => { p.node.textContent = ''; });
    codeEl.classList.add('is-typing');

    const type = () => {
      let i = 0;
      let j = 0;
      const tick = () => {
        if (i >= parts.length) {
          codeEl.appendChild(caret);
          codeEl.classList.remove('is-typing');
          return;
        }
        const part = parts[i];
        const ch = part.text[j];
        part.node.textContent += ch ?? '';
        part.node.parentNode.insertBefore(caret, part.node.nextSibling);
        j++;
        if (j >= part.text.length) { i++; j = 0; }
        // ritmo "umano": a capo e punteggiatura un po' più lenti, spazi veloci
        let delay = 16 + Math.random() * 22;
        if (ch === '\n') delay = 90;
        else if (ch === ' ') delay = 6;
        else if (ch === ';' || ch === '{' || ch === '}') delay = 70;
        setTimeout(tick, delay);
      };
      tick();
    };

    new IntersectionObserver((entries, obs) => {
      if (!entries[0].isIntersecting) return;
      obs.disconnect();
      setTimeout(type, 350);
    }, { threshold: 0.45 }).observe(pre);
  }

  /* ---------- Contatori numerici ---------- */
  const counters = $$('[data-count]');
  const animateCount = (el) => {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const start = performance.now();
    const dur = 1400;
    const step = (now) => {
      const t = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * eased) + (t === 1 ? suffix : '');
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (!reduceMotion) {
    const countObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCount(entry.target);
        countObs.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => countObs.observe(el));
  }

  /* ---------- Luce che segue il cursore sulle card ---------- */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.spot').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  /* ---------- Carosello delle aree + griglia collegata ---------- */
  // La card al centro è quella attiva: sotto compaiono solo le sue competenze.
  // Avanza da solo ogni INTERVAL ms; si ferma con il mouse sopra, col focus dentro,
  // quando non è visibile e con "riduci movimento".
  const carousel = $('.carousel');
  if (carousel) {
    const INTERVAL = 4000;
    const stage = $('.carousel__stage', carousel);
    const slides = $$('.focus__item', carousel);
    const dotsBox = $('.carousel__dots', carousel);
    const grid = $('.skills-grid');
    const skills = grid ? $$('.skill', grid) : [];
    const n = slides.length;
    let active = 0;
    let prevOffsets = slides.map(() => 0);
    carousel.style.setProperty('--interval', `${INTERVAL}ms`);

    // posizione circolare rispetto al centro: -1 sinistra, 0 centro, 1 destra, 2/-2 nascosta
    const offsetOf = (i) => {
      let o = (i - active + n) % n;
      if (o > n / 2) o -= n;
      return o;
    };

    const dots = slides.map((_, i) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'carousel__dot';
      d.tabIndex = -1;
      d.addEventListener('click', () => { goTo(i); });
      dotsBox.appendChild(d);
      return d;
    });

    // griglia: mostra solo le competenze dell'area centrale
    if (grid) grid.classList.add('skills-filtered');
    const fitGridHeight = () => {
      if (!grid) return;
      grid.style.minHeight = '';
      let max = 0;
      slides.forEach((sl) => {
        skills.forEach((k) => k.classList.toggle('is-shown', k.dataset.area === sl.dataset.area));
        max = Math.max(max, grid.offsetHeight);
      });
      grid.style.minHeight = `${max}px`;
    };
    const showSkills = (area) => {
      if (!grid) return;
      let k = 0;
      skills.forEach((el) => {
        const on = el.dataset.area === area;
        el.classList.remove('is-shown');
        if (on) el.style.setProperty('--n', k++);
      });
      void grid.offsetWidth; // riavvia l'animazione d'ingresso
      skills.forEach((el) => el.classList.toggle('is-shown', el.dataset.area === area));
    };

    const render = () => {
      slides.forEach((sl, i) => {
        const o = offsetOf(i);
        const far = Math.abs(o) > 1;
        // una card che fa il "giro" dall'altro lato si sposta senza attraversare lo schermo
        if (Math.abs(o - prevOffsets[i]) > 1) {
          sl.classList.add('no-anim');
          sl.style.setProperty('--o', o > 0 ? o + 1 : o - 1);
          void sl.offsetWidth;
          sl.classList.remove('no-anim');
        }
        sl.style.setProperty('--o', o);
        sl.classList.toggle('is-center', o === 0);
        sl.classList.toggle('is-far', far);
        sl.setAttribute('aria-hidden', String(o !== 0));
        prevOffsets[i] = o;
      });
      dots.forEach((d, i) => d.classList.toggle('is-active', i === active));
      showSkills(slides[active].dataset.area);
    };

    let timer = null;
    let paused = false;
    let visible = false;
    const schedule = () => {
      clearTimeout(timer);
      // riavvia il riempimento del pallino
      const d = dots[active];
      d.classList.remove('is-active'); void d.offsetWidth; d.classList.add('is-active');
      if (reduceMotion || paused || !visible || document.hidden) return;
      timer = setTimeout(() => goTo(active + 1), INTERVAL);
    };
    const goTo = (i) => {
      active = ((i % n) + n) % n;
      render();
      schedule();
    };
    const setPaused = (v) => {
      paused = v;
      carousel.classList.toggle('is-paused', v);
      if (v) clearTimeout(timer); else schedule();
    };

    if (reduceMotion) carousel.classList.add('no-autoplay');
    $('.carousel__btn--prev', carousel).addEventListener('click', () => goTo(active - 1));
    $('.carousel__btn--next', carousel).addEventListener('click', () => goTo(active + 1));
    slides.forEach((sl, i) => sl.addEventListener('click', () => { if (i !== active) goTo(i); }));
    stage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); }
    });

    // swipe su touch
    let startX = null;
    stage.addEventListener('pointerdown', (e) => { startX = e.clientX; });
    stage.addEventListener('pointerup', (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 40) goTo(active + (dx < 0 ? 1 : -1));
    });

    carousel.addEventListener('mouseenter', () => setPaused(true));
    carousel.addEventListener('mouseleave', () => setPaused(false));
    carousel.addEventListener('focusin', () => setPaused(true));
    carousel.addEventListener('focusout', (e) => { if (!carousel.contains(e.relatedTarget)) setPaused(false); });
    document.addEventListener('visibilitychange', schedule);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }, { threshold: 0.3 })
      .observe(carousel);

    let resizeT;
    window.addEventListener('resize', () => {
      clearTimeout(resizeT);
      resizeT = setTimeout(() => { fitGridHeight(); showSkills(slides[active].dataset.area); }, 150);
    }, { passive: true });

    fitGridHeight();
    render();
  }

  /* ---------- Scorrimento morbido con inerzia (solo mouse/trackpad) ---------- */
  // La rotella non salta: la pagina "scivola" verso la destinazione e rallenta.
  // Su touch resta lo scroll nativo; con "riduci movimento" è disattivato.
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let smoothTo = null; // usato anche dai link interni
  if (finePointer && !reduceMotion) {
    const root = document.documentElement;
    root.classList.add('has-smooth');
    const EASE = 0.095;
    let current = window.scrollY;
    let target = current;
    let running = false;
    let lastSet = current;
    const maxScroll = () => root.scrollHeight - window.innerHeight;
    const clampY = (y) => Math.max(0, Math.min(maxScroll(), y));

    let lastT = 0;
    const loop = (now) => {
      // inerzia uguale a 60, 120 o 144 Hz: il passo dipende dal tempo trascorso
      const dt = lastT ? Math.min(64, now - lastT) : 16.7;
      lastT = now;
      current += (target - current) * (1 - Math.pow(1 - EASE, dt / 16.7));
      if (Math.abs(target - current) < 0.4) current = target;
      lastSet = current;
      window.scrollTo(0, current);
      if (current !== target) requestAnimationFrame(loop);
      else { running = false; lastT = 0; }
    };
    smoothTo = (y) => {
      if (!running) current = window.scrollY;
      target = clampY(y);
      if (!running) { running = true; requestAnimationFrame(loop); }
    };

    // un elemento interno che può ancora scorrere in quella direzione si tiene la rotella
    const canScrollInside = (el, dy) => {
      for (; el && el !== document.body; el = el.parentElement) {
        const st = getComputedStyle(el).overflowY;
        if ((st === 'auto' || st === 'scroll') && el.scrollHeight > el.clientHeight) {
          if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
        }
      }
      return false;
    };

    window.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (document.body.classList.contains('menu-open')) return;
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 40;
      else if (e.deltaMode === 2) dy *= window.innerHeight;
      if (e.target instanceof Element && canScrollInside(e.target, dy)) return;
      e.preventDefault();
      smoothTo((running ? target : window.scrollY) + dy);
    }, { passive: false });

    // tastiera: stessi passi del browser, ma con l'inerzia
    window.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target instanceof Element ? e.target : document.body;
      if (t.closest('input, textarea, select, [contenteditable], .carousel__stage')) return;
      const page = window.innerHeight * 0.85;
      const base = running ? target : window.scrollY;
      const map = {
        ArrowDown: 110, ArrowUp: -110, PageDown: page, PageUp: -page,
        ' ': e.shiftKey ? -page : page, Home: -Infinity, End: Infinity,
      };
      if (!(e.key in map)) return;
      if (e.key === ' ' && t.closest('button, a')) return;
      e.preventDefault();
      const d = map[e.key];
      smoothTo(d === Infinity ? maxScroll() : d === -Infinity ? 0 : base + d);
    });

    // barra di scorrimento trascinata o salti esterni: si riallinea senza combattere
    window.addEventListener('scroll', () => {
      if (Math.abs(window.scrollY - lastSet) > 3) {
        current = target = window.scrollY;
        lastSet = current;
      }
    }, { passive: true });
  }

  // link interni (#about, #contact…) con lo stesso scorrimento
  if (smoothTo) {
    $$('a[href^="#"]').forEach((a) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      a.addEventListener('click', (e) => {
        const el = document.querySelector(id);
        if (!el) return;
        e.preventDefault();
        const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        smoothTo(el.getBoundingClientRect().top + window.scrollY - offset);
        history.replaceState(null, '', id);
      });
    });
  }

  /* ---------- Effetti legati allo scroll (hero + titoli) ---------- */
  // Ogni frame calcolo quanto è avanzato ciascun elemento e lo passo al CSS
  // come variabile da 0 a 1: scendendo l'animazione avanza, risalendo si riavvolge.
  if (!reduceMotion) {
    const hero = $('.hero');
    const scrubs = $$('[data-scrub]').map((el) => {
      const line = document.createElement('span');
      line.className = 'scrub-line';
      while (el.firstChild) line.appendChild(el.firstChild);
      const mask = document.createElement('span');
      mask.className = 'scrub-mask';
      mask.appendChild(line);
      el.appendChild(mask);
      return el;
    });
    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    let queued = false;
    const update = () => {
      queued = false;
      const vh = window.innerHeight;
      if (hero) hero.style.setProperty('--hp', clamp01(window.scrollY / (hero.offsetHeight * 0.85)).toFixed(3));
      scrubs.forEach((el) => {
        const top = el.getBoundingClientRect().top;
        // parte quando il titolo entra dal basso, è completo a circa 2/3 dello schermo
        const p = ease(clamp01((vh * 0.98 - top) / (vh * 0.32)));
        el.style.setProperty('--p', p.toFixed(3));
      });
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue, { passive: true });
    update();
  }

  /* ---------- Prestazioni: pausa delle animazioni fuori schermo ---------- */
  const offscreenObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('is-offscreen', !e.isIntersecting));
  }, { rootMargin: '100px 0px' });
  $$('main > section').forEach((sec) => offscreenObs.observe(sec));

  /* ---------- Copia email + notifica ---------- */
  const toast = $('.toast');
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
  };
  $('.email__copy')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    try {
      await navigator.clipboard.writeText(btn.dataset.email);
      btn.textContent = 'Copied!';
      showToast('Email address copied to clipboard');
    } catch {
      showToast('Copy failed: please select the address manually');
    }
    setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
  });
})();
