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
    composer: { map: 'rail', scale: 0.32 },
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

  function displacementScale(kind) {
    const strength = { off: 0, medium: .6, high: 1.12 }[document.documentElement.dataset.glass] ?? 1;
    return profiles[kind].scale * strength;
  }
  window.addEventListener('site:materialchange', () => {
    for (const id of installedFilters) {
      document.getElementById(id).querySelector('feDisplacementMap')
        .setAttribute('scale', displacementScale(id.slice('glass-refraction-'.length)));
    }
  });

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
      in: 'SourceGraphic', in2: 'surfaceNormal', scale: displacementScale(kind),
      xChannelSelector: 'R', yChannelSelector: 'G'
    });
    filter.append(map, displacement);
    definitions.append(filter);
    document.body.append(definitions);
    installedFilters.add(id);
    return id;
  }

  const trackedEdges = new WeakSet();
  const activeEdges = new Set();
  const pendingLights = new Map();
  let lightFrame = 0;

  function clearEdge(edge) {
    window.clearTimeout(edge.releaseTimer);
    pendingLights.delete(edge);
    activeEdges.delete(edge);
    edge.pointer = null;
    edge.surface.classList.remove('is-chip-lit', 'is-chip-pressed', 'is-glass-pressed');
    edge.surface.style.removeProperty('--chip-spot-x');
    edge.surface.style.removeProperty('--chip-spot-y');
    edge.surface.style.removeProperty('--glass-light-position');
  }

  function positionLight(edge, event) {
    pendingLights.set(edge, { x: event.clientX, y: event.clientY });
    if (lightFrame) return;
    lightFrame = window.requestAnimationFrame(() => {
      lightFrame = 0;
      const updates = [...pendingLights].map(([edge, position]) => {
        const { left, top, width, height } = edge.surface.getBoundingClientRect();
        if (!width || !height) return null;
        const toPercent = fraction => `${Math.round(Math.max(0, Math.min(1, fraction)) * 100)}%`;
        return [edge, toPercent((position.x - left) / width), toPercent((position.y - top) / height)];
      });
      pendingLights.clear();
      updates.forEach(update => {
        if (!update) return;
        const [edge, x, y] = update;
        activeEdges.add(edge);
        edge.surface.style.setProperty('--chip-spot-x', x);
        edge.surface.style.setProperty('--chip-spot-y', y);
        edge.surface.style.setProperty('--glass-light-position', x);
        edge.surface.classList.add('is-chip-lit');
      });
    });
  }

  function trackEdge(surface, track = surface, flex = false) {
    if (trackedEdges.has(surface)) return;
    trackedEdges.add(surface);
    const edge = { surface, pointer: null, releaseTimer: 0 };
    track.addEventListener('pointermove', event => {
      if (motion.matches || solid.matches || (event.pointerType !== 'mouse' && edge.pointer !== event.pointerId)) return;
      window.clearTimeout(edge.releaseTimer);
      positionLight(edge, event);
    }, { passive: true });
    track.addEventListener('pointerdown', event => {
      if (motion.matches || solid.matches || event.button !== 0 || !event.isPrimary) return;
      window.clearTimeout(edge.releaseTimer);
      edge.pointer = event.pointerId;
      activeEdges.add(edge);
      surface.classList.add('is-chip-pressed');
      if (flex) surface.classList.add('is-glass-pressed');
      positionLight(edge, event);
    }, { passive: true });
    track.addEventListener('pointerleave', () => {
      if (edge.pointer === null) clearEdge(edge);
    });
    track.addEventListener('focusin', event => {
      if (motion.matches || solid.matches || !event.target.matches(':focus-visible')) return;
      const { left, top, width, height } = event.target.getBoundingClientRect();
      positionLight(edge, { clientX: left + width / 2, clientY: top + height / 2 });
    });
    track.addEventListener('focusout', event => {
      if (edge.pointer === null && !track.contains(event.relatedTarget) && !track.matches(':hover')) clearEdge(edge);
    });
  }

  function releaseEdges(event) {
    activeEdges.forEach(edge => {
      if (edge.pointer !== event.pointerId) return;
      if (event.type === 'pointercancel' || (event.pointerType === 'mouse' && !edge.surface.matches(':hover'))) {
        clearEdge(edge);
        return;
      }
      edge.pointer = null;
      edge.surface.classList.remove('is-chip-pressed', 'is-glass-pressed');
      if (event.pointerType !== 'mouse') edge.releaseTimer = window.setTimeout(() => clearEdge(edge), 240);
    });
  }

  function resetEdges() {
    activeEdges.forEach(clearEdge);
    pendingLights.clear();
  }

  window.addEventListener('pointerup', releaseEdges, { passive: true });
  window.addEventListener('pointercancel', releaseEdges, { passive: true });
  window.addEventListener('blur', resetEdges);
  motion.addEventListener('change', resetEdges);
  solid.addEventListener('change', resetEdges);

  const cardSelector = [
    '.glass-card', '.rail-card', '.award-card', '.contact-card',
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
    card.append(edge);
    card.dataset.chipEdge = 'card';
    trackEdge(card);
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
    if (observedCards.has(card) || card.closest(privateSurface)) return;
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
      element.removeAttribute('data-chip-edge');
      if (element.hasAttribute('style')) {
        element.style.removeProperty('--chip-spot-x');
        element.style.removeProperty('--chip-spot-y');
        element.style.removeProperty('--glass-light-position');
      }
      element.classList.remove('has-optical-glass', 'is-glass-pressed', 'is-chip-lit', 'is-chip-pressed');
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
      if (!visible || menuOpen !== (kind === 'menu') || solid.matches || document.documentElement.dataset.glass === 'off') {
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
    window.addEventListener('site:materialchange', schedule);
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

  // Offset pixels towards the centre along the normal of a rounded rectangle.
  // The neutral interior keeps the content plane flat and the letters sharp.
  let lensSerial = 0;
  function lens(surface) {
    const id = 'jase-lens-' + ++lensSerial;
    const defs = svg('svg',{width:0,height:0,'aria-hidden':'true',class:'glass-filter-definitions'});
    const filter = svg('filter',{id,x:0,y:0,width:'100%',height:'100%','color-interpolation-filters':'sRGB'});
    const map = svg('feImage',{preserveAspectRatio:'none',result:'normal',x:0,y:0,width:'100%',height:'100%'});
    const warp = svg('feDisplacementMap',{in:'SourceGraphic',in2:'normal',xChannelSelector:'R',yChannelSelector:'G'});
    filter.append(map,warp);
    defs.append(filter);
    document.body.append(defs);
    let last = '';
    function update() {
      const w = surface.offsetWidth, h = surface.offsetHeight;
      const level = document.documentElement.dataset.glass;
      if (!w || !h || solid.matches || level === 'off') return;
      const style = getComputedStyle(surface);
      const r = Math.min(w/2,h/2,Math.max(...[style.borderTopLeftRadius,style.borderTopRightRadius].map(parseFloat)));
      const width = Math.min(22,h*.34,w*.25);
      // Strength changes only the displacement scale. Reuse the existing normal map.
      warp.setAttribute('scale',width*(level==='high'?1.22:.55));
      const key = [w,h,r].join('/');
      if (key === last) return;
      last = key;
      const canvas = document.createElement('canvas');
      const W = canvas.width = Math.min(850,w), H = canvas.height = Math.min(560,h);
      const ctx = canvas.getContext('2d'), pixels = ctx.createImageData(W,H);
      for(let j=0;j<H;j++) for(let i=0;i<W;i++) {
        const x=(i+.5)*w/W-w/2, y=(j+.5)*h/H-h/2;
        const a=Math.abs(x)-w/2+r, b=Math.abs(y)-h/2+r;
        const dx=Math.max(0,a), dy=Math.max(0,b), len=Math.hypot(dx,dy);
        const d=r-len-Math.min(0,Math.max(a,b));
        const t=Math.max(0,Math.min(1,d/width));
        // Ease the normal to zero at both the edge and the flat centre.
        // Peak refraction lies just inside the silhouette, along the rounded bevel.
        const bend=124 * 6.75 * t * (1-t) * (1-t);
        const k=(j*W+i)*4;
        pixels.data[k]=128-Math.sign(x)*bend*(len?dx/len:Number(a>b));
        pixels.data[k+1]=128-Math.sign(y)*bend*(len?dy/len:Number(b>=a));
        pixels.data[k+3]=255;
      }
      ctx.putImageData(pixels,0,0);
      map.setAttribute('href',canvas.toDataURL());
      surface.style.setProperty('--lens-warp','url(#'+id+')');
      surface.classList.add('live-lens');
    }
    new ResizeObserver(update).observe(surface);
    solid.addEventListener('change',update);
    window.addEventListener('site:materialchange',update);
    update();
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

    const live = surface.matches('#chatQuickBar,#interruptForm,.jb-chat-input-shell,.site-header-nav,.side-menu-panel,.m3-bottom-nav') &&
      CSS.supports('backdrop-filter','url(#glass)') && !!window.chrome;
    if (live) {
      lens(surface);
    } else if (kind !== 'rail' && sources.length) {
      mountPageScene(surface, opticalLayer, kind, sources);
    } else if (kind === 'rail') {
      const filter = `url(#${refractionFilter(kind)})`;
      opticalLayer.style.backdropFilter = filter;
      const scene = document.createElement('span');
      scene.className = 'glass-optical-scene';
      scene.style.filter = filter;
      opticalLayer.prepend(scene);
    }

    trackEdge(surface, track, ['rail', 'dock', 'control', 'composer'].includes(kind));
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
  function attachComposer() {
    const composer = document.getElementById('chatQuickBar');
    if (composer) attach(composer, { kind: 'composer' });
  }
  attachComposer();
  window.addEventListener('portfolio:composer-ready', attachComposer, {once:true});
  document.querySelectorAll('main #contact form.contact-form-shell').forEach(surface => attach(surface, { kind: 'form' }));
  if (footer) attach(footer, { kind: 'footer', sources: [footer] });
  const edgeActions = '.contact-form-actions button, .project-link, .official-site-button';
  document.querySelectorAll(`[data-chip-edge], ${edgeActions}`).forEach(surface => {
    if (surface.matches(edgeActions)) surface.dataset.chipEdge = 'button';
    trackEdge(surface);
  });
  pageSources.filter(source => publicSections.includes(source.id)).forEach(watchPublicSource);
  document.querySelectorAll('body[data-page="jarvis-lab"] #evidenceCard').forEach(card => {
    registerCard(card);
    if (CSS.supports('backdrop-filter','url(#glass)') && window.chrome) lens(card);
  });
})();

// Reflect the nearest energy pulse in the existing optical layer, never in a copy of the conversation.
(() => {
  const quiet = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  let lastPulse = 0;
  function reflect(x, color) {
    if (document.querySelector('.jase-guide-light') || quiet.matches || document.hidden || document.documentElement.dataset.glass === 'off' || performance.now() - lastPulse < 860) return;
    lastPulse = performance.now();
    for (const el of document.querySelectorAll('.interrupt-form, .jb-chat-input-shell, .chat-quickbar, .lab-topbar, .site-header-bar')) {
      const rect = el.getBoundingClientRect();
      if (!rect.width || rect.bottom < 0 || rect.top > innerHeight) continue;
      const strip = document.createElement('i');
      strip.className = 'jase-reflection';
      strip.setAttribute('aria-hidden', 'true');
      strip.style.left = Math.max(18, Math.min(82, 100 * (x - rect.left) / rect.width)) + '%';
      strip.style.color = el.matches('.lab-topbar,.site-header-bar') ? 'var(--chip-glint)' : color;
      el.append(strip);
      const flash = strip.animate([{ opacity: 0, transform: 'translateX(-50%) scaleX(.08)' },
        { opacity: .38, offset: .36 }, { opacity: 0, transform: 'translateX(-50%) scaleX(1)' }],
        { duration: 1100, easing: 'ease-out' });
      flash.onfinish = () => strip.remove();
    }
  }
  window.addEventListener('pointerdown', event => {
    if (document.body.dataset.page === 'jarvis-lab' || event.target.closest('.jb-chat-input-shell,.chat-quickbar')) {
      reflect(event.clientX, 'var(--story-cool)');
    }
  }, { passive: true });
  window.addEventListener('portfolio:welcome-enter', event => reflect(event.detail.x, 'var(--story-warm)'));
  window.addEventListener('story:light', event => reflect(event.detail.x, 'var(--story-cool)'));
})();

// Read a small palette once per local image. Never sample a message, form or optical copy.
(() => {
  const root = document.documentElement;
  const sampler = document.createElement('canvas');
  sampler.width = 4;
  sampler.height = 4;
  const ctx = sampler.getContext('2d',{willReadFrequently:true});
  if (!ctx) return;
  const palettes = new Map();
  const orb = document.querySelector('#orbCanvas');
  const storySurfaces = document.querySelectorAll('#interruptForm,#evidenceCard');
  let timer;
  function palette(photo) {
    if (palettes.has(photo.currentSrc)) return palettes.get(photo.currentSrc);
    ctx.clearRect(0,0,4,4);
    ctx.drawImage(photo,0,0,4,4);
    const data = ctx.getImageData(0,0,4,4).data;
    const rows = [];
    for (let row=0; row<4; row++) {
      let x=0, y=0;
      for (let i=row*16; i<row*16+16; i+=4) {
        const [r,g,b,a] = data.subarray(i,i+4);
        x += (2*r-g-b)*a/255;
        y += Math.sqrt(3)*(g-b)*a/255;
      }
      rows.push(Math.hypot(x,y)>8 ? Math.round(Math.atan2(y,x)*180/Math.PI) : null);
    }
    palettes.set(photo.currentSrc,rows);
    return rows;
  }
  function update() {
    if (document.hidden || root.dataset.glass==='off') return;
    const candidates = [];
    for (const img of document.querySelectorAll('main img')) {
      if (!img.complete || !img.naturalWidth || !img.currentSrc || img.closest('.glass-dock-copy,form,[data-glass-exclude]') ||
          new URL(img.currentSrc).origin!==location.origin) continue;
      const rect=img.getBoundingClientRect();
      if (rect.width<40 || rect.right<=0 || rect.left>=innerWidth || rect.top>=innerHeight || rect.bottom<=0) continue;
      candidates.push({img,rect});
    }
    // Use only image geometry, never the contents of a draft or conversation.
    // Fade the tint as a large image passes underneath each control.
    const coverage = [];
    for (const surface of document.querySelectorAll('.site-header-nav,#chatQuickBar,.m3-bottom-nav')) {
      const box = surface.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      let fraction = 0;
      for (const {rect} of candidates) {
        if (rect.width < box.width * .35 || rect.height < box.height * 2) continue;
        const width = Math.max(0,Math.min(rect.right,box.right)-Math.max(rect.left,box.left));
        const height = Math.max(0,Math.min(rect.bottom,box.bottom)-Math.max(rect.top,box.top));
        fraction = Math.max(fraction, width*height/(box.width*box.height));
      }
      coverage.push([surface,fraction.toFixed(2)]);
    }
    const frame = orb?.getBoundingClientRect();
    const light = window.JasonDotPresence?.position || (frame?.width && {
      x:frame.left+frame.width/2, y:frame.top+frame.height/2
    });
    if (light) {
      root.style.setProperty('--scene-x', Math.round(100*light.x/innerWidth)+'%');
      for (const surface of storySurfaces) {
        const box = surface.getBoundingClientRect();
        if (box.width) surface.style.setProperty('--jase-x',
          Math.min(95,Math.max(5,100*(light.x-box.left)/box.width))+'%');
      }
    }
    for (const [surface,share] of coverage) {
      if (surface.style.getPropertyValue('--photo-share') !== share) surface.style.setProperty('--photo-share',share);
    }
    const y = light?.y ?? innerHeight*.58;
    const distance = ({rect}) => Math.max(0,rect.top-y,y-rect.bottom);
    candidates.sort((a,b) => distance(a)-distance(b));
    let hue = null;
    for (const {img,rect} of candidates) {
      const rows = palette(img);
      const row = Math.max(0,Math.min(3,Math.floor(4*(y-rect.top)/rect.height)));
      const value = rows[row] ?? rows.find(h=>h!==null);
      if (value!=null) { hue=value; break; }
    }
    // Neutral on plain pages. Borrow a small amount of colour from local artwork.
    root.style.setProperty('--scene-chroma', hue == null ? '0%' : '36%');
    if (hue != null) root.style.setProperty('--scene-hue',String(hue));
  }
  function schedule(){
    if (timer) return;
    timer=setTimeout(() => { timer=0; update(); },100);
  }
  for(const name of ['scroll','resize','pageshow','site:materialchange','site:layoutchange','portfolio:composer-ready','story:light']) window.addEventListener(name,schedule,{passive:true});
  if (orb) {
    new ResizeObserver(schedule).observe(orb);
    document.querySelector('.orb-zone')?.addEventListener('transitionend',schedule);
  }
  document.addEventListener('load',schedule,true);
  schedule();
})();
