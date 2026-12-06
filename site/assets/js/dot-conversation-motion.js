(() => {
  const preference = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');

  function attach({ root, actor, input, log }) {
    const orb = actor.querySelector('.dot-mark');
    let frame = 0;
    let followPoint;
    let touchId;
    let touchTimer;
    let winkTimer;
    let expressionTimer;
    let flight;

    function aim() {
      frame = 0;
      if (!preference.matches || root.inert) {
        orb.style.removeProperty('--dot-look-x');
        orb.style.removeProperty('--dot-look-y');
        return;
      }
      const source = orb.getBoundingClientRect();
      const phase = root.dataset.dotPhase;
      let point = followPoint;
      if (!point && (phase === 'listening' || phase === 'draft')) {
        const field = input.getBoundingClientRect();
        point = { x: field.left + Math.min(field.width * 0.4, 80), y: field.top + field.height / 2 };
      }
      if (!point && ['sent', 'thinking', 'writing', 'answered'].includes(phase)) {
        const chat = log.getBoundingClientRect();
        point = { x: chat.left + chat.width * 0.55, y: chat.top + chat.height * 0.68 };
      }
      const x = point ? point.x - source.left - source.width / 2 : 0;
      const y = point ? point.y - source.top - source.height / 2 : 0;
      const distance = Math.max(1, source.width * 0.9, Math.hypot(x, y));
      const travel = source.width * 0.115;
      orb.style.setProperty('--dot-look-x', (x / distance * travel).toFixed(2) + 'px');
      orb.style.setProperty('--dot-look-y', (y / distance * travel).toFixed(2) + 'px');
    }

    function scheduleAim() {
      if (!frame) frame = requestAnimationFrame(aim);
    }

    function resetAim() {
      followPoint = null;
      scheduleAim();
    }

    function pointAt(event) {
      followPoint = { x: event.clientX, y: event.clientY };
      scheduleAim();
    }

    document.addEventListener('pointermove', event => {
      if (!preference.matches || root.inert) return;
      if (event.pointerType !== 'touch' || touchId === event.pointerId) pointAt(event);
    }, { passive: true });

    document.addEventListener('pointerdown', event => {
      if (!preference.matches || root.inert) return;
      if (event.pointerType === 'touch') {
        window.clearTimeout(touchTimer);
        touchId = event.pointerId;
      }
      pointAt(event);
      if (actor.contains(event.target)) {
        actor.dataset.touched = '';
        window.clearTimeout(winkTimer);
        winkTimer = window.setTimeout(() => { delete actor.dataset.touched; }, 310);
      }
    }, { passive: true });

    document.addEventListener('pointerup', event => {
      if (event.pointerId !== touchId) return;
      touchId = undefined;
      touchTimer = window.setTimeout(resetAim, 820);
    }, { passive: true });
    document.addEventListener('pointercancel', event => {
      if (event.pointerId !== touchId) return;
      touchId = undefined;
      resetAim();
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'touch') resetAim();
    });
    window.addEventListener('blur', resetAim);
    preference.addEventListener('change', () => {
      if (!preference.matches) flight?.cancel();
      resetAim();
    });

    function change(phase, reaction = 'ready') {
      window.clearTimeout(expressionTimer);
      root.dataset.dotPhase = phase;
      actor.dataset.reaction = reaction;
      resetAim();
    }

    function fieldChanged({ typing = false } = {}) {
      if (['sent', 'thinking', 'writing'].includes(root.dataset.dotPhase)) return;
      const editing = document.activeElement === input;
      if (editing && input.value.trim()) change('draft');
      else if (editing) change('listening');
      else if (typing || root.dataset.dotPhase !== 'answered') change('idle');
    }

    function reply(reaction) {
      const finish = () => {
        if (document.activeElement === input && input.value.trim()) change('draft');
        else change('answered', reaction);
      };
      if (!preference.matches) {
        finish();
        return;
      }
      change('writing', reaction);
      expressionTimer = window.setTimeout(finish, 240);
    }

    function moveTo(slot, updateLayout, animate = false) {
      const changing = actor.parentNode !== slot;
      const start = changing && animate && preference.matches ? actor.getBoundingClientRect() : null;
      if (changing) flight?.cancel();
      updateLayout();
      if (!changing) return;
      slot.appendChild(actor);
      scheduleAim();
      if (!start?.width || !actor.animate) return;
      const end = actor.getBoundingClientRect();
      if (!end.width) return;
      const x = start.left + start.width / 2 - end.left - end.width / 2;
      const y = start.top + start.height / 2 - end.top - end.height / 2;
      const size = start.width / end.width;
      flight = actor.animate([
        { transform: 'translate(' + x + 'px, ' + y + 'px) scale(' + size + ')' },
        { transform: 'translate(0, 0) scale(1)' }
      ], { duration: 320, easing: 'cubic-bezier(.2,.72,.25,1)' });
      flight.addEventListener('finish', scheduleAim, { once: true });
    }

    return { change, fieldChanged, reply, moveTo };
  }

  window.JasonDotMotion = { attach };
})();
