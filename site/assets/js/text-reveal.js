// Text reveal engine — Apple-style scroll-triggered typography.
// Three modes:
//   words: section titles rise word-by-word (char-by-char for CJK) once when scrolled into view.
//   scrub: key paragraphs "light up" progressively as the user scrolls (data-reveal="scrub").
//   arrival: a case study's introductory line appears once on an unanchored visit.
// Motion is disabled under prefers-reduced-motion.
// Re-splits automatically on `site:languagechange` so the 4-language switch keeps working.
(() => {
  const reduceMotion = window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;
  const arrivalOnly = document.currentScript?.hasAttribute('data-arrival-only');

  const CJK = /[⺀-鿿豈-﫿぀-ヿ]/;
  const wordTargets = () => Array.from(document.querySelectorAll('.section-title'));
  const scrubTargets = () => Array.from(document.querySelectorAll('[data-reveal="scrub"]'));

  const managed = new Set();
  let observer = null;
  let scrubEls = [];
  let scrollBound = false;
  let ticking = false;

  const tokenize = (text) => {
    if (CJK.test(text)) {
      // CJK has no word spaces — reveal character by character (keep latin runs together)
      return text.match(/[⺀-鿿豈-﫿぀-ヿ]|[^⺀-鿿豈-﫿぀-ヿ\s]+|\s+/g) || [];
    }
    return text.match(/\S+|\s+/g) || [];
  };

  const split = (el) => {
    // Already split and spans intact — nothing to do
    if (el.dataset.trSplit && el.querySelector('.tr-w')) return true;
    // Spans from a previous pass but flag cleared (resetAndInit) — unwrap back to plain text
    if (el.querySelector('.tr-w')) el.textContent = el.textContent;
    // Only pure-text elements are safe to split (translations may inject markup elsewhere)
    if (el.children.length > 0) return false;
    const text = el.textContent;
    if (!text || !text.trim()) return false;

    const fragment = document.createDocumentFragment();
    let index = 0;
    tokenize(text).forEach((token) => {
      if (/^\s+$/.test(token)) {
        fragment.appendChild(document.createTextNode(token));
        return;
      }
      const span = document.createElement('span');
      span.className = 'tr-w';
      span.style.setProperty('--tr-d', `${Math.min(index * 55, 660)}ms`);
      span.textContent = token;
      fragment.appendChild(span);
      index += 1;
    });
    el.textContent = '';
    el.appendChild(fragment);
    el.dataset.trSplit = '1';
    return true;
  };

  const initArrival = () => {
    const line = document.querySelector('main [data-reveal="arrival"]');
    const navigation = performance.getEntriesByType('navigation')[0];
    if (!line || location.hash || (navigation && navigation.type !== 'navigate')) return;
    const key = `portfolio-case-seen:${document.body.dataset.page}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch (_) { /* The entrance can still run without session storage. */ }
    if (split(line)) line.closest('.case-heading')?.classList.add('is-arriving');
  };

  // ---- words mode ----
  const initWords = () => {
    const targets = wordTargets().filter((el) => split(el) || el.dataset.trSplit);
    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('tr-in'));
      return;
    }
    if (observer) observer.disconnect();
    observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('tr-in');
        entry.target.dataset.trRevealed = '1';
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.35, rootMargin: '0px 0px -8% 0px' });

    targets.forEach((el) => {
      el.classList.add('tr-words');
      managed.add(el);
      if (el.dataset.trRevealed) {
        // Already shown once (e.g. re-split after language switch) — no re-animation
        el.classList.add('tr-in', 'tr-instant');
        return;
      }
      observer.observe(el);
    });
  };

  // ---- scrub mode ----
  const getScrollTop = () => Math.max(
    window.pageYOffset || 0,
    document.scrollingElement ? document.scrollingElement.scrollTop : 0,
    document.body ? document.body.scrollTop : 0
  );

  // Record each scrub element's natural document position so lighting starts from wherever
  // the element sits at scroll=0 — at the top of the page EVERYTHING must be grey.
  const measureScrub = () => {
    const st = getScrollTop();
    scrubEls.forEach((el) => { el.trDocTop = el.getBoundingClientRect().top + st; });
  };

  const updateScrub = () => {
    ticking = false;
    const vh = window.innerHeight || 800;
    const st = getScrollTop();
    scrubEls.forEach((el) => {
      const spans = el.trSpans;
      if (!spans || !spans.length) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -40 || rect.top > vh + 40) return;
      const docTop = el.trDocTop == null ? rect.top + st : el.trDocTop;
      // 0% exactly where the element sits at scroll=0 (all grey at page top), 100% after it
      // travels up to 30% viewport height — with a 160px minimum travel so tall viewports
      // (where the element already sits high) still need real scrolling to light up.
      const startTop = Math.min(docTop, vh * 0.82);
      const travel = Math.max(startTop - vh * 0.3, 160);
      const progress = Math.min(1, Math.max(0, (startTop - rect.top) / travel));
      const lit = Math.round(progress * spans.length);
      if (el.trLit === lit) return;
      el.trLit = lit;
      spans.forEach((span, i) => span.classList.toggle('tr-lit', i < lit));
    });
  };

  const requestScrub = () => {
    if (ticking) return;
    ticking = true;
    // ~1 frame; setTimeout instead of rAF so throttled tabs still update
    setTimeout(updateScrub, 16);
  };

  const initScrub = () => {
    scrubEls = scrubTargets().filter((el) => split(el) || el.dataset.trSplit);
    scrubEls.forEach((el) => {
      el.classList.add('tr-scrub');
      el.trSpans = Array.from(el.querySelectorAll('.tr-w'));
      el.trLit = -1;
      managed.add(el);
    });
    if (!scrubEls.length) return;
    if (!scrollBound) {
      // Capture-phase document listener catches scrolls of ANY container (body is the
      // scroll container on this site in some engines, and scroll events don't bubble)
      window.addEventListener('scroll', requestScrub, { passive: true });
      document.addEventListener('scroll', requestScrub, { passive: true, capture: true });
      window.addEventListener('resize', () => { measureScrub(); requestScrub(); }, { passive: true });
      scrollBound = true;
    }
    measureScrub();
    updateScrub();
  };

  // Insurance: if IntersectionObserver callbacks are delayed/throttled, never leave
  // in-viewport titles invisible — reveal anything already on screen.
  const scheduleInsurance = () => {
    setTimeout(() => {
      const vh = window.innerHeight || 800;
      managed.forEach((el) => {
        if (!el.classList.contains('tr-words') || el.classList.contains('tr-in')) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < vh && rect.bottom > 0) {
          el.classList.add('tr-in');
          el.dataset.trRevealed = '1';
        }
      });
    }, 2500);
  };

  const resetAndInit = () => {
    managed.forEach((el) => { delete el.dataset.trSplit; });
    initWords();
    initScrub();
    scheduleInsurance();
  };

  const init = () => {
    initArrival();
    if (arrivalOnly) return;
    initWords();
    initScrub();
    scheduleInsurance();
  };

  // setTimeout, not rAF: rAF can be throttled to a standstill in background/low-power tabs
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0));
  } else {
    setTimeout(init, 0);
  }
  if (arrivalOnly) return;

  // Language switch rewrites the text — re-split with the new language's tokens
  window.addEventListener('site:languagechange', () => {
    setTimeout(resetAndInit, 0);
  });

  // Late-apply guard: if translations rewrote a target AFTER our init (initial non-EN load
  // race), its spans are gone and scrub/reveal would silently die — re-split once at load.
  window.addEventListener('load', () => {
    setTimeout(() => {
      const stale = wordTargets().concat(scrubTargets())
        .some((el) => el.dataset.trSplit && !el.querySelector('.tr-w'));
      if (stale) resetAndInit();
      // Images/fonts may have shifted layout — re-anchor scrub start positions
      measureScrub();
      updateScrub();
    }, 350);
  });
})();
