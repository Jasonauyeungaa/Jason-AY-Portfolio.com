// JASE Dot — practical portfolio agent with verified retrieval and local sessions
(() => {
  const MAX_SESSIONS = 5;
  const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  const ACTIVE_SESSION_KEY = 'dot-active-session';

  // ---- State ----
  let sessions = [];
  let activeId = null;
  const sessionEngines = new Map();
  const conversations = new Map();
  const pendingReplies = new Set();
  const visibleProgress = new Set();
  const verifiedIntentLastPick = new Map();
  let completions;
  let motion;
  let renderedSession = null;
  let renderedHistory = [];
  const renderedStories = new Set();

  // ---- DOM ----
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const dom = {
    siteHeader: $('.site-header'),
    sidebar: $('#jbSidebar'),
    sessionList: $('#jbSessionList'),
    newChatBtn: $('#jbNewChat'),
    newFromChat: $('#jbNewFromChat'),
    clearAllBtn: $('#jbClearAll'),
    saveToggle: $('#jbSaveToggle'),
    sidebarToggle: $('#jbSidebarToggle'),
    sidebarScrim: $('#jbSidebarScrim'),
    sidebarClose: $('#jbSidebarClose'),
    composer: $('#jbComposer'),
    modeSettings: $('#jbModeSettings'),
    modePopup: $('.jb-composer-popup'),
    modeToggle: $('#jbModeSummary'),
    modeValue: $('#jbModeValue'),
    chatEmpty: $('#jbChatEmpty'),
    dotActor: $('#jbDotActor'),
    dotWelcome: $('#jbDotWelcome'),
    dotDock: $('#jbDotDock'),
    startActions: $('#jbStartActions'),
    chatActive: $('#jbChatActive'),
    chatMessages: $('#jbChatMessages'),
    chatInput: $('#jbChatInput'),
    chatSend: $('#jbChatSend'),
    promptQuestion: $('#jbPromptQuestion'),
    quickChips: $('#jbQuickChips'),
    main: $('#jbMain'),
    modeButtons: $$('.jb-mode-switch [data-bot-mode]')
  };

  const narrowLayout = window.matchMedia('(max-width: 768px)');
  const translate = (key, fallback) => window.JasonI18n?.translate?.(key) || fallback;

  function syncLabels() {
    const label = translate('jb.sessions', 'Chats');
    dom.sidebarToggle.setAttribute('aria-label', label);
    dom.sidebarToggle.setAttribute('title', label);
    dom.sidebarClose.setAttribute('aria-label', translate('jb.history.close', 'Close chats'));
    dom.sidebar.setAttribute('aria-label', label);
    dom.chatSend.setAttribute('aria-label', translate('jb.sendLabel', 'Send message'));
    const modeLabel = translate('jb.mode.label', 'Answer mode');
    const modeSummary = `${translate('jb.tools.label', 'Chat options')}, ${dom.modeValue.textContent}`;
    dom.modeToggle.setAttribute('aria-label', modeSummary);
    dom.modeToggle.title = modeSummary;
    dom.newFromChat.title = translate('jb.newChat', 'New chat');
    dom.modeSettings.querySelector('.jb-mode-switch').setAttribute('aria-label', modeLabel);
  }

  function setSidebarOpen(open, { restoreFocus = false } = {}) {
    const expanded = Boolean(open);
    dom.sidebar.classList.toggle('is-open', expanded);
    dom.sidebarToggle.setAttribute('aria-expanded', String(expanded));
    dom.sidebarScrim.hidden = !expanded;
    dom.sidebar.inert = !expanded;
    dom.main.inert = expanded;
    dom.siteHeader.inert = expanded;
    const dock = $('#m3BottomNav');
    if (dock) dock.inert = expanded;
    if (expanded) {
      dom.sidebar.setAttribute('role', 'dialog');
      dom.sidebar.setAttribute('aria-modal', 'true');
      window.requestAnimationFrame(() => {
        if (dom.sidebar.classList.contains('is-open')) dom.sidebarClose.focus({ preventScroll: true });
      });
    } else {
      dom.sidebar.removeAttribute('role');
      dom.sidebar.removeAttribute('aria-modal');
      if (restoreFocus) dom.sidebarToggle.focus({ preventScroll: true });
    }
  }

  // ---- Session Persistence ----
  function sessionLastTouch(s) {
    return Math.max(
      (s.messages && s.messages.length && Number(s.messages[s.messages.length - 1].time)) || 0,
      Number(s.updatedAt) || 0,
      Date.parse(s.createdAt) || 0
    );
  }

  function loadSessions() {
    sessions = window.JPStore ? window.JPStore.get('sessions', []) : [];
    if (!Array.isArray(sessions)) sessions = [];
    // Sessions untouched for 30 days expire; persist the prune right away
    const beforeCount = sessions.length;
    sessions = sessions.filter(s => Date.now() - sessionLastTouch(s) < SESSION_TTL_MS);
    if (sessions.length !== beforeCount) saveSessions();
  }

  function saveSessions(changedId = activeId) {
    if (!window.JPStore) return;
    const active = sessions.find(s => s.id === changedId);
    if (active) active.updatedAt = Date.now();
    const storedSessions = sessions.map(session => ({
      ...session, messages: session.messages.filter(message => !message.privateTurn)
    })).filter(session => session.messages.length).slice(-MAX_SESSIONS);
    while (!window.JPStore.set('sessions', storedSessions) && storedSessions.length > 1) {
      storedSessions.shift();
    }
    const storedIds = new Set(storedSessions.map(session => session.id));
    sessions = sessions.filter(session => session.id === activeId || pendingReplies.has(session.id) || storedIds.has(session.id));
    for (const map of [sessionEngines, conversations]) {
      for (const id of map.keys()) {
        if (!sessions.some(session => session.id === id)) map.delete(id);
      }
    }
  }

  function selectSession(id) {
    if (id !== activeId) window.JasonDotContact?.reset();
    activeId = id;
    const storage = { storage: 'session' };
    if (id) window.JPStore?.set(ACTIVE_SESSION_KEY, id, storage);
    else window.JPStore?.remove(ACTIVE_SESSION_KEY, storage);
  }

  function createSession(title = 'New Chat') {
    return {
      id: 'jb_' + crypto.randomUUID(),
      title,
      messages: [],
      createdAt: new Date().toISOString()
    };
  }

  function addMessageToSession(text, sender, meta = {}, sessionId = activeId) {
    const s = sessions.find(s => s.id === sessionId);
    if (!s) return;
    const message = { text, sender, time: Date.now(), ...meta };
    s.messages.push(message);
    // Auto-title from first user message
    if (s.title === 'New Chat' && sender === 'user' && !message.privateTurn) {
      s.title = text.slice(0, 40) + (text.length > 40 ? '…' : '');
    }
    saveSessions(sessionId);
    return message;
  }

  // ---- Engine ----
  function getSessionEngine(sessionId) {
    if (!sessionEngines.has(sessionId) && window.JasonAssistantEngine) {
      const engine = new window.JasonAssistantEngine({ page: 'jasonbot' });
      engine.setKnowledge(window.JASON_ASSISTANT_KNOWLEDGE);
      sessionEngines.set(sessionId, engine);
    }
    return sessionEngines.get(sessionId);
  }

  function getAgentActionResponse(message, lang) {
    const norm = String(message || '').toLowerCase();
    const recruiter = /(recruiter brief|hiring brief|招聘摘要|招聘簡介|招聘简介|resumen.*reclut)/.test(norm);
    const compare = /(compare|difference|versus| vs |比較|比较|對比|对比|comparar).*(haeco|sf)|(?:haeco).*(?:sf)/.test(norm);
    const bestProject = /(best project|strongest project|代表作|最好.*項目|最好.*项目|mejor proyecto)/.test(norm);

    const copy = {
      "en": {
        "recruiter": "Jason is in his final year of Industrial Engineering and Engineering Management at HKUST and expects to graduate in January 2027. At HAECO, he contributed to a prototype for aircraft maintenance bay allocation. At SF Supply Chain, he worked on internal AI tools and training. His final-year team evaluated an inventory decision system against established benchmarks, and he also supports campus IT at HKUST.",
        "compare": "At HAECO, Jason contributed allocation, utilisation and cost-reporting features to an aircraft maintenance planning prototype. At SF Supply Chain, he developed internal AI tools, gathered requirements and delivered training.",
        "best": "Start with the HAECO Bay Management System for resource planning. Jason contributed to allocation, utilisation dashboards, cost reports and data exports for a 23-bay maintenance prototype.",
        "links": [
          "Aircraft maintenance prototype",
          "SF Supply Chain work",
          "Inventory evaluation",
          "Campus IT support",
          "View CV"
        ]
      },
      "zh-TW": {
        "recruiter": "Jason 就讀香港科技大學工業工程及工程管理，預計 2027 年 1 月畢業。佢喺 HAECO 參與開發飛機維修機位分配原型，喺順豐供應鏈開發內部 AI 工具同提供培訓。佢嘅畢業專題團隊用既有方法做基準，評估庫存決策系統。佢亦喺科大提供校園 IT 支援。",
        "compare": "Jason 喺 HAECO 參與開發飛機維修規劃原型嘅機位分配、使用率儀表板同成本報告。佢喺順豐供應鏈開發內部 AI 工具、整理需求同提供培訓。",
        "best": "想了解資源規劃，可以先睇 HAECO Bay Management System。Jason 參與開發設有 23 個機位嘅維修規劃原型，包括機位分配、使用率儀表板、成本報告同數據匯出。",
        "links": [
          "飛機維修規劃原型",
          "順豐供應鏈工作",
          "庫存評估",
          "校園 IT 支援",
          "查看履歷"
        ]
      },
      "zh-CN": {
        "recruiter": "Jason 就读于香港科技大学工业工程及工程管理专业，预计 2027 年 1 月毕业。他在 HAECO 参与开发飞机维修机位分配原型，在顺丰供应链开发内部 AI 工具并提供培训。其毕业项目团队以既有方法为基准评估库存决策系统。他也在港科大提供校园 IT 支持。",
        "compare": "Jason 在 HAECO 参与开发飞机维修规划原型的机位分配、利用率看板和成本报告。他在顺丰供应链开发内部 AI 工具、梳理需求并提供培训。",
        "best": "如想了解资源规划，可以先看 HAECO Bay Management System。Jason 参与开发适用于 23 个机位的维修规划原型，包括机位分配、利用率看板、成本报告和数据导出。",
        "links": [
          "飞机维修规划原型",
          "顺丰供应链工作",
          "库存评估",
          "校园 IT 支持",
          "查看简历"
        ]
      },
      "es": {
        "recruiter": "Jason cursa el último año de Ingeniería Industrial y Gestión de Ingeniería en HKUST y prevé graduarse en enero de 2027. En HAECO contribuyó a un prototipo para asignar puestos de mantenimiento de aeronaves. En SF Supply Chain trabajó en herramientas internas de IA y formación. Su equipo del proyecto final comparó un sistema de decisiones de inventario con métodos de referencia. También presta soporte informático en HKUST.",
        "compare": "En HAECO, Jason contribuyó a la asignación de puestos, los paneles de utilización y los informes de costes de un prototipo. En SF Supply Chain desarrolló herramientas internas de IA, recogió requisitos e impartió formación.",
        "best": "Para conocer su trabajo en planificación de recursos, empieza por el Bay Management System de HAECO. Jason contribuyó a la asignación, los paneles, los informes de costes y las exportaciones de un prototipo para 23 puestos de mantenimiento.",
        "links": [
          "Prototipo de mantenimiento aeronáutico",
          "Trabajo en SF Supply Chain",
          "Evaluación de inventario",
          "Soporte informático en HKUST",
          "Ver CV"
        ]
      }
    };
    const localized = copy[lang] || copy.en;
    const urls = ['hackathon.html#solution', 'sf-supply-chain.html#portal', 'index.html#inventory-project', 'index.html#hkust-itso', 'index.html#resume'];
    const sourceActions = urls.map((url, index) => ({ display: localized.links[index], action: 'open-url', url }));
    if (recruiter) return { text: localized.recruiter, suggestions: sourceActions, lang };
    if (compare) return { text: localized.compare, suggestions: sourceActions.slice(0, 2), lang };
    if (bestProject) return { text: localized.best, suggestions: sourceActions.slice(0, 1), lang };
    return null;
  }

  function getHaecoSfComparison(lang, mode) {
    const comparisons = {
      en: {
        summary: "Here is how Jason’s completed HAECO co-op compares with his ongoing Digital Intelligence work at SF Supply Chain.",
        title: 'HAECO and SF Supply Chain comparison',
        columns: ['HAECO', 'SF Supply Chain'],
        rows: [
          ['Period', 'Sep 2025–Jan 2026', 'Jun 2026–Present'],
          ['Context', 'Aviation maintenance · Transformation & Technology', 'Supply chain and logistics · Digital Intelligence'],
          ['Role', 'Technology Innovation Co-op Intern', 'Digital Intelligence Intern, then part-time'],
          ['Core work', 'Internal Techathon planning, stakeholder work and Lean Excellence support', 'DI Galaxy Portal, procurement AI agent and AI training'],
          ['Jason’s contribution', 'Prepared the framework and materials for HAECO’s first internal Techathon and represented HAECO in the winning AWS team', 'Built the Procurement AI Agent and helped deliver training to 70+ managers'],
          ['Delivery status', 'Co-op completed', 'Internship completed in August 2026; part-time work continues'],
          ['Transferable strength', 'Turns operational constraints into structured digital delivery', 'Builds AI adoption through training, prototyping and cross-team enablement']
        ],
        evidence: ['Open HAECO evidence', 'Open SF evidence']
      },
      'zh-TW': {
        summary: "以下比較 Jason 喺 HAECO 已完成嘅航空實習，同佢喺順豐供應鏈持續參與嘅數碼智能工作。",
        title: 'HAECO 與 SF Supply Chain 比較',
        columns: ['HAECO', 'SF Supply Chain'],
        rows: [
          ['時段', '2025 年 9 月至 2026 年 1 月', '2026 年 6 月至今'],
          ['場景', '航空維修 · 轉型及科技部', '供應鏈及物流 · 數碼智能'],
          ['職位', 'Technology Innovation Co-op Intern', '數碼智能實習生，其後兼職'],
          ['核心工作', '內部 Techathon 規劃、持份者工作及 Lean Excellence 支援', 'DI Galaxy Portal、採購 AI 智能體同 AI 培訓'],
          ['Jason 貢獻', '準備 HAECO 首屆內部 Techathon 嘅框架同材料，並代表 HAECO 參與 AWS 冠軍團隊', '開發採購 AI 智能體，亦協助培訓 70 多位經理'],
          ['交付狀態', 'Co-op 已完成', '2026 年 8 月完成實習，其後繼續兼職'],
          ['可轉移能力', '將營運限制轉化為有結構嘅數碼交付', '用培訓、原型及跨團隊支援推動 AI adoption']
        ],
        evidence: ['查看 HAECO 證據', '查看 SF 證據']
      },
      'zh-CN': {
        summary: "以下比较 Jason 在 HAECO 已完成的航空实习和他在顺丰供应链持续参与的数字智能工作。",
        title: 'HAECO 与 SF Supply Chain 比较',
        columns: ['HAECO', 'SF Supply Chain'],
        rows: [
          ['时段', '2025 年 9 月至 2026 年 1 月', '2026 年 6 月至今'],
          ['场景', '航空维修 · 转型及科技部', '供应链及物流 · 数字智能'],
          ['职位', 'Technology Innovation Co-op Intern', '数字智能实习生，随后兼职'],
          ['核心工作', '内部 Techathon 规划、相关人员协调及 Lean Excellence 支持', 'DI Galaxy Portal、采购 AI 智能体和 AI 培训'],
          ['Jason 贡献', '准备 HAECO 首届内部 Techathon 的框架和材料，并代表 HAECO 参与 AWS 冠军团队', '开发采购 AI 智能体，并协助培训 70 多名经理'],
          ['交付状态', 'Co-op 已完成', '2026 年 8 月结束实习，随后继续兼职'],
          ['可迁移能力', '把运营限制转化为结构化数字交付', '通过培训、原型及跨团队支持推动 AI 应用']
        ],
        evidence: ['查看 HAECO 证据', '查看 SF 证据']
      },
      es: {
        summary: "Comparación entre las prácticas de Jason en HAECO y su trabajo actual en Inteligencia Digital en SF Supply Chain.",
        title: 'Comparación entre HAECO y SF Supply Chain',
        columns: ['HAECO', 'SF Supply Chain'],
        rows: [
          ['Periodo', 'Sep 2025–ene 2026', 'jun 2026–actualidad'],
          ['Contexto', 'Mantenimiento aeronáutico · Transformación y Tecnología', 'Cadena de suministro y logística · Inteligencia Digital'],
          ['Puesto', 'Technology Innovation Co-op Intern', 'Practicante de Inteligencia Digital, después a tiempo parcial'],
          ['Trabajo principal', 'Planificación del Techathon interno, coordinación y apoyo a Lean Excellence', 'DI Galaxy Portal, agente de compras con IA y formación'],
          ['Contribución de Jason', 'Preparó el marco y los materiales del primer Techathon interno y representó a HAECO en el equipo ganador de AWS', 'Creó el agente de IA para compras y ayudó a formar a más de 70 gerentes'],
          ['Estado', 'Co-op completado', 'Terminó las prácticas en agosto de 2026 y sigue a tiempo parcial'],
          ['Fortaleza transferible', 'Convierte restricciones operativas en entregas digitales estructuradas', 'Impulsa la adopción de IA mediante capacitación, prototipos y colaboración']
        ],
        evidence: ['Abrir evidencia de HAECO', 'Abrir evidencia de SF']
      }
    };
    const copy = comparisons[lang] || comparisons.en;
    return {
      text: copy.summary,
      topic: 'portfolio_comparison',
      comparison: {
        title: copy.title,
        columns: copy.columns,
        rows: mode === 'detailed' ? copy.rows : copy.rows.filter((_, index) => [0, 4, 5].includes(index))
      },
      suggestions: [
        { display: copy.evidence[0], action: 'open-url', url: 'coop.html' },
        { display: copy.evidence[1], action: 'open-url', url: 'sf-supply-chain.html' }
      ],
      lang,
      reaction: 'happy'
    };
  }

  function normalizeVerifiedQuery(value) {
    return String(value || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[’']/g, '')
      .replace(/[^a-z0-9\u3400-\u9fff\s+.-]/g, ' ')
      .replace(/\bwat\b/g, 'what')
      .replace(/\bwht\b/g, 'what')
      .replace(/\bdidnt\b/g, 'did not')
      .replace(/\bprojec?t\b/g, 'project')
      .replace(/\bstrengest\b|\bstrongset\b/g, 'strongest')
      .replace(/\bhceo\b|\bhaecco\b/g, 'haeco')
      .replace(/\bjsae\b/g, 'jase')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function pickVerifiedVariant(intent, lang, variants) {
    const list = Array.isArray(variants) ? variants : [variants];
    if (list.length < 2) return list[0] || '';
    const key = `${intent}:${lang}`;
    const previous = verifiedIntentLastPick.get(key) ?? -1;
    const next = (previous + 1) % list.length;
    verifiedIntentLastPick.set(key, next);
    return list[next];
  }

  function getVerifiedPortfolioResponse(message, lang) {
    const query = normalizeVerifiedQuery(message);
    if (!query) return null;

    let intent = '';
    if (/jase/.test(query) && /(stand|mean|full name|significa|que es|係咩|系咩|全名|是什麼|是什么)/.test(query)) intent = 'jase';
    else if (/(strongest|best|flagship|代表作|最有代表|最好.*項目|最好.*项目|mejor proyecto|proyecto mas solido)/.test(query)) intent = 'best';
    else if (/(personally build|personally made|親自做|亲自做|construyo.*personalmente)/.test(query)) intent = 'built';
    else if (/(hackathon|bay management|bay scheduling|機位管理|机位管理|黑客松|bahias)/.test(query)) intent = 'hackathon';
    else if (/(haeco|港機|港机)/.test(query)) intent = 'haeco';
    else if (/(sf supply|sfdsc|順豐|顺丰|供應鏈|供应链)/.test(query)) intent = 'sf';
    else if (/(fyp|final year project|inventory control|畢業專題|毕业专题|毕业设计|proyecto final)/.test(query)) intent = 'fyp';
    else if (/(leadership|leader|領導|领导|liderazgo)/.test(query)) intent = 'leadership';
    else if (/(skill|technical stack|能力|技能|habilidad)/.test(query)) intent = 'skills';
    else if (/(education|study|degree|hkust|教育|讀書|读书|學位|学位|estudia|educacion)/.test(query)) intent = 'education';
    else if (/(who is jason|about jason|introduce jason|jason 係邊個|jason 系边个|介紹 jason|介绍 jason|quien es jason)/.test(query)) intent = 'profile';
    if (!intent) return null;

    const careerTopic = { sf: 'sf_supply_chain', fyp: 'fyp_project', education: 'education_hkust' }[intent];
    if (careerTopic) return asChatReply(window.jasonAI?.getCareerReply(careerTopic, lang), lang);

    const copy = {
      en: {
        jase: [
          'JASE stands for Jason Adaptive Story Engine. It is the guided, story-led way to explore Jason’s verified portfolio; JASE Dot is the open question-and-answer assistant.',
          'Jason Adaptive Story Engine is the full name of JASE. Choose it for a guided portfolio route, while JASE Dot is better for direct questions and comparisons.'
        ],
        best: [
          "Start with the HAECO Bay Management System if you want an example of resource planning under constraints. It was a prototype for an aircraft maintenance facility with 23 bays.",
          "The aircraft bay planning project shows how the team translated maintenance constraints into assignments, cost reports and utilisation dashboards.",
          "For an example with a live team demo, see the HAECO prototype. The team presented it after a 14-day build and won the 2025 AWS AI Hackathon Hong Kong Grand Prize."
        ],
        built: 'Jason’s most visible build is the HAECO Bay Management System prototype. He also built a multi-agent FYP pipeline for inventory decisions and co-created SF’s interactive JavaScript AI-training experience.',
        haeco: 'At HAECO, Jason was a Technology Innovation Co-op Intern in the Transformation & Technology Department from Sep 2025 to Jan 2026. He prepared the framework and materials for HAECO’s first internal Techathon, supported stakeholder and Lean Excellence work, and represented HAECO in the winning AWS AI Hackathon team.',
        hackathon: "Jason contributed to a web prototype for aircraft maintenance allocation at HAECO’s 23-bay facility. He worked on constraint-based allocation, cost reporting, utilization dashboards and data exports. The team won the AWS AI Hackathon Hong Kong 2025 Grand Prize in a field of 130+ teams.",
        leadership: 'Jason’s leadership evidence includes preparing the framework and materials for HAECO’s first internal Techathon, serving as MC for Lean Day, leading the hackathon demo and visual story, and co-designing SF’s AI-adoption training experience.',
        skills: 'Jason’s verified skill groups are AI engineering, programming and data, and operations analytics. Public examples include AI agents, multi-agent systems, RAG, MCP, Python, R, SQL, JavaScript, Docker, optimisation, simulation and inventory control.',
        profile: "Jason is a final-year Industrial Engineering and Engineering Management student at HKUST, with expected graduation in January 2027. His work includes a maintenance planning prototype, internal AI tools, inventory analysis and campus IT support."
      },
      'zh-TW': {
        jase: ['JASE 全名係 Jason Adaptive Story Engine，係用故事路線帶你睇 Jason 已核實作品嘅導覽；JASE Dot 就負責自由問答同比較。', 'JASE 即係 Jason Adaptive Story Engine。想有人按目的帶住睇就用 JASE；想直接問經驗、項目或技能就用 JASE Dot。'],
        best: [
          "想睇資源規劃，可以先睇 HAECO Bay Management System。團隊為設有 23 個機位嘅飛機維修設施開發原型。",
          "飛機機位規劃原型展示團隊點樣按維修限制分配機位，並提供成本報告同使用率儀表板。",
          "想睇團隊示範，可以睇 HAECO 原型。團隊開發咗 14 日後展示原型，並獲 2025 年 AWS AI Hackathon 香港總冠軍。"
        ],
        built: 'Jason 最具體嘅 build 係 HAECO 機位管理系統原型；另外亦建立庫存決策 multi-agent FYP pipeline，同 Melvin 共同製作 SF 互動 JavaScript AI 培訓體驗。',
        haeco: 'Jason 喺 2025 年 9 月至 2026 年 1 月擔任 HAECO 轉型及科技部 Technology Innovation Co-op Intern，為首個內部 Techathon 準備框架同材料、協調持份者及 Lean Excellence 工作，並代表 HAECO 參加及贏得 AWS AI Hackathon 香港 2025。',
        hackathon: "Jason 參與開發 HAECO 23 個飛機維修機位嘅分配原型，負責部分限制條件分配功能、成本報告、使用率儀表板同資料匯出。團隊喺有 130 多隊參加嘅 2025 AWS AI Hackathon 香港賽事奪得總冠軍。",
        leadership: 'Jason 嘅領導力證據包括準備 HAECO 首屆內部 Techathon 嘅框架同材料、擔任 Lean Day 司儀、主導 hackathon demo 同視覺敘事，以及共同設計 SF AI 應用培訓。',
        skills: 'Jason 已公開核實嘅能力分為 AI engineering、programming & data 同 operations analytics，包括 AI agents、multi-agent systems、RAG、MCP、Python、R、SQL、JavaScript、Docker、優化、模擬同庫存控制。',
        profile: "Jason 就讀香港科技大學工業工程及工程管理，預計 2027 年 1 月畢業。佢嘅工作包括維修規劃原型、內部 AI 工具、庫存分析同校園 IT 支援。"
      },
      'zh-CN': {
        jase: ['JASE 全名是 Jason Adaptive Story Engine，是按故事路线介绍 Jason 已核实作品的导览；JASE Dot 则负责自由问答和比较。', 'JASE 就是 Jason Adaptive Story Engine。需要按目的引导浏览可使用 JASE；需要直接询问经历、项目或技能可使用 JASE Dot。'],
        best: [
          "如想了解约束条件下的资源规划，可以先看 HAECO Bay Management System。这是适用于 23 个机位的飞机维修规划原型。",
          "机位规划原型展示团队如何按维修约束分配机位，并提供成本报告和利用率看板。",
          "如想查看团队演示，可以打开 HAECO 原型案例。团队开发 14 天后展示原型，并获得 2025 年 AWS AI Hackathon 香港总冠军。"
        ],
        built: 'Jason 最具代表性的开发成果是 HAECO 机位管理系统原型；此外还建立库存决策 multi-agent 毕业项目管道，并与 Melvin 共同制作 SF 互动 JavaScript AI 培训体验。',
        haeco: 'Jason 于 2025 年 9 月至 2026 年 1 月担任 HAECO 转型及科技部 Technology Innovation Co-op Intern，为首届内部 Techathon 准备框架和材料、协调相关人员及 Lean Excellence 工作，并代表 HAECO 参加及赢得 AWS AI Hackathon 香港 2025。',
        hackathon: "Jason 参与开发用于 HAECO 23 个飞机维修机位的分配原型，负责部分约束分配、成本报告、利用率看板和数据导出功能。团队在有 130 多支队伍参赛的 2025 AWS AI Hackathon 香港赛区获得总冠军。",
        leadership: 'Jason 的领导力证据包括准备 HAECO 首届内部 Techathon 的框架和材料、担任 Lean Day 司仪、主导黑客松演示和视觉叙事，以及共同设计 SF AI 应用培训。',
        skills: 'Jason 已公开核实的能力分为 AI 工程、编程与数据和运营分析，包括 AI agents、multi-agent systems、RAG、MCP、Python、R、SQL、JavaScript、Docker、优化、模拟和库存控制。',
        profile: "Jason 就读于香港科技大学工业工程及工程管理专业，预计 2027 年 1 月毕业。他的工作包括维修规划原型、内部 AI 工具、库存分析和校园 IT 支持。"
      },
      es: {
        jase: ['JASE significa Jason Adaptive Story Engine. Es la visita guiada por la historia verificada de Jason; JASE Dot sirve para preguntas abiertas y comparaciones.', 'El nombre completo de JASE es Jason Adaptive Story Engine. Úsalo para una ruta guiada y usa JASE Dot cuando quieras preguntar directamente por experiencias, proyectos o habilidades.'],
        best: [
          "Para un ejemplo de planificación con restricciones, consulta el Bay Management System de HAECO. Fue un prototipo para una instalación con 23 puestos de mantenimiento.",
          "El proyecto de planificación de puestos muestra cómo el equipo convirtió las restricciones de mantenimiento en asignaciones, informes de costes y paneles de utilización.",
          "Para ver una demostración, consulta el prototipo de HAECO. El equipo lo presentó tras 14 días de desarrollo y ganó el Gran Premio del AWS AI Hackathon Hong Kong 2025."
        ],
        built: 'La creación más visible de Jason es el prototipo Bay Management System de HAECO. También desarrolló un pipeline multiagente para decisiones de inventario y codiseñó la experiencia JavaScript de capacitación de IA de SF.',
        haeco: 'Jason fue practicante Co-op de Innovación Tecnológica en Transformación y Tecnología de HAECO entre sep 2025 y ene 2026. Preparó el marco y los materiales del primer Techathon interno, apoyó el trabajo con participantes y Lean Excellence, y representó a HAECO en el equipo ganador del AWS AI Hackathon.',
        hackathon: "Jason contribuyó al prototipo web para asignar aeronaves a las 23 bahías de mantenimiento de HAECO. Trabajó en la asignación con restricciones, los informes de costes, los paneles de utilización y la exportación de datos. Su equipo ganó el Gran Premio del AWS AI Hackathon Hong Kong 2025, con más de 130 equipos participantes.",
        leadership: 'Las pruebas de liderazgo de Jason incluyen preparar el marco y los materiales del primer Techathon interno de HAECO, ejercer de MC en Lean Day, liderar la demo y la narrativa del hackathon y codiseñar la capacitación de adopción de IA de SF.',
        skills: 'Las competencias verificadas de Jason se agrupan en ingeniería de IA, programación y datos, y analítica de operaciones. Incluyen agentes de IA, sistemas multiagente, RAG, MCP, Python, R, SQL, JavaScript, Docker, optimización, simulación e inventario.',
        profile: "Jason cursa el último año de Ingeniería Industrial y Gestión de Ingeniería en HKUST y prevé graduarse en enero de 2027. Ha trabajado en un prototipo de planificación de mantenimiento, herramientas internas de IA, análisis de inventario y soporte informático."
      }
    };

    const labels = {
      en: { haeco: 'Open HAECO evidence', hackathon: 'Open project evidence', profile: 'View portfolio overview', jase: 'Open JASE' },
      'zh-TW': { haeco: '查看 HAECO 證據', hackathon: '查看項目證據', profile: '查看作品集總覽', jase: '開啟 JASE' },
      'zh-CN': { haeco: '查看 HAECO 证据', hackathon: '查看项目证据', profile: '查看作品集总览', jase: '打开 JASE' },
      es: { haeco: 'Abrir evidencia de HAECO', hackathon: 'Abrir evidencia del proyecto', profile: 'Ver resumen del portafolio', jase: 'Abrir JASE' }
    };
    const sources = {
      jase: ['jase', 'jase.html'],
      best: ['hackathon', 'hackathon.html#solution'],
      built: ['hackathon', 'hackathon.html#solution'],
      haeco: ['haeco', 'coop.html'],
      hackathon: ['hackathon', 'hackathon.html#solution'],
      leadership: ['haeco', 'coop.html'],
      skills: ['profile', 'index.html#skills'],
      profile: ['profile', 'index.html']
    };
    const localized = copy[lang] || copy.en;
    const source = sources[intent];
    return {
      text: pickVerifiedVariant(intent, lang, localized[intent]),
      suggestions: source ? [{ display: (labels[lang] || labels.en)[source[0]], action: 'open-url', url: source[1] }] : [],
      lang,
      reaction: intent === 'jase' ? 'curious' : 'happy'
    };
  }

  function asChatReply(reply, lang, previous) {
    if (!reply) return null;
    const guide = window.JasonDotGuide;
    reply = guide?.continueReply(reply, lang, previous) || reply;
    const sources = (reply.actions || [])
      .filter(action => action?.link)
      .map(action => ({ display: guide?.sourceLabel(action.link, action.text, lang) || action.text, action: 'open-url', url: action.link, external: action.external === true }));
    return {
      text: reply.text, suggestions: [...sources, ...(reply.suggestions || [])].slice(0, 5),
      lang, topic: reply.topic || '', verified: reply.verified === true, unanswered: reply.unanswered === true,
      reaction: reply.reaction,
      followUp: reply.followUp, coveredDetails: reply.coveredDetails, readDetails: reply.readDetails
    };
  }

  // Unified response — delegates to the same assistant.js pipeline the float chat uses
  function getBotResponse(userMessage, sessionId, lang, mode) {
    const unavailable = () => ({
      text: window.JasonI18n?.translate?.('jb.replyUnavailable') || 'Something went wrong. Please try again.',
      suggestions: [],
      reaction: 'sad',
      lang
    });
    const ai = window.jasonAI;
    if (!ai?.generateResponse) {
      return unavailable();
    }
    try {
      const engine = getSessionEngine(sessionId);
      const session = sessions.find(item => item.id === sessionId);
      const previous = session?.messages.slice(-5, -1).findLast(message => message.sender === 'assistant' && message.topic && !message.privateTurn);
      const topic = previous?.topic || window.JPStore?.get('jase-story-progress', null, { storage: 'session' })?.topic;
      const contextualReply = engine?.verifiedPortfolioReply(userMessage, lang, topic, mode);
      const compared = contextualReply?.comparedTopics;
      if (compared?.length === 2 && compared.includes('haeco') && compared.includes('sf_supply_chain')) return getHaecoSfComparison(lang, mode);
      if (contextualReply) return asChatReply(contextualReply, lang, previous);
      const careerReply = asChatReply(ai.getDirectCareerReply?.(userMessage, lang), lang);
      if (careerReply) return careerReply;
      const verifiedResponse = getVerifiedPortfolioResponse(userMessage, lang);
      if (verifiedResponse) return verifiedResponse;
      const agentResponse = getAgentActionResponse(userMessage, lang);
      if (agentResponse) return agentResponse;
      if (ai.isContactIntent?.(userMessage)) {
        const contactCopy = {
          en: { text: 'I can help you contact Jason securely. Open the contact form, choose your purpose, and add any details you want Jason to know.', button: 'Open contact form' },
          'zh-TW': { text: '我可以幫你安全地聯絡 Jason。請開啟聯絡表格、選擇目的，再填上你想 Jason 知道的資料。', button: '開啟聯絡表格' },
          'zh-CN': { text: '我可以帮你安全地联系 Jason。请打开联系表格、选择目的，再填写你想让 Jason 知道的资料。', button: '打开联系表格' },
          es: { text: 'Puedo ayudarte a contactar con Jason de forma segura. Abre el formulario, elige el propósito y añade los detalles que quieras compartir.', button: 'Abrir formulario' }
        };
        const copy = contactCopy[lang] || contactCopy.en;
        return {
          text: copy.text,
          suggestions: [
            { display: copy.button, action: 'open-contact' },
            { display: ({ en: 'Search the portfolio', 'zh-TW': '搜尋作品集', 'zh-CN': '搜索作品集', es: 'Buscar en el portafolio' })[lang], action: 'open-search' }
          ],
          lang
        };
      }
      const knowledgeResponse = engine?.respond?.({
        message: userMessage,
        lang,
        currentPage: 'jason-dot.html',
        requestedMode: mode
      });
      if (knowledgeResponse?.handled && knowledgeResponse.text) {
        return asChatReply(knowledgeResponse, lang);
      }
      const response = ai.generateResponse(userMessage, '', engine, { lang, mode }) || ai.buildClarificationResponse();
      return asChatReply(response, lang);
    } catch (e) {
      return unavailable();
    }
  }

  // ---- Render ----
  function renderSidebar() {
    if (!dom.sessionList) return;
    const deleteLabel = escHtml(translate('jb.deleteChat', 'Delete chat'));
    dom.sessionList.innerHTML = sessions.map(s => `
      <div class="jb-session-item${s.id === activeId ? ' is-active' : ''}">
        <button type="button" class="jb-session-open" data-sid="${escHtml(s.id)}"${s.id === activeId ? ' aria-current="true"' : ''}>
          <span class="jb-session-title">${escHtml(s.title)}</span>
          <span class="jb-session-time">${fmtTime(s.createdAt)}</span>
        </button>
        <button type="button" class="jb-session-delete" data-del="${escHtml(s.id)}" data-ui-icon="close" aria-label="${deleteLabel}"></button>
      </div>
    `).join('') || `<div class="jb-no-sessions">${translate('jb.noSessions', 'No chats yet. Start a new one!')}</div>`;
    window.JasonIcons?.apply?.(dom.sessionList);
    updateSaveToggleUI();
  }

  function renderMessages({ scroll = 'latest', event = '' } = {}) {
    const log = dom.chatMessages;
    const previousTop = log.scrollTop;
    const session = sessions.find(s => s.id === activeId);
    const history = session?.messages || [];
    dom.chatSend.disabled = pendingReplies.has(activeId);
    const appendOnly = renderedSession === activeId && renderedHistory.length <= history.length
      && renderedHistory.every((message, index) => message === history[index]);
    if (appendOnly) log.querySelector('.jb-pending')?.remove();
    else {
      window.JasonDotStory?.resetArt();
      log.replaceChildren();
      renderedStories.clear();
    }
    const fragment = document.createDocumentFragment();
    let latest;
    let latestHasCard;
    history.slice(appendOnly ? renderedHistory.length : 0).forEach(m => {
      const cls = m.sender === 'user' ? 'user' : (m.sender === 'system' ? 'system' : 'assistant');
      const arriving = appendOnly && event === 'reply' && m === history.at(-1);
      latest = document.createElement('div');
      latest.className = 'jb-chat-msg ' + cls;
      latest.innerHTML = formatMsg(m.text);
      if (arriving) latest.classList.add('jb-just-arrived');
      if (event === 'sent' && m === history.at(-1)) latest.classList.add('jb-message-sent');
      fragment.appendChild(latest);
      latestHasCard = appendReplyExtras(fragment, m, arriving);
    });
    log.appendChild(fragment);
    renderedSession = activeId;
    renderedHistory = history.slice();
    if (visibleProgress.has(activeId)) {
      const status = document.createElement('div');
      status.className = 'jb-chat-msg assistant jb-pending';
      status.setAttribute('role', 'status');
      const beats = document.createElement('span');
      beats.className = 'jb-reply-dots';
      beats.setAttribute('aria-hidden', 'true');
      beats.append(document.createElement('span'), document.createElement('span'), document.createElement('span'));
      status.append(beats, translate('jb.thinking', 'Checking the portfolio…'));
      log.appendChild(status);
    }
    if (scroll === 'preserve') {
      log.scrollTop = previousTop;
    } else if (scroll === 'reply' && latest) {
      const replyTop = log.scrollTop + latest.getBoundingClientRect().top - log.getBoundingClientRect().top;
      const height = latestHasCard ? log.scrollHeight - replyTop : latest.offsetHeight;
      log.scrollTop = height > log.clientHeight * 0.85 ? replyTop - 16 : log.scrollHeight;
    } else {
      log.scrollTop = log.scrollHeight;
    }
  }

  function appendReplyExtras(fragment, message, animate) {
    let actions = renderSuggestions(message.suggestions);
    let followUp = renderFollowUp(message.followUp);
    const stories = window.JasonDotStory;
    let card;

    if (message.sender === 'assistant') {
      const key = stories?.pick(message);
      if (message.comparison) {
        const matrix = document.createElement('div');
        matrix.innerHTML = renderComparisonMatrix(message.comparison);
        card = stories?.supportCard('compare', matrix, message.lang, animate) || matrix;
      } else if (key && !renderedStories.has(key)) {
        card = stories.createCard(key, message, animate);
        renderedStories.add(key);
      } else if (stories && !message.privateTurn) {
        const links = actions?.querySelectorAll('a[href]');
        if (links?.length) {
          const singleHref = links.length === 1 ? links[0].getAttribute('href') : '';
          const isContact = singleHref.startsWith('mailto:') || singleHref === 'index.html#contact';
          const isCV = singleHref === 'index.html#resume';
          const kind = isContact ? 'contact' : isCV ? 'cv' : 'links';
          card = stories.supportCard(kind, actions, message.lang, animate);
          actions = null;
        } else if (followUp?.querySelector('button')) {
          card = stories.supportCard('choices', followUp, message.lang, animate);
          followUp = null;
        } else if (actions?.querySelector('button')) {
          card = stories.supportCard('choices', actions, message.lang, animate);
          actions = null;
        }
      }
    }

    if (card) fragment.appendChild(card);
    if (actions) fragment.appendChild(actions);
    if (followUp) fragment.appendChild(followUp);
    return Boolean(card);
  }

  function renderFollowUp(followUp) {
    if (!followUp?.text || !Array.isArray(followUp.choices)) return null;
    const next = document.createElement('div');
    next.className = 'dot-follow-up';
    const question = document.createElement('p');
    question.textContent = followUp.text;
    next.appendChild(question);
    const choices = renderSuggestions(followUp.choices);
    if (choices) next.appendChild(choices);
    return next;
  }

  function followsLatestReply() {
    const log = dom.chatMessages;
    return log.scrollHeight - log.scrollTop - log.clientHeight < 64;
  }

  function renderSuggestions(suggestions) {
    if (!Array.isArray(suggestions) || !suggestions.length) return null;
    const wrap = document.createElement('div');
    wrap.className = 'jb-msg-suggestions';
    suggestions.forEach(q => {
      if (q?.action === 'open-url') {
        const url = String(q.url || '');
        const local = /^(?:[a-z0-9-]+\.html)(?:#[\w-]+)?$/i.test(url);
        const programme = q.external && url === 'https://www.hkstp.org/en/programmes/ideation';
        const email = url === window.JasonDotGuide?.emailHref;
        if (!local && !programme && !email) return;
        const link = document.createElement('a');
        link.className = 'jb-msg-suggest-btn';
        link.href = url;
        link.textContent = q.display;
        if (programme) {
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        }
        wrap.appendChild(link);
        return;
      }
      const btn = document.createElement('button');
      btn.className = 'jb-msg-suggest-btn';
      if (q?.response) btn.classList.add('jb-guided-choice');
      btn.type = 'button';
      btn.textContent = typeof q === 'string' ? q : (q.display || q.response || q);
      btn.addEventListener('click', () => {
        if (q && typeof q === 'object' && q.action === 'open-contact') {
          window.JasonDot?.runEffect({ type: 'contact' }, { opener: btn });
          return;
        }
        if (q && typeof q === 'object' && q.action === 'open-search') {
          window.JasonPortfolioSearch?.open('', btn);
          return;
        }
        sendMessage(q?.response || btn.textContent, btn.textContent);
      });
      wrap.appendChild(btn);
    });
    return wrap.childElementCount ? wrap : null;
  }

  function setConversationVisible(visible, animate = false) {
    const update = () => {
      dom.chatEmpty.hidden = visible;
      dom.startActions.hidden = visible;
      dom.chatActive.hidden = !visible;
    };
    if (motion) motion.moveTo(visible ? dom.dotDock : dom.dotWelcome, update, animate);
    else update();
  }

  function switchToChat(event = '') {
    setConversationVisible(true, event === 'sent');
    if (visibleProgress.has(activeId)) motion?.change('thinking');
    else motion?.change(pendingReplies.has(activeId) ? 'sent' : 'idle');
    renderMessages({ event });
  }

  function switchToEmpty(animate = false) {
    setConversationVisible(false, animate);
    window.JasonDotStory?.resetArt();
    dom.chatMessages.replaceChildren();
    renderedSession = null;
    renderedHistory = [];
    renderedStories.clear();
    dom.chatSend.disabled = false;
    motion?.change('idle');
    completions?.close();
    renderDynamicChips();
  }

  function renderDynamicChips() {
    const lang = window.JasonRuntimePrefs?.language || document.documentElement.lang || 'en';
    const guide = window.JasonDotGuide?.intro(lang);
    const choices = guide?.choices || (window.JasonDot?.copy(lang).prompts || []).map(response => ({ display: response, response }));
    if (guide) dom.promptQuestion.textContent = guide.question;
    dom.promptQuestion.classList.toggle('sr-only', !guide?.contextual);
    dom.quickChips.replaceChildren(...choices.map(choice => {
      const button = document.createElement('button');
      button.className = 'jb-chip';
      button.type = 'button';
      button.dataset.query = choice.response;
      button.textContent = choice.display;
      return button;
    }));
  }

  // ---- Actions ----
  function newSession() {
    selectSession(null);
    saveSessions();
    dom.chatInput.value = '';
    resizeComposer();
    renderSidebar();
    switchToEmpty(true);
    if (dom.sidebar.classList.contains('is-open')) setSidebarOpen(false, { restoreFocus: true });
  }

  function switchSession(id) {
    selectSession(id);
    renderSidebar();
    const s = sessions.find(s => s.id === id);
    if (s && s.messages.length > 0) {
      switchToChat();
    } else {
      switchToEmpty();
    }
  }

  function deleteSession(id, e) {
    e?.stopPropagation();
    sessions = sessions.filter(s => s.id !== id);
    if (activeId === id) {
      selectSession(null);
      switchToEmpty();
    }
    saveSessions();
    renderSidebar();
  }

  function clearAll() {
    if (!sessions.length) return;
    if (!confirm('Delete all chat sessions? This cannot be undone.')) return;
    sessions = [];
    selectSession(null);
    sessionEngines.clear();
    conversations.clear();
    window.JPStore?.remove('sessions', { storage: 'local' });
    window.JPStore?.remove('sessions', { storage: 'session' });
    updateSaveToggleUI();
    renderSidebar();
    switchToEmpty();
  }

  function toggleSave() {
    if (!window.JPStore) return;
    const key = 'sessions';
    if (window.JPStore.isSaved(key)) {
      window.JPStore.demote(key);
    } else {
      // Move current sessions to localStorage before promoting
      saveSessions();
      window.JPStore.promote(key);
    }
    updateSaveToggleUI();
  }

  function updateSaveToggleUI() {
    if (!dom.saveToggle) return;
    const isSaved = window.JPStore?.isSaved('sessions');
    const label = dom.saveToggle.querySelector('.jb-save-label');
    if (label) {
      const key = isSaved ? 'jb.saved' : 'jb.save';
      label.textContent = window.JasonI18n?.translate?.(key) || (isSaved ? 'Saved' : 'Save');
    }
    dom.saveToggle.setAttribute('aria-pressed', String(Boolean(isSaved)));
    dom.saveToggle.classList.toggle('is-saved', isSaved);
  }

  function sendMessage(text, label = '') {
    const question = text?.trim();
    if (!question || pendingReplies.has(activeId)) return false;
    const lang = window.JasonRuntimePrefs?.language || 'en';
    const dot = window.JasonDot;
    const currentSession = sessions.find(session => session.id === activeId);
    const previous = currentSession?.messages.at(-1);
    let conversation = conversations.get(activeId);
    if (!conversation && dot) {
      conversation = new dot.Conversation();
      const previous = currentSession?.messages.at(-1);
      if (Array.isArray(previous?.dotResults)) conversation.offerResults(previous.dotResults);
    }
    const guided = window.JasonDotGuide?.purpose(question, lang);
    if (guided) conversation?.offerResults([]);
    let command = guided || conversation?.respond(question, lang, {
      messageCount: (currentSession?.messages.filter(message => message.sender === 'user').length || 0) + 1,
      createdAt: currentSession?.createdAt
    });
    // Let the local guide handle a goal when keyword search returned no links.
    if (command?.results?.length === 0 && window.JasonAiFallback?.recommend?.(question, lang, getSessionEngine(activeId))) {
      conversation.waiting = '';
      command = null;
    }
    if (command?.newChat) {
      newSession();
      return true;
    }
    if (!activeId) {
      const session = createSession();
      sessions.push(session);
      selectSession(session.id);
    }

    const sessionId = activeId;
    if (conversation) conversations.set(sessionId, conversation);
    const engine = getSessionEngine(sessionId);
    const selectedMode = window.jasonAI?.responseMode;
    const privateTurn = Boolean(command?.privateTurn || window.jasonAI?.isContactIntent(question) || window.jasonAI?.containsSensitiveChatText(question));
    const guide = window.JasonDotGuide;
    const turn = !command && !privateTurn ? guide?.resolve(question, lang, previous) : null;
    const fallback = window.JasonAiFallback;
    const plan = !command && !privateTurn && !turn?.reply && !turn?.followUp && fallback?.recommend(question, lang, engine);
    const visitor = !command && !privateTurn && window.JasonAiFallback?.visitorReply?.(question, lang, previous, engine);
    const lookup = turn?.question || question;
    const mode = engine?.answerMode(lookup, selectedMode) || 'short';
    pendingReplies.add(sessionId);
    addMessageToSession(command?.display || label || question, 'user', { privateTurn }, sessionId);
    switchToChat('sent');
    renderSidebar();

    setTimeout(async () => {
      let response;
      let progressTimer;
      try {
        if (!sessions.some(session => session.id === sessionId)) return;
        const prepared = command || visitor || turn?.reply || plan;
        response = prepared ? asChatReply(prepared, lang, previous) : getBotResponse(lookup, sessionId, lang, mode);
        if (command?.effect && activeId === sessionId && !dot.runEffect(command.effect, { opener: dom.chatInput })) {
          const form = command.effect.type === 'contact';
          response.text = form ? dot.copy(lang).contactProblem : dot.copy(lang).problem;
          if (form) response.suggestions = [{ display: dot.copy(lang).contactPrompt, action: 'open-url', url: 'index.html#contact' }];
        }
        const explain = fallback?.wantsExplanation?.(question) && !prepared;
        if ((!prepared && response.unanswered || explain) && !privateTurn && !turn?.followUp) {
          progressTimer = window.setTimeout(() => {
            visibleProgress.add(sessionId);
            if (activeId === sessionId) {
              motion?.change('thinking');
              renderMessages({ scroll: followsLatestReply() ? 'latest' : 'preserve' });
            }
          }, 180);
          const guidedReply = !explain && await guide?.intentReply(question, lang);
          if (guidedReply) response = asChatReply(guidedReply, lang);
          else if (fallback?.canRequest(selectedMode)) {
            const answer = await fallback.answer(question, { lang: response.lang, page: 'jasonbot' });
            if (answer) response = asChatReply({
              text: '**' + fallback.text(lang).label + '**\n\n' + answer.text,
              actions: answer.sources.map(source => ({ text: source.label, link: source.href })),
              topic: answer.topic,
              verified: true
            }, lang, previous);
          }
        }
        if (response.unanswered && guide) response = asChatReply(guide.unclear(lang), lang);
      } catch {
        response ||= asChatReply(window.jasonAI?.buildClarificationResponse(), lang);
      } finally {
        window.clearTimeout(progressTimer);
        pendingReplies.delete(sessionId);
        visibleProgress.delete(sessionId);
      }
      let results = command?.results;
      if (!privateTurn && !command && response.verified && conversation) {
        results = conversation.offerResults((response.suggestions || [])
          .filter(suggestion => suggestion?.action === 'open-url')
          .map(suggestion => ({ href: suggestion.url, label: suggestion.display })));
      }
      const reply = addMessageToSession(response.text, 'assistant', {
        comparison: response.comparison || null, suggestions: response.suggestions || [], lang: response.lang,
        followUp: response.followUp, coveredDetails: response.coveredDetails, readDetails: response.readDetails,
        topic: response.topic || '', dotResults: privateTurn ? undefined : results, privateTurn
      }, sessionId);
      if (!reply) return;
      if (activeId === sessionId) {
        renderMessages({ scroll: followsLatestReply() ? 'reply' : 'preserve', event: 'reply' });
        motion?.reply(replyReaction(response));
        if (!privateTurn && results?.length) window.JasonAiFallback?.pointToEvidence?.('#jbDotDock','.jb-chat-msg.assistant');
        renderSidebar();
      }
    }, 0);
    return true;
  }

  function replyReaction(response) {
    if (response.reaction === 'greeting') return 'greeting';
    if (response.reaction === 'sad') return 'quiet';
    if (response.reaction === 'curious' || response.unanswered || (response.followUp && !response.followUp.text)) return 'curious';
    if (response.reaction === 'happy' || (response.verified && response.topic)) return 'confident';
    return 'ready';
  }

  // ---- Helpers ----
  function escHtml(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  function fmtTime(iso) {
    const d = new Date(iso);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
    if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function formatMsg(text) {
    // Escape first so user-typed HTML renders as plain text, then apply markup
    return escHtml(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
  }

  function renderComparisonMatrix(comparison) {
    if (!comparison || !Array.isArray(comparison.columns) || !Array.isArray(comparison.rows)) return '';
    const columns = comparison.columns.slice(0, 2);
    const rows = comparison.rows.slice(0, 10);
    return `<div class="jb-comparison-wrap">
      <table class="jb-comparison" aria-label="${escHtml(comparison.title || 'Comparison')}">
        <caption>${escHtml(comparison.title || 'Comparison')}</caption>
        <thead><tr><th scope="col"></th>${columns.map((column) => `<th scope="col">${escHtml(column)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((row) => `<tr><th scope="row">${escHtml(row[0] || '')}</th><td data-column="${escHtml(columns[0] || '')}">${escHtml(row[1] || '')}</td><td data-column="${escHtml(columns[1] || '')}">${escHtml(row[2] || '')}</td></tr>`).join('')}</tbody>
      </table>
    </div>`;
  }

  // ---- Event Binding ----
  function syncMode(mode = 'instant') {
    dom.modeValue.dataset.i18n = `jb.mode.${mode}`;
    dom.modeValue.textContent = translate(`jb.mode.${mode}`, mode === 'detailed' ? 'Detailed' : 'Instant');
    syncLabels();
    dom.modeButtons.forEach(button => {
      const active = button.dataset.botMode === mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function resizeComposer() {
    dom.chatInput.style.height = 'auto';
    dom.chatInput.style.height = `${dom.chatInput.scrollHeight}px`;
  }

  function syncComposerViewport() {
    const viewport = window.visualViewport;
    const editing = narrowLayout.matches && document.activeElement === dom.chatInput;
    const keyboardOpen = editing && viewport?.scale === 1 && window.innerHeight - viewport.height > 100;
    document.body.classList.toggle('jb-keyboard-open', Boolean(keyboardOpen));
    if (keyboardOpen) document.body.style.setProperty('--jb-viewport-height', `${Math.round(viewport.height + viewport.offsetTop)}px`);
    else document.body.style.removeProperty('--jb-viewport-height');
    positionComposerTools();
  }

  function positionComposerTools() {
    if (dom.modePopup.hidden) return;
    const trigger = dom.modeToggle.getBoundingClientRect();
    const area = dom.main.getBoundingClientRect();
    const viewport = window.visualViewport;
    const visualTop = viewport?.offsetTop || 0;
    const visualBottom = visualTop + (viewport?.height || window.innerHeight);
    const above = trigger.top - Math.max(area.top, visualTop) - 16;
    const below = Math.min(area.bottom, visualBottom) - trigger.bottom - 16;
    const opensBelow = above < 176 && below > above;
    dom.modeSettings.dataset.opens = opensBelow ? 'below' : 'above';
    const available = Math.max(44, Math.floor(opensBelow ? below : above));
    dom.modePopup.style.maxHeight = `${available}px`;
  }

  function setComposerTools(open, restoreFocus = false) {
    dom.modePopup.hidden = !open;
    dom.modeToggle.setAttribute('aria-expanded', String(open));
    if (open) {
      completions?.close();
      positionComposerTools();
    } else if (restoreFocus) {
      dom.modeToggle.focus({ preventScroll: true });
    }
  }

  function bindEvents() {
    completions = window.JasonDotAutocomplete?.bind(dom.chatInput, dom.composer);
    dom.modeToggle.addEventListener('click', () => setComposerTools(dom.modePopup.hidden));
    window.addEventListener('resize', positionComposerTools, { passive: true });
    dom.main.addEventListener('scroll', positionComposerTools, { passive: true });
    dom.modeButtons.forEach(button => {
      button.addEventListener('click', () => {
        window.jasonAI?.setResponseMode?.(button.dataset.botMode);
        setComposerTools(false, true);
      });
    });
    window.addEventListener('site:botmodechange', event => syncMode(event.detail?.mode));
    dom.newChatBtn?.addEventListener('click', newSession);
    dom.newFromChat.addEventListener('click', () => {
      newSession();
      dom.chatInput.focus({ preventScroll: true });
    });
    dom.clearAllBtn?.addEventListener('click', clearAll);
    dom.saveToggle?.addEventListener('click', toggleSave);

    dom.sessionList.addEventListener('click', event => {
      const open = event.target.closest('.jb-session-open');
      const remove = event.target.closest('.jb-session-delete');
      if (remove) deleteSession(remove.dataset.del, event);
      if (open) {
        switchSession(open.dataset.sid);
        setSidebarOpen(false, { restoreFocus: true });
      }
    });

    dom.sidebarToggle.addEventListener('click', () => setSidebarOpen(true));
    [dom.sidebarClose, dom.sidebarScrim].forEach(button => {
      button.addEventListener('click', () => setSidebarOpen(false, { restoreFocus: true }));
    });
    narrowLayout.addEventListener('change', () => setSidebarOpen(false));
    dom.sidebar.addEventListener('keydown', event => {
      if (event.key !== 'Tab' || !dom.sidebar.classList.contains('is-open')) return;
      const items = Array.from(dom.sidebar.querySelectorAll('a[href], button:not([disabled])')).filter(item => item.getClientRects().length);
      const first = items[0];
      const last = items.at(-1);
      if ((event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    });

    dom.composer.addEventListener('submit', event => {
      event.preventDefault();
      if (sendMessage(dom.chatInput.value)) {
        dom.chatInput.value = '';
        resizeComposer();
      }
    });
    dom.chatInput.addEventListener('input', () => {
      resizeComposer();
      motion?.fieldChanged({ typing: true });
    });
    ['focus', 'blur'].forEach(event => dom.chatInput.addEventListener(event, () => {
      if (event === 'focus' && !dom.modePopup.hidden) setComposerTools(false);
      syncComposerViewport();
      motion?.fieldChanged();
    }));
    window.visualViewport?.addEventListener('resize', syncComposerViewport, { passive: true });
    window.visualViewport?.addEventListener('scroll', syncComposerViewport, { passive: true });
    dom.chatInput.addEventListener('keydown', event => {
      if (!event.defaultPrevented && event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault();
        dom.composer.requestSubmit();
      }
    });

    // Quick chips
    dom.quickChips?.addEventListener('click', (e) => {
      const chip = e.target.closest('.jb-chip');
      if (!chip) return;
      if (sendMessage(chip.dataset.query, chip.textContent) && e.detail === 0) {
        dom.chatInput.focus({ preventScroll: true });
      }
    });

    document.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.key !== 'Escape') return;
      if (document.getElementById('jbContactSheet')?.open) return;
      if (dom.sidebar.classList.contains('is-open')) setSidebarOpen(false, { restoreFocus: true });
      else if (!dom.modePopup.hidden) {
        setComposerTools(false, true);
      }
    });
    window.addEventListener('site:languagechange', () => {
      syncMode(window.JasonRuntimePrefs?.botMode);
      if (!dom.chatEmpty.hidden) renderDynamicChips();
    });
    window.addEventListener('site:dotcontextchange', () => {
      if (!dom.chatEmpty.hidden) renderDynamicChips();
    });
    document.addEventListener('click', event => {
      if (!dom.modePopup.hidden && !dom.modeSettings.contains(event.target)) setComposerTools(false);
    });
  }

  // ---- Init ----
  function init() {
    motion = window.JasonDotMotion?.attach({
      root: dom.main, actor: dom.dotActor, input: dom.chatInput, log: dom.chatMessages
    });
    loadSessions();
    renderSidebar();
    bindEvents();
    window.addEventListener('pageshow', event => {
      if (!event.persisted) return;
      loadSessions();
      const remembered = window.JPStore?.get(ACTIVE_SESSION_KEY, null, { storage: 'session' });
      switchSession(sessions.some(session => session.id === remembered) ? remembered : null);
    });
    window.addEventListener('site:localdataclear', () => {
      sessions = [];
      conversations.clear();
      sessionEngines.clear();
      switchSession(null);
    });
    window.JasonDotGuide?.refreshControls();
    const mode = window.JasonRuntimePrefs?.botMode || 'instant';
    window.jasonAI?.setResponseMode?.(mode);
    syncMode(mode);
    setSidebarOpen(false);
    resizeComposer();

    const remembered = window.JPStore?.get(ACTIVE_SESSION_KEY, null, { storage: 'session' });
    if (sessions.some(session => session.id === remembered)) {
      switchSession(remembered);
    } else {
      selectSession(null);
      switchToEmpty();
    }

    renderSidebar();

    // Theme sync
    const prefs = window.JasonRuntimePrefs || {};
    if (prefs.theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

// Only carry the two public tour choices across the chat-to-story handoff.
(() => {
  const links = document.querySelectorAll('#dotTour, #dotTourActive');
  if (!links.length) return;
  const labels = {
    en: ['Start a guided story', 'Continue my JASE tour'],
    'zh-TW': ['開啟 JASE 故事導覽', '繼續我嘅 JASE 導覽'],
    'zh-CN': ['开启 JASE 故事导览', '继续我的 JASE 导览'],
    es: ['Iniciar el recorrido', 'Continuar mi recorrido']
  };
  function updateTour() {
    let visit;
    try { visit = JSON.parse(sessionStorage.getItem('jase:visit-v1')); } catch { /* optional */ }
    const ready = ['hiring', 'explore'].includes(visit?.purpose) &&
      ['engineering', 'startup', 'operations'].includes(visit?.focus);
    const checkpoint = window.JPStore?.get('jase-story-progress', null, { storage: 'session' });
    const resume = Boolean(checkpoint?.route?.[checkpoint.index]);
    for (const link of links) {
      link.href = !resume && ready ? 'jase.html?' + new URLSearchParams({ purpose: visit.purpose, focus: visit.focus }) : 'jase.html';
      link.textContent = (labels[document.documentElement.lang] || labels.en)[Number(resume)] + ' ↗';
    }
  }
  updateTour();
  ['site:languagechange', 'site:localdataclear', 'pageshow'].forEach(name => window.addEventListener(name, updateTour));
})();
