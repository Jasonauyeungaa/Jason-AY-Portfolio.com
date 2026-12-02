(() => {
  'use strict';

  const init = () => {
    if (document.body?.dataset.page !== 'sf') return;

    const stage = document.querySelector('.sf-browser-stage');
    const image = stage?.querySelector('.browser-stage-image');
    if (!stage || !image || stage.dataset.sfMotionReady === 'true') return;
    stage.dataset.sfMotionReady = 'true';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frameId = 0;
    let fallbackId = 0;

    const update = () => {
      frameId = 0;
      window.clearTimeout(fallbackId);
      fallbackId = 0;

      if (reducedMotion.matches) {
        stage.style.setProperty('--sf-image-shift-y', '0px');
        stage.style.setProperty('--sf-image-scale', '1.02');
        return;
      }

      const rect = stage.getBoundingClientRect();
      const travel = Math.max(rect.height * 0.72, 1);
      const progress = Math.min(Math.max(-rect.top / travel, 0), 1);
      const shift = progress * -52;
      const scale = 1.055 + (progress * 0.035);

      stage.style.setProperty('--sf-image-shift-y', `${shift.toFixed(1)}px`);
      stage.style.setProperty('--sf-image-scale', scale.toFixed(3));
    };

    const requestUpdate = () => {
      if (frameId || fallbackId) return;

      fallbackId = window.setTimeout(update, 90);
      frameId = window.requestAnimationFrame(update);
    };

    document.addEventListener('scroll', requestUpdate, { passive: true, capture: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    reducedMotion.addEventListener?.('change', requestUpdate);
    image.addEventListener('load', requestUpdate, { once: true });
    update();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.setTimeout(init, 0), { once: true });
  } else {
    window.setTimeout(init, 0);
  }
})();
