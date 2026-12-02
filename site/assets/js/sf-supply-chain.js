(() => {
  'use strict';

  const galleryCopy = {
    en: { nav: 'Gallery', link: 'View SF photos', title: 'Photo gallery', intro: 'Two Digital Intelligence training sessions at SF Supply Chain.', close: 'Close photo preview' },
    'zh-TW': { nav: '相集', link: '睇順豐相片', title: '順豐供應鏈相集', intro: '順豐供應鏈兩場數碼智能培訓嘅相片。', close: '關閉相片預覽' },
    'zh-CN': { nav: '相册', link: '查看顺丰照片', title: '顺丰供应链相册', intro: '顺丰供应链两场数字智能培训的照片。', close: '关闭照片预览' },
    es: { nav: 'Galería', link: 'Ver fotos de SF', title: 'Galería de SF Supply Chain', intro: 'Fotos de dos sesiones de formación de Inteligencia Digital en SF Supply Chain.', close: 'Cerrar la vista de la foto' }
  };

  const localCopy = () => galleryCopy[document.documentElement.lang] || galleryCopy.en;

  const localizeGallery = () => {
    document.querySelectorAll('[data-sf-gallery-text]').forEach(element => {
      element.textContent = localCopy()[element.dataset.sfGalleryText];
    });
  };

  const init = () => {
    if (document.body?.dataset.page !== 'sf') return;
    localizeGallery();
    window.addEventListener('site:languagechange', localizeGallery);
    document.getElementById('gallery')?.addEventListener('click', event => {
      const link = event.target.closest('.sf-gallery-image-link');
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !window.JasonSite?.openLightbox) return;
      event.preventDefault();
      const caption = document.getElementById(link.getAttribute('aria-labelledby'))?.textContent;
      window.JasonSite.openLightbox({ src: link.getAttribute('href'), caption, closeLabel: localCopy().close });
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.setTimeout(init, 0), { once: true });
  } else {
    window.setTimeout(init, 0);
  }
})();
