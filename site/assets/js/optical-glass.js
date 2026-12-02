(() => {
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const solid = window.matchMedia('(prefers-contrast: more), (prefers-reduced-transparency: reduce), (forced-colors: active)');
  const installedFilters = new Set();
  const sceneUpdates = new Set();
  let sceneFrame = 0;
  const page = document.body.dataset.page;
  const publicSections = {
    home: ['home', 'awards', 'experience', 'projects', 'education', 'skills', 'contact'],
    sf: ['overview', 'workstreams', 'context', 'training', 'agents', 'cohort', 'skills'],
    coop: ['overview', 'highlights', 'timeline', 'gallery', 'learnings', 'links'],
    hackathon: ['award', 'challenge', 'solution', 'gallery', 'features', 'tech', 'development', 'team', 'details', 'media', 'reflection', 'links'],
    policy: ['policy-overview', 'policy-details']
  }[page] || [];
  const pageSources = [...document.querySelectorAll('main > section')].filter(section => publicSections.includes(section.id));
  const footer = publicSections.length ? document.querySelector('body > footer.site-footer') : null;
  if (footer) pageSources.push(footer);
  pageSources.forEach(source => source.classList.add('glass-dock-source'));
  const profiles = {
    dock: { map: 'dock', scale: 0.25 },
    'dock-bar': { map: 'rail', scale: 0.14 },
    header: { map: 'rail', scale: 0.085 },
    menu: { map: 'dock', scale: 0.055 },
    composer: { map: 'rail', scale: 0.18 },
    form: { map: 'dock', scale: 0.055 },
    footer: { map: 'rail', scale: 0.085 },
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

  function formGeometry(form, clone) {
    const outline = document.createElement('div');
    outline.className = 'contact-form-shell glass-form-geometry';
    clone.replaceWith(outline);
    const fields = [...form.querySelectorAll('input, select, textarea, button[type="submit"]')].map(field => {
      const box = document.createElement('span');
      box.className = 'glass-form-field';
      outline.append(box);
      return { field, box };
    });
    let size = '';
    return () => {
      const bounds = form.getBoundingClientRect();
      const dimensions = `${bounds.width}x${bounds.height}`;
      if (dimensions === size) return;
      size = dimensions;
      outline.style.blockSize = `${bounds.height}px`;
      for (const { field, box } of fields) {
        const rect = field.getBoundingClientRect();
        box.style.inset = `${rect.top - bounds.top}px auto auto ${rect.left - bounds.left}px`;
        box.style.inlineSize = `${rect.width}px`;
        box.style.blockSize = `${rect.height}px`;
      }
    };
  }

  function publicSceneCopy(source, kind) {
    const slice = document.createElement(kind === 'control' ? 'span' : 'div');
    slice.className = 'glass-dock-slice';
    const copy = source.cloneNode(true);
    copy.classList.add('glass-dock-copy');
    copy.inert = true;
    if (kind === 'footer') {
      const artwork = '.brand-footer-mark, .brand-footer-route, .sf-footer-logo, .sf-footer-route';
      [...copy.children].filter(child => !child.matches(artwork)).forEach(child => child.remove());
    }
    const form = source.querySelector('form.contact-form-shell');
    const formClone = copy.querySelector('form.contact-form-shell');
    const updateForm = form && formClone ? formGeometry(form, formClone) : null;
    copy.querySelectorAll('form, input, textarea, select, iframe, object, embed, script, video, audio, canvas, .glass-optical-layer, [contenteditable], [data-glass-exclude]').forEach(element => element.remove());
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
    return { slice, copy, updateForm };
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
      const paints = updates.map(update => update(boundsOf));
      paints.forEach(paint => paint());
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
    let followUntil = 0;

    function removeScene(source) {
      scenes.get(source).slice.remove();
      scenes.delete(source);
    }

    function measure(boundsOf) {
      const target = boundsOf(refractor);
      const menuOpen = document.body.classList.contains('side-menu-open');
      const canRender = menuOpen === (kind === 'menu') && !solid.matches &&
        target.top < window.innerHeight && target.bottom > 0 && target.left < window.innerWidth && target.right > 0 &&
        target.width > 0 && target.height > 0;
      const matches = [];
      if (canRender) {
        for (const source of sources) {
          const bounds = boundsOf(source);
          if (target.top < bounds.bottom && target.bottom > bounds.top && target.left < bounds.right && target.right > bounds.left) {
            matches.push({ source, bounds });
            if (matches.length === 2) break;
          }
        }
      }
      const scaleX = matches.length ? target.width / refractor.offsetWidth || 1 : 1;
      const scaleY = matches.length ? target.height / refractor.offsetHeight || 1 : 1;
      return () => paint(matches, target, scaleX, scaleY);
    }

    function paint(matches, target, scaleX, scaleY) {
      for (const source of scenes.keys()) {
        if (!matches.some(match => match.source === source)) removeScene(source);
      }
      for (const { source, bounds } of matches) {
        if (!scenes.has(source)) {
          const scene = publicSceneCopy(source, kind);
          scenes.set(source, scene);
          refractor.append(scene.slice);
        }
        const scene = scenes.get(source);
        const { slice, copy, updateForm } = scene;
        updateForm?.();
        const sliceTop = Math.max(0, bounds.top - target.top) / scaleY;
        const sliceBottom = Math.max(0, target.bottom - bounds.bottom) / scaleY;
        const x = (bounds.left - target.left) / scaleX;
        const y = (bounds.top - target.top) / scaleY - sliceTop;
        const placement = `${sliceTop},${sliceBottom},${bounds.width},${bounds.height},${x},${y},${scaleX},${scaleY}`;
        if (scene.placement === placement) continue;
        scene.placement = placement;
        slice.style.insetBlock = `${sliceTop}px ${sliceBottom}px`;
        copy.style.inlineSize = `${bounds.width}px`;
        if (kind === 'footer' || source.hasAttribute('data-glass-backdrop')) copy.style.blockSize = `${bounds.height}px`;
        copy.style.transform = `translate(${x}px, ${y}px) scale(${1 / scaleX}, ${1 / scaleY})`;
      }

      if (matches.length) {
        const sourceIds = matches.map(({ source }) => source.id || 'footer').join(' ');
        if (surface.dataset.refractionSource !== sourceIds) surface.dataset.refractionSource = sourceIds;
        if (kind === 'dock') surface.classList.toggle('is-refracting-hero', matches.some(({ source }) => source === sources[0] && page !== 'policy'));
      } else if (surface.hasAttribute('data-refraction-source')) {
        delete surface.dataset.refractionSource;
        surface.classList.remove('is-refracting-hero');
      }

      if (performance.now() < followUntil) schedule();
    }

    function schedule() {
      scheduleSceneUpdate(measure);
    }

    solid.addEventListener('change', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    surface.addEventListener('m3:lensmove', schedule);
    window.addEventListener('site:menustate', schedule);
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(schedule);
      sources.forEach(source => observer.observe(source));
      observer.observe(surface);
    }
    surface.addEventListener('transitionrun', event => {
      if (event.target !== surface || !['transform', 'width', 'scale'].includes(event.propertyName)) return;
      followUntil = performance.now() + (kind === 'menu' ? 580 : 400);
      schedule();
    });
    surface.addEventListener('transitionend', schedule);
    window.addEventListener('site:languagechange', () => {
      for (const source of scenes.keys()) removeScene(source);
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
})();
