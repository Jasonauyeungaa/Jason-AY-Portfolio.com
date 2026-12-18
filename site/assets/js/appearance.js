// The same dialog is reachable from the portfolio header and the first-visit intro.
(() => {
  const root = document.documentElement;
  const copy = {
    en: ['Settings', 'Language', 'Appearance', 'Dark', 'Light', 'Accent', 'Follow visit', 'Ocean', 'Jade', 'Amber', 'Liquid glass', 'Off', 'Medium', 'High', 'Preview', 'Close', 'Match this device', 'Choose my visit route'],
    'zh-TW': ['設定', '語言', '外觀', '深色', '淺色', '重點色', '跟隨參觀路線', '海藍', '翡翠綠', '琥珀', '液態玻璃', '關閉', '中等', '高', '效果預覽', '關閉設定', '按裝置自動調節', '選擇參觀路線'],
    'zh-CN': ['设置', '语言', '外观', '深色', '浅色', '强调色', '跟随参观路线', '海蓝', '翡翠绿', '琥珀', '液态玻璃', '关闭', '中等', '高', '效果预览', '关闭设置', '按设备自动调节', '选择参观路线'],
    es: ['Ajustes', 'Idioma', 'Apariencia', 'Oscura', 'Clara', 'Acento', 'Según la visita', 'Océano', 'Jade', 'Ámbar', 'Cristal líquido', 'Sin efecto', 'Medio', 'Alto', 'Vista previa', 'Cerrar', 'Adaptar al dispositivo', 'Elegir mi recorrido']
  };
  const levels = ['off', 'medium', 'high'];
  const header = document.querySelector('.site-header-controls, .lab-actions') || document.body;
  const dialog = document.createElement('dialog');
  dialog.className = 'appearance-panel';
  dialog.id = 'appearancePanel';
  dialog.setAttribute('aria-labelledby', 'appearanceTitle');
  dialog.innerHTML = `
    <header><h2 id="appearanceTitle"></h2><button type="button" class="appearance-close">×</button></header>
    <div class="appearance-preview" aria-hidden="true"><span class="appearance-lens">JASE Dot</span></div>
    <div class="appearance-fields">
      <label><span></span><select name="language"><option value="en">English</option><option value="zh-TW">繁體中文</option><option value="zh-CN">简体中文</option><option value="es">Español</option></select></label>
      <label><span></span><select name="theme"><option value="dark"></option><option value="light"></option></select></label>
      <label><span></span><select name="accent"><option value="auto"></option><option value="ocean"></option><option value="jade"></option><option value="amber"></option></select></label>
      <label class="appearance-glass"><span></span><output for="appearanceLevel"></output><input id="appearanceLevel" type="range" min="0" max="2" step="1"><small aria-hidden="true"></small></label>
      <label class="appearance-auto"><span></span><input type="checkbox" name="autoGlass"></label>
    </div><a class="appearance-route"></a>`;
  document.body.append(dialog);
  const [language, theme, accent] = dialog.querySelectorAll('select');
  const range = dialog.querySelector('input');
  const autoGlass = dialog.querySelector('[name=autoGlass]');
  const route = dialog.querySelector('.appearance-route');
  route.href = (document.body.dataset.page === 'not-found' ? 'site/' : '') + 'index.html?intro=1';
  const close = dialog.querySelector('.appearance-close');
  // Refract a small local scene only when the panel level changes.
  const preview = dialog.querySelector('.appearance-preview');
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 220;
  preview.prepend(canvas);
  function renderPreview(level) {
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0,0,640,170);
    ['#231820','#c66c4e','#ffd4a2','#573a59','#307968','#111419'].forEach((c,i)=>gradient.addColorStop(i/5,c));
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,640,220);
    ctx.fillStyle = '#ffffff62';
    ctx.font = 'bold 164px system-ui';
    ctx.fillText('JASE',94,174);
    for (let i=0;i<12;i++) {
      ctx.beginPath();
      ctx.moveTo(0,100+i*12);
      ctx.bezierCurveTo(240,-130+i*24,360,310-i*20,640,24+i*10);
      ctx.strokeStyle = i===5?'white':'#fff6';
      ctx.lineWidth = i===5?4:1;
      ctx.stroke();
    }
    if (!level) return;
    const source = ctx.getImageData(0,0,640,220);
    const dest = ctx.createImageData(640,220);
    dest.data.set(source.data);
    for(let y=54;y<166;y++) for(let x=128;x<512;x++) {
      const dx = x-Math.max(184,Math.min(456,x)), dy=y-110;
      const radius = Math.hypot(dx,dy)/56;
      if(radius>1) continue;
      // Match the live rail's bevel profile and preserve the central lettering.
      const t = Math.min(1,(1-radius)/.68);
      const bend = (level===2 ? .405 : .18)*6.75*t*(1-t)**2 / (radius || 1);
      const u = Math.round(x-dx*bend), v = Math.round(y-dy*bend);
      const index = (640*y+x)*4;
      for(let c=0;c<3;c++) dest.data[index+c]=source.data[(640*v+u)*4+c];
    }
    ctx.putImageData(dest,0,0);
  }
  function adjust(event) {
    const rect = preview.getBoundingClientRect();
    range.value = Math.round(2*(event.clientX-rect.left)/rect.width);
    range.dispatchEvent(new Event('input'));
  }
  preview.onpointerdown = event => {
    preview.setPointerCapture(event.pointerId);
    adjust(event);
  };
  preview.onpointermove = event => {
    if(preview.hasPointerCapture(event.pointerId)) adjust(event);
  };
  let opener;

  function sync() {
    const lang = root.lang === 'zh-HK' ? 'zh-TW' : root.lang;
    const words = copy[lang] || copy.en;
    dialog.querySelector('h2').textContent = words[0];
    for (const button of document.querySelectorAll('.appearance-toggle')) {
      button.title = words[0];
      button.setAttribute('aria-label', words[0]);
    }
    close.setAttribute('aria-label', words[15]);
    route.textContent = words[17] + ' →';
    route.hidden = Boolean(document.querySelector('.jase-arrival[open]'));
    [1, 2, 5, 10].forEach((index, i) => { dialog.querySelectorAll('label > span')[i].textContent = words[index]; });
    [...theme.options].forEach((el, i) => { el.textContent = words[3+i]; });
    [...accent.options].forEach((el, i) => { el.textContent = words[6+i]; });
    language.value = lang;
    theme.value = root.dataset.theme;
    accent.value = root.dataset.accentChoice;
    autoGlass.checked = root.dataset.glassChoice === 'auto';
    dialog.querySelector('.appearance-auto span').textContent = words[16];
    range.value = levels.indexOf(root.dataset.glass);
    if (dialog.open) renderPreview(Number(range.value));
    range.setAttribute('aria-valuetext', words[11+Number(range.value)]);
    dialog.querySelector('output').textContent = range.getAttribute('aria-valuetext');
    dialog.querySelector('small').replaceChildren(...words.slice(11,14).map((text,index) => {
      const mark = document.createElement('span');
      mark.textContent = text;
      mark.onclick = () => {
        range.value = index;
        range.dispatchEvent(new Event('input'));
      };
      return mark;
    }));
    dialog.querySelector('.appearance-lens').textContent = words[14];
  }
  function bindTrigger(button) {
    button.addEventListener('click', () => { opener = button; dialog.showModal(); sync(); });
  }
  function addTrigger(container) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'appearance-toggle';
    button.setAttribute('aria-controls', dialog.id);
    button.setAttribute('aria-haspopup', 'dialog');
    button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 7h6m5 0h7M3 17h11m5 0h2"/><circle cx="11" cy="7" r="2.5"/><circle cx="16" cy="17" r="2.5"/></svg>';
    bindTrigger(button);
    container.append(button);
    sync();
  }
  const headerTrigger = header.querySelector('.appearance-toggle');
  if (headerTrigger) { bindTrigger(headerTrigger); sync(); }
  else addTrigger(header);
  const attachIntro = () => {
    const intro = document.querySelector('.arrival-body');
    if (intro && !intro.querySelector('.appearance-toggle')) addTrigger(intro);
  };
  attachIntro();
  window.addEventListener('portfolio:welcome-open', attachIntro);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) dialog.close();
  });
  const save = patch => window.JPStore.set('prefs', { ...window.JPStore.get('prefs', {}), ...patch });
  language.addEventListener('change', () => {
    const setLanguage = window.JasonRuntimePrefs.setLanguage || window.setLanguage;
    if (setLanguage) setLanguage(language.value);
    else {
      save({ language: language.value });
      location.reload();
    }
  });
  theme.addEventListener('change', () => window.JasonRuntimePrefs.setTheme(theme.value));
  accent.addEventListener('change', () => {
    save({ accent: accent.value });
    window.JasonRuntimePrefs.applyMaterial(accent.value, root.dataset.glassChoice);
  });
  autoGlass.addEventListener('change', () => {
    const glass = autoGlass.checked ? 'auto' : levels[Number(range.value)];
    save({ glass });
    window.JasonRuntimePrefs.applyMaterial(root.dataset.accentChoice, glass);
  });
  range.addEventListener('input', () => {
    const glass = levels[Number(range.value)];
    save({ glass });
    window.JasonRuntimePrefs.applyMaterial(root.dataset.accentChoice, glass);
  });
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['lang','data-theme','data-glass','data-glass-choice','data-accent-choice'] });
})();
