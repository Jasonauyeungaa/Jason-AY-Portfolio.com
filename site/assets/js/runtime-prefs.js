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

  // Keep the browser chrome and JASE controls in step with the saved site theme.
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  function syncTheme() {
    const light = root.dataset.theme === 'light';
    if (themeMeta) themeMeta.content = light ? '#ffffff' : '#000000';
    const button = document.getElementById('jaseTheme');
    if (!button) return;
    const labels = {
      en: ['Switch to light mode', 'Switch to dark mode'],
      'zh-TW': ['切換到淺色模式', '切換到深色模式'],
      'zh-CN': ['切换到浅色模式', '切换到深色模式'],
      es: ['Activar modo claro', 'Activar modo oscuro']
    };
    button.setAttribute('aria-label', (labels[root.lang] || labels.en)[Number(light)]);
  }
  syncTheme();
  new MutationObserver(syncTheme).observe(root, { attributes: true, attributeFilter: ['data-theme', 'lang'] });
  document.addEventListener('DOMContentLoaded', () => {
    syncTheme();
    document.getElementById('jaseTheme')?.addEventListener('click', () => {
      const next = root.dataset.theme === 'light' ? 'dark' : 'light';
      runtimePrefs.theme = root.dataset.theme = next;
      JPStore.set('prefs', { ...JPStore.get('prefs', {}), theme: next });
    });
  }, { once: true });

  // Hold the first paint until the page has classified its public content.
  if (!matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches && !navigator.connection?.saveData) {
    root.dataset.assembling = '';
    setTimeout(() => { delete root.dataset.assembling; }, 2500);
  }

  // Keep a first-visit cover only while the initial page is being prepared.
  const navigation = performance.getEntriesByType('navigation')[0];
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
