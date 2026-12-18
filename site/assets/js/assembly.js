(() => {
  'use strict';

  const body = document.body;
  const main = document.querySelector('main');
  if (!main || !('IntersectionObserver' in window)) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const wide = matchMedia('(color-gamut: p3)');
  const publicPage = !['jarvis-lab', 'jasonbot', 'not-found'].includes(body.dataset.page);
  // Keep scroll effects on restored pages, but never hide the restored viewport.
  let restoring = publicPage && (window.JasonRuntimePrefs?.animatePageArrival === false || !!location.hash);
  const narrow = matchMedia('(max-width: 768px)');
  const sceneQuality = () => document.documentElement.dataset.quality || 'balanced';
  const photoBudget = () => ({ low: 1200, balanced: 3200, full: 9000 }[sceneQuality()]);
  const blocked = () => motion.matches || navigator.connection?.saveData || document.hidden ||
    Boolean(document.querySelector('.jase-arrival[open]'));
  const clamp = (value, lower = 0, upper = 1) => Math.min(upper, Math.max(lower, value));
  const lerp = (start, end, fraction) => start + (end - start) * fraction;
  const ease = value => 1 - (1 - clamp(value)) ** 3;
  const viewTop = () => Math.max(0, window.scrollY);

  const stage = document.createElement('canvas');
  stage.className = 'story-particles';
  stage.setAttribute('aria-hidden', 'true');
  stage.setAttribute('data-glass-exclude', '');
  const context = stage.getContext('2d', { colorSpace: wide.matches ? 'display-p3' : 'srgb' });
  const mask = document.createElement('canvas');
  const sampler = mask.getContext('2d', { willReadFrequently: true });
  if (!context || !sampler) return;

  const eligible = new WeakSet();
  // Only a successful first formation counts. Off-screen jobs can still be retried.
  const formed = new WeakSet();
  const keys = new WeakMap();
  const storageKey = 'story:formed-v1:' + body.dataset.page;
  const seen = new Set();
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (Array.isArray(saved)) saved.forEach(id => seen.add(id));
  } catch { /* The current page still remembers its completed content. */ }

  function finish(element) {
    delete element.dataset.formingPhoto;
    element.removeAttribute('data-awaiting-grains');
    if (!publicPage || !keys.has(element)) return;
    seen.add(keys.get(element));
    try { sessionStorage.setItem(storageKey, JSON.stringify([...seen])); } catch { /* optional */ }
  }
  const pending = new Map();
  const playing = [];
  const bearings = [];
  let frame = 0;
  let lastLaunch = -Infinity;
  let width = 0;
  let height = 0;
  let scale = 1;
  let cue = null;
  let cursor = null;
  const defaultPalette = ['#ffa18b', '#6dbfff', '#ac86f1', '#fff3df'];
  let colors = defaultPalette;
  let scrollPosition = viewTop();
  let direction = 1;
  let speed = 0;
  let crossedAt = -Infinity;

  function readPalette() {
    const style = getComputedStyle(body);
    colors = ['--story-warm', '--story-cool', '--story-violet', '--story-white']
      .map((name, i) => style.getPropertyValue(name).trim() || defaultPalette[i]);
  }

  function sizeCanvas() {
    if (width === innerWidth && height === innerHeight) return;
    width = innerWidth;
    height = innerHeight;
    scale = Math.min(devicePixelRatio || 1, narrow.matches ? 1 : 1.6, Math.sqrt(3200000 / (width * height)));
    stage.width = Math.round(width * scale);
    stage.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
  }

  // The real photograph remains in place. Only the temporary grains use sampled colors.
  function photoSamples(image, box) {
    if (!image.naturalWidth || new URL(image.currentSrc || image.src).origin !== location.origin) return [];
    const style = getComputedStyle(image);
    const pixelBudget = photoBudget();
    const columns = Math.max(1, Math.min(190, Math.round(Math.sqrt(pixelBudget * box.width / box.height))));
    const rows = Math.max(1, Math.min(190, Math.round(pixelBudget / columns)));
    const [px, py] = style.objectPosition.split(' ');
    const position = value => {
      const normalized = parseFloat(value) / 100;
      return value?.endsWith('%') ? normalized : value === 'left' || value === 'top' ? 0 :
        value === 'right' || value === 'bottom' ? 1 : 0.5;
    };
    const fit = (style.objectFit === 'contain' ? Math.min : Math.max)(
      box.width / image.naturalWidth, box.height / image.naturalHeight
    );
    const imageWidth = style.objectFit === 'fill' ? columns : fit * image.naturalWidth * columns / box.width;
    const imageHeight = style.objectFit === 'fill' ? rows : fit * image.naturalHeight * rows / box.height;
    mask.width = columns;
    mask.height = rows;
    sampler.drawImage(image, (columns - imageWidth) * position(px), (rows - imageHeight) * position(py), imageWidth, imageHeight);
    const { data } = sampler.getImageData(0, 0, columns, rows);
    const groups = new Map();
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const offset = (y * columns + x) * 4;
        const r = data[offset], g = data[offset + 1], b = data[offset + 2];
        if (data[offset + 3] < 112 || r + g + b < 55) continue;
        const tone = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
        const group = groups.get(tone) || { color: `rgb(${r * 1.17 + 12} ${g * 1.17 + 11} ${b * 1.17 + 14})`, dots: [] };
        group.dots.push({ x: (x + .25 + Math.random() * .5) / columns, y: (y + .25 + Math.random() * .5) / rows, light: (r + g + b) / 765 });
        groups.set(tone, group);
      }
    }
    return [...groups.values()];
  }

  function inkSamples(element, box) {
    if (element.textContent.trim().length > 900 || box.height > height * 1.25) return [];
    const sampleWidth = Math.min(860, Math.ceil(box.width));
    const sampleHeight = Math.max(1, Math.ceil(box.height * sampleWidth / box.width));
    mask.width = sampleWidth;
    mask.height = sampleHeight;
    const ratio = sampleWidth / box.width;
    sampler.setTransform(ratio, 0, 0, ratio, 0, 0);
    sampler.textBaseline = 'middle';
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let node = walker.nextNode();
    while (node) {
      const style = getComputedStyle(node.parentElement);
      sampler.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      let offset = 0;
      for (const character of node.data) {
        range.setStart(node, offset);
        offset += character.length;
        range.setEnd(node, offset);
        if (!character.trim()) continue;
        const glyph = range.getBoundingClientRect();
        const letter = style.textTransform === 'uppercase' ? character.toUpperCase() : character;
        sampler.fillText(letter, glyph.left - box.left, glyph.top - box.top + glyph.height * .52);
      }
      node = walker.nextNode();
    }
    const { data } = sampler.getImageData(0, 0, sampleWidth, sampleHeight);
    const textScale = parseFloat(getComputedStyle(element).fontSize);
    const step = Math.max(2, Math.round(textScale * ratio / 20), Math.ceil(Math.sqrt(sampleWidth * sampleHeight / (sceneQuality() === 'low' ? 2200 : narrow.matches ? 5000 : 10000))));
    const groups = colors.map(color => ({ color, dots: [] }));
    for (let y = 0; y < sampleHeight; y += step) {
      for (let x = 0; x < sampleWidth; x += step) {
        if (data[(y * sampleWidth + x) * 4 + 3] < 125) continue;
        const color = (x * 7 + y * 3) % 13;
        groups[color > 4 ? 3 : x < sampleWidth / 2 ? 0 : 1].dots.push({
          x: x / sampleWidth, y: y / sampleHeight, light: .7
        });
      }
    }
    return groups;
  }

  function focusFor(element, box, edge) {
    // Photos receive the light on the picture side, clear of the copy on the cover.
    const photo = element.tagName === 'IMG';
    const innerX = photo ? box.width * (element.matches('.case-photo') && !narrow.matches ? .64 : .5) :
      box.width * edge + Math.min(12, box.width / 5);
    const innerY = box.height * (photo ? .36 : .56);
    return {
      x: clamp(box.left + innerX, 10, width - 10),
      y: clamp(box.top + innerY, 24, height - 36)
    };
  }

  function launch(element, box, now) {
    const photo = element.tagName === 'IMG';
    let groups;
    try {
      groups = photo ? photoSamples(element, box) : inkSamples(element, box);
    } catch {
      return;
    }
    if (!groups.some(group => group.dots.length > 3)) return;

    let edge = 1;
    if (!photo) {
      for (const { dots } of groups) {
        for (const dot of dots) edge = Math.min(edge, dot.x);
      }
    }
    const target = focusFor(element, box, edge);
    if (photo || element.matches('h1,h2')) window.dispatchEvent(new CustomEvent('story:light', { detail: target }));
    const old = cursor && now - cursor.at < 2300
      ? { x: cursor.x, y: clamp(cursor.y + cursor.scroll - viewTop(), 18, height - 24) }
      : { x: clamp(box.left - 24, 8, width - 8), y: clamp(target.y + height * .24 * direction, 22, height - 32) };
    const mark = document.querySelector('#orbCanvas, #jbDotActor .dot-singularity, #chatQuickBar .dot-singularity');
    const rect = mark?.getBoundingClientRect();
    const emitter = rect?.width && rect.top < height && rect.bottom > 0
      ? {x:rect.left+rect.width/2,y:rect.top+rect.height/2} : null;
    const origin = cue || (window.JasonDotPresence?.position ? { ...window.JasonDotPresence.position } : emitter) || trail || old;
    if (window.JasonDotPresence?.position) {
      window.dispatchEvent(new CustomEvent('jase:emit',{detail:target}));
    }
    cue = null;
    const drift = photo ? Math.min(box.width, box.height) * .31 : 25;
    for (const { dots } of groups) {
      for (const dot of dots) {
        dot.arc = (Math.random() - .5) * drift;
        dot.delay = dot.x * .22 + Math.random() * .16;
      }
    }
    const heading = element.matches('h1,h2,h3');
    const duration = photo ? 1550 : heading ? 1170 : 840;
    element.removeAttribute('data-awaiting-grains');
    if (photo) element.dataset.formingPhoto = '';
    const reveal = element.animate(
      [{ opacity: 0, clipPath:'inset(0 100% 0 0)' },
       { opacity: 0, clipPath:'inset(0 100% 0 0)', offset: .47 },
       { opacity: .85, clipPath:'inset(0 0% 0 0)', offset: .87 },
       { opacity: 1, clipPath:'inset(0 0% 0 0)' }],
      { duration }
    );
    reveal.onfinish = () => finish(element);
    const pitch = photo ? clamp(Math.sqrt(box.width * box.height / photoBudget()), 1.7, 8) : 0;
    if (publicPage) {
      formed.add(element);
      observer.unobserve(element);
      inView.delete(element);
    }
    playing.push({ element, photo, heading, pitch, groups, origin, fromJase: origin === emitter || !!window.JasonDotPresence?.position, edge, scroll: viewTop(), now, duration, reveal });
    cursor = { ...target, at: now, scroll: viewTop() };
  }

  function arcPoint(origin, target, t) {
    const bend = (1 - t) * t;
    return {
      x: lerp(origin.x, target.x, t) + bend * (target.x > origin.x ? -38 : 38),
      y: lerp(origin.y, target.y, t) - bend * 61
    };
  }

  function drawLight(origin, target, progress, opacity) {
    if (opacity < .008) return;
    const count = narrow.matches ? 104 : 154;
    for (let i = count - 1; i >= 0; i--) {
      const distance = i / count;
      const spot = arcPoint(origin, target, clamp(progress - distance * .58));
      const spread = (3 + 10 * distance) * Math.sin(i * 13.7 + progress * 6);
      const curl = Math.sin(distance * 8 - progress * 5) * 13 * distance;
      context.fillStyle = colors[i % 12 < 3 ? 0 : i % 12 < 6 ? 1 : i % 12 < 8 ? 2 : 3];
      context.globalAlpha = opacity * (1 - distance) * (i % 3 ? .49 : .88);
      const grain = i % 7 === 0 ? 2.6 : 1.55;
      context.fillRect(spot.x + spread * distance, spot.y + spread + curl, grain, grain);
    }
  }

  function clipImage(element, box) {
    // Keep the sample inside the visible cover or gallery, including swipe carousels.
    const parent = element.closest('.home-portrait-focus, .case-media, .media-gallery, .evidence-media');
    const clip = parent?.getBoundingClientRect() || box;
    const x = Math.max(box.left, clip.left);
    const y = Math.max(box.top, clip.top);
    const right = Math.min(box.right, clip.right);
    const bottom = Math.min(box.bottom, clip.bottom);
    context.beginPath();
    context.rect(x, y, Math.max(0, right - x), Math.max(0, bottom - y));
    context.clip();

    // Case covers and the homepage portrait extend behind the text.
    const copy = element.closest('.case-heading, .home-browser-stage')?.querySelectorAll(
      '.case-copy > *, .case-actions, .case-story, .case-brand, .home-browser-copy > *, .home-snapshot'
    );
    if (!copy?.length) return;
    context.beginPath();
    context.rect(0, 0, width, height);
    for (const node of copy) {
      const text = node.getBoundingClientRect();
      context.rect(text.left - 2, text.top - 2, text.width + 4, text.height + 4);
    }
    context.clip('evenodd');
  }

  function drawBeat(beat, box, now, leading) {
    const elapsed = (now - beat.now) / beat.duration;
    const target = focusFor(beat.element, box, beat.edge);
    const source = beat.fromJase ? (window.JasonDotPresence?.position || beat.origin) : trail && elapsed < .49 ? trail :
      { x: beat.origin.x, y: clamp(beat.origin.y + beat.scroll - viewTop(), 10, height - 12) };
    const advance = ease(elapsed / .49);
    if (leading || elapsed < .42) {
      drawLight(source, target, advance, clamp(1 - elapsed * 1.22));
    }
    const formation = (elapsed - .048) / .66;
    const inlet = arcPoint(source, target, advance);
    const fade = Math.min(clamp(elapsed * 5), clamp((1 - elapsed) * 4.3));
    if (formation < 0 || fade < .01) return;
    context.save();
    if (beat.photo) clipImage(beat.element, box);
    else if (narrow.matches) {
      // Keep forming text clear of neighbouring logos, headings and controls.
      context.beginPath();
      context.rect(box.left, box.top, box.width, box.height);
      context.clip();
    }
    context.globalAlpha = fade * (beat.photo ? 1 : beat.heading ? 1 : .89);
    for (const group of beat.groups) {
      context.fillStyle = group.color;
      for (const dot of group.dots) {
        const fraction = clamp((formation - dot.delay) / .65);
        const settle = fraction * fraction * (3 - 2 * fraction);
        if (settle <= 0) continue;
        const x = lerp(inlet.x, box.left + dot.x * box.width, settle);
        const y = lerp(inlet.y, box.top + dot.y * box.height, settle);
        const curl = 4 * settle * (1 - settle) * dot.arc;
        const spark = 1.32 * (beat.photo ? beat.pitch * (.37 + dot.light * .43) : Math.min(2.2, 1.12 + box.height * .011)) * (.62 + .38 * settle);
        context.fillRect(x + curl * .63, y - curl, spark, spark);
      }
    }
    context.restore();
  }

  // A spring carries a wake along the reading margin and feeds the next reveal.
  let trail = null;
  let lastTick = 0;
  function drawScroll(now) {
    const passed = now - crossedAt;
    if (!publicPage || document.getElementById('chatQuickBar') || sceneQuality() !== 'full' || narrow.matches || passed > 1600) {
      trail = null;
      bearings.length = 0;
      return false;
    }
    const dt = clamp((now - lastTick) / 1000, .001, .06);
    lastTick = now;
    const x = clamp((width - 1190) / 2, 30, 155);
    const y = height * (direction > 0 ? .68 : .34);
    const drift = Math.min(85, Math.abs(speed) * 1.8) * Math.exp(-passed / 540);
    if (!trail) trail = { x, y: y - direction * 140 };
    const follow = 1 - Math.exp(-dt * 6);
    trail.x += (x + 7 * Math.sin(now / 320) - trail.x) * follow;
    trail.y += (y + direction * drift + 19 * Math.cos(now / 400) - trail.y) * follow;
    const last = bearings[bearings.length - 1];
    if (!last || now - last.time > 28) {
      bearings.push({ ...trail, time: now, scroll: viewTop() });
      if (bearings.length > 28) bearings.shift();
    }
    const fade = clamp((1600 - passed) / 1050) * (playing.length ? 1 : .42);
    const halo = context.createRadialGradient(trail.x, trail.y, 0, trail.x, trail.y, 19);
    halo.addColorStop(0, colors[3]);
    halo.addColorStop(.17, colors[1]);
    halo.addColorStop(1, 'transparent');
    context.globalAlpha = fade * .56;
    context.fillStyle = halo;
    context.fillRect(trail.x - 19, trail.y - 19, 38, 38);
    for (let i = 0; i < 290; i++) {
      const u = (i / 290 + now / 2050) % 1;
      const anchor = bearings[Math.floor(u * (bearings.length - 1))];
      const bend = u * 8 + now / 410 + i % 3 * 2.1;
      const px = anchor.x + (3 + u * 13) * Math.sin(bend) + 5 * Math.cos(i * 12);
      const py = anchor.y + clamp(anchor.scroll - viewTop(), -180, 180) -
        direction * u * 124 + 9 * Math.sin(i * 7);
      context.fillStyle = colors[i % 4];
      context.globalAlpha = fade * (1 - u * u) * (.70 + .30 * Math.sin(i + now / 230));
      const size = i % 6 ? 1.8 : 3.3;
      context.fillRect(px, py, size, size);
    }
    return true;
  }

  function visibleBox(element) {
    const box = element.getBoundingClientRect();
    if (!box.width || !box.height || box.top >= height || box.bottom <= 0 ||
        box.right <= 0 || box.left >= width) return null;
    return box;
  }

  // Sample the same SVG masks as the resting illustrations. Share the page canvas
  // and its frame budget so there are no idle animation loops in the skills list.
  function bindSkillFigures() {
    const figures = main.querySelectorAll('#skills .skill-figure');
    if (!figures.length || navigator.connection?.saveData) return;
    const samples = new WeakMap();
    async function points(el) {
      const src = getComputedStyle(el).maskImage.match(/^url\(["']?([^"')]+)/)?.[1];
      if (!src || new URL(src).origin !== location.origin) return [];
      const img = new Image();
      img.src = src;
      await img.decode();
      mask.width = 128;
      mask.height = 96;
      sampler.drawImage(img,0,0,128,96);
      const {data} = sampler.getImageData(0,0,128,96);
      const ink = [];
      for (let i=0; i<data.length; i+=4) {
        if (data[i+3] > 80) ink.push({x:(i/4%128)/128, y:Math.floor(i/512)/96});
      }
      const count = Math.min(ink.length, sceneQuality()==='low' ? 180 : 460);
      return Array.from({length:count}, (_,i) => ink[Math.floor(i*ink.length/count)]);
    }
    async function gather(element, delay=0) {
      if (blocked()) return;
      if (!samples.has(element)) samples.set(element,points(element).catch(()=>[]));
      const dots = await samples.get(element);
      if (blocked() || !dots.length || playing.some(beat=>beat.element===element)) return;
      const box = element.getBoundingClientRect();
      if (box.bottom<=0 || box.top>=innerHeight) return;
      const dock = document.querySelector('#chatQuickBar .dot-singularity')?.getBoundingClientRect();
      const origin = window.JasonDotPresence?.position || (dock?.width ?
        {x:dock.left+dock.width/2,y:dock.top+dock.height/2} : {x:box.left,y:box.bottom});
      const duration = 1560;
      const reveal = element.animate([{opacity:1},{opacity:.16,offset:.25},{opacity:.16,offset:.5},{opacity:1}],
        {duration,delay,easing:'ease-in-out'});
      playing.push({element,dots,origin:{...origin},duration,reveal,now:performance.now()+delay});
      requestFrame();
    }
    const visibility = new IntersectionObserver(entries=>{
      let delay=0;
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio<.55) continue;
        gather(entry.target,delay);
        delay+=155;
      }
    },{threshold:.55});
    for (const figure of figures) {
      visibility.observe(figure);
      const row=figure.parentElement;
      row.addEventListener('pointerenter',()=>gather(figure));
      row.addEventListener('focusin',()=>gather(figure));
    }
  }

  function drawFigure(beat,box,now) {
    const t=(now-beat.now)/beat.duration;
    if (t<0) return;
    if (!beat.sent) {
      const detail={x:box.left+box.width/2,y:box.top+box.height/2};
      window.dispatchEvent(new CustomEvent('jase:emit',{detail}));
      window.dispatchEvent(new CustomEvent('story:light',{detail}));
      beat.sent=true;
    }
    // Sweep into the exact line work, hold, then shed sparks into the heading.
    for (const [i,dot] of beat.dots.entries()) {
      const phase=(i*0.618034)%1;
      const join=ease((t-phase*.16)/.41);
      const release=clamp((t-.6-phase*.12)/.28);
      const curl=Math.sin(Math.PI*join);
      const x=lerp(beat.origin.x,box.left+dot.x*box.width,join);
      const y=lerp(beat.origin.y,box.top+dot.y*box.height,join);
      context.globalAlpha=.86*clamp(t*8)*(1-release);
      context.fillStyle=colors[i%4];
      context.fillRect(x+curl*Math.cos(i+t*7)*21+release**2*box.width*(.4+phase),
        y-curl*(30+Math.sin(i+t*5)*26)+release*Math.sin(i)*17,1.4,1.4);
    }
  }

  function draw(now) {
    frame = 0;
    if (blocked()) {
      reset();
      return;
    }
    sizeCanvas();
    if (!stage.isConnected) body.append(stage);
    context.clearRect(0, 0, width, height);

    // Remove finished work before taking the next visible beats. Allow two overlapping gallery images during a swipe.
    for (let i = playing.length - 1; i >= 0; i--) {
      const beat = playing[i];
      const box = beat.element.isConnected && visibleBox(beat.element);
      if (now - beat.now >= beat.duration || !box) {
        finish(beat.element);
        beat.reveal.cancel();
        playing.splice(i, 1);
      }
    }
    const moving = drawScroll(now);
    const ordered = now - lastLaunch < 75 || playing.length >= ({ low: 2, balanced: 5, full: 10 }[sceneQuality()]) ? [] : [...pending].sort((a, b) => a[1].priority - b[1].priority || a[1].top - b[1].top);
    for (const [element, job] of ordered) {
      const box = element.isConnected && visibleBox(element);
      if (!box) {
        element.removeAttribute("data-awaiting-grains");
        pending.delete(element);
        continue;
      }
      if (job.photo && playing.filter(beat => beat.photo).length >= 2) continue;
      pending.delete(element);
      try { launch(element, box, now); }
      finally { element.removeAttribute('data-awaiting-grains'); }
      lastLaunch = now;
      break;
    }

    const lead = playing.find(beat => beat.photo) || playing.find(beat => !beat.dots);
    for (const beat of playing) {
      const box = visibleBox(beat.element);
      if (box && beat.dots) drawFigure(beat, box, now);
      else if (box) drawBeat(beat, box, now, beat === lead);
    }
    context.globalAlpha = 1;
    const state = playing.length || moving || pending.size ? 'true' : 'false';
    if (stage.dataset.inMotion !== state) stage.dataset.inMotion = state;
    if (playing.length || pending.size || moving) requestFrame();
  }

  function requestFrame() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function reset() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    playing.forEach(beat => { finish(beat.element); beat.reveal.cancel(); });
    pending.forEach((_, element) => element.removeAttribute('data-awaiting-grains'));
    playing.length = 0;
    pending.clear();
    bearings.length = 0;
    cursor = null;
    trail = null;
    cue = null;
    crossedAt = -Infinity;
    context.clearRect(0, 0, width, height);
    delete stage.dataset.inMotion;
  }

  function prepare(element, priority) {
    if (blocked() || formed.has(element)) return;
    if (publicPage) window.setTimeout(() => {
      if (element.hasAttribute('data-awaiting-grains') && inView.has(element) && !blocked()) {
        pending.delete(element);
        formed.add(element);
        finish(element);
      }
    }, 3600);
    const photo = element.tagName === 'IMG';
    const ready = photo && element.decode ? element.decode() : Promise.resolve();
    ready.then(() => {
      if (formed.has(element) || !element.isConnected || blocked() || element.closest(excluded) || pending.has(element) ||
          playing.some(beat => beat.element === element)) return;
      if (publicPage) element.dataset.awaitingGrains = '';
      pending.set(element, { photo, priority, top: element.getBoundingClientRect().top });
      requestFrame();
    }).catch(() => element.removeAttribute('data-awaiting-grains'));
  }

  const inView = new Set();
  function queue(element) {
    const priority = element.matches('.home-portrait-image, .case-photo') ? 0 :
      element.matches('h1, .section-title, h2') ? 1 : element.matches('img,h3,.landing-word-label') ? 2 : 3;
    prepare(element, priority);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const element = entry.target;
      if (restoring && entry.isIntersecting) {
        formed.add(element);
        observer.unobserve(element);
        continue;
      }
      if (!entry.isIntersecting) {
        inView.delete(element);
        pending.delete(element);
      } else if (!inView.has(element) && entry.intersectionRatio >= .01) {
        inView.add(element);
        queue(element);
      }
    }
    restoring = false;
  }, { rootMargin: '0px', threshold: [0, .01, .1] });

  const excluded = '.case-brand, .company-logo, .project-logo, .edu-logo, .evidence-media__logo, .glass-dock-copy, .glass-optical-layer, .sr-only, form, [contenteditable], [role="dialog"], dialog, .jb-chat-messages, [data-glass-exclude], [hidden]';
  const subjects = [
    'h1', '.section-title', '.landing-word-label', '.case-tagline',
    '.case-photo', '.home-portrait-image', '.case-story-link strong',
    '.visit-path h2', '.policy-card h2', '.project-card h3', '.timeline-item h3',
    '.award-card h3', '.sf-workstream-card h3', '.skill-category h3', '#gallery img'
  ].concat(publicPage ? [
    'h2', 'h3', 'h4', 'p:not(.landing-words)', 'li:not(:has(p, h3, h4, li, strong, img))',
    '.home-snapshot-item strong', '.metric-label', '.visit-path strong', '.hero-kicker', '.hero-cta-actions a',
    'img:not(.browser-stage-image, .case-photo, .home-portrait-image)', 'figcaption', 'blockquote:not(:has(p))'
  ] : []).join(', ');

  function register(root) {
    const counts = new Map();
    for (const element of root.querySelectorAll(subjects)) {
      const group = element.closest('section[id],article[id]')?.id || 'main';
      const base = group + ':' + (element.dataset.i18n || element.getAttribute('src') || element.tagName);
      const serial = counts.get(base) || 0;
      counts.set(base, serial + 1);
      if (eligible.has(element) || element.closest(excluded) ||
          element.closest('.glass-card-optics, .glass-copy, [inert], .media-controls, .contact-form') ||
          element.matches('li:has(a), p:has(img), p:has(.landing-word-label), .editorial-entry :is(p,li,h4), .project-card h3')) continue;
      eligible.add(element);
      if (publicPage) {
        const key = base + ':' + serial;
        keys.set(element, key);
        if (seen.has(key) && !document.querySelector(".jase-arrival[open]") && !location.search.includes("intro=1")) { formed.add(element); continue; }
        if (!restoring && !motion.matches && !navigator.connection?.saveData) element.dataset.awaitingGrains = '';
      }
      observer.observe(element);
    }
  }

  function readScroll() {
    const next = viewTop();
    const delta = next - scrollPosition;
    scrollPosition = next;
    if (Math.abs(delta) < .4 || narrow.matches || blocked()) return;
    if (Math.sign(delta) !== direction || Math.abs(delta) > height * .76) bearings.length = 0;
    direction = Math.sign(delta);
    speed = delta;
    crossedAt = performance.now();
    requestFrame();
  }

  let previousLanguage = document.documentElement.lang;
  let previousTheme = document.documentElement.dataset.theme;

  function refreshIfChanged() {
    const { lang, dataset: { theme } } = document.documentElement;
    if (lang === previousLanguage && theme === previousTheme) return;
    previousLanguage = lang;
    previousTheme = theme;
    reset();
    readPalette();
    inView.forEach(queue);
  }

  function initialize() {
    previousLanguage = document.documentElement.lang;
    previousTheme = document.documentElement.dataset.theme;
    readPalette();
    register(main);
    bindSkillFigures();
    delete document.documentElement.dataset.assembling;
    const gallery = main.querySelector('#gallery');
    if (gallery) new MutationObserver(() => register(gallery)).observe(gallery, { childList: true, subtree: true });
    // JASE keeps its own orb. Only the public evidence arriving beside it uses the shared particles.
    const evidenceTitle = main.querySelector('#cardTitle');
    const evidencePhoto = main.querySelector('#cardMediaImage');
    if (evidenceTitle && evidencePhoto) {
      new MutationObserver(() => prepare(evidenceTitle, 1)).observe(evidenceTitle, { childList: true });
      evidencePhoto.addEventListener('load', () => prepare(evidencePhoto, 0));
    }
  }

  if (publicPage) window.addEventListener('scroll', readScroll, { passive: true });
  window.addEventListener('resize', () => {
    if (width && innerWidth !== width) { reset(); inView.forEach(queue); }
    else if (playing.length) requestFrame();
  }, { passive: true });
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', () => { scrollPosition = viewTop(); });
  window.addEventListener('site:languagechange', refreshIfChanged);
  new MutationObserver(refreshIfChanged).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  wide.addEventListener('change', readPalette);
  window.addEventListener('site:materialchange', readPalette);
  window.addEventListener('jase:path', () => register(main));
  window.addEventListener('portfolio:welcome-open', () => {
    reset();
    if (motion.matches || navigator.connection?.saveData || !publicPage) return;
    main.querySelectorAll('#home .home-browser-stage :is(' + subjects + ')').forEach(element => {
      if (!eligible.has(element)) return;
      formed.delete(element);
      element.dataset.awaitingGrains = '';
      observer.observe(element);
    });
  });
  window.addEventListener('portfolio:welcome-enter', event => {
    if (blocked()) return;
    cue = event.detail;
    readPalette();
    register(main);
    inView.forEach(queue);
    main.querySelectorAll('#home .home-browser-stage [data-awaiting-grains]').forEach(queue);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) reset();
    else { register(main); inView.forEach(queue); }
  });
  motion.addEventListener('change', () => {
    reset();
    main.querySelectorAll('[data-awaiting-grains]').forEach(el => el.removeAttribute('data-awaiting-grains'));
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})();
