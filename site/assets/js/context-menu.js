// Jason Portfolio — custom right-click menu (Apple-like glass).
// Shift + right-click always falls through to the native browser menu, and
// inputs/textareas keep the native menu for copy/paste.
(() => {
  const t = (key, fallback) => window.JasonI18n?.translate?.(key) || fallback;
  const lang = () => window.JasonI18n?.getCurrentLanguage?.() || 'en';

  const FALLBACKS = {
    askSelection: { en: 'Ask Jason Dot about this', 'zh-TW': '問 Jason Dot 呢段內容', 'zh-CN': '问 Jason Dot 这段内容', es: 'Preguntar a Jason Dot sobre esto' },
    ask: { en: 'Open Jason Dot', 'zh-TW': '開啟 Jason Dot', 'zh-CN': '打开 Jason Dot', es: 'Abrir Jason Dot' },
    nav: { en: 'Browse sections', 'zh-TW': '瀏覽章節', 'zh-CN': '浏览章节', es: 'Explorar secciones' },
    theme: { en: 'Toggle light / dark', 'zh-TW': '切換淺色／深色', 'zh-CN': '切换浅色／深色', es: 'Cambiar claro / oscuro' },
    cv: { en: 'View CV', 'zh-TW': '查看履歷', 'zh-CN': '查看简历', es: 'Ver CV' },
    contact: { en: 'Contact Jason', 'zh-TW': '聯絡 Jason', 'zh-CN': '联系 Jason', es: 'Contactar a Jason' }
  };
  const fb = (key) => (FALLBACKS[key] || {})[lang()] || (FALLBACKS[key] || {}).en || '';

  const DISPLAY_WRAP = {
    en: (x) => `Explain this: “${x}”`,
    'zh-TW': (x) => `解釋一下：「${x}」`,
    'zh-CN': (x) => `解释一下：「${x}」`,
    es: (x) => `Explícame esto: “${x}”`
  };

  let menu = null;

  const closeMenu = () => {
    if (menu) {
      menu.remove();
      menu = null;
    }
  };

  const selectedText = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return '';
    return sel.toString().replace(/\s+/g, ' ').trim();
  };

  const askBot = (text) => {
    if (!window.jasonAI) return;
    window.jasonAI.openChat();
    if (text) {
      const wrap = DISPLAY_WRAP[lang()] || DISPLAY_WRAP.en;
      const shown = text.length > 160 ? text.slice(0, 160).trim() + '…' : text;
      window.jasonAI.handleSend({ displayMessage: wrap(shown), responseMessage: text });
    }
  };

  const goContact = () => {
    const target = document.getElementById('contact');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.location.href = 'index.html#contact';
    }
  };

  const item = (label, onClick, accent = false) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'ctx-menu-item' + (accent ? ' is-accent' : '');
    el.setAttribute('role', 'menuitem');
    el.textContent = label;
    el.addEventListener('click', () => {
      closeMenu();
      onClick();
    });
    return el;
  };

  const divider = () => {
    const el = document.createElement('div');
    el.className = 'ctx-menu-divider';
    el.setAttribute('aria-hidden', 'true');
    return el;
  };

  const buildMenu = () => {
    const el = document.createElement('div');
    el.className = 'ctx-menu';
    el.setAttribute('role', 'menu');

    const text = selectedText();
    if (window.jasonAI) {
      if (text.length >= 4) {
        el.appendChild(item(t('ctx.askSelection', fb('askSelection')), () => askBot(text), true));
      } else {
        el.appendChild(item(t('ctx.ask', fb('ask')), () => askBot(''), true));
      }
    }

    if (document.querySelector('.side-menu-toggle')) {
      el.appendChild(item(t('ctx.nav', fb('nav')), () => document.querySelector('.side-menu-toggle')?.click()));
    }

    if (document.getElementById('themeToggle')) {
      el.appendChild(item(t('ctx.theme', fb('theme')), () => document.getElementById('themeToggle')?.click()));
    }

    // Compact language row — clicks the matching header language button.
    const langRow = document.createElement('div');
    langRow.className = 'ctx-menu-langs';
    langRow.setAttribute('role', 'group');
    [['en', 'EN'], ['zh-TW', '繁'], ['zh-CN', '简'], ['es', 'ES']].forEach(([code, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ctx-menu-lang' + (lang() === code ? ' is-active' : '');
      b.textContent = label;
      b.addEventListener('click', () => {
        closeMenu();
        document.querySelector(`.lang-btn[data-lang="${code}"]`)?.click();
        document.querySelector('.lang-dropdown.show')?.classList.remove('show');
      });
      langRow.appendChild(b);
    });
    el.appendChild(langRow);

    el.appendChild(divider());
    el.appendChild(item(t('ctx.cv', fb('cv')), () => window.location.assign('index.html#resume')));
    el.appendChild(item(t('ctx.contact', fb('contact')), goContact));

    return el;
  };

  const openMenu = (x, y) => {
    closeMenu();
    menu = buildMenu();
    document.body.appendChild(menu);

    const mw = menu.offsetWidth;
    const mh = menu.offsetHeight;
    const px = Math.min(x, window.innerWidth - mw - 8);
    const py = Math.min(y, window.innerHeight - mh - 8);
    menu.style.left = `${Math.max(8, px)}px`;
    menu.style.top = `${Math.max(8, py)}px`;
    requestAnimationFrame(() => menu?.classList.add('is-open'));
    menu.querySelector('.ctx-menu-item')?.focus();
  };

  document.addEventListener('contextmenu', (e) => {
    if (e.shiftKey) return; // escape hatch: native menu
    const el = e.target instanceof Element ? e.target : null;
    if (el && el.closest('input, textarea, [contenteditable], img, a[href^="http"]')) return;
    e.preventDefault();
    openMenu(e.clientX, e.clientY);
  });

  document.addEventListener('click', (e) => {
    if (menu && !menu.contains(e.target)) closeMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });
  window.addEventListener('scroll', closeMenu, { passive: true });
  window.addEventListener('resize', closeMenu);
})();
