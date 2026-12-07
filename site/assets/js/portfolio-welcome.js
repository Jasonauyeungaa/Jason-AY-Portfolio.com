(() => {
  'use strict';

  const story = window.JASE_STORY;
  const original = document.querySelector('main .home-snapshot-grid');
  const guideLink = document.querySelector('main .hero-jase-link');
  if (!story?.buildTour || !original || !guideLink) return;

  const copy = {
    en: {
      title: 'Welcome to Jason’s portfolio', question: 'What brings you here?',
      skip: 'Skip intro', change: 'Change focus', guide: 'Continue with JASE', route: 'Your visit', browse: 'Browse without a guide'
    },
    'zh-TW': {
      title: '歡迎嚟到 Jason 嘅作品集', question: '今次嚟想了解啲咩？',
      skip: '略過開場', change: '更改方向', guide: '繼續 JASE 導覽', route: '為你揀選', browse: '自行瀏覽'
    },
    'zh-CN': {
      title: '欢迎来到 Jason 的作品集', question: '这次想了解些什么？',
      skip: '跳过开场', change: '更改方向', guide: '继续 JASE 导览', route: '为你挑选', browse: '自行浏览'
    },
    es: {
      title: 'Te doy la bienvenida al portafolio de Jason', question: '¿Qué te trae por aquí?',
      skip: 'Saltar introducción', change: 'Cambiar enfoque', guide: 'Continuar con JASE', route: 'Tu recorrido', browse: 'Explorar sin guía'
    }
  };

  const greeting = {
    en: ['Thanks for visiting', 'Jason can', ['build AI agents', 'automate procurement', 'model aircraft bay allocation'], 'How can I help?', 'Pause motion', 'Play motion'],
    'zh-TW': ['多謝你到訪', 'Jason 可以', ['開發 AI 智能體', '將採購流程自動化', '模擬飛機維修機位分配'], '有咩可以幫你？', '暫停動畫', '播放動畫'],
    'zh-CN': ['感谢你的到访', 'Jason 可以', ['开发 AI 智能体', '将采购流程自动化', '模拟飞机维修机位分配'], '有什么可以帮你？', '暂停动画', '播放动画'],
    es: ['Gracias por tu visita', 'Jason puede', ['crear agentes de IA', 'automatizar compras', 'modelar la asignación de hangares'], '¿Cómo puedo ayudarte?', 'Pausar animación', 'Reproducir animación']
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
  function drawOrb(canvas, artwork, signal) {
    const ctx = canvas.getContext('2d', { colorSpace: matchMedia('(color-gamut: p3)').matches ? 'display-p3' : 'srgb' });
    if (!ctx) {
      artwork.style.opacity = '1';
      return { stop() {}, pulse() {} };
    }
    const small = matchMedia('(max-width: 620px)').matches;
    const size = canvas.width = canvas.height = small ? 600 : 840;
    const scale = size / 600;
    const tau = Math.PI * 2;
    const { sin, cos, pow, random } = Math;
    const light = document.documentElement.dataset.theme === 'light';
    const streams = [
      [2.85, .48, 1.04, '#ff6845'], [4.25, -.36, .94, '#ffb36b'],
      [5.48, .43, 1.02, '#21cbff'], [.43, -.51, .87, '#5781ff'],
      [1.47, .38, 1, '#ad58ff'], [2.18, -.34, .91, '#ff4287']
    ].map(([bearing, speed, radius, color], index) => ({
      bearing, speed, radius,
      color: light ? ['#b62913', '#c15409', '#007eb7', '#204dbd', '#642cac', '#bd1759'][index] : color,
      grains: Array.from({ length: small ? 690 : 1100 }, (_, i) => ({
        phase: random(), lane: (random() - .5) * (i % 5 ? 1 : 4),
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
    let frame = 0, last = 0, t = 0, impulse = 0;
    let cursor = null, burst = null, paused = false;
    const ink = document.createElement('canvas');
    ink.width = 460;
    ink.height = 140;
    const pen = ink.getContext('2d', { willReadFrequently: true });
    function lettering(word) {
      pen.clearRect(0, 0, 460, 140);
      pen.font = 'bold 118px sans-serif';
      pen.textAlign = 'center';
      pen.fillText(word, 230, 112, 434);
      const pixels = pen.getImageData(0, 0, 460, 140).data;
      const dots = [];
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] > 148) dots.push([Math.floor(i / 4) % 460 - 230, Math.floor(i / 1840) - 70]);
      }
      return dots;
    }
    const words = [lettering('JASE'), lettering('AI')];
    const dialog = canvas.closest('dialog');
    function render(now) {
      frame = 0;
      if (signal.aborted || document.hidden) return;
      const quiet = motion.matches || navigator.connection?.saveData;
      if (artwork.style.opacity !== (quiet ? '1' : '0')) artwork.style.opacity = quiet ? '1' : '0';
      if (quiet || paused) return;
      request();
      if (now - last < (small ? 31 : 20)) return;
      const dt = Math.min(.06, (now - last) / 1000);
      last = now;
      t += dt;
      impulse *= Math.exp(-dt * 2.8);
      const cycle = t % 22;
      const shape = Math.floor(cycle / 5.5);
      const step = cycle % 5.5;
      const blend = shape ? smooth(step / 1.7) * smooth((5.5 - step) / 1.7) : 0;
      const word = words[shape === 1 ? 0 : 1];
      const touches = [];
      if (cursor) touches.push(cursor);
      if (burst && t - burst.at < 1.15) {
        const age = (t - burst.at) / 1.15;
        burst.force = 118 * (1 - age) ** 2;
        burst.radius2 = (85 + age * 105) ** 2;
        touches.push(burst);
      }
      let index = 0;
      ctx.setTransform(scale, 0, 0, scale, 300 * scale, 300 * scale);
      ctx.clearRect(-300, -300, 600, 600);
      ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
      for (const { bearing, speed, radius, color, grains } of streams) {
        const inlet = bearing + .63 * sin(t * speed + bearing) + .27 * sin(t * .79 + bearing * 3);
        const turn = Math.sign(speed);
        const pitch = .55 + .38 * sin(t * .68 + bearing * 2);
        const yaw = inlet;
        const ux = cos(yaw), uy = sin(yaw);
        const pressure = 130 * radius + 18 * sin(t * .89 + bearing) + 16 * impulse;
        ctx.fillStyle = color;
        for (const dot of grains) {
          const gathered = smooth((t - dot.delay) / 2.65);
          const phase = (dot.phase + t * dot.rate) % 1;
          const u = phase * (.13 + .87 * gathered);
          const angle = turn * (u * 4.65 - 1.35 + dot.lane * .075);
          const wave = sin(3 * angle + t * 1.26 + bearing);
          const spread = dot.lane * (9 + 14 * (1 + wave)) + 4 * sin(dot.noise + t * 2);
          const inflow = pow(1 - clamp(u * 3.1), 2);
          const r = pressure + 154 * inflow + spread + wave * 16 + 12 * cos(2 * angle - t);
          const x = r * cos(angle);
          const y = r * sin(angle) * cos(pitch) + 26 * sin(angle * 2 + t + bearing);
          const z = sin(angle) * sin(pitch);
          let px = ux * x - uy * y;
          let py = uy * x + ux * y;
          if (blend && word.length) {
            const letter = word[(index++ * 7919) % word.length];
            const path = dot.phase * tau + t * .38;
            const a = shape === 2 ? 180 * sin(path) + spread * .45 : letter[0];
            const b = shape === 2 ? 86 * sin(2 * path) + 9 * cos(t + bearing) + spread * .45 : letter[1];
            const mix = blend * (dot.noise < .48 ? .15 : 1);
            px += (a + sin(dot.noise + t) * 2 - px) * mix;
            py += (b + cos(dot.noise + t) * 2 - py) * mix;
          }
          // Each particle is pushed only inside the brush or the decaying tap wave.
          for (const point of touches) {
            const ax = px - point.x, ay = py - point.y;
            const d2 = ax * ax + ay * ay;
            if (d2 > point.radius2) continue;
            const kick = (1 - d2 / point.radius2) ** 2 * point.force * (1 + .25 * sin(dot.noise)) / Math.sqrt(1 + d2);
            px += ax * kick;
            py += ay * kick;
          }
          const intensity = smooth(phase * 9) * smooth((1 - phase) * 5) * smooth((t - dot.delay + .32) * 2);
          const fade = smooth((297 - Math.hypot(px, py)) / 60) * smooth((226 - py) / 48);
          const luminosity = intensity * fade * (.77 + .22 * z) * (.83 + .17 * cos(dot.noise + t * 3));
          if (luminosity < .015) continue;
          ctx.globalAlpha = luminosity;
          const point = dot.weight * (1.27 + .38 * z + impulse * .4);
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
    function pulse() { impulse = 1; request(); }
    function steer(event) {
      const box = canvas.getBoundingClientRect();
      cursor = { x: (event.clientX - box.left) * 600 / box.width - 300,
        y: (event.clientY - box.top) * 600 / box.height - 300, radius2: 4800, force: 35 };
    }
    canvas.addEventListener('pointermove', steer, { passive: true, signal });
    canvas.addEventListener('pointerleave', () => { cursor = null; }, { signal });
    canvas.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') cursor = null; }, { signal });
    dialog.addEventListener('pointerdown', event => {
      if (event.button || paused || motion.matches || navigator.connection?.saveData || event.target.closest('button,a')) return;
      if (dialog.querySelectorAll('.arrival-mote').length >= 128) return;
      steer(event);
      if (Math.hypot(cursor.x, cursor.y) < 213) {
        burst = { ...cursor, at: t };
        return;
      }
      cursor = null;
      const box = canvas.getBoundingClientRect();
      const dx = box.left + box.width / 2 - event.clientX;
      const dy = box.top + box.height / 2 - event.clientY;
      for (let i = 0; i < 32; i++) {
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
    }, { passive: true, signal });
    document.addEventListener('visibilitychange', request, { signal });
    motion.addEventListener('change', request, { signal });
    request();
    return { stop() { cancelAnimationFrame(frame); }, pulse, pause(value) { paused = value; request(); } };
  }

  function open() {
    if (dialogOpen || !window.HTMLDialogElement?.prototype.showModal) return;
    const labels = localize(copy);
    const jase = localize(story.ui);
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
    const prompt = node('p', 'arrival-prompt', labels.question);
    prompt.id = 'arrivalPrompt';
    const options = node('div', 'arrival-options');
    const back = button(jase.previous, () => ask(''), 'arrival-back');
    const skip = button(labels.skip, () => enter('skipped'), 'arrival-skip');
    const [thanks, prefix, examples, help, pauseText, playText] = localize(greeting);
    const clock = node('div', 'arrival-clock');
    const format = new Intl.DateTimeFormat(language(), { hour: '2-digit', minute: '2-digit' });
    function tick() { clock.textContent = 'JASE  ·  ' + format.format(new Date()) + '  ·  ' + thanks; }
    tick();
    const skill = node('div', 'arrival-skill', prefix + ' ');
    const accent = node('em', '', examples[0]);
    skill.append(accent);
    prompt.textContent = help;
    let paused = false;
    const pause = button(pauseText, () => {
      paused = !paused;
      pause.textContent = paused ? playText : pauseText;
      orb.pause?.(paused);
      dialog.getAnimations({ subtree: true }).filter(a => a.effect?.target?.classList.contains('arrival-mote'))
        .forEach(a => paused ? a.pause() : a.play());
    }, 'arrival-pause');
    pause.hidden = motion.matches || navigator.connection?.saveData || false;
    introduction.append(clock, heading, skill, prompt, options, back);
    container.append(pause);
    container.append(visual, introduction, skip);
    dialog.setAttribute('aria-labelledby', heading.id);
    dialog.setAttribute('aria-describedby', prompt.id);
    dialog.append(container);
    document.body.append(dialog);
    dialogOpen = true;
    // Give the modal its accessible name before it takes focus.
    heading.textContent = labels.title;
    window.dispatchEvent(new Event('portfolio:welcome-open'));
    dialog.showModal();
    const events = new AbortController();
    const orb = drawOrb(canvas, artwork, events.signal);
    let departure = null;
    let example = 0;
    const clockTimer = setInterval(tick, 15000);
    const wordTimer = setInterval(() => {
      if (document.hidden || paused || motion.matches || navigator.connection?.saveData) return;
      example = (example + 1) % examples.length;
      accent.textContent = examples[example];
      accent.dataset.style = String(example);
      accent.animate([{ opacity: .25, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 470 });
    }, 5500);

    function ask(purpose) {
      heading.textContent = purpose ? jase.visitPrompt : labels.title;
      prompt.hidden = Boolean(purpose);
      const choices = purpose ? focusOptions : purposeOptions;
      options.replaceChildren(...choices.map(([id, label]) => button(jase[label], () => {
        if (!purpose) {
          orb.pulse();
          ask(id);
        } else {
          save({ purpose, focus: id });
          showPath();
          enter('selected');
        }
      })));
      back.hidden = !purpose;
      heading.focus({ preventScroll: true });
    }

    function enter(reason) {
      if (departure) return;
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
      clearInterval(wordTimer);
      orb.stop();
      events.abort();
      dialog.remove();
      dialogOpen = false;
      if (!visit) save({ skipped: true });
      const name = document.querySelector('.home-browser-copy h1');
      if (name && (!returnFocus || returnFocus === document.body)) {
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
      !location.hash && !params.has('contact') && !scrollY) open();
})();
