// Jason Portfolio — inline SVG icon set (Apple-like duotone icons).
// Replaces emoji placed in dedicated icon slots with consistent stroke icons.
// The emoji stays in the HTML as the source key (and as a graceful fallback
// if this script ever fails to load).
// Duotone (SF Symbols style): each icon marks one shape with data-fill="primary";
// CSS fills it with 30% accent. Utility glyphs (close/plus/arrows) stay plain.
(() => {
  const svg = (inner, viewBox = '0 0 24 24') =>
    `<svg class="ui-icon ui-icon-duotone" viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;

  // Plain variant for utility glyphs — no duotone tint, inherits text color.
  const plain = (inner, viewBox = '0 0 24 24') =>
    `<svg class="ui-icon" viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;

  const ICONS = {
    search: svg('<circle cx="11" cy="11" r="7" data-fill="primary"/><path d="m20 20-3.8-3.8"/>'),
    globe: svg('<circle cx="12" cy="12" r="9" data-fill="primary"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>'),
    moon: svg('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" data-fill="primary"/>'),
    sun: svg('<circle cx="12" cy="12" r="4.2" data-fill="primary"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5 5l1.6 1.6M17.4 17.4 19 19M19 5l-1.6 1.6M6.6 17.4 5 19"/>'),
    trophy: svg('<path d="M8 4h8v6a4 4 0 0 1-8 0V4Z" data-fill="primary"/><path d="M8 5H5.5a1 1 0 0 0-1 1c0 2.2 1.4 3.6 3.5 4M16 5h2.5a1 1 0 0 1 1 1c0 2.2-1.4 3.6-3.5 4"/><path d="M12 14v3.5M8.5 20.5h7M10 20.5c0-1.7.9-3 2-3s2 1.3 2 3"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3" data-fill="primary"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>'),
    bulb: svg('<path d="M9 18h6M10 21h4"/><path d="M12 3a6.3 6.3 0 0 0-3.5 11.6c.7.5 1 1.2 1 2V17h5v-.4c0-.8.3-1.5 1-2A6.3 6.3 0 0 0 12 3Z" data-fill="primary"/>'),
    gradcap: svg('<path d="m12 4 10 4.5L12 13 2 8.5 12 4Z" data-fill="primary"/><path d="M6.5 10.5V15c0 1.4 2.5 2.8 5.5 2.8s5.5-1.4 5.5-2.8v-4.5M22 8.5V14"/>'),
    party: svg('<path d="M6.5 10.5 3 21l10.5-3.5" data-fill="primary"/><path d="M6.5 10.5c2.5.8 6.2 4.5 7 7"/><path d="M13 5.5 14 4M18.5 11l1.5-.5M15.5 8.5 20 4M15 14.5l3.5 1"/>'),
    book: svg('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z" data-fill="primary"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20"/>'),
    rocket: svg('<path d="M12 15c-1-3.5.5-8 4.5-11 .8 1 2.6 3.7 1.5 8.5-.6 2.4-2 4-3.5 5l-2.5-2.5Z" data-fill="primary"/><path d="M12 15c-1.6-.4-3.4 0-4.5 1.5L5 15c.6-2.3 2.7-3.6 5-3M14.5 17.5c.4 1.6 0 3.4-1.5 4.5L11.5 19"/><path d="M7 17c-1.2.3-2.3 1.6-2.5 3.5C6.4 20.3 7.7 19.2 8 18"/>'),
    check: svg('<circle cx="12" cy="12" r="9" data-fill="primary"/><path d="m8 12.5 2.8 2.8L16.5 9"/>'),
    compass: svg('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" data-fill="primary"/>'),
    megaphone: svg('<path d="M4 10v4a1 1 0 0 0 1 1h2l4.5 4V6L7 10H5a1 1 0 0 0-1 1Z" transform="translate(1,0)" data-fill="primary"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>'),
    repeat: svg('<path d="M17 3.5 20.5 7 17 10.5"/><path d="M4 11V9.5A2.5 2.5 0 0 1 6.5 7h14M7 20.5 3.5 17 7 13.5"/><path d="M20 13v1.5a2.5 2.5 0 0 1-2.5 2.5h-14"/>'),
    history: svg('<path d="M4.5 7.5H2v-5"/><path d="M3 7.5A9 9 0 1 1 4.6 18"/><path d="M12 7v5l3.5 2" data-fill="primary"/>'),
    shield: svg('<path d="M12 3.2 19 6v5.1c0 4.5-2.8 7.7-7 9.7-4.2-2-7-5.2-7-9.7V6l7-2.8Z" data-fill="primary"/><path d="m9 12 2 2 4-4"/>'),
    star: svg('<path d="m12 3.5 2.5 5.2 5.7.7-4.2 4 1.1 5.6L12 16.3 6.9 19l1.1-5.6-4.2-4 5.7-.7L12 3.5Z" data-fill="primary"/>'),
    chart: svg('<path d="M4 4v16h16"/><path d="M8.5 15.5v-4M12.5 15.5v-7M16.5 15.5v-10"/>'),
    film: svg('<rect x="3.5" y="5" width="17" height="14" rx="2" data-fill="primary"/><path d="M3.5 9h17M3.5 15h17M8 5v14M16 5v14"/>'),
    puzzle: svg('<path d="M10 4.5a1.8 1.8 0 1 1 3.6 0H17a1 1 0 0 1 1 1v3.2a1.8 1.8 0 1 0 0 3.6V15.5a1 1 0 0 1-1 1h-3.2a1.8 1.8 0 1 1-3.6 0H7a1 1 0 0 1-1-1v-3.4a1.8 1.8 0 1 0 0-3.6V5.5a1 1 0 0 1 1-1h3Z" data-fill="primary"/>'),
    calendar: svg('<rect x="4" y="5.5" width="16" height="14.5" rx="2" data-fill="primary"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'),
    goggles: svg('<path d="M2.5 12s3.5-5.5 9.5-5.5S21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z" data-fill="primary"/><circle cx="12" cy="12" r="2.8"/>'),
    box: svg('<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" data-fill="primary"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>'),
    home: svg('<path d="m4 11 8-7 8 7"/><path d="M6 9.5V20h12V9.5" data-fill="primary"/><path d="M10 20v-5.5h4V20"/>'),
    plane: svg('<path d="M10.5 13.5 3 11l1.5-1.8 5.5.8 5-5.5c.6-.6 1.6-.6 2.2 0 .6.6.6 1.6 0 2.2l-5.5 5 .8 5.5L11 19l-2.5-7.5" data-fill="primary"/>'),
    warning: svg('<path d="M12 4 2.8 19.5h18.4L12 4Z" data-fill="primary"/><path d="M12 10v4.2M12 17.2v.1"/>'),
    wrench: svg('<path d="M14.5 6.5a4.5 4.5 0 0 1 5.7-4.3L17 5.4l1.6 1.6 3.2-3.2a4.5 4.5 0 0 1-5.9 5.9L8 17.6A2 2 0 1 1 5.2 14.8l7.9-7.9c-.1 0 1.4-.4 1.4-.4Z" data-fill="primary"/>'),
    robot: svg('<rect x="5" y="8" width="14" height="11" rx="2.5" data-fill="primary"/><path d="M12 8V4.5M9.5 4.5h5"/><circle cx="9.3" cy="13" r="0.6" fill="currentColor"/><circle cx="14.7" cy="13" r="0.6" fill="currentColor"/><path d="M9.5 16.2h5"/>'),
    bolt: svg('<path d="M13 3 5.5 13.5H11L10 21l7.5-10.5H13L13 3Z" data-fill="primary"/>'),
    chat: svg('<path d="M20 12.5a7.5 7.5 0 0 1-11 6.6L4 20.5l1.4-4.5A7.5 7.5 0 1 1 20 12.5Z" data-fill="primary"/>'),
    dot: svg('<circle cx="12" cy="12" r="8.3" data-fill="primary"/><path d="M9.4 10.9v2M14.6 10.9v2"/>'),
    briefcase: svg('<rect x="3.5" y="8" width="17" height="12" rx="2" data-fill="primary"/><path d="M9 8V6.5A1.5 1.5 0 0 1 10.5 5h3A1.5 1.5 0 0 1 15 6.5V8M3.5 13h17"/>'),
    phone: svg('<rect x="7.5" y="3" width="9" height="18" rx="2" data-fill="primary"/><path d="M10.8 18h2.4"/>'),
    news: svg('<path d="M4 5.5h13v13a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2v-13Z" data-fill="primary"/><path d="M17 8h2.5a.5.5 0 0 1 .5.5V18a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4.5"/>'),
    camera: svg('<rect x="3.5" y="7" width="12" height="11" rx="2" data-fill="primary"/><path d="m15.5 11 5-3v9l-5-3"/>'),
    close: plain('<path d="M6 6l12 12M18 6 6 18"/>'),
    plus: plain('<path d="M12 6v12M6 12h12"/>'),
    arrowLeft: plain('<path d="M18 12H6M12 18l-6-6 6-6"/>'),
    arrowUp: plain('<path d="M12 19V5M6.5 10.5 12 5l5.5 5.5"/>'),
    external: plain('<path d="M7 17 17 7M8 7h9v9"/>'),
    send: plain('<path d="m4 5 16 7-16 7 3-7-3-7Z"/><path d="M7 12h13"/>')
  };

  const EMOJI_TO_ICON = {
    '🔎': 'search', '🔍': 'search', '🌐': 'globe', '🌙': 'moon', '☀️': 'sun', '☀': 'sun',
    '🏆': 'trophy', '🎤': 'mic', '🎙️': 'mic', '🎙': 'mic', '💡': 'bulb', '🎓': 'gradcap',
    '🌍': 'globe', '🎉': 'party', '📘': 'book', '🚀': 'rocket', '✅': 'check', '🧭': 'compass',
    '📣': 'megaphone', '🔁': 'repeat', '🌟': 'star', '⭐': 'star', '📊': 'chart', '🎬': 'film',
    '🧩': 'puzzle', '🗓️': 'calendar', '🗓': 'calendar', '📅': 'calendar', '🥽': 'goggles',
    '📦': 'box', '🏠': 'home', '✈️': 'plane', '✈': 'plane', '⚠️': 'warning', '⚠': 'warning',
    '🔧': 'wrench', '🤖': 'robot', '⚡': 'bolt', '💬': 'chat', '💼': 'briefcase',
    '📱': 'phone', '📰': 'news', '🎥': 'camera', '🎯': 'compass', '💻': 'chart',
    '×': 'close', '✕': 'close', '✖': 'close', '➕': 'plus', '←': 'arrowLeft'
  };

  const stripVariation = (text) => text.replace(/[︎️]/g, '');

  const iconFor = (emoji) => {
    const key = EMOJI_TO_ICON[emoji] || EMOJI_TO_ICON[stripVariation(emoji)];
    return key ? ICONS[key] : null;
  };

  // Replace elements whose entire content is a single known emoji.
  const apply = (root = document) => {
    const candidates = root.querySelectorAll(
      '.award-icon, .highlight-icon, .challenge-icon, .solution-icon, .edu-icon, ' +
      '.timeline-icon, .feature-icon, .stat-icon, .metric-icon, .takeaway-icon, ' +
      '.control-btn, .lang-toggle, .search-toggle, .impact-icon, .link-icon, [data-icon-slot], [data-ui-icon]'
    );

    candidates.forEach((el) => {
      if (el.querySelector('svg, img')) return;
      const named = el.dataset.uiIcon;
      if (named && ICONS[named]) {
        el.innerHTML = ICONS[named];
        return;
      }
      const text = el.textContent.trim();
      if (!text || text.length > 3) return;
      const icon = iconFor(text);
      if (icon) el.innerHTML = icon;
    });

    // Generic pass: any leaf element that holds exactly one mapped emoji.
    root.querySelectorAll('div, span, i').forEach((el) => {
      if (el.children.length) return;
      const text = el.textContent.trim();
      if (!text || text.length > 3) return;
      if (/[a-z0-9一-鿿]/iu.test(text)) return;
      const icon = iconFor(text);
      if (icon) el.innerHTML = icon;
    });
  };

  window.JasonIcons = {
    get: (name) => ICONS[name] || '',
    forEmoji: iconFor,
    apply
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => apply());
  } else {
    apply();
  }
})();
