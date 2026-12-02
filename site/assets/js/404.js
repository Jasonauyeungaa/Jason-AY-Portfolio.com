(function () {
  'use strict';

  var copy = {
    en: { t: 'Page not found', d: 'This page moved or never existed. The portfolio is still right here.', b: 'Back to portfolio' },
    'zh-TW': { t: '找不到這個頁面', d: '這個頁面可能已搬走或不存在，作品集仍然在這裡。', b: '返回作品集' },
    'zh-CN': { t: '找不到这个页面', d: '这个页面可能已迁移或不存在，作品集仍然在这里。', b: '返回作品集' },
    es: { t: 'Página no encontrada', d: 'Esta página se movió o nunca existió. El portafolio sigue aquí.', b: 'Volver al portafolio' }
  };

  var lang = 'en';
  try {
    var envelope = JSON.parse(localStorage.getItem('jp:prefs') || 'null');
    var legacy = JSON.parse(localStorage.getItem('jason-portfolio-prefs') || '{}') || {};
    var prefs = (envelope && envelope.data) || legacy;
    lang = prefs.language || navigator.language || 'en';
  } catch (_error) {
    lang = navigator.language || 'en';
  }

  if (!copy[lang]) {
    if (/^zh\b/i.test(lang)) lang = /cn|hans/i.test(lang) ? 'zh-CN' : 'zh-TW';
    else if (/^es/i.test(lang)) lang = 'es';
    else lang = 'en';
  }

  var localized = copy[lang];
  document.documentElement.lang = lang;
  document.getElementById('t404').textContent = localized.t;
  document.getElementById('d404').textContent = localized.d;
  document.getElementById('b404').textContent = localized.b;
  document.title = localized.t + ' | Jason Au-Yeung';
})();
