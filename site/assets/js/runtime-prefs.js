(() => {
  const root = document.documentElement;
  const runtimePrefs = window.JasonRuntimePrefs || (window.JasonRuntimePrefs = {});
  const supportedLanguages = new Set(['en', 'zh-TW', 'zh-CN', 'es']);
  const supportedThemes = new Set(['dark', 'light']);
  const supportedBotModes = new Set(['instant', 'detailed']);

  // ---- JPStore: unified localStorage layer ----
  // Every value is stored under a `jp:` key inside a versioned envelope:
  //   { v: 1, savedAt: <ms epoch>, data: <actual value> }
  // Consumers use JPStore.get/set/remove with the short key ('prefs', 'sessions', ...).
  const PREFIX = 'jp:';
  const VERSION = 1;

  // ---- Session-aware storage keys ----
  // Chat data is ephemeral (tab-close = gone) unless the user explicitly saves.
  const SESSION_KEYS = new Set(['sessions', 'float_chat']);

  const resolveStore = (key) => {
    if (!SESSION_KEYS.has(key) || window.localStorage.getItem(PREFIX + key) !== null) return window.localStorage;
    return window.sessionStorage;
  };

  const JPStore = {
    get(key, fallback, { storage } = {}) {
      try {
        const store = storage === 'session' ? window.sessionStorage
          : storage === 'local' ? window.localStorage
          : resolveStore(key);
        const raw = store.getItem(PREFIX + key);
        if (!raw) return fallback;
        const envelope = JSON.parse(raw);
        if (!envelope || typeof envelope !== 'object' || !('data' in envelope)) return fallback;
        return envelope.data == null ? fallback : envelope.data;
      } catch (error) {
        return fallback;
      }
    },
    // Returns false when the write failed (quota / private mode) so callers can shed data and retry.
    // Pass { storage: 'local' | 'session' } to override the default.
    set(key, data, { storage } = {}) {
      try {
        const store = storage === 'session' ? window.sessionStorage
          : storage === 'local' ? window.localStorage
          : resolveStore(key);
        store.setItem(PREFIX + key, JSON.stringify({ v: VERSION, savedAt: Date.now(), data }));
        return true;
      } catch (error) {
        return false;
      }
    },
    remove(key, { storage } = {}) {
      try {
        const store = storage === 'session' ? window.sessionStorage
          : storage === 'local' ? window.localStorage
          : resolveStore(key);
        store.removeItem(PREFIX + key);
      } catch (error) { /* ignore */ }
    },
    // Move a key from sessionStorage → localStorage (user chose to save)
    promote(key) {
      try {
        const raw = window.sessionStorage.getItem(PREFIX + key);
        if (!raw) return false;
        window.localStorage.setItem(PREFIX + key, raw);
        window.sessionStorage.removeItem(PREFIX + key);
        return true;
      } catch (error) {
        return false;
      }
    },
    // Move a key from localStorage → sessionStorage (user chose to un-save)
    demote(key) {
      try {
        const raw = window.localStorage.getItem(PREFIX + key);
        if (!raw) return false;
        window.sessionStorage.setItem(PREFIX + key, raw);
        window.localStorage.removeItem(PREFIX + key);
        return true;
      } catch (error) {
        return false;
      }
    },
    // Check whether a key is currently saved (in localStorage vs sessionStorage)
    isSaved(key) {
      try {
        return window.localStorage.getItem(PREFIX + key) != null;
      } catch (error) {
        return false;
      }
    },
    // Clear all jp:* data from both storages
    clearAll() {
      try {
        [window.localStorage, window.sessionStorage].forEach((store) => {
          const keys = [];
          for (let i = 0; i < store.length; i++) {
            const k = store.key(i);
            if (k && k.startsWith(PREFIX)) keys.push(k);
          }
          keys.forEach((k) => store.removeItem(k));
        });
        return true;
      } catch (error) {
        return false;
      }
    },
    // List current jp:* keys and their storage type for transparency
    listKeys() {
      const result = [];
      try {
        [window.localStorage, window.sessionStorage].forEach((store, idx) => {
          for (let i = 0; i < store.length; i++) {
            const k = store.key(i);
            if (k && k.startsWith(PREFIX)) {
              result.push({ key: k.replace(PREFIX, ''), storage: idx === 0 ? 'local' : 'session' });
            }
          }
        });
      } catch (error) { /* ignore */ }
      return result;
    }
  };
  window.JPStore = JPStore;

  // One-time migration from the legacy flat keys.
  const LEGACY_KEYS = {
    'jason-portfolio-prefs': 'prefs',
    'jasonbot_sessions': 'sessions',
    'jason-portfolio-recent-searches': 'recent-searches'
  };
  try {
    Object.keys(LEGACY_KEYS).forEach((oldKey) => {
      const newKey = LEGACY_KEYS[oldKey];
      const oldRaw = window.localStorage.getItem(oldKey);
      if (oldRaw == null) return;
      if (window.localStorage.getItem(PREFIX + newKey) == null) {
        try { JPStore.set(newKey, JSON.parse(oldRaw)); } catch (error) { /* unparseable legacy value */ }
      }
      window.localStorage.removeItem(oldKey);
    });
  } catch (error) { /* private mode */ }

  // ---- Apply stored prefs before first paint ----
  const storedPrefs = JPStore.get('prefs', {}) || {};

  const compactDisplay = matchMedia('(pointer: coarse), (max-width: 820px)');
  const solidDisplay = matchMedia('(prefers-reduced-transparency: reduce), (forced-colors: active), (prefers-contrast: more)');
  const constrained = navigator.connection?.saveData || navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2;
  let slowFrames = false;
  function quality() {
    if (constrained) return 'low';
    const compact = compactDisplay.matches || navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
    if (slowFrames) return compact ? 'low' : 'balanced';
    return compact ? 'balanced' : 'full';
  }
  runtimePrefs.applyMaterial = (choice, level, visitFocus) => {
    const colors = { engineering: 'ocean', operations: 'jade', startup: 'amber' };
    if (visitFocus === undefined) {
      try { visitFocus = JSON.parse(sessionStorage.getItem('jase:visit-v1'))?.focus; } catch { /* Optional storage. */ }
    }
    root.dataset.quality = quality();
    root.dataset.accentChoice = ['ocean', 'jade', 'amber'].includes(choice) ? choice : 'auto';
    root.dataset.accent = root.dataset.accentChoice === 'auto' ? colors[visitFocus] || 'ocean' : choice;
    root.dataset.glassChoice = ['off', 'medium', 'high'].includes(level) ? level : 'auto';
    const automatic = { low: 'off', balanced: 'medium', full: 'high' }[root.dataset.quality];
    root.dataset.glass = solidDisplay.matches ? 'off' : root.dataset.glassChoice === 'auto' ? automatic : level;
    window.dispatchEvent(new Event('site:materialchange'));
  };
  runtimePrefs.applyMaterial(storedPrefs.accent, storedPrefs.glass);
  const adjust = () => runtimePrefs.applyMaterial(root.dataset.accentChoice, root.dataset.glassChoice);
  compactDisplay.addEventListener('change', adjust);
  solidDisplay.addEventListener('change', adjust);
  window.addEventListener('site:localdataclear', () => {
    try { sessionStorage.removeItem('jase:visit-v1'); } catch { /* Optional storage. */ }
    runtimePrefs.applyMaterial('auto', 'auto', '');
  });
  // Sample a short stretch of the actual scene, ignoring background tabs and resume gaps.
  window.addEventListener('load', () => {
    if (!['home','jarvis-lab'].includes(document.body.dataset.page) || constrained ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let previous = 0, frames = 0, late = 0;
    function sample(now) {
      if (document.hidden) return;
      const interval = now - previous;
      if (previous && interval < 500) { frames++; if (interval > 42) late++; }
      previous = now;
      if (frames < 45) requestAnimationFrame(sample);
      else if (late > 22) { slowFrames = true; adjust(); }
    }
    setTimeout(() => requestAnimationFrame(sample), 750);
  }, { once: true });

  const language = supportedLanguages.has(storedPrefs.language)
    ? storedPrefs.language
    : (runtimePrefs.language || root.lang || 'en');
  const theme = supportedThemes.has(storedPrefs.theme)
    ? storedPrefs.theme
    : (runtimePrefs.theme || root.getAttribute('data-theme') || 'dark');

  root.lang = language;
  root.setAttribute('data-theme', theme);
  runtimePrefs.language = root.lang;
  runtimePrefs.theme = root.getAttribute('data-theme');
  runtimePrefs.botMode = supportedBotModes.has(storedPrefs.botMode) ? storedPrefs.botMode : 'instant';

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const syncTheme = () => {
    if (themeMeta) themeMeta.content = root.dataset.theme === 'light' ? '#ffffff' : '#000000';
  };
  runtimePrefs.setTheme = next => {
    if (!supportedThemes.has(next)) return;
    runtimePrefs.theme = root.dataset.theme = next;
    JPStore.set('prefs', { ...JPStore.get('prefs', {}), theme: next });
    syncTheme();
  };
  runtimePrefs.toggleTheme = () => runtimePrefs.setTheme(root.dataset.theme === 'light' ? 'dark' : 'light');
  syncTheme();

  const navigation = performance.getEntriesByType('navigation')[0];
  runtimePrefs.animatePageArrival = !navigation || navigation.type === 'navigate';

  // Hold the first paint until the page has classified its public content.
  if (runtimePrefs.animatePageArrival && !location.hash && !matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches && !navigator.connection?.saveData) {
    root.dataset.assembling = '';
    setTimeout(() => { delete root.dataset.assembling; }, 2500);
  }

  // Keep a first-visit cover only while the initial page is being prepared.
  if (!document.currentScript?.hasAttribute('data-site-loader') || location.hash || (navigation && navigation.type !== 'navigate')) return;

  root.dataset.siteLoading = '';
  const listeners = new AbortController();
  const once = { once: true, signal: listeners.signal };
  const finishLoading = () => {
    delete root.dataset.siteLoading;
    clearTimeout(deadline);
    listeners.abort();
  };
  const deadline = setTimeout(finishLoading, 1400);

  document.addEventListener('DOMContentLoaded', () => {
    const hero = document.querySelector('main img[fetchpriority="high"]');
    if (!hero || hero.complete) {
      finishLoading();
      return;
    }
    hero.addEventListener('load', finishLoading, once);
    hero.addEventListener('error', finishLoading, once);
  }, once);

  document.addEventListener('focusin', finishLoading, once);
  window.addEventListener('pointerdown', finishLoading, once);
  window.addEventListener('pagehide', finishLoading, once);
})();
