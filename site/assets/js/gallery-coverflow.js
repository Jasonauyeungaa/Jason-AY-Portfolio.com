// Jason Portfolio — Apple Cover Flow gallery engine.
// Wraps an existing .media-gallery grid into a horizontal snap-scroll carousel
// with active-card scaling, dot indicators, and auto-advance.
(() => {
  const site = window.JasonSite || {};
  const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const t = (key, fallback) => window.JasonI18n?.translate?.(key) || fallback;

  class CoverFlow {
    constructor(container, options = {}) {
      this.container = container;
      container.__coverflow = this;
      this.gallery = container.querySelector('.media-gallery');
      if (!this.gallery) return;

      this.autoAdvanceMs = options.autoAdvanceMs ?? 7500;
      this.activeScale = options.activeScale ?? 1;
      this.sideScale = options.sideScale ?? 0.82;
      this.sideOpacity = options.sideOpacity ?? 0.45;

      this.items = [];
      this.dots = [];
      this.activeIndex = -1;
      this.observer = null;
      this.autoTimer = null;
      this.touchStartX = 0;
      this.isPaused = false;
      this.resumeTimer = null;
      this.scrollTicking = false;

      this.build();
      this.bindEvents();
      this.scanItems();
    }

    build() {
      // Wrap gallery in a scroll track
      const track = document.createElement('div');
      track.className = 'coverflow-track';
      this.gallery.parentNode.insertBefore(track, this.gallery);
      track.appendChild(this.gallery);
      this.track = track;

      // Dot nav — placed outside the track so dots stay fixed while photos scroll
      const dots = document.createElement('div');
      dots.className = 'coverflow-dots';
      dots.setAttribute('aria-label', t('gallery.navLabel', 'Gallery navigation'));
      this.track.parentNode.insertBefore(dots, this.track.nextSibling);
      this.dotsContainer = dots;

      if (this.container.hasAttribute('data-coverflow-controls')) {
        const controls = document.createElement('div');
        controls.className = 'coverflow-controls';
        const arrow = (direction, glyph) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'coverflow-arrow';
          button.setAttribute('aria-controls', this.gallery.id);
          button.textContent = glyph;
          button.addEventListener('click', () => this[direction]());
          return button;
        };
        this.previousArrow = arrow('prev', '←');
        this.nextArrow = arrow('next', '→');
        dots.before(controls);
        controls.append(this.previousArrow, dots, this.nextArrow);
        this.updateLabels();
      }
    }

    scanItems() {
      this.items = Array.from(this.gallery.querySelectorAll('.media-item'));
      // A refreshed gallery owns a new item set. Reset before selecting item 0;
      // otherwise setActive(0) can return early and leave every new item stale.
      this.activeIndex = -1;
      this.container.classList.remove('coverflow-single', 'coverflow-ready');

      if (this.items.length < 2) {
        // Single item — no coverflow needed, just center it
        this.container.classList.add('coverflow-single');
        this.dotsContainer.innerHTML = '';
        this.stopAutoAdvance();
        return;
      }

      this.container.classList.add('coverflow-ready');
      this.buildDots();
      this.setupObserver();
      this.snapTo(0);
      this.setActive(0);
      window.setTimeout(() => this.updateActiveFromCenter(), 180);
      if (!prefersReducedMotion()) {
        this.startAutoAdvance();
      }
    }

    buildDots() {
      this.dotsContainer.innerHTML = this.items.map((_, i) =>
        `<button type="button" class="coverflow-dot" data-index="${i}" aria-label="${this.getDotLabel(i)}"><span></span></button>`
      ).join('');
      this.dots = Array.from(this.dotsContainer.querySelectorAll('.coverflow-dot'));
    }

    getDotLabel(index) {
      return t('gallery.goToItem', 'Go to gallery item {number}').replace('{number}', String(index + 1));
    }

    updateLabels() {
      this.dotsContainer?.setAttribute('aria-label', t('gallery.navLabel', 'Gallery navigation'));
      this.dots.forEach((dot, i) => dot.setAttribute('aria-label', this.getDotLabel(i)));
      this.previousArrow?.setAttribute('aria-label', t('gallery.previousPhoto', 'Previous photo'));
      this.nextArrow?.setAttribute('aria-label', t('gallery.nextPhoto', 'Next photo'));
    }

    setupObserver() {
      if (this.observer) this.observer.disconnect();

      const options = {
        root: this.track,
        threshold: 0.55
      };

      this.observer = new IntersectionObserver(() => this.updateActiveFromCenter(), options);

      this.items.forEach((item) => this.observer.observe(item));
    }

    setActive(index) {
      if (index === this.activeIndex) return;
      this.activeIndex = index;

      this.items.forEach((item, i) => {
        const diff = i - index;
        item.classList.toggle('is-active', diff === 0);
        item.classList.toggle('is-prev', diff < 0);
        item.classList.toggle('is-next', diff > 0);
        item.classList.toggle('is-near', Math.abs(diff) === 1);
        item.style.setProperty('--coverflow-distance', Math.abs(diff));
      });

      this.dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === index);
        if (i === index) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
    }

    updateActiveFromCenter() {
      if (!this.items.length || !this.track) return;

      const trackRect = this.track.getBoundingClientRect();
      const trackCenter = trackRect.left + (trackRect.width / 2);
      let closestIndex = 0;
      let closestDistance = Infinity;

      this.items.forEach((item, index) => {
        const itemRect = item.getBoundingClientRect();
        const itemCenter = itemRect.left + (itemRect.width / 2);
        const distance = Math.abs(itemCenter - trackCenter);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });

      this.setActive(closestIndex);
    }

    snapTo(index) {
      const item = this.items[Math.max(0, Math.min(index, this.items.length - 1))];
      if (!item) return;

      const trackRect = this.track.getBoundingClientRect();
      const itemRect = item.getBoundingClientRect();
      const offset = itemRect.left - trackRect.left + this.track.scrollLeft - (trackRect.width - itemRect.width) / 2;

      this.track.scrollTo({
        left: offset,
        behavior: site.prefersReducedMotion ? 'auto' : 'smooth'
      });
      this.setActive(Math.max(0, Math.min(index, this.items.length - 1)));
    }

    next() {
      if (this.items.length < 2) return;
      const next = (this.activeIndex + 1) % this.items.length;
      this.snapTo(next);
    }

    prev() {
      if (this.items.length < 2) return;
      const prev = (this.activeIndex - 1 + this.items.length) % this.items.length;
      this.snapTo(prev);
    }

    startAutoAdvance() {
      this.stopAutoAdvance();
      if (this.autoAdvanceMs <= 0 || this.items.length < 2 || prefersReducedMotion()) return;
      this.autoTimer = setInterval(() => {
        if (!this.isPaused && document.visibilityState !== 'hidden') {
          this.next();
        }
      }, this.autoAdvanceMs);
    }

    stopAutoAdvance() {
      if (this.autoTimer) {
        clearInterval(this.autoTimer);
        this.autoTimer = null;
      }
    }

    setPaused(paused) {
      this.isPaused = paused;
      this.container.classList.toggle('is-paused', paused);
      if (paused && this.resumeTimer) {
        clearTimeout(this.resumeTimer);
        this.resumeTimer = null;
      }
    }

    resumeSoon(delay = 1800) {
      if (prefersReducedMotion()) return;
      if (this.resumeTimer) clearTimeout(this.resumeTimer);
      this.resumeTimer = setTimeout(() => {
        this.resumeTimer = null;
        this.setPaused(false);
      }, delay);
    }

    bindEvents() {
      // Dot clicks
      this.dotsContainer.addEventListener('click', (e) => {
        const dot = e.target.closest('.coverflow-dot');
        if (!dot) return;
        const idx = parseInt(dot.dataset.index, 10);
        if (!isNaN(idx)) {
          this.snapTo(idx);
          this.resumeSoon();
        }
      });

      // Pause auto-advance on hover/focus so visitors can inspect a photo.
      this.container.addEventListener('mouseenter', () => this.setPaused(true));
      this.container.addEventListener('mouseleave', () => this.setPaused(false));
      this.container.addEventListener('focusin', () => this.setPaused(true));
      this.container.addEventListener('focusout', () => this.resumeSoon());

      // Touch interaction pauses briefly, then the slow carousel resumes.
      this.track.addEventListener('touchstart', () => this.setPaused(true), { passive: true });

      this.track.addEventListener('touchend', () => this.resumeSoon(2800), { passive: true });

      this.track.addEventListener('scroll', () => {
        if (this.scrollTicking) return;
        this.scrollTicking = true;
        requestAnimationFrame(() => {
          this.scrollTicking = false;
          this.updateActiveFromCenter();
        });
      }, { passive: true });

      // Keyboard nav
      this.container.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); this.prev(); this.resumeSoon(); }
        if (e.key === 'ArrowRight') { e.preventDefault(); this.next(); this.resumeSoon(); }
      });

      window.addEventListener('site:languagechange', () => this.updateLabels());

      // Re-scan if gallery content changes (e.g., category filter)
      const observer = new MutationObserver(() => {
        this.items = [];
        this.observer?.disconnect();
        this.dotsContainer.innerHTML = '';
        // Small delay so DOM settles; setTimeout is more reliable than rAF in throttled previews.
        window.setTimeout(() => this.scanItems(), 0);
      });
      observer.observe(this.gallery, { childList: true, subtree: false });
    }

    refresh() {
      this.items = [];
      this.observer?.disconnect();
      this.dotsContainer.innerHTML = '';
      window.setTimeout(() => this.scanItems(), 0);
      window.setTimeout(() => this.updateActiveFromCenter(), 220);
    }
  }

  // Public API
  window.JasonCoverFlow = {
    init(selector = '[data-coverflow]') {
      const containers = Array.from(document.querySelectorAll(selector));
      return containers.map((el) => new CoverFlow(el, {
        autoAdvanceMs: el.dataset.coverflowAuto ? parseInt(el.dataset.coverflowAuto, 10) : 5000
      }));
    }
  };

  // Auto-init on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.JasonCoverFlow?.init());
  } else {
    window.JasonCoverFlow?.init();
  }
})();
