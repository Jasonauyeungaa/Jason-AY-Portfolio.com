// Jason Portfolio — scroll-triggered animation engine.
// Rules: nothing moves on its own; everything is driven by scroll or hover.
(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) return;

  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  // --- Metric count-up: numbers rise from 0 when they scroll into view ---
  const initCountUp = () => {
    const targets = Array.from(document.querySelectorAll('.metric-number'));
    if (!targets.length || !('IntersectionObserver' in window)) return;

    const animate = (el) => {
      const finalText = el.textContent.trim();
      const value = Number(finalText);
      if (!Number.isFinite(value) || value <= 0) return;

      const duration = 900;
      let start = null;
      el.dataset.glassAnimating = '';
      const tick = (now) => {
        if (start === null) start = now;
        const progress = Math.min((now - start) / duration, 1);
        el.textContent = String(Math.round(easeOut(progress) * value));
        if (progress < 1) {
          window.requestAnimationFrame(tick);
        } else {
          el.textContent = finalText;
          delete el.dataset.glassAnimating;
        }
      };
      el.textContent = '0';
      window.requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animate(entry.target);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.6 });

    targets.forEach((el) => observer.observe(el));
  };

  // --- Timeline line draw: the spine fills in as the user scrolls past ---
  const initTimelineDraw = () => {
    const timeline = document.querySelector('.timeline');
    if (!timeline) return;

    timeline.classList.add('has-spine');

    let frame = null;
    const update = () => {
      frame = null;
      const rect = timeline.getBoundingClientRect();
      const viewH = window.innerHeight;
      // Progress: 0 when the timeline top enters the lower viewport,
      // 1 when its bottom passes the upper third.
      const total = rect.height + viewH * 0.5;
      const passed = viewH * 0.82 - rect.top;
      const progress = Math.max(0, Math.min(1, passed / total));
      timeline.style.setProperty('--timeline-progress', progress.toFixed(4));
    };

    const requestUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    update();
  };

  const init = () => {
    initCountUp();
    initTimelineDraw();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
