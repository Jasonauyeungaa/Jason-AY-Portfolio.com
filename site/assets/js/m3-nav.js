// Mobile dock with direct drag and keyboard navigation.
(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const currentPage = document.body?.dataset?.page || 'home';
  const onHome = ['home', 'index'].includes(currentPage);

  const NAV_ITEMS = [
    { id: 'home', href: 'index.html', localHref: '#home', icon: 'home', labelKey: 'm3.home', labelFallback: 'Home', pages: ['home', 'index'] },
    { id: 'work', href: 'index.html#experience', localHref: '#experience', icon: 'briefcase', labelKey: 'm3.work', labelFallback: 'Work', pages: ['coop', 'hackathon', 'sf', 'sf-supply-chain'] },
    { id: 'jase', href: 'jase.html', localHref: null, icon: 'star', labelKey: 'm3.jase', labelFallback: 'JASE', pages: ['jarvis-lab'] },
    { id: 'jasonbot', href: 'jason-dot.html', localHref: null, icon: currentPage === 'jasonbot' ? 'chat' : 'dot', labelKey: 'm3.dot', labelFallback: 'Dot', pages: ['jasonbot'] },
    { id: 'contact', href: 'index.html#contact', localHref: '#contact', icon: 'phone', labelKey: 'm3.contact', labelFallback: 'Contact', pages: [] }
  ];

  const getLabel = (item) => {
    try { return window.JasonI18n?.translate?.(item.labelKey) || item.labelFallback; }
    catch (_) { return item.labelFallback; }
  };

  const getIconSVG = (iconName) => {
    try { return window.JasonIcons?.get?.(iconName) || ''; }
    catch (_) { return ''; }
  };

  const pageIndex = NAV_ITEMS.findIndex((item) => item.pages.includes(currentPage));
  const hashIndex = onHome && window.location.hash === '#experience'
    ? 1
    : onHome && window.location.hash === '#contact'
      ? 4
      : -1;
  // Utility pages such as Policy do not impersonate Home. They intentionally
  // render with no selected destination until the visitor chooses one.
  let activeIndex = hashIndex >= 0 ? hashIndex : pageIndex;

  const nav = document.createElement('nav');
  nav.className = 'm3-bottom-nav';
  nav.setAttribute('aria-label', 'Main navigation');
  nav.id = 'm3BottomNav';

  const lens = document.createElement('div');
  lens.className = 'm3-active-lens';
  lens.setAttribute('aria-hidden', 'true');
  nav.appendChild(lens);

  NAV_ITEMS.forEach((item, index) => {
    const href = onHome && item.localHref ? item.localHref : item.href;
    const link = document.createElement('a');
    link.className = `m3-nav-item${index === activeIndex ? ' is-active' : ''}`;
    link.href = href;
    link.draggable = false;
    link.dataset.m3Index = String(index);
    if (item.id === 'jasonbot') link.setAttribute('aria-label', 'Jason Dot');
    if (index === activeIndex) link.setAttribute('aria-current', 'page');

    const icon = document.createElement('span');
    icon.className = 'm3-nav-icon';
    icon.innerHTML = getIconSVG(item.icon);

    const label = document.createElement('span');
    label.className = 'm3-nav-label';
    label.textContent = getLabel(item);

    link.append(icon, label);
    nav.appendChild(link);
  });

  document.body.appendChild(nav);
  if (window.JasonOpticalGlass) {
    nav.dataset.glass = 'optical';
    window.JasonOpticalGlass.attach(nav, { kind: 'dock-bar' });
    window.JasonOpticalGlass.attach(lens, { track: nav, kind: 'dock' });
  }

  document.body.classList.add('has-m3-nav');

  const links = Array.from(nav.querySelectorAll('.m3-nav-item'));
  let keyboardIndex = null;
  const clampIndex = index => Math.max(0, Math.min(links.length - 1, index));
  const centerOf = link => link.offsetLeft + link.offsetWidth / 2;

  const positionLens = (index = keyboardIndex ?? activeIndex, center) => {
    const link = links[index];
    const width = link?.offsetWidth ?? 0;
    const left = center === undefined ? link?.offsetLeft ?? 0 : center - width / 2;
    nav.style.setProperty('--m3-lens-x', `${left}px`);
    nav.style.setProperty('--m3-lens-width', `${width}px`);
    links.forEach((item, itemIndex) => item.classList.toggle('is-lens-target', itemIndex === index));
    lens.dispatchEvent(new Event('m3:lensmove'));
  };

  const setActive = (index) => {
    activeIndex = index < 0 ? -1 : clampIndex(index);
    keyboardIndex = null;
    links.forEach((link, itemIndex) => {
      const selected = itemIndex === activeIndex;
      link.classList.toggle('is-active', selected);
      if (selected) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    positionLens();
    if (activeIndex < 0) delete nav.dataset.activeTab;
    else nav.dataset.activeTab = NAV_ITEMS[activeIndex].id;
  };

  const refreshIcons = () => {
    nav.querySelectorAll('.m3-nav-icon').forEach((element, index) => {
      element.innerHTML = getIconSVG(NAV_ITEMS[index]?.icon);
    });
  };

  refreshIcons();
  window.addEventListener('load', () => {
    refreshIcons();
    positionLens();
  }, { once: true });
  window.addEventListener('resize', () => positionLens(), { passive: true });
  window.addEventListener('hashchange', () => {
    if (!onHome) return;
    if (window.location.hash === '#experience') setActive(1);
    else if (window.location.hash === '#contact') setActive(4);
    else if (!window.location.hash || window.location.hash === '#home') setActive(0);
  });
  window.addEventListener('site:languagechange', () => {
    nav.querySelectorAll('.m3-nav-label').forEach((element, index) => {
      element.textContent = getLabel(NAV_ITEMS[index]);
    });
    refreshIcons();
    positionLens();
  });

  let suppressPointerClickUntil = 0;
  nav.addEventListener('click', event => {
    if (!event.detail || performance.now() >= suppressPointerClickUntil) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  links.forEach((link, index) => {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      setActive(index);
    });
  });

  nav.addEventListener('keydown', event => {
    const index = links.indexOf(event.target);
    if (index === -1 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === ' ') {
      event.preventDefault();
      links[index].click();
      return;
    }
    let next;
    switch (event.key) {
      case 'ArrowLeft': next = index - 1; break;
      case 'ArrowRight': next = index + 1; break;
      case 'Home': next = 0; break;
      case 'End': next = links.length - 1; break;
      default: return;
    }
    event.preventDefault();
    keyboardIndex = clampIndex(next);
    links[keyboardIndex].focus({ preventScroll: true });
    positionLens();
  });

  nav.addEventListener('focusin', event => {
    const index = links.indexOf(event.target);
    if (index < 0 || index === keyboardIndex || !event.target.matches(':focus-visible')) return;
    keyboardIndex = index;
    positionLens();
  });

  nav.addEventListener('focusout', event => {
    if (nav.contains(event.relatedTarget) || keyboardIndex === null) return;
    keyboardIndex = null;
    positionLens();
  });

  let drag = null;

  nav.addEventListener('pointerdown', (event) => {
    if (drag || event.button !== 0 || !event.isPrimary) return;
    suppressPointerClickUntil = 0;
    keyboardIndex = null;
    positionLens();
    const index = links.indexOf(event.target.closest('.m3-nav-item'));
    const startIndex = index >= 0 ? index : clampIndex(activeIndex);
    drag = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      center: centerOf(links[startIndex]),
      index: startIndex,
      dragging: false
    };
    nav.classList.add('is-pressed');
  });

  window.addEventListener('pointermove', (event) => {
    if (drag?.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - drag.x;
    const deltaY = event.clientY - drag.y;
    if (!drag.dragging) {
      if (Math.abs(deltaX) < 8 || Math.abs(deltaX) < Math.abs(deltaY) * 1.15) return;
      drag.dragging = true;
      nav.classList.add('is-dragging');
      try { nav.setPointerCapture(event.pointerId); } catch (_) { /* window listeners still finish the drag */ }
    }
    event.preventDefault();
    const center = Math.min(centerOf(links.at(-1)), Math.max(centerOf(links[0]), drag.center + deltaX));
    drag.index = links.reduce((nearest, link, index) =>
      Math.abs(centerOf(link) - center) < Math.abs(centerOf(links[nearest]) - center) ? index : nearest, 0);
    positionLens(drag.index, center);
  }, { passive: false });

  const finishDrag = (event, cancelled = false) => {
    if (drag?.pointerId !== event.pointerId) return;
    const gesture = drag;
    drag = null;
    nav.classList.remove('is-pressed', 'is-dragging');
    if (gesture.dragging) suppressPointerClickUntil = performance.now() + 350;
    if (gesture.dragging && !cancelled) links[gesture.index].click();
    else positionLens();
  };

  window.addEventListener('pointerup', (event) => finishDrag(event));
  window.addEventListener('pointercancel', (event) => finishDrag(event, true));
  nav.addEventListener('lostpointercapture', (event) => {
    // On touch, capture first transfers from the touched child to the dock.
    if (event.target === nav) finishDrag(event, true);
  });

  window.requestAnimationFrame(() => setActive(activeIndex));

  if (!prefersReducedMotion) {
    let lastScrollY = window.scrollY;
    let direction = 'up';
    let travel = 0;
    let hidden = false;
    let ticking = false;

    const applyHidden = (shouldHide) => {
      if (hidden === shouldHide) return;
      hidden = shouldHide;
      nav.classList.toggle('is-hidden', shouldHide);
    };

    const update = () => {
      ticking = false;
      const currentScrollY = window.scrollY;
      const delta = currentScrollY - lastScrollY;
      nav.style.setProperty('--m3-reflect-x', `${24 + (Math.abs(currentScrollY) * 0.045) % 52}%`);
      if (Math.abs(delta) < 1) return;
      const nextDirection = delta > 0 ? 'down' : 'up';
      if (nextDirection !== direction) { direction = nextDirection; travel = delta; }
      else travel += delta;
      lastScrollY = currentScrollY;
      if (currentScrollY <= 100) { travel = 0; applyHidden(false); return; }
      if (direction === 'down' && travel >= 60) applyHidden(true);
      else if (direction === 'up' && travel <= -24) applyHidden(false);
    };

    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }, { passive: true });
  }
})();
