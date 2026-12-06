// Jason Portfolio — highlight-to-ask.
// Select any text on the page and a small pill appears; tapping it opens the
// floating Jason Dot and asks it to explain the selected passage.
// displayMessage shows a localized "explain:" wrapper, responseMessage sends the
// raw selection so the engine retrieval scores against the actual content.
(() => {
  const MIN_LEN = 12;
  const MAX_LEN = 480;

  const LABELS = {
    en: 'Ask Jason Dot about this',
    'zh-TW': '想 Jason Dot 解釋呢段？',
    'zh-CN': '让 Jason Dot 解释这段？',
    es: '¿Se lo preguntamos a Jason Dot?'
  };

  const DISPLAY_WRAP = {
    en: (t) => `Explain this: “${t}”`,
    'zh-TW': (t) => `解釋一下：「${t}」`,
    'zh-CN': (t) => `解释一下：「${t}」`,
    es: (t) => `Explícame esto: “${t}”`
  };

  // Selections inside chrome/chat UI should not trigger the pill.
  const EXCLUDED = '.chat-window, .chat-toggle, .site-header, .side-menu-shell, ' +
    '.site-search-overlay, .hl-ask-pill, input, textarea, [contenteditable]';

  let pill = null;
  let currentText = '';
  let debounceTimer = 0;

  const lang = () => window.JasonI18n?.getCurrentLanguage?.() || 'en';

  const ensurePill = () => {
    if (pill) return pill;
    pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'hl-ask-pill';
    pill.innerHTML = '<span class="hl-ask-dot" aria-hidden="true"></span><span class="hl-ask-label"></span>';
    pill.addEventListener('click', onAsk);
    document.body.appendChild(pill);
    return pill;
  };

  const hidePill = () => {
    if (pill) pill.classList.remove('is-visible');
    currentText = '';
  };

  const onAsk = () => {
    const text = currentText;
    hidePill();
    window.getSelection()?.removeAllRanges();
    if (!text || !window.jasonAI) return;
    const wrap = DISPLAY_WRAP[lang()] || DISPLAY_WRAP.en;
    const shown = text.length > 160 ? text.slice(0, 160).trim() + '…' : text;
    window.jasonAI.openChat();
    window.jasonAI.handleSend({
      displayMessage: wrap(shown),
      responseMessage: text
    });
  };

  const selectionRoot = (sel) => {
    const node = sel.anchorNode;
    if (!node) return null;
    return node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
  };

  const evaluateSelection = () => {
    if (!window.jasonAI) return hidePill();

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return hidePill();

    const text = sel.toString().replace(/\s+/g, ' ').trim();
    if (text.length < MIN_LEN || text.length > MAX_LEN) return hidePill();

    const rootEl = selectionRoot(sel);
    if (!rootEl || rootEl.closest(EXCLUDED)) return hidePill();

    const rect = sel.getRangeAt(0).getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) return hidePill();

    currentText = text;
    const el = ensurePill();
    el.querySelector('.hl-ask-label').textContent = LABELS[lang()] || LABELS.en;

    // Place under the selection end, clamped to the viewport.
    el.classList.add('is-visible');
    const pw = el.offsetWidth || 220;
    const ph = el.offsetHeight || 36;
    let x = rect.left + rect.width / 2 - pw / 2;
    x = Math.max(10, Math.min(x, window.innerWidth - pw - 10));
    let y = rect.bottom + 10;
    if (y + ph > window.innerHeight - 10) y = rect.top - ph - 10;
    el.style.left = `${Math.round(x)}px`;
    el.style.top = `${Math.round(y)}px`;
  };

  const scheduleEvaluate = () => {
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(evaluateSelection, 260);
  };

  document.addEventListener('selectionchange', scheduleEvaluate);
  document.addEventListener('mouseup', scheduleEvaluate);
  document.addEventListener('keyup', (e) => {
    if (e.key === 'Escape') return hidePill();
    if (e.shiftKey) scheduleEvaluate();
  });
  window.addEventListener('scroll', hidePill, { passive: true });
  window.addEventListener('resize', hidePill);
})();
