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

  /* ---------- Carosello delle competenze ---------- */
  // Ogni riga viene duplicata per uno scorrimento continuo senza "salti".
  // Con "riduci movimento" attivo le righe restano ferme e scorrevoli a mano.
  if (reduceMotion) {
    root.classList.add('no-marquee');
  } else {
    const SPEED = 42; // pixel al secondo
    $$('.marquee__track').forEach((track) => {
      const originals = [...track.children];
      const cloneSet = () => originals.forEach((el) => {
        const copy = el.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
        track.appendChild(copy);
      });
      // metà traccia deve coprire almeno la larghezza dello schermo
      let guard = 0;
      while (track.scrollWidth < window.innerWidth * 1.1 && guard++ < 6) cloneSet();
      [...track.children].forEach((el) => {
        const copy = el.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
        track.appendChild(copy);
      });
      track.style.setProperty('--dur', `${Math.round(track.scrollWidth / 2 / SPEED)}s`);
    });
  }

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
