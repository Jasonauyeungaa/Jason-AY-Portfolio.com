(() => {
  'use strict';

  const story = window.JASE_STORY;
  const original = document.querySelector('main .home-snapshot-grid');
  const guideLink = document.querySelector('main .hero-jase-link');
  if (!story?.buildTour || !original || !guideLink) return;

  const copy = {
    en: {
      title: 'Jason Au‑Yeung', specialty: 'AI engineering · Operations automation', projects: 'View projects', question: 'What brings you here?',
      skip: 'Skip intro', change: 'Change focus', guide: 'Continue with JASE', route: 'Your visit', browse: 'Browse without a guide'
    },
    'zh-TW': {
      title: 'Jason Au‑Yeung', specialty: 'AI 工程 · 營運自動化', projects: '直接睇作品', question: '今次嚟想了解啲咩？',
      skip: '略過開場', change: '更改方向', guide: '繼續 JASE 導覽', route: '為你揀選', browse: '自行瀏覽'
    },
    'zh-CN': {
      title: 'Jason Au‑Yeung', specialty: 'AI 工程 · 运营自动化', projects: '直接看项目', question: '这次想了解些什么？',
      skip: '跳过开场', change: '更改方向', guide: '继续 JASE 导览', route: '为你挑选', browse: '自行浏览'
    },
    es: {
      title: 'Jason Au‑Yeung', specialty: 'Ingeniería de IA · Automatización de procesos', projects: 'Ver proyectos', question: '¿Qué te trae por aquí?',
      skip: 'Saltar introducción', change: 'Cambiar enfoque', guide: 'Continuar con JASE', route: 'Tu recorrido', browse: 'Explorar sin guía'
    }
  };

  const exampleSeconds = 7.5;
  const greeting = {
    en: [['Good morning', 'Good afternoon', 'Good evening'], 'I can show you', ['how Jason builds AI agents.', 'his work in aviation.', 'how he automates procurement.', 'what he’s building at C4T Labs.', 'his team’s AWS hackathon project.'], 'What brings you here?', 'Pause motion', 'Play motion'],
    'zh-TW': [['早晨', '午安', '晚上好'], '我可以帶你睇', ['Jason 點樣開發 AI 助手。', '佢喺航空業做過嘅項目。', '佢點樣將採購流程自動化。', '佢喺 C4T Labs 做緊啲咩。', '佢哋團隊嘅 AWS 比賽作品。'], '你今次想了解啲咩？', '暫停動畫', '播放動畫'],
    'zh-CN': [['早上好', '下午好', '晚上好'], '我可以带你了解', ['Jason 如何开发 AI 助手。', '他的航空项目。', '他如何实现采购自动化。', '他在 C4T Labs 的工作。', '他团队的 AWS 比赛作品。'], '你想了解什么？', '暂停动画', '播放动画'],
    es: [['Buenos días', 'Buenas tardes', 'Buenas noches'], 'Te puedo enseñar', ['cómo Jason crea agentes de IA.', 'sus proyectos de aviación.', 'cómo automatiza las compras.', 'su trabajo en C4T Labs.', 'su proyecto del hackatón de AWS.'], '¿Qué te trae por aquí?', 'Pausar animación', 'Reproducir animación']
  };

  const key = 'jase:visit-v1';
  const motion = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const language = () => document.documentElement.lang === 'zh-HK' ? 'zh-TW' : document.documentElement.lang;
  const localize = entry => typeof entry === 'string' ? entry : entry[language()] || entry.en;
  const focusOptions = [['engineering', 'visitEngineering'], ['operations', 'visitOperations'], ['startup', 'visitStartup']];
  const purposeOptions = [['hiring', 'visitHiring'], ['explore', 'visitExplore']];
  const valid = value => purposeOptions.some(([id]) => id === value?.purpose) && focusOptions.some(([id]) => id === value?.focus);
  const path = node('nav', 'visit-path');
  original.after(path);
  let visit = null;
  let dialogOpen = false;
  try { visit = JSON.parse(sessionStorage.getItem(key)); } catch { /* Session storage is optional. */ }

  function node(tag, className, label) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (label) el.textContent = label;
    return el;
  }

  function save(value) {
    visit = value;
    window.dispatchEvent(new CustomEvent('site:visitchange', { detail: value }));
    const root = document.documentElement;
    window.JasonRuntimePrefs.applyMaterial(root.dataset.accentChoice, root.dataset.glassChoice, value.focus || '');
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* The current page can still personalize. */ }
  }

  function button(label, onClick, className) {
    const el = node('button', className, label);
    el.type = 'button';
    el.addEventListener('click', onClick);
    return el;
  }

  function showPath() {
    const labels = localize(copy);
    const jase = localize(story.ui);
    path.replaceChildren();
    path.hidden = !valid(visit);
    original.hidden = !path.hidden;
    if (path.hidden) {
      guideLink.href = 'jase.html';
      return;
    }

    const { purpose, focus } = visit;
    const topic = focusOptions.find(([id]) => id === focus)[1];
    path.setAttribute('aria-label', labels.route);
    const list = node('ol');
    const linked = new Set();
    for (const id of story.buildTour({ purpose, focus })) {
      const card = story.nodes[id]?.card;
      if (!card?.link || id === 'contact' || id === 'profile' || linked.has(card.link) || linked.size === 3) continue;
      linked.add(card.link);
      const item = node('li');
      const link = node('a');
      link.href = card.link.replace(/^index\.html#/, '#');
      const title = id === 'handsel' ? 'Handsel · HKSTP Ideation' : localize(card.title);
      link.append(node('small', '', localize(card.eyebrow)), node('strong', '', title + ' ↗'));
      item.append(link);
      list.append(item);
    }
    const tools = node('div', 'visit-tools');
    const guide = node('a', '', labels.guide + ' →');
    guide.href = guideLink.href = 'jase.html?' + new URLSearchParams({ purpose, focus });
    tools.append(guide, button(labels.change, open), button(labels.browse, () => {
      save({ skipped: true });
      showPath();
      guideLink.focus();
    }));
    path.append(node('small', '', labels.route), node('h2', '', jase[topic]), list, tools);
    window.dispatchEvent(new Event('jase:path'));
  }

  // Each current has its own arrival direction, depth, speed and turning radius.
  // Density along those moving paths creates the highlights. There is no solid surface.
  function drawOrb(canvas, artwork, signal, describe) {
    const ctx = canvas.getContext('2d', { colorSpace: matchMedia('(color-gamut: p3)').matches ? 'display-p3' : 'srgb' });
    if (!ctx) {
      artwork.style.opacity = '1';
      return { stop() {} };
    }
    const budgets = { low: 380, balanced: 620, full: 1100 };
    const initialQuality = document.documentElement.dataset.quality;
    const size = canvas.width = canvas.height = initialQuality === 'full' ? 840 : 560;
    const scale = size / 600;
    const tau = Math.PI * 2;
    const { sin, cos, pow, random } = Math;
    const daylight = ['#b62913', '#c15409', '#007eb7', '#204dbd', '#642cac', '#bd1759'];
    const streams = [
      [2.85, .48, 1.04, '#ff6845'], [4.25, -.36, .94, '#ffb36b'],
      [5.48, .43, 1.02, '#21cbff'], [.43, -.51, .87, '#5781ff'],
      [1.47, .38, 1, '#ad58ff'], [2.18, -.34, .91, '#ff4287']
    ].map(([bearing, speed, radius, color], index) => ({
      bearing, speed, radius,
      color, dayColor: daylight[index],
      grains: Array.from({ length: Math.ceil(budgets[initialQuality]*1.5) }, (_, i) => ({
        dx: 0, dy: 0, volume: {}, phase: random(), lane: (random() - .5) * (i % 5 ? 1 : 4),
        noise: random() * tau, rate: .082 + random() * .065,
        weight: i % 12 ? .85 + random() : 2.5, white: i % 8 === 0,
        delay: random() * .92 + index * .095
      }))
    }));
    const haze = document.createElement('canvas');
    haze.width = haze.height = 58;
    const glow = haze.getContext('2d');
    const clamp = x => Math.min(1, Math.max(0, x));
    const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
    let frame = 0, last = 0, t = 0;
    let cursor = null, paused = false;
    const ink = document.createElement('canvas');
    ink.width = 460;
    ink.height = 140;
    const pen = ink.getContext('2d', { willReadFrequently: true });
    function lettering(word) {
      pen.clearRect(0, 0, 460, 140);
      pen.font = '650 112px system-ui, sans-serif';
      const width = pen.measureText(word).width;
      if (width > 422) pen.font = '650 ' + 112 * 422 / width + 'px system-ui, sans-serif';
      pen.textBaseline = 'middle';
      pen.textAlign = 'center';
      pen.fillText(word, 230, 68, 434);
      const pixels = pen.getImageData(0, 0, 460, 140).data;
      const dots = [];
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] > 148) dots.push([Math.floor(i / 4) % 460 - 230, Math.floor(i / 1840) - 70]);
      }
      return dots;
    }
    // Keep the signature legible. Only a visitor's choice changes its shape.
    const words = new Map();
    const replies = { hiring: ['flight',1], explore: ['knot',2], engineering: ['AWS',4], operations: ['SF',2], startup: ['C4T',3] };
    let held = null, nextFeed = 0, cycle = 0, energy = 0, response = null;
    function respond(choice) {
      // Retarget the visible formation, even if the previous choice is still forming.
      if (!response && !replies[choice]) return;
      for (const stream of streams) for (const dot of stream.grains) {
        dot.startX = dot.x;
        dot.startY = dot.y;
        dot.startZ = dot.z;
      }
      transitionAt = t;
      response = replies[choice] || null;
      cycle = 0;
      describe(response?.[1] ?? 0);
      request();
    }
    let transitionAt = -10;
    const projected = [0,0];
    function formation(dot,type,i,yaw,pitch) {
      const [x,y,z] = dot.volume[type] ||= window.jaseGrain(type,i);
      const right = x*yaw.c+z*yaw.s, depth = z*yaw.c-x*yaw.s;
      const up = y*pitch.c-depth*pitch.s;
      projected[2] = depth*pitch.c+y*pitch.s;
      const scale = 101/(1-projected[2]*.113);
      projected[0] = (right*.96-up*.28)*scale;
      projected[1] = -(up*.96+right*.28)*scale;
      return projected;
    }
    const dialog = canvas.closest('dialog');
    function render(now) {
      frame = 0;
      if (signal.aborted || document.hidden) return;
      const quiet = motion.matches || navigator.connection?.saveData;
      if (artwork.style.opacity !== (quiet ? '1' : '0')) artwork.style.opacity = quiet ? '1' : '0';
      if (quiet || paused) return;
      request();
      const quality = document.documentElement.dataset.quality;
      // Avoid alternating long and short frames near the display's refresh rate.
      const interval = 1000 / ({low: 20, balanced: 30, full: 60}[quality] || 30);
      if (now - last < interval - 1.5) return;
      const dt = Math.min(.06, (now - last) / 1000);
      last = now;
      t += dt;
      if (held && t >= nextFeed) feed();
      energy *= Math.exp(-dt * (held ? .025 : .105));
      if (!held && !response) cycle += dt;
      const shape = response?.[0] ?? 'JASE';
      if (!response) describe(Math.floor(cycle / exampleSeconds), cycle % exampleSeconds);
      if (canvas.dataset.shape !== shape) canvas.dataset.shape = shape;
      const travel = (t-transitionAt) / (dialog.dataset.selected ? .9 : 1.35);
      const blend = response ? 1 : smooth(t / 1.55);
      if (shape === shape.toUpperCase() && !words.has(shape)) words.set(shape, lettering(shape));
      const charge = Math.round(energy * 100);
      if (canvas.dataset.charge !== String(charge)) canvas.dataset.charge = String(charge);
      const word = words.get(shape);
      const axis = angle => ({s:sin(angle),c:cos(angle)});
      const modelYaw = axis(.45*sin(t*.44)), modelPitch=axis(.2*cos(t*.52));
      const touches = cursor && !held ? [cursor] : [];
      ctx.setTransform(scale, 0, 0, scale, 300 * scale, 300 * scale);
      ctx.clearRect(-300, -300, 600, 600);
      const light = document.documentElement.dataset.theme === 'light';
      ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
      // Every visible grain participates in the same formation, including new arrivals.
      for (const [lane, stream] of streams.entries()) {
        const { bearing, speed, radius, grains } = stream;
        const color = light ? stream.dayColor : stream.color;
        const inlet = bearing + .63 * sin(t * speed + bearing) + .27 * sin(t * .79 + bearing * 3);
        const turn = Math.sign(speed);
        const pitch = .55 + .38 * sin(t * .68 + bearing * 2);
        const yaw = inlet;
        const ux = cos(yaw), uy = sin(yaw);
        const pressure = (130 - energy*19) * radius + 15 * sin(t * .89 + bearing);
        const base = budgets[quality];
        const count = Math.min(grains.length, base + Math.ceil(energy * base * .5));
        ctx.fillStyle = color;
        for (let i = 0; i < count; i++) {
          const dot = grains[i];
          const gathered = smooth((t - dot.delay * .55 + .65) / 2.15);
          const phase = (dot.phase + t * dot.rate) % 1;
          const u = phase * (.13 + .87 * gathered);
          const angle = turn * (u * 4.65 - 1.35 + dot.lane * .075);
          const wave = sin(3 * angle + t * 1.26 + bearing);
          const spread = dot.lane * (9 + 14 * (1 + wave)) + 4 * sin(dot.noise + t * 2);
          const inflow = pow(1 - clamp(u * 3.1), 2);
          const r = pressure + 154 * inflow + spread + wave * 16 + 12 * cos(2 * angle - t);
          const x = r * cos(angle);
          const y = r * sin(angle) * cos(pitch) + 26 * sin(angle * 2 + t + bearing);
          let z = sin(angle) * sin(pitch);
          // Nearer grains travel farther across the orb as the visitor steers.
          const depth = (1 - blend) * z * .19;
          let px = (ux * x - uy * y) * (1 + depth);
          let py = (uy * x + ux * y) * (1 + depth);
          if (blend) {
            const target = word?.length ? word[((i * streams.length + lane) * 7919) % word.length] : formation(dot,shape,i,modelYaw,modelPitch);
            if (!word) z += (target[2]*.62-z)*blend;
            // A few grains at a time leave the lettering and rejoin it.
            const drift = Math.max(0, 1 - Math.abs(phase - .5) * 12);
            const mix = blend * (1 - smooth(drift) * (.34 + energy * .28));
            px += (target[0] + sin(dot.noise+t*.7)*1.25 - px) * mix;
            py += (target[1] + cos(dot.noise+t*.7)*1.25 - py) * mix;
          }
          if (travel < 1 && dot.startX != null) {
            const mix = smooth((travel - dot.delay * .08) / .88);
            const arc = 4 * mix * (1 - mix) * sin(dot.noise) * 12;
            px = dot.startX + (px-dot.startX)*mix + arc*uy;
            py = dot.startY + (py-dot.startY)*mix - arc*ux;
            z = dot.startZ + (z-dot.startZ)*mix;
          }
          dot.x = px;
          dot.y = py;
          dot.z = z;
          // Newly charged grains travel from the pointer into their own moving 3D targets.
          const flight = dot.arrivedAt == null ? 1 : smooth((t-dot.arrivedAt)/(.58 + .24*dot.phase));
          if (flight < 1) {
            const bend = 4 * flight * (1-flight) * sin(dot.noise) * 49;
            px = dot.fromX + (px-dot.fromX)*flight + bend*uy;
            py = dot.fromY + (py-dot.fromY)*flight - bend*ux;
          }
          // Hover leaves a small wake while a press draws grains inwards.
          let pushX = 0, pushY = 0;
          for (const point of touches) {
            const ax = px - point.x, ay = py - point.y;
            const d2 = ax * ax + ay * ay;
            if (d2 > point.radius2) continue;
            const kick = (1 - d2 / point.radius2) ** 2 * point.force * (.9 + .38 * sin(dot.noise)) / Math.sqrt(1 + d2);
            const swirl = .39 * sin(dot.noise + t * 6);
            pushX += (ax - ay*swirl) * kick;
            pushY += (ay + ax*swirl) * kick;
          }
          const follow = pushX || pushY ? Math.min(1,dt*22) : Math.min(1,dt*5);
          dot.dx += (pushX-dot.dx)*follow;
          dot.dy += (pushY-dot.dy)*follow;
          px += dot.dx;
          py += dot.dy;
          const intensity = flight < 1 ? .88 : smooth(phase * 9) * smooth((1 - phase) * 5) * smooth((t - dot.delay*.55 + .32) * 2);
          const fade = smooth((297 - Math.hypot(px, py)) / 60) * smooth((226 - py) / 48);
          const luminosity = intensity * fade * (.68 + .32 * z) * (.83 + .17 * cos(dot.noise + t * 1.3));
          if (luminosity < .015) continue;
          ctx.globalAlpha = Math.min(1, luminosity * (.78 + energy*.48));
          const point = dot.weight * (1.29 + .54 * z + energy*.22);
          if (dot.white) ctx.fillStyle = light ? '#29224c' : '#fff9ea';
          ctx.fillRect(px, py, point, point);
          if (dot.white) ctx.fillStyle = color;
        }
      }
      // Bloom is derived only from the light emitted this frame.
      glow.imageSmoothingQuality = 'high';
      glow.clearRect(0, 0, 58, 58);
      glow.drawImage(canvas, 0, 0, 58, 58);
      ctx.globalAlpha = 1;
      ctx.drawImage(haze, -300, -300, 600, 600);
      ctx.globalAlpha = 1;
    }
    function request() {
      if (!frame && !signal.aborted) frame = requestAnimationFrame(render);
    }
    function steer(event) {
      const box = canvas.getBoundingClientRect();
      cursor = { x: (event.clientX - box.left) * 600 / box.width - 300,
        y: (event.clientY - box.top) * 600 / box.height - 300, radius2: 9400, force: 64 };
    }
    function feed(first = false) {
      nextFeed = t + .14;
      const before = energy;
      energy = Math.min(1,energy+(first ? .18:.055));
      const base = budgets[document.documentElement.dataset.quality];
      for (const {grains} of streams) {
        const end = Math.min(grains.length,base+Math.ceil(energy*base*.5));
        for (let i=base+Math.ceil(before*base*.5); i<end; i++) {
          const dot = grains[i];
          dot.fromX = cursor.x + 7*cos(dot.noise);
          dot.fromY = cursor.y + 7*sin(dot.noise);
          dot.arrivedAt = t;
        }
      }
      if (Math.hypot(cursor.x,cursor.y) < 275) return;
      const event = held;
      if (dialog.querySelectorAll('.arrival-mote').length >= 56) return;
      const box = canvas.getBoundingClientRect();
      const dx = box.left + box.width / 2 - event.clientX;
      const dy = box.top + box.height / 2 - event.clientY;
      for (let i = 0; i < (first ? 18 : 4); i++) {
        const mote = node('i', 'arrival-mote');
        mote.style.left = event.clientX + 'px';
        mote.style.top = event.clientY + 'px';
        mote.style.color = streams[i % 6].color;
        dialog.append(mote);
        const flight = mote.animate([
          { transform: 'translate(0,0)', opacity: 1 },
          { transform: 'translate(' + (dx * .3 + sin(i) * 42) + 'px,' + (dy * .3 + cos(i) * 42) + 'px)', opacity: .95, offset: .42 },
          { transform: 'translate(' + (dx + sin(i) * 35) + 'px,' + (dy + cos(i) * 35) + 'px)', opacity: 0 }
        ], { duration: 850 + i * 11, easing: 'ease-in-out' });
        flight.onfinish = () => mote.remove();
      }
    }
    function release(event) {
      if (event?.pointerId != null && event.pointerId !== held?.pointerId) return;
      held = cursor = null;
    }
    dialog.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button || paused || motion.matches || navigator.connection?.saveData ||
          event.target.closest('button,a,input,select,.appearance-panel')) return;
      held = event;
      steer(event);
      try { event.target.setPointerCapture?.(event.pointerId); } catch (_) { /* dialog covers the viewport */ }
      feed(true);
    }, {signal});
    dialog.addEventListener('pointermove', event => {
      if (!event.isPrimary || paused || motion.matches) return;
      if (held?.pointerId === event.pointerId) held = event;
      if (held || event.target === canvas) steer(event);
      else cursor = null;
    }, {passive:true,signal});
    for (const type of ['pointerup','pointercancel','lostpointercapture']) dialog.addEventListener(type,release,{signal});
    dialog.addEventListener('pointerleave', () => { if (!held) cursor = null; }, {signal});
    window.addEventListener('blur',release,{signal});
    document.addEventListener('visibilitychange', () => { release(); request(); }, {signal});
    motion.addEventListener('change', () => {
      release();
      if (motion.matches) {
        dialog.querySelectorAll('.arrival-mote').forEach(mote => mote.remove());
        dialog.querySelector('#arrivalSkill em').style.opacity = '';
      }
      request();
    }, {signal});
    request();
    return { stop() { cancelAnimationFrame(frame); }, respond, pause(value) { paused = value; release(); request(); } };
  }

  function open() {
    if (dialogOpen || !window.HTMLDialogElement?.prototype.showModal) return;
    let labels = localize(copy);
    let jase = localize(story.ui);
    const returnFocus = document.activeElement;
    const dialog = node('dialog', 'jase-arrival');
    const container = node('div', 'arrival-body');
    const visual = node('div', 'arrival-visual');
    visual.setAttribute('aria-hidden', 'true');
    const canvas = node('canvas', 'arrival-particles');
    const artwork = node('img', 'arrival-art');
    artwork.alt = '';
    artwork.decoding = 'async';
    artwork.src = 'assets/images/interface/welcome-orb.jpg?v=20261207cinema';
    visual.append(artwork, canvas);

    const introduction = node('div', 'arrival-copy');
    const heading = node('h2', 'arrival-title');
    heading.id = 'arrivalQuestion';
    heading.tabIndex = -1;
    const specialty = node('p', 'arrival-specialty', labels.specialty);
    const projects = node('a', 'arrival-projects', labels.projects);
    projects.href = '#projects';
    projects.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      enter('projects');
    });
    const prompt = node('p', 'arrival-prompt', labels.question);
    prompt.id = 'arrivalPrompt';
    const options = node('div', 'arrival-options');
    const back = button(jase.previous, () => ask(''), 'arrival-back');
    const skip = button(labels.skip, () => enter('skipped'), 'arrival-skip');
    let [salutations, prefix, examples, help, pauseText, playText] = localize(greeting);
    const clock = node('div', 'arrival-clock');
    let format = new Intl.DateTimeFormat(language(), { hour: '2-digit', minute: '2-digit' });
    function tick() {
      const now = new Date();
      const h = now.getHours();
      clock.textContent = salutations[h < 5 || h >= 18 ? 2 : h < 12 ? 0 : 1] + '  ·  ' + format.format(now);
    }
    tick();
    const skill = node('div', 'arrival-skill', prefix + ' ');
    skill.id = 'arrivalSkill';
    const accent = node('em', '', examples[0]);
    accent.dataset.style = '0';
    skill.append(accent);
    prompt.textContent = help;
    let paused = false;
    const pause = button(pauseText, () => {
      paused = !paused;
      dialog.toggleAttribute('data-paused', paused);
      pause.textContent = paused ? playText : pauseText;
      orb.pause?.(paused);
      dialog.getAnimations({ subtree: true }).filter(a => a.effect?.target === accent || a.effect?.target?.classList.contains('arrival-mote'))
        .forEach(a => paused ? a.pause() : a.play());
    }, 'arrival-pause');
    pause.hidden = motion.matches || navigator.connection?.saveData || false;
    introduction.append(clock, heading, specialty, skill, prompt, options, projects, back);
    container.append(pause);
    container.append(visual, introduction, skip);
    dialog.setAttribute('aria-labelledby', heading.id);
    dialog.setAttribute('aria-describedby', 'arrivalSkill arrivalPrompt');
    dialog.append(container);
    document.body.append(dialog);
    dialogOpen = true;
    // Give the modal its accessible name before it takes focus.
    heading.textContent = labels.title;
    window.dispatchEvent(new Event('portfolio:welcome-open'));
    dialog.showModal();
    const events = new AbortController();
    if (!navigator.connection?.saveData) dialog.classList.add('arrival-drift');
    window.mountJaseSky?.(dialog, events.signal);
    motion.addEventListener('change', () => {
      pause.hidden = motion.matches || navigator.connection?.saveData || false;
    }, {signal: events.signal});
    let example = 0;
    const orb = drawOrb(canvas, artwork, events.signal, describe);
    let departure = null;
    const clockTimer = setInterval(tick, 15000);
    function describe(index, elapsed = 0) {
      const topic = index % examples.length;
      // Let the old example recede before changing type. Pause freezes this clock.
      const outgoing = elapsed > exampleSeconds - .42;
      if (outgoing || accent.style.opacity) {
        accent.style.opacity = outgoing ? String(.35 + .65 * (exampleSeconds - elapsed) / .42) : '';
      }
      if (topic === example) return;
      example = topic;
      accent.textContent = examples[example];
      accent.dataset.style = String(example);
      if (paused || motion.matches || navigator.connection?.saveData) return;
      accent.getAnimations().forEach(animation => animation.cancel());
      accent.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 680, easing: 'ease-out' });
    }

    let selectedPurpose = '';
    window.addEventListener('site:languagechange', () => {
      labels = localize(copy);
      jase = localize(story.ui);
      [salutations, prefix, examples, help, pauseText, playText] = localize(greeting);
      format = new Intl.DateTimeFormat(language(), { hour: '2-digit', minute: '2-digit' });
      tick();
      accent.textContent = examples[example];
      skill.replaceChildren(prefix + ' ', accent);
      pause.textContent = paused ? playText : pauseText;
      skip.textContent = labels.skip;
      specialty.textContent = labels.specialty;
      projects.textContent = labels.projects;
      back.textContent = jase.previous;
      prompt.textContent = help;
      ask(selectedPurpose);
    }, { signal: events.signal });
    function ask(purpose) {
      selectedPurpose = purpose;
      heading.textContent = purpose ? jase[purpose === 'hiring' ? 'hiringPrompt' : 'explorePrompt'] : labels.title;
      if (!purpose) orb.respond?.('');
      prompt.hidden = specialty.hidden = projects.hidden = Boolean(purpose);
      const choices = purpose ? focusOptions : purposeOptions;
      options.replaceChildren(...choices.map(([id, label]) => button(jase[label], () => {
        if (!purpose) {
          orb.respond?.(id);
          ask(id);
        } else {
          if (departure || dialog.dataset.selected) return;
          dialog.dataset.selected = id;
          orb.respond?.(id);
          save({ purpose, focus: id });
          showPath();
          if (paused || motion.matches || navigator.connection?.saveData) enter('selected');
          else {
            options.querySelectorAll('button').forEach(el => { el.disabled = true; });
            back.hidden = true;
            heading.textContent = jase[label];
            setTimeout(() => { if (dialog.open) enter('selected'); }, 1090);
          }
        }
      })));
      back.hidden = !purpose;
      heading.focus({ preventScroll: true });
    }

    function enter(reason) {
      if (departure) return;
      window.dispatchEvent(new Event('portfolio:welcome-leaving'));
      const box = visual.getBoundingClientRect();
      departure = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      if (motion.matches || navigator.connection?.saveData) dialog.close(reason);
      else {
        dialog.classList.add('is-departing');
        setTimeout(() => dialog.close(reason), 290);
      }
    }

    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      enter('skipped');
    });
    dialog.addEventListener('close', () => {
      clearInterval(clockTimer);
      orb.stop();
      events.abort();
      dialog.remove();
      dialogOpen = false;
      if (!visit) save({ skipped: true });
      const name = document.querySelector('.home-browser-copy h1');
      if (dialog.returnValue === 'projects') {
        const target = document.getElementById('project-heading');
        history.replaceState(history.state, '', '#projects');
        document.getElementById('projects').scrollIntoView({ behavior: 'instant' });
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      } else if (name && (!returnFocus || returnFocus === document.body)) {
        name.tabIndex = -1;
        name.focus({ preventScroll: true });
      } else if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      else path.querySelector('a')?.focus({ preventScroll: true });
      window.dispatchEvent(new CustomEvent('portfolio:welcome-enter', { detail: departure }));
    }, { once: true });
    ask('');
  }

  showPath();
  window.addEventListener('site:languagechange', showPath);
  window.addEventListener('site:localdataclear', () => {
    try { sessionStorage.removeItem(key); } catch { /* Session storage is optional. */ }
    visit = null;
    showPath();
  });

  const navigation = performance.getEntriesByType('navigation')[0];
  const params = new URLSearchParams(location.search);
  const fresh = !visit && !document.referrer.startsWith(new URL('./', location.href).href);
  const replay = params.get('intro') === '1';
  if ((replay || fresh) && (!navigation || navigation.type === 'navigate') &&
      !location.hash && !params.has('contact')) {
    const greetAtTop = () => { if (!scrollY) open(); };
    if (document.readyState === 'complete') greetAtTop();
    else window.addEventListener('load', greetAtTop, { once: true });
  }
})();
