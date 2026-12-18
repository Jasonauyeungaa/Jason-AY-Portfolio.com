(() => {
  const hoverMotion = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');

  function mount(mark) {
    if (!mark || mark.querySelector('.dot-face')) return;
    const face = document.createElement('span');
    face.className = 'dot-face';
    for (let index = 0; index < 2; index++) {
      const eye = document.createElement('span');
      eye.className = 'dot-eye';
      face.appendChild(eye);
    }
    mark.appendChild(face);
    if (!mark.hasAttribute('data-dot-look')) return;

    let frame = 0;
    let latest;
    mark.addEventListener('pointermove', event => {
      if (!hoverMotion.matches || event.pointerType === 'touch') return;
      latest = event;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const bounds = mark.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        const x = (latest.clientX - bounds.left) / bounds.width - 0.5;
        const y = (latest.clientY - bounds.top) / bounds.height - 0.5;
        mark.style.setProperty('--dot-look-x', `${(x * bounds.width * 0.13).toFixed(2)}px`);
        mark.style.setProperty('--dot-look-y', `${(y * bounds.height * 0.13).toFixed(2)}px`);
      });
    }, { passive: true });
    function resetLook() {
      window.cancelAnimationFrame(frame);
      frame = 0;
      mark.style.removeProperty('--dot-look-x');
      mark.style.removeProperty('--dot-look-y');
    }
    mark.addEventListener('pointerleave', resetLook);
    mark.addEventListener('pointercancel', resetLook);
  }

  document.querySelectorAll('[data-dot-face]').forEach(mount);
  window.JasonDotPresence = { mount };
})();
