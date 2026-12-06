(() => {
  const searchButton = document.getElementById('siteSearchToggle');
  if (!searchButton) return;

  const site = window.JasonSite || {};
  const i18n = window.JasonI18n || {};
  const pageTitles = i18n.pageTitles || {};
  const indexCache = {};
  const suggestionCache = {};
  const pendingHighlightStorageKey = 'jason-portfolio-search-highlight';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let isOpen = false;
  let modal;
  let backdrop;
  let input;
  let status;
  let results;
  let closeButton;
  let autocomplete;
  let activeHighlightTimeout = null;
  let isInputActive = false;
  let keepSuggestionsOnBlur = false;
  const backgroundInertState = new Map();

  const setBackgroundInert = (active) => {
    if (active) {
      Array.from(document.body.children).forEach((element) => {
        if (element === modal || element === backdrop || element.tagName === 'SCRIPT') return;
        if (!backgroundInertState.has(element)) backgroundInertState.set(element, element.hasAttribute('inert'));
        element.inert = true;
      });
      return;
    }
    backgroundInertState.forEach((wasInert, element) => { element.inert = wasInert; });
    backgroundInertState.clear();
  };

  const updateSearchUiState = () => {
    if (!modal || !input || !searchButton) return;
    const hasQuery = Boolean(String(input.value || '').trim());
    modal.classList.toggle('has-query', hasQuery);
    searchButton.classList.toggle('is-search-open', isOpen);
    searchButton.classList.toggle('is-search-active', hasQuery);
  };

  const getLang = () => {
    if (typeof i18n.getCurrentLanguage === 'function') {
      return i18n.getCurrentLanguage() || document.documentElement.lang || 'en';
    }
    return document.documentElement.lang || 'en';
  };

  const translate = (key, fallback, lang) => {
    if (typeof i18n.translate === 'function') {
      return i18n.translate(key, lang || getLang()) || fallback || key;
    }
    return fallback || key;
  };

  const escapeHtml = (value) => String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const stripHtml = (value) => String(value || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const normalizeText = (value) => String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const unique = (items) => {
    const seen = new Set();
    return items.filter((item) => {
      const key = normalizeText(item);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const getPageTitle = (pageId, lang) => {
    const titles = pageTitles[pageId] || {};
    return titles[lang] || titles.en || pageId;
  };

  const getCurrentPageFile = () => window.location.pathname.split('/').pop() || 'index.html';

  const getFileFromHref = (href) => {
    const raw = String(href || '').split('#')[0];
    if (!raw) return getCurrentPageFile();
    const file = raw.split('/').pop();
    return file || 'index.html';
  };

  const buildHref = (url) => {
    const parts = String(url || '').split('#');
    const file = parts[0] || 'index.html';
    const hash = parts[1] ? `#${parts[1]}` : '';
    if (getCurrentPageFile() === file) {
      return hash || file;
    }
    return `${file}${hash}`;
  };

  const getCannedSuggestions = (lang) => {
    const suggestions = {
      en: [
        'Education',
        'Education background',
        'HKUST',
        'Skills',
        'Featured Projects',
        'AWS Hackathon',
        'HAECO Co-op experience',
        'Bay Management System',
        'Final Year Project',
        'Contact information',
        'Resume / CV',
        'GitHub'
      ],
      'zh-TW': [
        '教育背景',
        'HKUST',
        '技能',
        '精選項目',
        'AWS黑客松',
        'HAECO Co-op experience',
        'Bay Management System',
        '畢業專題',
        '聯絡資料',
        '履歷',
        'GitHub'
      ],
      'zh-CN': [
        '教育背景',
        'HKUST',
        '技能',
        '精选项目',
        'AWS黑客松',
        'HAECO Co-op experience',
        'Bay Management System',
        '毕业专题',
        '联络资料',
        '履历',
        'GitHub'
      ],
      es: [
        'Educacion',
        'HKUST',
        'Habilidades',
        'Proyectos destacados',
        'AWS Hackathon',
        'Experiencia Co-op en HAECO',
        'Bay Management System',
        'Proyecto final',
        'Informacion de contacto',
        'CV',
        'GitHub'
      ]
    };

    return suggestions[lang] || suggestions.en;
  };

  const addEntry = (entries, config) => {
    const pageTitle = getPageTitle(config.pageId, config.lang);
    const heading = config.heading;
    const text = unique(config.textParts || []).join(' ');
    const suggestionKeywords = unique(config.suggestionKeywords || []);
    const aliases = unique(config.aliases || []);
    entries.push({
      pageId: config.pageId,
      pageTitle,
      heading,
      href: buildHref(config.href),
      text,
      suggestionKeywords,
      aliases,
      searchText: normalizeText([pageTitle, heading, text, suggestionKeywords.join(' '), aliases.join(' ')].join(' '))
    });
  };

  const buildSearchIndex = (lang) => {
    if (indexCache[lang]) return indexCache[lang];

    const entries = [];
    const t = (key, fallback) => translate(key, fallback, lang);

    addEntry(entries, {
      lang,
      pageId: 'home',
      href: 'index.html#home',
      heading: t('nav.about', 'About'),
      textParts: [
        t('hero.tagline', 'Industrial Engineering x Data x AI Systems'),
        t('hero.intro', ''),
        t('hero.rail.focus.value', ''),
        t('hero.rail.focus.desc', '')
      ],
      suggestionKeywords: ['Jason Au-Yeung', 'Industrial Engineering', 'Data', 'AI Systems']
    });

    addEntry(entries, {
      lang,
      pageId: 'home',
      href: 'index.html#awards',
      heading: t('awards.title', 'Awards & Achievements'),
      textParts: [
        t('awards.hackathon.desc', ''),
        t('awards.techathon.desc', ''),
        t('awards.leanday.desc', ''),
        t('awards.academic.desc', '')
      ],
      suggestionKeywords: ['AWS AI Hackathon', 'Grand Prize', 'Academic Excellence', 'Lean Day', 'Techathon']
    });

    addEntry(entries, {
      lang,
      pageId: 'home',
      href: 'index.html#experience',
      heading: t('exp.title', 'Professional Experience'),
      textParts: [
        t('exp.haeco.title', ''),
        t('exp.haeco.company', ''),
        t('exp.haeco.dept', ''),
        t('exp.hkust.title', ''),
        t('exp.hkust.company', ''),
        t('exp.speedy.title', ''),
        t('exp.speedy.company', '')
      ],
      suggestionKeywords: ['HAECO', 'Co-op', 'ITSO', 'Speedy Group', 'Asset Management']
    });

    addEntry(entries, {
      lang,
      pageId: 'home',
      href: 'index.html#c4t-labs',
      heading: 'C4T Labs',
      textParts: [t('exp.c4t.title', 'Solutions Engineer'), t('exp.c4t.period', ''), t('exp.c4t.scope', '')],
      suggestionKeywords: ['C4T Labs', t('exp.c4t.title', 'Solutions Engineer')],
      aliases: ['C4T', 'Solutions Engineer', '解決方案工程師', '解决方案工程师', 'Ingeniero de soluciones']
    });

    addEntry(entries, {
      lang,
      pageId: 'home',
      href: 'index.html#handsel-project',
      heading: t('proj.handsel.title', 'Handsel'),
      textParts: [t('proj.handsel.desc', ''), t('proj.handsel.work', ''), t('proj.handsel.funding', '')],
      suggestionKeywords: ['Handsel', t('proj.handsel.programme', 'HKSTP Ideation Programme')],
      aliases: ['HKSTP', 'Ideation', '科技園', '科技园', '信約', '信约']
    });

    [
      ['#portal', 'sf.workstreams.portal', 'DI Galaxy Portal', ['DI Galaxy', 'AI agent platform', '智能體平台', '智能体平台']],
      ['#procurement', 'sf.workstreams.procurement', 'Procurement AI Agent', ['Procurement AI', 'RFQ', '採購智能體', '采购智能体']],
      ['#training', 'sf.training.reach', 'AI adoption training', ['70+ managers', 'enterprise AI training', 'AI 培訓', 'AI 培训']]
    ].forEach(([hash, key, fallback, aliases]) => {
      addEntry(entries, {
        lang,
        pageId: 'sf',
        href: 'sf-supply-chain.html' + hash,
        heading: t(key + '.title', fallback),
        textParts: [t(key + '.desc', ''), t('sf.hero.intro', '')],
        suggestionKeywords: [fallback],
        aliases
      });
    });

    addEntry(entries, {
      lang,
      pageId: 'home',
      href: 'index.html#hkust-itso',
      heading: t('exp.itso.company', 'HKUST ITSO'),
      textParts: [t('exp.itso.title', ''), t('exp.itso.desc', '')],
      suggestionKeywords: ['HKUST ITSO', 'Duo MFA'],
      aliases: ['ITSO', 'campus IT support', 'Duo', '資訊科技服務處', '信息技术服务处']
    });

    addEntry(entries, {
      lang,
      pageId: 'home',
      href: 'index.html#inventory-project',
      heading: t('proj.fyp.title', 'Multi-Agent Inventory Decision Support'),
      textParts: [t('proj.fyp.role', ''), t('proj.fyp.desc', ''), t('proj.fyp.result', '')],
      suggestionKeywords: ['Multi-Agent Inventory', 'AutoGen', 'EOQ / ROP'],
      aliases: ['FYP', 'Inventory Decision Support', '庫存決策', '库存决策']
    });

    addEntry(entries, {
      lang,
      pageId: 'home',
      href: 'index.html#projects',
      heading: t('proj.title', 'Featured Projects'),
      textParts: [
        t('proj.haeco.title', ''),
        t('proj.haeco.desc', ''),
        t('proj.haeco.ach1', ''),
        t('proj.haeco.ach2', ''),
        t('proj.haeco.ach3', ''),
        t('proj.haeco.ach4', ''),
        t('proj.fyp.title', ''),
        t('proj.fyp.desc', ''),
        t('proj.fyp.method1', ''),
        t('proj.fyp.method2', ''),
        t('proj.fyp.method3', ''),
        t('proj.fyp.method4', ''),
        t('proj.tag.awsq', ''),
        t('proj.tag.kiro', ''),
        t('proj.tag.python', ''),
        t('proj.tag.automl', ''),
        t('proj.tag.simulation', ''),
        t('proj.tag.optimization', ''),
        t('proj.tag.datamining', ''),
        t('proj.tag.stats', ''),
        t('proj.tag.sqlite', ''),
        t('proj.tag.dbdesign', ''),
        t('proj.tag.sql', '')
      ],
      suggestionKeywords: ['Bay Management System', 'Kiro', 'AWS Q Developer', 'SQLite', 'AutoML', 'Simulation', 'Optimization', 'Data Mining', 'SQL']
    });

    addEntry(entries, {
      lang,
      pageId: 'home',
      href: 'index.html#education',
      heading: t('edu.title', 'Education'),
      textParts: [
        t('edu.hkust.name', ''),
        t('edu.hkust.degree', ''),
        t('edu.hkust.minor.value', ''),
        t('edu.hkust.fyp.value', ''),
        t('edu.hku.name', ''),
        t('edu.hku.degree', ''),
        t('edu.hku.proj1', ''),
        t('edu.hku.proj2', ''),
        t('edu.hku.award1', ''),
        t('edu.hku.award2', ''),
        t('edu.hku.leadership.value', '')
      ],
      suggestionKeywords: ['HKUST', 'Industrial Engineering', 'Big Data Technology', 'Inventory Control']
    });

    addEntry(entries, {
      lang,
      pageId: 'home',
      href: 'index.html#skills',
      heading: t('skills.title', 'Skills & Expertise'),
      textParts: [
        t('skills.programming.title', ''),
        t('skills.ai.title', ''),
        t('skills.creative.title', ''),
        t('skills.soft.title', ''),
        'Python',
        'R',
        'Octave',
        'SQLite',
        'SQL',
        'AWS Q Developer',
        'Kiro',
        'OpenAI Codex',
        'AutoML',
        t('skills.creative.msoffice', ''),
        t('skills.creative.canva', ''),
        t('skills.creative.adobe', ''),
        t('skills.creative.photo', ''),
        t('skills.creative.video', ''),
        t('skills.soft.critical', ''),
        t('skills.soft.decision', ''),
        t('skills.soft.teamwork', ''),
        t('skills.soft.negotiation', ''),
        t('skills.soft.leadership', ''),
        t('skills.soft.problem', ''),
        t('skills.languages.title', ''),
        t('skills.languages.english', ''),
        t('skills.languages.cantonese', ''),
        t('skills.languages.mandarin', ''),
        t('skills.certs.title', ''),
        t('skills.certs.cert1', ''),
        t('skills.certs.cert2', '')
      ],
      suggestionKeywords: ['Python', 'SQLite', 'SQL', 'AWS Q Developer', 'Kiro', 'OpenAI Codex', 'Canva', 'Adobe Creative']
    });

    addEntry(entries, {
      lang,
      pageId: 'home',
      href: 'index.html#contact',
      heading: t('contact.title', 'Get in Touch'),
      textParts: [
        t('contact.intro', ''),
        'Direct contact',
        'Contact form',
        'Send a message directly from this site',
        'Project collaborations',
        'Internship opportunities',
        t('contact.resume', 'Resume'),
        t('contact.github', 'GitHub')
      ],
      suggestionKeywords: ['Contact form', 'Send a message', 'Resume / CV', 'Project collaboration', 'GitHub'],
      aliases: [
        'How can I contact Jason?',
        'Contact Jason',
        'Contact info',
        'Email Jason',
        'GitHub',
        "What is Jason's GitHub?",
        "View Jason's resume",
        '履歷',
        '履历',
        '聯絡',
        '联络'
      ]
    });

    addEntry(entries, {
      lang,
      pageId: 'home',
      href: 'index.html#resume',
      heading: t('resume.modal.title', 'Jason Au-Yeung · CV'),
      textParts: [t('contact.resume.copy', ''), t('resume.modal.note', ''), t('resume.pdfInfo', ''), t('resume.skills', '')],
      suggestionKeywords: ['Resume / CV', '2027 CV', '履歷', '简历'],
      aliases: ['CV', 'Resume', 'English CV', 'Chinese CV', '履歷', '履历', '简历', '中文履歷', '中文履历', '中文簡歷', '中文简历', 'Currículum']
    });

    addEntry(entries, {
      lang,
      pageId: 'home',
      href: 'https://github.com/Jasonauyeungaa',
      heading: t('contact.github', 'GitHub'),
      textParts: [
        t('contact.github', 'GitHub'),
        ({
          en: "Jason's GitHub profile is the place to look at code work and technical repositories.",
          'zh-TW': 'Jason 的 GitHub 適合查看程式碼作品與技術儲存庫。',
          'zh-CN': 'Jason 的 GitHub 适合查看代码作品与技术仓库。',
          es: 'El GitHub de Jason es el mejor lugar para ver trabajo de código y repositorios técnicos.'
        }[lang] || "Jason's GitHub profile is the place to look at code work and technical repositories.")
      ],
      suggestionKeywords: ['GitHub', 'Code repositories', 'Technical projects'],
      aliases: [
        "What is Jason's GitHub?",
        'Jason GitHub',
        'GitHub profile',
        'Code repositories',
        '程式碼',
        '代码',
        'GitHub'
      ]
    });

    addEntry(entries, {
      lang,
      pageId: 'coop',
      href: 'coop.html#overview',
      heading: t('coop.nav.overview', 'Overview'),
      textParts: [
        t('coop.hero.title', ''),
        t('coop.hero.department', ''),
        t('coop.hero.period', ''),
        t('coop.hero.intro', '')
      ],
      suggestionKeywords: ['HAECO Co-op', 'Transformation & Technology', 'Technology Innovation Team', '5 months']
    });

    addEntry(entries, {
      lang,
      pageId: 'coop',
      href: 'coop.html#highlights',
      heading: t('coop.nav.highlights', 'Highlights'),
      textParts: [
        t('coop.highlights.title', ''),
        t('coop.highlights.hackathon.title', ''),
        t('coop.highlights.hackathon.desc', ''),
        t('coop.highlights.techathon.title', ''),
        t('coop.highlights.techathon.desc', ''),
        t('coop.highlights.leanday.title', ''),
        t('coop.highlights.leanday.desc', ''),
        t('coop.highlights.reinvent.title', ''),
        t('coop.highlights.reinvent.desc', '')
      ],
      suggestionKeywords: ['Techathon', 'Lean Day', 'AWS re:Invent', 'Media Interviews']
    });

    addEntry(entries, {
      lang,
      pageId: 'coop',
      href: 'coop.html#learnings',
      heading: t('coop.nav.learnings', 'Learnings'),
      textParts: [
        t('coop.learnings.title', ''),
        t('coop.learnings.intro', ''),
        t('coop.learnings.tech.item1', ''),
        t('coop.learnings.strategy.item1', ''),
        t('coop.learnings.innovation.item1', '')
      ],
      suggestionKeywords: ['Leadership', 'Operations', 'AI', 'Reflection']
    });

    addEntry(entries, {
      lang,
      pageId: 'hackathon',
      href: 'hackathon.html#award',
      heading: t('hack.nav.award', 'Award'),
      textParts: [
        t('hack.hero.title', ''),
        t('hack.hero.subtitle', ''),
        t('hack.hero.tagline', '')
      ],
      suggestionKeywords: ['AWS AI Hackathon', 'Grand Prize', '130+ teams', '14 days']
    });

    addEntry(entries, {
      lang,
      pageId: 'hackathon',
      href: 'hackathon.html#challenge',
      heading: t('hack.nav.challenge', 'Challenge'),
      textParts: [
        t('hack.challenge.title', ''),
        t('hack.challenge.heading', ''),
        t('hack.challenge.desc', '')
      ],
      suggestionKeywords: ['Aircraft Bay Assignment', 'Manual Planning', 'Constraints']
    });

    addEntry(entries, {
      lang,
      pageId: 'hackathon',
      href: 'hackathon.html#solution',
      heading: t('hack.nav.solution', 'Solution'),
      textParts: [
        t('hack.solution.title', ''),
        t('hack.solution.item1.title', ''),
        t('hack.solution.item1.desc', ''),
        t('hack.solution.item2.title', ''),
        t('hack.solution.item2.desc', ''),
        t('hack.solution.item4.title', ''),
        t('hack.solution.item4.desc', '')
      ],
      suggestionKeywords: ['Optimization', 'Real-time Visualization', 'Dashboard', 'Chatbot']
    });

    addEntry(entries, {
      lang,
      pageId: 'hackathon',
      href: 'hackathon.html#media',
      heading: t('hack.nav.impact', 'Impact'),
      textParts: [
        t('hack.impact.title', ''),
        t('hack.impact.media.title', ''),
        t('hack.impact.media.item1', ''),
        t('hack.impact.media.item2', ''),
        t('hack.impact.global.desc1', ''),
        t('hack.impact.global.desc2', '')
      ],
      suggestionKeywords: ['SCMP', 'unwire.hk', 'AWS Hong Kong', 'Las Vegas', 're:Invent']
    });

    addEntry(entries, {
      lang,
      pageId: 'hackathon',
      href: 'hackathon.html#reflection',
      heading: t('hack.reflection.title', 'Reflection'),
      textParts: [
        t('hack.reflection.intro', ''),
        t('hack.reflection.meaning.body', ''),
        t('hack.reflection.future.body', '')
      ],
      suggestionKeywords: ['Reflection', 'Future', 'Practical AI']
    });

    addEntry(entries, {
      lang,
      pageId: 'policy',
      href: 'policy.html#purpose',
      heading: t('policy.purpose.title', 'Purpose of This Website'),
      textParts: [
        stripHtml(t('policy.purpose.body', ''))
      ],
      suggestionKeywords: ['Policy', 'Website Purpose']
    });

    addEntry(entries, {
      lang,
      pageId: 'policy',
      href: 'policy.html#accuracy',
      heading: t('policy.accuracy.title', 'Accuracy and CV Precedence'),
      textParts: [
        stripHtml(t('policy.accuracy.body', ''))
      ],
      suggestionKeywords: ['Accuracy', 'CV Precedence', 'Official CV']
    });

    addEntry(entries, {
      lang,
      pageId: 'policy',
      href: 'policy.html#chatbot',
      heading: t('policy.chatbot.title', 'About Jason Dot and JASE'),
      textParts: [
        stripHtml(t('policy.chatbot.body', ''))
      ],
      suggestionKeywords: ['Chatbot Notice', 'AI-generated', 'Search vs Chatbot']
    });

    indexCache[lang] = entries;
    return entries;
  };

  const buildSuggestionPool = (lang) => {
    if (suggestionCache[lang]) return suggestionCache[lang];

    const index = buildSearchIndex(lang);
    const pool = [];

    index.forEach((entry) => {
      pool.push(entry.heading);
      pool.push(`${entry.pageTitle} ${entry.heading}`);
      entry.suggestionKeywords.forEach((keyword) => pool.push(keyword));
    });

    getCannedSuggestions(lang).forEach((item) => pool.push(item));

    suggestionCache[lang] = unique(pool);
    return suggestionCache[lang];
  };

  const scoreSuggestion = (query, suggestion) => {
    const normalizedQuery = normalizeText(query);
    const normalizedSuggestion = normalizeText(suggestion);
    if (!normalizedQuery || !normalizedSuggestion.includes(normalizedQuery)) return -1;
    if (normalizedSuggestion === normalizedQuery) return 100;
    if (normalizedSuggestion.indexOf(normalizedQuery) === 0) return 90;
    if (normalizedSuggestion.indexOf(` ${normalizedQuery}`) !== -1) return 80;
    return 60 - Math.min(normalizedSuggestion.indexOf(normalizedQuery), 40);
  };

  const getHighlightTarget = (target) => {
    if (!target) return null;

    if (target.matches('.section-title, h1, h2, h3, h4, h5, h6')) {
      return target;
    }

    return target.querySelector('.section-title, h1, h2, h3, h4, h5, h6') || target;
  };

  const storePendingHighlight = (href, query) => {
    try {
      window.sessionStorage.setItem(pendingHighlightStorageKey, JSON.stringify({
        file: getFileFromHref(href),
        hash: String(href || '').includes('#') ? `#${String(href).split('#')[1]}` : '',
        query: String(query || '').trim(),
        ts: Date.now()
      }));
    } catch (error) {
      // Ignore storage failures so navigation still works.
    }
  };

  const clearPendingHighlight = () => {
    try {
      window.sessionStorage.removeItem(pendingHighlightStorageKey);
    } catch (error) {
      // Ignore storage failures so the current interaction can continue.
    }
  };

  const applyTargetHighlight = (target) => {
    const highlightTarget = getHighlightTarget(target);
    if (!highlightTarget) return;

    if (activeHighlightTimeout) {
      window.clearTimeout(activeHighlightTimeout);
      activeHighlightTimeout = null;
    }

    highlightTarget.classList.remove('site-search-target-highlight');
    void highlightTarget.offsetWidth;
    highlightTarget.classList.add('site-search-target-highlight');

    activeHighlightTimeout = window.setTimeout(() => {
      highlightTarget.classList.remove('site-search-target-highlight');
      activeHighlightTimeout = null;
    }, 2000);
  };

  const navigateToHashTarget = (hash, { updateHistory = true } = {}) => {
    if (!hash) return false;
    if (hash === '#resume') {
      if (updateHistory) window.location.hash = hash;
      return true;
    }

    const target = document.querySelector(hash);
    if (!target) return false;

    if (updateHistory) {
      const nextUrl = `${window.location.pathname}${window.location.search}${hash}`;
      window.history.pushState(null, '', nextUrl);
    }

    const scrollTarget = getHighlightTarget(target);
    if (typeof site.scrollToElement === 'function') {
      site.scrollToElement(scrollTarget || target, {
        extraOffset: 16
      });
    } else {
      target.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start'
      });
    }

    const highlightDelay = prefersReducedMotion ? 0 : 260;
    window.setTimeout(() => applyTargetHighlight(target), highlightDelay);
    return true;
  };

  const consumePendingHighlight = () => {
    let payload = null;

    try {
      payload = JSON.parse(window.sessionStorage.getItem(pendingHighlightStorageKey) || 'null');
    } catch (error) {
      payload = null;
    }

    if (!payload) return;

    const isStale = Math.abs(Date.now() - Number(payload.ts || 0)) > 15000;
    const sameFile = payload.file === getCurrentPageFile();
    const sameHash = !payload.hash || payload.hash === window.location.hash;

    clearPendingHighlight();

    if (isStale || !sameFile || !sameHash || !payload.hash) return;

    window.requestAnimationFrame(() => {
      navigateToHashTarget(payload.hash, { updateHistory: false });
    });
  };

  const getSuggestions = (query, lang) => {
    const pool = buildSuggestionPool(lang);
    return pool
      .map((item) => ({ item, score: scoreSuggestion(query, item) }))
      .filter((item) => item.score >= 0)
      .sort((left, right) => right.score - left.score || left.item.length - right.item.length)
      .slice(0, 6)
      .map((item) => item.item);
  };

  const hideSuggestions = () => {
    if (!autocomplete) return;
    autocomplete.hidden = true;
    autocomplete.innerHTML = '';
  };

  const createSnippet = (entry, query) => {
    const text = entry.text || entry.heading;
    const normalizedQuery = normalizeText(query);
    if (!normalizedQuery) return text;

    const words = normalizedQuery.split(' ').filter(Boolean);
    const lowered = text.toLowerCase();
    let index = -1;

    words.forEach((word) => {
      const nextIndex = lowered.indexOf(word.toLowerCase());
      if (nextIndex !== -1 && (index === -1 || nextIndex < index)) {
        index = nextIndex;
      }
    });

    const start = Math.max(0, index - 60);
    const end = Math.min(text.length, start + 180);
    const prefix = start > 0 ? '...' : '';
    const suffix = end < text.length ? '...' : '';
    return `${prefix}${text.slice(start, end).trim()}${suffix}`;
  };

  // Single-typo tolerance (substitution, insertion, or deletion).
  const isNearMatch = (a, b) => {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    let j = 0;
    let edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i += 1; j += 1; continue; }
      if (edits) return false;
      edits = 1;
      if (a.length > b.length) i += 1;
      else if (a.length < b.length) j += 1;
      else { i += 1; j += 1; }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  };

  const hasCjk = (value) => /[\u3400-\u9fff]/u.test(value);

  const getEntryTokens = (entry) => {
    if (!entry._tokens) {
      entry._tokens = Array.from(new Set(String(entry.searchText || '').split(' ').filter(Boolean)));
    }
    return entry._tokens;
  };

  // How strongly a query term matches this entry: 1 exact, 0.8 one typo,
  // 0.7 prefix, partial for CJK bigram overlap, 0 no match.
  const termMatchStrength = (term, entry) => {
    if (entry.searchText.indexOf(term) !== -1) return 1;

    if (hasCjk(term)) {
      if (term.length < 2) return 0;
      let hits = 0;
      let total = 0;
      for (let i = 0; i < term.length - 1; i += 1) {
        total += 1;
        if (entry.searchText.indexOf(term.slice(i, i + 2)) !== -1) hits += 1;
      }
      return total && hits / total >= 0.5 ? 0.7 * (hits / total) : 0;
    }

    if (term.length < 4) return 0;

    let best = 0;
    const tokens = getEntryTokens(entry);
    for (const token of tokens) {
      if (
        token.length >= 4 &&
        Math.abs(token.length - term.length) <= 3 &&
        (token.startsWith(term) || term.startsWith(token))
      ) {
        best = Math.max(best, 0.7);
      } else if (term.length >= 5 && isNearMatch(term, token)) {
        best = Math.max(best, 0.8);
      }
      if (best === 1) break;
    }
    return best;
  };

  const scoreEntry = (entry, query) => {
    const normalizedQuery = normalizeText(query);
    const terms = normalizedQuery.split(' ').filter(Boolean);
    if (!terms.length) return -1;

    let score = 0;
    let aliasScore = 0;
    const heading = normalizeText(entry.heading);
    const pageTitle = normalizeText(entry.pageTitle);
    const aliases = (entry.aliases || []).map((alias) => normalizeText(alias)).filter(Boolean);

    aliases.forEach((alias) => {
      if (alias === normalizedQuery) aliasScore += 50;
      else if (alias.indexOf(normalizedQuery) === 0) aliasScore += 28;
      else if (alias.includes(normalizedQuery)) aliasScore += 16;
    });
    score += aliasScore;

    let unmatchedTerms = 0;
    for (let i = 0; i < terms.length; i += 1) {
      const term = terms[i];
      const strength = termMatchStrength(term, entry);
      if (strength === 0) {
        unmatchedTerms += 1;
        continue;
      }
      score += strength * 6;
      if (heading === term) score += 40;
      else if (heading.indexOf(term) === 0) score += 28;
      else if (heading.indexOf(` ${term}`) !== -1) score += 18;
      if (pageTitle.indexOf(term) !== -1) score += 10;
      score += Math.min(entry.searchText.split(term).length - 1, 5);
    }

    // Every term must match somehow, unless a strong alias hit carries it.
    if (unmatchedTerms > 0 && aliasScore < 16) return -1;

    return score;
  };

  const renderSuggestions = (query) => {
    if (!autocomplete) return;

    const trimmed = String(query || '').trim();
    if (!trimmed || !isInputActive) {
      hideSuggestions();
      return;
    }

    const suggestions = getSuggestions(trimmed, getLang());
    if (!suggestions.length) {
      hideSuggestions();
      return;
    }

    autocomplete.hidden = false;
    autocomplete.innerHTML = suggestions.map((suggestion) => (
      `<button type="button" class="site-search-suggestion" data-suggestion="${escapeHtml(suggestion)}">${escapeHtml(suggestion)}</button>`
    )).join('');

    autocomplete.querySelectorAll('.site-search-suggestion').forEach((button) => {
      button.addEventListener('click', () => {
        input.value = button.dataset.suggestion || button.textContent || '';
        isInputActive = false;
        hideSuggestions();
        performSearch(input.value);
        input.focus();
      });
    });
  };

  const getRecentSearches = () => {
    const list = window.JPStore ? window.JPStore.get('recent-searches', []) : [];
    return Array.isArray(list) ? list.slice(0, 6) : [];
  };

  const rememberRecentSearch = (query) => {
    const trimmed = String(query || '').trim();
    if (trimmed.length < 2) return;
    const list = [
      trimmed,
      ...getRecentSearches().filter((item) => item.toLowerCase() !== trimmed.toLowerCase())
    ].slice(0, 6);
    window.JPStore?.set('recent-searches', list);
  };

  const getRecentLabel = (lang) => ({
    en: 'Recent searches',
    'zh-TW': '最近搜尋',
    'zh-CN': '最近搜索',
    es: 'Búsquedas recientes'
  }[lang] || 'Recent searches');

  const renderEmptyState = () => {
    status.textContent = '';
    const recents = getRecentSearches();
    const recentHtml = recents.length
      ? `<div class="site-search-recent-wrap">
          <span class="site-search-group-title">${escapeHtml(getRecentLabel(getLang()))}</span>
          <div class="site-search-recent">
            ${recents.map((item) => `<button type="button" class="site-search-recent-chip" data-query="${escapeHtml(item)}">${escapeHtml(item)}</button>`).join('')}
          </div>
        </div>`
      : '';
    results.innerHTML = `<p class="site-search-empty">${escapeHtml(translate('search.empty', 'Type words that appear on the pages.'))}</p>${recentHtml}`;
    results.querySelectorAll('.site-search-recent-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        input.value = chip.dataset.query || '';
        performSearch(input.value);
        input.focus();
      });
    });
    results.scrollTop = 0;
  };

  const highlightTerms = (text, query) => {
    const safe = escapeHtml(text);
    const terms = normalizeText(query).split(' ').filter((term) => term.length >= 2);
    if (!terms.length) return safe;
    const pattern = terms
      .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('|');
    try {
      return safe.replace(new RegExp(`(${pattern})`, 'giu'), '<mark class="site-search-mark">$1</mark>');
    } catch (error) {
      return safe;
    }
  };

  const renderResults = (matches, query) => {
    const count = matches.length;
    const label = count === 1
      ? translate('search.result', 'result')
      : translate('search.results', 'results');

    status.textContent = `${count} ${label}`;

    if (!count) {
      results.innerHTML = `<p class="site-search-empty">${escapeHtml(translate('search.noResults', 'No matching page text found.'))}</p>`;
      results.scrollTop = 0;
      return;
    }

    const groups = [];
    matches.forEach((match) => {
      let group = groups.find((item) => item.title === match.pageTitle);
      if (!group) {
        group = { title: match.pageTitle, items: [] };
        groups.push(group);
      }
      group.items.push(match);
    });

    results.innerHTML = groups.map((group) => `
      <div class="site-search-group">
        <span class="site-search-group-title">${escapeHtml(group.title)}</span>
        ${group.items.map((match) => `
          <a class="site-search-result" href="${escapeHtml(match.href)}">
            <strong class="site-search-heading">${highlightTerms(match.heading, query)}</strong>
            <p class="site-search-snippet">${highlightTerms(createSnippet(match, query), query)}</p>
          </a>
        `).join('')}
      </div>
    `).join('');
    results.scrollTop = 0;
  };

  const findMatches = (query, lang, limit) => {
    const trimmed = String(query || '').trim();
    if (!trimmed) return [];
    return buildSearchIndex(lang)
      .map((entry) => ({
        entry,
        score: scoreEntry(entry, trimmed)
      }))
      .filter((item) => item.score >= 4)
      .sort((left, right) => right.score - left.score)
      .slice(0, limit)
      .map((item) => item.entry);
  };

  const performSearch = (query) => {
    const trimmed = String(query || '').trim();
    renderSuggestions(trimmed);
    if (!trimmed) renderEmptyState();
    else renderResults(findMatches(trimmed, getLang(), 24), trimmed);
    updateSearchUiState();
  };

  const syncUiText = () => {
    const openLabel = translate('search.open', 'Open search');
    searchButton.setAttribute('aria-label', openLabel);
    searchButton.setAttribute('title', openLabel);

    if (!modal) return;

    modal.querySelector('.site-search-title').textContent = translate('search.title', 'Search page text');
    input.placeholder = translate('search.placeholder', 'Search words on all pages');
    closeButton.setAttribute('aria-label', translate('search.close', 'Close search'));
    closeButton.setAttribute('title', translate('search.close', 'Close search'));
    input.setAttribute('aria-label', translate('search.placeholder', 'Search words on all pages'));
    performSearch(input.value);
  };

  let searchReturnFocus = null;

  const openSearch = (query, opener = document.activeElement) => {
    if (!modal || modal.inert || document.getElementById('jbContactSheet')?.open) return false;
    if (!isOpen) searchReturnFocus = opener;
    if (typeof query === 'string') input.value = query;
    isOpen = true;
    document.body.classList.add('search-open');
    document.querySelectorAll('.lang-dropdown').forEach((dropdown) => dropdown.classList.remove('show'));
    backdrop.setAttribute('aria-hidden', 'false');
    modal.setAttribute('aria-hidden', 'false');
    backdrop.classList.add('active');
    modal.classList.add('is-open');
    setBackgroundInert(true);
    syncUiText();
    updateSearchUiState();
    window.requestAnimationFrame(() => input.focus());
    return true;
  };

  const closeSearch = () => {
    if (!modal || !isOpen) return;
    isOpen = false;
    document.body.classList.remove('search-open');
    backdrop.classList.remove('active');
    modal.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    modal.setAttribute('aria-hidden', 'true');
    setBackgroundInert(false);
    autocomplete.hidden = true;
    updateSearchUiState();
    const focusTarget = searchReturnFocus instanceof HTMLElement && searchReturnFocus.isConnected
      ? searchReturnFocus : searchButton;
    searchReturnFocus = null;
    focusTarget.focus();
  };

  const createModal = () => {
    backdrop = document.createElement('div');
    backdrop.className = 'site-search-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');

    modal = document.createElement('section');
    modal.className = 'site-search-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'siteSearchTitle');
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = `
      <div class="site-search-shell">
        <div class="site-search-header">
          <h2 id="siteSearchTitle" class="site-search-title"></h2>
          <button type="button" class="site-search-close control-btn">×</button>
        </div>
        <div class="site-search-input-row">
          <label class="site-search-input-shell" for="siteSearchInput">
            <input id="siteSearchInput" class="site-search-input" type="search" autocomplete="off" spellcheck="false">
            <span class="site-search-icon" aria-hidden="true"></span>
          </label>
        </div>
        <div class="site-search-autocomplete" hidden></div>
        <div class="site-search-status" aria-live="polite"></div>
        <div class="site-search-results"></div>
      </div>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(modal);

    input = modal.querySelector('#siteSearchInput');
    status = modal.querySelector('.site-search-status');
    results = modal.querySelector('.site-search-results');
    closeButton = modal.querySelector('.site-search-close');
    autocomplete = modal.querySelector('.site-search-autocomplete');

    backdrop.addEventListener('click', closeSearch);
    closeButton.addEventListener('click', closeSearch);

    input.addEventListener('input', () => {
      isInputActive = true;
      performSearch(input.value);
    });

    input.addEventListener('focus', () => {
      isInputActive = true;
      renderSuggestions(input.value);
    });

    input.addEventListener('pointerdown', () => {
      isInputActive = true;
      window.setTimeout(() => renderSuggestions(input.value), 0);
    });

    input.addEventListener('keydown', () => {
      isInputActive = true;
    });

    input.addEventListener('blur', () => {
      window.setTimeout(() => {
        if (keepSuggestionsOnBlur) {
          keepSuggestionsOnBlur = false;
          return;
        }

        isInputActive = false;
        hideSuggestions();
      }, 0);
    });

    input.addEventListener('search', () => {
      performSearch(input.value);
    });

    input.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const items = Array.from(results.querySelectorAll('a.site-search-result'));
        if (!items.length) return;
        event.preventDefault();
        isInputActive = false;
        hideSuggestions();
        const current = results.querySelector('a.site-search-result.is-active');
        let index = items.indexOf(current);
        index = event.key === 'ArrowDown'
          ? Math.min(index + 1, items.length - 1)
          : Math.max(index - 1, 0);
        items.forEach((item) => item.classList.remove('is-active'));
        items[index].classList.add('is-active');
        items[index].scrollIntoView({ block: 'nearest' });
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        closeSearch();
        return;
      }

      if (event.key === 'Enter') {
        const active = results.querySelector('a.site-search-result.is-active');
        if (active) {
          event.preventDefault();
          rememberRecentSearch(input.value);
          active.click();
          return;
        }
        const firstSuggestion = autocomplete.querySelector('.site-search-suggestion');
        if (firstSuggestion && normalizeText(firstSuggestion.textContent).indexOf(normalizeText(input.value)) === 0) {
          event.preventDefault();
          firstSuggestion.click();
        }
      }
    });

    autocomplete.addEventListener('pointerdown', () => {
      keepSuggestionsOnBlur = true;
    });

    autocomplete.addEventListener('focusin', () => {
      isInputActive = true;
    });

    autocomplete.addEventListener('focusout', () => {
      window.setTimeout(() => {
        if (autocomplete.contains(document.activeElement) || document.activeElement === input) return;
        isInputActive = false;
        hideSuggestions();
      }, 0);
    });

    results.addEventListener('scroll', () => {
      isInputActive = false;
      hideSuggestions();
    }, { passive: true });

    results.addEventListener('pointerdown', (event) => {
      if (!event.target.closest('a.site-search-result') || document.activeElement !== input) return;
      // Keep the result under the pointer until the browser has dispatched click.
      keepSuggestionsOnBlur = true;
    });

    results.addEventListener('click', (event) => {
      const link = event.target.closest('a.site-search-result');
      if (!link) return;

      event.preventDefault();
      rememberRecentSearch(input?.value || '');

      const href = link.getAttribute('href') || '';
      const destinationFile = getFileFromHref(href);
      const hash = href.includes('#') ? `#${href.split('#')[1]}` : '';
      const isCrossPageTarget = destinationFile !== getCurrentPageFile();

      if (isCrossPageTarget && hash) {
        storePendingHighlight(href, input?.value || '');
      } else {
        clearPendingHighlight();
      }

      closeSearch();
      if (document.body.classList.contains('chat-open')) window.jasonAI?.closeChat();

      if (destinationFile === getCurrentPageFile() && hash) {
        navigateToHashTarget(hash);
        return;
      }

      window.location.href = href;
    });

    syncUiText();
    renderEmptyState();
  };

  const onKeydown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      if (document.getElementById('jbContactSheet')?.open) return;
      event.preventDefault();
      if (isOpen) closeSearch();
      else openSearch();
      return;
    }

    if (event.key === 'Tab' && isOpen) {
      const focusable = Array.from(modal.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'))
        .filter((element) => element.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
      return;
    }

    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      closeSearch();
    }
  };

  const init = () => {
    createModal();
    window.JasonPortfolioSearch = {
      find(query, lang = getLang(), limit = 3) {
        const seen = new Set();
        const hits = [];
        for (const entry of findMatches(query, lang, 24)) {
          const href = entry.href.startsWith('#') ? getCurrentPageFile() + entry.href : entry.href;
          if (seen.has(href)) continue;
          seen.add(href);
          hits.push({ href, label: entry.heading });
          if (hits.length >= Math.max(1, Math.min(limit, 10))) break;
        }
        return hits;
      },
      open: openSearch
    };
    searchButton.addEventListener('click', openSearch);
    document.addEventListener('keydown', onKeydown);
    window.addEventListener('site:languagechange', () => {
      syncUiText();
    });
    consumePendingHighlight();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
