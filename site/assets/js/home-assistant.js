// The welcome screen uses the story data alone. Bring up Dot as the visitor enters.
(() => {
  const base = new URL('.', document.currentScript.src);
  function loadDot() {
    for (const file of ['assistant-knowledge.js?v=20261206dialogue', 'assistant-engine.js?v=20261218cf', 'assistant.js?v=20261218public']) {
      const script = document.createElement('script');
      script.async = false; // Fetch in parallel and initialise in dependency order.
      script.src = new URL(file, base);
      if (file.startsWith('assistant.js?')) {
        script.onload = () => window.dispatchEvent(new Event('portfolio:composer-ready'));
      }
      document.head.append(script);
    }
  }
  window.addEventListener('load', () => {
    if (document.querySelector('.jase-arrival[open]')) {
      window.addEventListener('portfolio:welcome-leaving', loadDot, { once: true });
    } else loadDot();
  }, { once: true });
})();
