(() => {
  const hintKey = 'dot-reading';
  const settingKey = 'dot-reading-off';
  const tabStorage = { storage: 'session' };
  const maxAge = 30 * 60 * 1000;
  const settleTime = 1500;
  const pages = {
    coop: { topic: 'haeco', sections: ['techathon', 'leanday'] },
    hackathon: { topic: 'aws', sections: ['challenge', 'solution', 'demo'] },
    sf: { topic: 'sf', sections: ['portal', 'procurement', 'training'] }
  };
  const home = {
    'handsel-project': 'handsel',
    'inventory-project': 'inventory',
    education: 'education'
  };
  const currentPage = document.body.dataset.page;
  const currentCase = pages[currentPage];
  const sectionIds = currentPage === 'home' ? Object.keys(home) : currentCase?.sections || [];
  const notify = () => window.dispatchEvent(new Event('site:dotcontextchange'));

  function write(key, value) {
    if (value == null) window.JPStore?.remove(key, tabStorage);
    else window.JPStore?.set(key, value, tabStorage);
  }

  function topicFor(page, section) {
    if (page === 'home' && Object.hasOwn(home, section)) return home[section];
    const entry = Object.hasOwn(pages, page) ? pages[page] : null;
    return entry && (!section || entry.sections.includes(section)) ? entry.topic : null;
  }

  let enabled = !window.JPStore?.get(settingKey, false, tabStorage);
  let hint = window.JPStore?.get(hintKey, null, tabStorage);
  let timer;

  function getHint() {
    if (!enabled) return null;
    if (currentCase && hint?.page !== currentPage) return { topic: currentCase.topic, section: '' };
    if (hint) {
      const topic = topicFor(hint.page, hint.section);
      const age = Date.now() - hint.at;
      if (topic && typeof hint.section === 'string' && Number.isFinite(hint.at) && age >= 0 && age < maxAge) {
        return { topic, section: hint.section };
      }
      hint = null;
      write(hintKey, null);
    }
    return currentCase ? { topic: currentCase.topic, section: '' } : null;
  }

  function identifyReading() {
    if (!enabled || document.hidden || document.body.classList.contains('chat-open')) return;
    const height = window.innerHeight;
    const anchor = window.location.hash.slice(1);
    const bounds = sectionIds.map(id => ({ id, rect: document.getElementById(id)?.getBoundingClientRect() }));
    const selected = bounds.find(({ id, rect }) => id === anchor && rect && rect.bottom > height * 0.2 && rect.top < height * 0.8);
    const centered = bounds.filter(({ rect }) => rect && rect.top <= height * 0.54 && rect.bottom > height * 0.54);
    // An explicit anchor can distinguish side-by-side articles. Scrolling alone cannot.
    const section = selected?.id || (centered.length === 1 ? centered[0].id : '');
    if (!topicFor(currentPage, section)) return;
    const changed = hint?.page !== currentPage || hint?.section !== section;
    hint = { page: currentPage, section, at: Date.now() };
    write(hintKey, hint);
    if (changed) notify();
  }

  function waitForReading() {
    window.clearTimeout(timer);
    if (enabled && !document.hidden) timer = window.setTimeout(identifyReading, settleTime);
  }

  function clearHint() {
    window.clearTimeout(timer);
    hint = null;
    write(hintKey, null);
  }

  function setEnabled(value) {
    if (enabled === Boolean(value)) return;
    enabled = Boolean(value);
    write(settingKey, enabled ? null : true);
    if (enabled) waitForReading();
    else clearHint();
    notify();
  }

  if (sectionIds.length) {
    window.addEventListener('scroll', waitForReading, { passive: true });
    window.addEventListener('hashchange', waitForReading);
    window.addEventListener('pageshow', waitForReading);
    document.addEventListener('visibilitychange', waitForReading);
    document.addEventListener('click', event => {
      const href = event.target.closest?.('a')?.getAttribute('href');
      if (event.isTrusted && (href === 'jason-dot.html' || href === 'jasonbot.html')) identifyReading();
    });
    waitForReading();
  }
  window.addEventListener('site:localdataclear', () => {
    // Keep a visitor’s choice to leave suggestions off for this tab.
    clearHint();
    if (!enabled) write(settingKey, true);
    notify();
  });
  window.JasonDotContext = { getHint, isEnabled: () => enabled, setEnabled };
})();
