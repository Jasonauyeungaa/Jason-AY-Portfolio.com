(() => {
  const languages = ['en', 'zh-TW', 'zh-CN', 'es'];
  const questions = [
    ['What did Jason do during his HAECO co-op?', 'Jason 喺 HAECO Co-op 實習做過咩？', 'Jason 在 HAECO Co-op 实习时做过什么？', '¿Qué hizo Jason durante sus prácticas en HAECO?'],
    ['What did Jason do at SF Supply Chain?', 'Jason 喺順豐供應鏈做過咩？', 'Jason 在顺丰供应链做过什么？', '¿Qué hizo Jason en SF Supply Chain?'],
    ['What did Jason do?', 'Jason 做過咩工作？', 'Jason 做过什么工作？', '¿Qué hizo Jason?'],
    ['Jason email address', 'Jason 嘅公開電郵係咩？', 'Jason 的公开邮箱是什么？', '¿Cuál es el correo público de Jason?'],
    ['Tell me more about Jason’s work', '講多啲 Jason 嘅工作', '多说一点 Jason 的工作', 'Cuéntame más sobre el trabajo de Jason'],
    ['What did Jason do at C4T Labs?', 'Jason 喺 C4T Labs 做咩？', 'Jason 在 C4T Labs 做什么？', '¿Qué hace Jason en C4T Labs?'],
    ['What did Jason build for Handsel?', 'Jason 幫 Handsel 開發咗咩？', 'Jason 为 Handsel 开发了什么？', '¿Qué desarrolló Jason para Handsel?'],
    ['What funding can Handsel receive from HKSTP Ideation?', 'Handsel 可以喺 HKSTP Ideation 獲得幾多資助？', 'Handsel 可以从 HKSTP Ideation 获得多少资助？', '¿Qué financiación puede recibir Handsel de HKSTP Ideation?'],
    ['How did the SF procurement agent work?', '順豐嘅採購智能體點樣運作？', '顺丰的采购智能体如何运作？', '¿Cómo funcionaba el agente de compras de SF?'],
    ['How did the AWS bay allocation work?', 'AWS 嘅飛機維修機位點樣分配？', 'AWS 的飞机维修机位如何分配？', '¿Cómo se asignaban los puestos en el proyecto de AWS?'],
    ['What did Jason do at HAECO Lean Day?', 'Jason 喺 HAECO Lean Day 做咗啲咩？', 'Jason 在 HAECO Lean Day 做了什么？', '¿Qué hizo Jason en el Lean Day de HAECO?'],
    ['Did the inventory project meet its fill rate target?', '庫存項目達到需求滿足率目標未？', '库存项目达到需求满足率目标了吗？', '¿El proyecto de inventario alcanzó su objetivo de tasa de servicio?'],
    ['How did Jason approach GPU scheduling?', 'Jason 點樣做 GPU 排程？', 'Jason 如何做 GPU 调度？', '¿Cómo abordó Jason la planificación de GPU?'],
    ['Open Jason’s CV', '開啟 Jason 嘅履歷', '打开 Jason 的简历', 'Abrir el CV de Jason'],
    ['Compare HAECO and SF Supply Chain', '比較 HAECO 同順豐供應鏈', '比较 HAECO 和顺丰供应链', 'Compara HAECO y SF Supply Chain'],
    ['What did Jason study at HKUST?', 'Jason 喺科大讀咩？', 'Jason 在港科大学什么？', '¿Qué estudió Jason en HKUST?']
  ];
  const listLabels = ['Finish your question', '問題建議', '问题建议', 'Completa tu pregunta'];
  const tabLabels = ['Tab to complete', 'Tab 完成輸入', 'Tab 完成输入', 'Tab para completar'];
  const normalize = value => value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\bco op\b/g, 'coop').trim();

  function rank(candidate, query, parts) {
    if (candidate.startsWith(query)) return 12;
    if ((' ' + candidate).includes(' ' + query) || (/\p{Script=Han}/u.test(query) && candidate.includes(query))) return 8;
    if (parts.every(part => candidate.split(' ').some(word => word.startsWith(part)))) return 4;
    return 0;
  }

  function catalogue(lang) {
    const pool = window.JASON_ASSISTANT_KNOWLEDGE?.suggestedQueries || {};
    const shared = (pool[lang] || pool.en || []).map((prompt, index) => languages.map(language => pool[language]?.[index] || prompt));
    return [...questions, ...shared];
  }

  function startingFragment(value) {
    if (!value || value.length > 120 || /[@\n]|\d{5}/.test(value) || window.JasonAssistantEngine?.containsPrivateChatText(value)) return '';
    const query = normalize(value);
    if (/^(?:hi|hello|hey|hola|yes|no|okay|ok|thanks|你好|您好|早晨|多謝|谢谢)$/u.test(query)) return '';
    return query.length >= 2 || /\p{Script=Han}/u.test(query) ? query : '';
  }

  function suggest(value, lang) {
    const query = startingFragment(value).replace(/^(?:please |give me |show me |can i have |dame |muestrame )+/u, '');
    if (!query) return [];
    const parts = query.split(' ');
    const locale = Math.max(0, languages.indexOf(lang));
    const results = catalogue(lang).map(row => {
      const label = row[locale];
      if (query === normalize(label)) return { label, score: 0 };
      const score = Math.max(...row.map((option, index) => rank(normalize(option), query, parts) * 2 + Number(index === locale)));
      return { label, score };
    }).filter(result => result.score > 1);
    return [...new Set(results.sort((a, b) => b.score - a.score).map(result => result.label))].slice(0, 3);
  }

  function complete(value, lang) {
    if (!startingFragment(value)) return null;
    const locale = Math.max(0, languages.indexOf(lang));
    const prefix = value.trimStart();
    const rows = catalogue(lang);
    const candidates = [...rows.map(row => row[locale]), ...rows.flat()];
    const completion = candidates.map(item => item.replace(/^[¿¡]/u, '')).find(item =>
      item.length > prefix.length && item.toLowerCase().startsWith(prefix.toLowerCase()));
    if (!completion) return null;
    return { suffix: completion.slice(prefix.length), value: value + completion.slice(prefix.length) };
  }

  function bind(input, container) {
    const field = input.parentElement;
    const tail = document.createElement('span');
    const invisible = document.createElement('span');
    const suffix = document.createElement('span');
    tail.className = 'dot-completion-tail';
    tail.setAttribute('aria-hidden', 'true');
    invisible.className = 'dot-completion-prefix';
    tail.append(invisible, suffix);
    tail.hidden = true;
    field.appendChild(tail);

    const popup = document.createElement('div');
    popup.className = 'dot-autocomplete';
    const heading = document.createElement('div');
    heading.className = 'dot-completion-heading';
    const title = document.createElement('span');
    title.id = input.id + 'SuggestionHeading';
    const help = document.createElement('span');
    help.className = 'dot-completion-key';
    heading.append(title, help);
    const list = document.createElement('div');
    list.id = input.id + 'Suggestions';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-labelledby', title.id);
    popup.hidden = true;
    popup.append(heading, list);
    container.appendChild(popup);
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-controls', list.id);
    let active = -1;
    let completion = null;

    function close() {
      popup.hidden = true;
      tail.hidden = true;
      completion = null;
      list.replaceChildren();
      active = -1;
      input.removeAttribute('aria-activedescendant');
    }

    function updateTail(lang) {
      completion = input.selectionEnd === input.value.length && input.selectionStart === input.selectionEnd
        ? complete(input.value, lang) : null;
      tail.hidden = !completion;
      help.hidden = !completion;
      if (!completion) return;
      const style = window.getComputedStyle(input);
      tail.style.font = style.font;
      tail.style.letterSpacing = style.letterSpacing;
      invisible.textContent = input.value;
      suffix.textContent = completion.suffix;
      if (invisible.getBoundingClientRect().width + 10 > input.clientWidth || input.scrollTop || input.scrollLeft) {
        completion = null;
        tail.hidden = true;
        help.hidden = true;
      }
    }

    function update() {
      close();
      const lang = window.JasonRuntimePrefs?.language || document.documentElement.lang;
      const suggestions = suggest(input.value, lang);
      if (!suggestions.length) return;
      title.textContent = listLabels[languages.indexOf(lang)] || listLabels[0];
      help.textContent = tabLabels[languages.indexOf(lang)] || tabLabels[0];
      list.replaceChildren(...suggestions.map((text, index) => {
        const option = document.createElement('div');
        option.id = list.id + '-' + index;
        option.className = 'dot-autocomplete-option';
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', 'false');
        option.textContent = text;
        return option;
      }));
      popup.hidden = false;
      updateTail(lang);
    }

    function choose(value) {
      input.value = value;
      input.focus({ preventScroll: true });
      input.setSelectionRange(input.value.length, input.value.length);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      close();
    }

    input.addEventListener('input', event => event.isComposing ? close() : update());
    input.addEventListener('compositionstart', close);
    input.addEventListener('compositionend', update);
    input.addEventListener('focus', update);
    input.addEventListener('blur', close);
    input.form?.addEventListener('submit', close);
    popup.addEventListener('pointerdown', event => {
      if (event.target.closest('[role="option"]')) event.preventDefault();
    });
    list.addEventListener('click', event => {
      const option = event.target.closest('[role="option"]');
      if (option) choose(option.textContent);
    });
    input.addEventListener('keydown', event => {
      if (popup.hidden || event.isComposing || event.keyCode === 229 || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === 'Escape') {
        close();
      } else if (completion && (event.key === 'Tab' || event.key === 'ArrowRight') && input.selectionStart === input.value.length) {
        choose(completion.value);
      } else if (event.key === 'Enter' && active >= 0) {
        choose(list.children[active].textContent);
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const count = list.childElementCount;
        list.children[active]?.setAttribute('aria-selected', 'false');
        if (event.key === 'ArrowDown') active = (active + 1) % count;
        else active = active <= 0 ? count - 1 : active - 1;
        const option = list.children[active];
        option.setAttribute('aria-selected', 'true');
        input.setAttribute('aria-activedescendant', option.id);
        option.scrollIntoView({ block: 'nearest' });
      } else return;
      event.preventDefault();
    }, { capture: true });
    input.addEventListener('select', () => {
      if (!popup.hidden) updateTail(window.JasonRuntimePrefs?.language || document.documentElement.lang);
    });
    input.addEventListener('keyup', event => {
      if (!popup.hidden && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        updateTail(window.JasonRuntimePrefs?.language || document.documentElement.lang);
      }
    });
    window.addEventListener('site:languagechange', close);
    return { close };
  }

  window.JasonDotAutocomplete = { bind, suggest, complete };
})();
