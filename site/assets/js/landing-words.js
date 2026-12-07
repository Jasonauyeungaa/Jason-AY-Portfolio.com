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
})();
