(() => {
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const solid = window.matchMedia('(prefers-contrast: more), (prefers-reduced-transparency: reduce), (forced-colors: active)');
  const installedFilters = new Set();
  const sceneUpdates = new Set();
  const contactForm = document.querySelector('main #contact form.contact-form-shell');
  const surfaceVisibility = new WeakMap();
  const visibilityObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(entry => surfaceVisibility.get(entry.target)?.(entry.isIntersecting));
  }) : null;
  let sceneFrame = 0;
  const page = document.body.dataset.page;
  const publicSections = {
    home: ['home', 'awards', 'experience', 'projects', 'education', 'skills', 'contact'],
    sf: ['overview', 'workstreams', 'context', 'training', 'agents', 'cohort', 'gallery', 'skills'],
    coop: ['overview', 'highlights', 'coop-results', 'timeline', 'gallery', 'learnings', 'links'],
    hackathon: ['award', 'hackathon-results', 'challenge', 'solution', 'demo', 'gallery', 'features', 'tech', 'development', 'team', 'details', 'media', 'reflection', 'links'],
    policy: ['policy-overview', 'policy-details']
  }[page] || [];
  const pageSources = [...document.querySelectorAll('main > section')].filter(section => publicSections.includes(section.id));
  const chromeBackdrop = document.querySelector('[data-glass-backdrop][data-glass-chrome-backdrop]');
  if (chromeBackdrop) pageSources.push(chromeBackdrop);
  const footer = publicSections.length ? document.querySelector('body > footer.site-footer') : null;
  if (footer) pageSources.push(footer);
  pageSources.forEach(source => source.classList.add('glass-dock-source'));
  const sourceRevisions = new WeakMap();
  const sourceSubscribers = new WeakMap();
  const profiles = {
    dock: { map: 'dock', scale: 0.25 },
    'dock-bar': { map: 'rail', scale: 0.14 },
    header: { map: 'rail', scale: 0.085 },
    menu: { map: 'dock', scale: 0.055 },
    composer: { map: 'rail', scale: 0.18 },
    form: { map: 'dock', scale: 0.055 },
    footer: { map: 'rail', scale: 0.085 },
    card: { map: 'rail', scale: 0.23 },
    control: { map: 'rail', scale: 0.17 },
    rail: { map: 'rail', scale: 0.21 }
  };

  const svg = (name, attributes) => {
    const element = document.createElementNS(svgNamespace, name);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
  };

  function refractionFilter(kind) {
    const id = `glass-refraction-${kind}`;
    if (installedFilters.has(id)) return id;

    const definitions = svg('svg', { width: 0, height: 0, 'aria-hidden': 'true', class: 'glass-filter-definitions' });
    const filter = svg('filter', {
      id, primitiveUnits: 'objectBoundingBox', x: 0, y: 0, width: 1, height: 1,
      'color-interpolation-filters': 'sRGB'
    });
    const profile = profiles[kind];
    const map = svg('feImage', {
      href: `assets/images/interface/${profile.map}-refraction.png`,
      width: 1, height: 1, preserveAspectRatio: 'none', result: 'surfaceNormal'
    });
    const displacement = svg('feDisplacementMap', {
      in: 'SourceGraphic', in2: 'surfaceNormal', scale: profile.scale,
      xChannelSelector: 'R', yChannelSelector: 'G'
    });
    filter.append(map, displacement);
    definitions.append(filter);
    document.body.append(definitions);
    installedFilters.add(id);
    return id;
  }

  const cardSelector = [
    '.glass-card', '.rail-card', '.award-card', '.skill-category', '.contact-card',
    '.deboxed-card', '.sf-workstream-card',
    '.sf-gallery-photo', '.sf-route-step', '.sf-evidence-card', '.sf-training-card',
    '.team-bio', '.team-spotlight-card', '.kpi-item', '.policy-hero-card'
  ].join(', ');
  const observedCards = new WeakSet();
  const mountCard = card => {
    if (getComputedStyle(card).position === 'static') card.classList.add('glass-card-position');
    const edge = document.createElement('span');
    edge.className = 'glass-card-optics';
    edge.setAttribute('aria-hidden', 'true');
    const light = document.createElement('span');
    light.className = 'glass-card-light';
    light.style.filter = `url(#${refractionFilter('card')})`;
    edge.append(light);
    card.append(edge);
  };
  const cardObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      cardObserver.unobserve(target);
      mountCard(target);
    });
  }, { rootMargin: '80px 0px' }) : null;
  const privateSurface = 'form, [contenteditable], [data-glass-exclude], .glass-optical-layer, .glass-card-optics, .glass-dock-copy';
  const registerCard = card => {
    if (observedCards.has(card) || card.matches('.editorial-entry') || card.closest(privateSurface)) return;
    observedCards.add(card);
    if (cardObserver) cardObserver.observe(card);
    else mountCard(card);
  };
  const registerPublicCards = source => source.querySelectorAll(cardSelector).forEach(registerCard);

  // Refresh cached mirrors when public content is hydrated or expanded.
  // Reveal animations and private form updates do not change the source.
  const watchPublicSource = source => {
    registerPublicCards(source);
    const observer = new MutationObserver(records => {
      const changed = records.some(record => {
        if (record.target.closest(privateSurface) || record.target.matches('.glass-dock-refractor, [data-glass-animating]')) return false;
        if (record.type === 'attributes') return true;
        return [...record.addedNodes, ...record.removedNodes].some(node =>
          node.nodeType !== Node.ELEMENT_NODE || !node.matches('.glass-optical-layer, .glass-card-optics'));
      });
      if (!changed) return;
      registerPublicCards(source);
      sourceRevisions.set(source, (sourceRevisions.get(source) || 0) + 1);
      sourceSubscribers.get(source)?.forEach(schedule => schedule());
    });
    observer.observe(source, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'aria-expanded', 'open', 'data-glass-animating'] });
  };

  function formGeometry(clone) {
    const outline = document.createElement('div');
    outline.className = 'contact-form-shell glass-form-geometry';
    clone.replaceWith(outline);
    // Preserve the panel boundary without refracting a second set of controls.
    let height;
    return nextHeight => {
      if (nextHeight === height) return;
      height = nextHeight;
      outline.style.blockSize = `${height}px`;
    };
  }

  function publicSceneCopy(source, kind) {
    const slice = document.createElement(kind === 'control' ? 'span' : 'div');
    slice.className = 'glass-dock-slice';
    const copy = source.cloneNode(true);
    copy.classList.add('glass-dock-copy');
    copy.inert = true;
    if (kind === 'footer') {
      const artwork = '.brand-footer-mark, .brand-footer-route, .sf-footer-logo, .sf-footer-route, .policy-footer-trace';
      [...copy.children].filter(child => !child.matches(artwork)).forEach(child => child.remove());
    }
    const formClone = copy.querySelector('form.contact-form-shell');
    const updateForm = formClone ? formGeometry(formClone) : null;
    copy.querySelectorAll('form, input, textarea, select, iframe, object, embed, script, video, audio, canvas, .glass-optical-layer, .glass-card-optics, [contenteditable], [data-glass-exclude]').forEach(element => element.remove());
    if (source.id === 'demo') {
      const player = copy.querySelector('.video-container[data-demo-poster]');
      if (player) {
        const poster = document.createElement('img');
        poster.className = 'glass-demo-poster';
        poster.src = player.dataset.demoPoster;
        poster.alt = '';
        poster.decoding = 'async';
        poster.width = 768;
        poster.height = 432;
        player.replaceChildren(poster);
      }
    }
    [copy, ...copy.querySelectorAll('*')].forEach(element => {
      if (element.id) {
        element.setAttribute('data-optical-source-id', element.id);
        element.removeAttribute('id');
      }
      element.removeAttribute('autofocus');
      element.removeAttribute('data-glass-surface');
      element.removeAttribute('data-refraction-source');
      element.removeAttribute('data-optical-glass');
      element.removeAttribute('data-glass-source');
      element.classList.remove('has-optical-glass', 'is-glass-pressed');
      element.getAttributeNames().filter(name => name.startsWith('on')).forEach(name => element.removeAttribute(name));
    });
    slice.append(copy);
    return { slice, copy, updateForm, revision: sourceRevisions.get(source) || 0 };
  }

  function scheduleSceneUpdate(measure) {
    sceneUpdates.add(measure);
    if (sceneFrame) return;
    sceneFrame = window.requestAnimationFrame(() => {
      sceneFrame = 0;
      const updates = [...sceneUpdates];
      sceneUpdates.clear();
      const measuredBounds = new Map();
      const boundsOf = element => {
        if (!measuredBounds.has(element)) measuredBounds.set(element, element.getBoundingClientRect());
        return measuredBounds.get(element);
      };
      // Read all shared geometry before a lens can insert a scene or change a style.
      let formHeight;
      const readFormHeight = () => (formHeight ??= contactForm?.offsetHeight || 0);
      const paints = updates.map(update => update(boundsOf, readFormHeight));
      paints.forEach(paint => paint?.());
    });
  }

  // A normal SVG filter can displace a painted subtree on WebKit. Mirror only
  // the public sources intersecting the lens, including both sides of a join.
  function mountPageScene(surface, layer, kind, sources) {
    const refractor = document.createElement(kind === 'control' ? 'span' : 'div');
    refractor.className = 'glass-dock-refractor';
    refractor.style.filter = `url(#${refractionFilter(kind)})`;
    layer.prepend(refractor);

    const scenes = new Map();
    const spareScenes = new Map();
    const staysWithSource = kind === 'form' || kind === 'footer';
    let visible = !visibilityObserver;
    let followUntil = 0;

    function removeScene(source, keep = false) {
      const scene = scenes.get(source);
      scene.slice.remove();
      scenes.delete(source);
      if (!keep) return;
      spareScenes.set(source, scene);
      // Keep just enough to reuse the previous sections if scroll reverses.
      if (spareScenes.size > 2) spareScenes.delete(spareScenes.keys().next().value);
    }

    function measure(boundsOf, readFormHeight) {
      const menuOpen = document.body.classList.contains('side-menu-open');
      if (!visible || menuOpen !== (kind === 'menu') || solid.matches) {
        return scenes.size ? () => paint([]) : null;
      }
      const target = boundsOf(refractor);
      if (!target.width || !target.height) return scenes.size ? () => paint([]) : null;
      const matches = [];
      for (const source of sources) {
        const bounds = boundsOf(source);
        if (target.top < bounds.bottom && target.bottom > bounds.top && target.left < bounds.right && target.right > bounds.left) {
          const formHeight = source.id === 'contact' ? readFormHeight() : 0;
          matches.push({ source, bounds, formHeight });
          if (matches.length === 2) break;
        }
      }
      const scaleX = matches.length ? target.width / (refractor.clientWidth || target.width) : 1;
      const scaleY = matches.length ? target.height / (refractor.clientHeight || target.height) : 1;
      return () => paint(matches, target, scaleX, scaleY);
    }

    function paint(matches, target, scaleX, scaleY) {
      for (const source of scenes.keys()) {
        if (!matches.some(match => match.source === source)) removeScene(source, true);
      }
      for (const { source, bounds, formHeight } of matches) {
        const revision = sourceRevisions.get(source) || 0;
        if (scenes.has(source) && scenes.get(source).revision !== revision) removeScene(source);
        if (spareScenes.get(source)?.revision !== revision) spareScenes.delete(source);
        if (!scenes.has(source)) {
          const scene = spareScenes.get(source) || publicSceneCopy(source, kind);
          spareScenes.delete(source);
          scenes.set(source, scene);
          refractor.append(scene.slice);
        }
        const scene = scenes.get(source);
        const { slice, copy, updateForm } = scene;
        updateForm?.(formHeight);
        const sliceTop = Math.max(0, bounds.top - target.top) / scaleY;
        const sliceBottom = Math.max(0, target.bottom - bounds.bottom) / scaleY;
        const x = (bounds.left - target.left) / scaleX;
        const y = (bounds.top - target.top) / scaleY - sliceTop;
        const clip = `${sliceTop}px ${sliceBottom}px`;
        if (scene.clip !== clip) slice.style.insetBlock = scene.clip = clip;
        if (scene.width !== bounds.width) {
          scene.width = bounds.width;
          copy.style.inlineSize = `${bounds.width}px`;
        }
        if (scene.height !== bounds.height && (kind === 'footer' || source.hasAttribute('data-glass-backdrop'))) {
          scene.height = bounds.height;
          copy.style.blockSize = `${bounds.height}px`;
        }
        const transform = `translate(${x}px, ${y}px) scale(${1 / scaleX}, ${1 / scaleY})`;
        if (scene.transform !== transform) copy.style.transform = scene.transform = transform;
      }

      if (matches.length) {
        const sourceIds = matches.map(({ source }) => source.id || 'footer').join(' ');
        if (surface.dataset.refractionSource !== sourceIds) surface.dataset.refractionSource = sourceIds;
        if (kind === 'dock') surface.classList.toggle('is-refracting-hero', matches.some(({ source }) => source === sources[0] && publicSections.length && page !== 'policy'));
      } else if (surface.hasAttribute('data-refraction-source')) {
        delete surface.dataset.refractionSource;
        surface.classList.remove('is-refracting-hero');
      }

      if (performance.now() < followUntil) schedule();
    }

    function schedule() {
      scheduleSceneUpdate(measure);
    }

    sources.forEach(source => {
      if (!sourceSubscribers.has(source)) sourceSubscribers.set(source, new Set());
      sourceSubscribers.get(source).add(schedule);
    });

    solid.addEventListener('change', schedule);
    if (visibilityObserver) {
      surfaceVisibility.set(surface, inView => {
        visible = inView;
        schedule();
      });
      visibilityObserver.observe(surface);
    }
    if (!staysWithSource || !visibilityObserver) window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    surface.addEventListener('m3:lensmove', schedule);
    window.addEventListener('site:menustate', schedule);
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(schedule);
      sources.forEach(source => observer.observe(source));
      observer.observe(surface);
      if (contactForm && sources.some(source => source.id === 'contact')) observer.observe(contactForm);
    }
    surface.addEventListener('transitionrun', event => {
      if (![surface, layer].includes(event.target) || !['transform', 'width', 'scale'].includes(event.propertyName)) return;
      followUntil = performance.now() + (kind === 'menu' ? 580 : 400);
      schedule();
    });
    surface.addEventListener('transitionend', schedule);
    window.addEventListener('site:languagechange', () => {
      for (const source of scenes.keys()) removeScene(source);
      spareScenes.clear();
      schedule();
    });
    schedule();
  }

  function attach(surface, { track = surface, kind = 'rail', sources = pageSources } = {}) {
    if (surface.classList.contains('has-optical-glass')) return;
    surface.classList.add('has-optical-glass');
    surface.dataset.glassSurface = kind;
    const opticalLayer = document.createElement(kind === 'rail' || kind === 'control' ? 'span' : 'div');
    opticalLayer.className = 'glass-optical-layer';
    opticalLayer.setAttribute('aria-hidden', 'true');
    const rim = document.createElement('span');
    rim.className = 'glass-optical-rim';
    opticalLayer.append(rim);
    surface.prepend(opticalLayer);

    if (kind !== 'rail' && sources.length) {
      mountPageScene(surface, opticalLayer, kind, sources);
    } else if (kind === 'rail') {
      const filter = `url(#${refractionFilter(kind)})`;
      opticalLayer.style.backdropFilter = filter;
      const scene = document.createElement('span');
      scene.className = 'glass-optical-scene';
      scene.style.filter = filter;
      opticalLayer.prepend(scene);
    }

    let pressedPointer = null;
    const followLight = (event) => {
      if (motion.matches) return;
      const { left, width } = surface.getBoundingClientRect();
      if (!width) return;
      const percent = Math.max(0, Math.min(100, (event.clientX - left) / width * 100));
      surface.style.setProperty('--glass-light-position', `${percent}%`);
    };
    track.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || motion.matches) return;
      pressedPointer = event.pointerId;
      followLight(event);
      if (kind === 'rail' || kind === 'dock' || kind === 'control' || kind === 'composer') surface.classList.add('is-glass-pressed');
    });
    track.addEventListener('pointermove', (event) => {
      if (pressedPointer === event.pointerId || event.pointerType === 'mouse') followLight(event);
    }, { passive: true });
    track.addEventListener('pointerleave', () => {
      if (pressedPointer !== null) return;
      surface.style.removeProperty('--glass-light-position');
    });
    const release = (event) => {
      if (pressedPointer !== event.pointerId) return;
      pressedPointer = null;
      surface.classList.remove('is-glass-pressed');
      if (event.pointerType !== 'mouse') surface.style.removeProperty('--glass-light-position');
    };
    window.addEventListener('pointerup', release, { passive: true });
    window.addEventListener('pointercancel', release, { passive: true });
  }

  window.JasonOpticalGlass = { attach };
  document.querySelectorAll('[data-optical-glass]').forEach(surface => {
    if (surface.dataset.opticalGlass !== 'control') {
      attach(surface);
      return;
    }
    const selector = surface.dataset.glassSource || '';
    const source = selector.startsWith('#') ? document.getElementById(selector.slice(1)) : null;
    const sources = source?.hasAttribute('data-glass-backdrop') ? [source] : [];
    attach(surface, { kind: 'control', sources });
  });
  document.querySelectorAll('.site-header-nav').forEach(surface => attach(surface, { kind: 'header' }));
  document.querySelectorAll('.side-menu-panel').forEach(surface => attach(surface, { kind: 'menu' }));
  document.querySelectorAll('#chatQuickBar').forEach(surface => attach(surface, { kind: 'composer' }));
  document.querySelectorAll('main #contact form.contact-form-shell').forEach(surface => attach(surface, { kind: 'form' }));
  if (footer) attach(footer, { kind: 'footer', sources: [footer] });
  pageSources.filter(source => publicSections.includes(source.id)).forEach(watchPublicSource);
  document.querySelectorAll('body[data-page="jarvis-lab"] :is(#evidenceCard, #aliveModelCard)').forEach(registerCard);
})();
