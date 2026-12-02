(() => {
  const line = document.querySelector('#home [data-landing-words]');
  if (!line) return;

  const translations = {
    en: ['AI engineering', 'Automation', 'Operations'],
    'zh-tw': ['AI 工程', '自動化', '營運'],
    'zh-hk': ['AI 工程', '自動化', '營運'],
    'zh-cn': ['AI 工程', '自动化', '运营'],
    es: ['Ingeniería de IA', 'Automatización', 'Operaciones'],
  };
  const labels = [...line.querySelectorAll('.landing-word-label')];

  function localize(language) {
    const text = translations[language.toLowerCase()] || translations.en;
    labels.forEach((label, index) => { label.textContent = text[index]; });
  }

  localize(document.documentElement.lang);
  window.addEventListener('site:languagechange', ({ detail }) => {
    localize(detail?.lang || document.documentElement.lang);
  });

  if (window.location.hash && window.location.hash !== '#home') return;
  if (!matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)').matches) return;

  try {
    if (sessionStorage.getItem('portfolio-landing-words-seen')) return;
    sessionStorage.setItem('portfolio-landing-words-seen', '1');
  } catch (_) {
    // The descriptive line remains visible when storage is unavailable.
    return;
  }

  line.querySelectorAll('.landing-word').forEach(word => {
    const cluster = document.createElement('span');
    cluster.className = 'landing-word-particles';
    cluster.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < 5; index += 1) {
      const particle = document.createElement('span');
      particle.className = 'landing-word-particle';
      cluster.append(particle);
    }
    word.append(cluster);
  });
  line.classList.add('is-forming');
  window.setTimeout(() => {
    line.classList.remove('is-forming');
    line.querySelectorAll('.landing-word-particles').forEach(cluster => cluster.remove());
  }, 1050);
})();
