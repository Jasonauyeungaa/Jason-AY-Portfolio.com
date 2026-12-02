// Jason Bot — practical portfolio agent with verified retrieval and local sessions
(() => {
  const MAX_SESSIONS = 5;
  const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

  // ---- State ----
  let sessions = [];
  let activeId = null;
  const sessionEngines = new Map();
  let aliveWorker = null;
  let aliveLoad = null;
  let aliveMode = null;
  let aliveRequestId = 0;
  const alivePending = new Map();
  const pendingReplies = new Set();
  const verifiedIntentLastPick = new Map();

  // ---- DOM ----
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const dom = {
    sidebar: $('#jbSidebar'),
    sessionList: $('#jbSessionList'),
    newChatBtn: $('#jbNewChat'),
    clearAllBtn: $('#jbClearAll'),
    saveToggle: $('#jbSaveToggle'),
    sidebarToggle: $('#jbSidebarToggle'),
    chatEmpty: $('#jbChatEmpty'),
    chatActive: $('#jbChatActive'),
    chatMessages: $('#jbChatMessages'),
    chatInput: $('#jbChatInput'),
    chatSend: $('#jbChatSend'),
    quickChips: $('#jbQuickChips'),
    emptyInput: $('#jbEmptyInput'),
    emptySend: $('#jbEmptySend'),
    main: $('#jbMain'),
    modeButtons: $$('.jb-mode-switch [data-bot-mode]'),
    contactSheet: $('#jbContactSheet'),
    contactForm: $('#jbContactForm'),
    contactReview: $('#jbContactReview'),
    contactPreview: $('#jbContactPreview'),
    contactPreviewBody: $('#jbContactPreviewBody'),
    contactEdit: $('#jbContactEdit'),
    contactSend: $('#jbContactSend'),
    contactStatus: $('#jbContactStatus')
  };

  function syncSidebarToggleLabel() {
    if (!dom.sidebarToggle) return;
    const label = window.JasonI18n?.translate?.('jb.sessions') || 'Chats';
    dom.sidebarToggle.setAttribute('aria-label', label);
    dom.sidebarToggle.setAttribute('title', label);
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
    // Cap at MAX_SESSIONS
    if (sessions.length > MAX_SESSIONS) {
      sessions = sessions.slice(-MAX_SESSIONS);
    }
    const active = sessions.find(s => s.id === changedId);
    if (active) active.updatedAt = Date.now();
    // Storage full — drop oldest sessions until the write fits (keep at least the newest)
    const storedSessions = () => sessions.map(session => ({
      ...session, messages: session.messages.filter(message => !message.privateTurn)
    })).filter(session => session.messages.length);
    while (!window.JPStore.set('sessions', storedSessions()) && sessions.length > 1) {
      sessions.shift();
    }
    for (const id of sessionEngines.keys()) {
      if (!sessions.some(session => session.id === id)) sessionEngines.delete(id);
    }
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

  function getVerifiedComparisonResponse(message, lang) {
    const norm = normalizeVerifiedQuery(message);
    const asksCompare = /(compare|comparison|difference|versus|\bvs\b|比較|比较|對比|对比|comparar|diferencia)/.test(norm);
    const hasHaeco = /(haeco|港機|港机)/.test(norm);
    const hasSf = /(sf supply|sfdsc|順豐|顺丰|供應鏈|供应链|\bsf\b)/.test(norm);
    if (!asksCompare || !hasHaeco || !hasSf) return null;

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
      comparison: { title: copy.title, columns: copy.columns, rows: copy.rows },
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
          'JASE stands for Jason Adaptive Story Engine. It is the guided, story-led way to explore Jason’s verified portfolio; Jason Bot is the open question-and-answer assistant.',
          'Jason Adaptive Story Engine is the full name of JASE. Choose it for a guided portfolio route, while Jason Bot is better for direct questions and comparisons.'
        ],
        best: [
          "Start with the HAECO Bay Management System if you want an example of resource planning under constraints. It was a prototype for an aircraft maintenance facility with 23 bays.",
          "The aircraft bay planning project shows how the team translated maintenance constraints into assignments, cost reports and utilisation dashboards.",
          "For an example with a live team demo, see the HAECO prototype. The team presented it after a 14-day build and won the 2025 AWS AI Hackathon Hong Kong Grand Prize."
        ],
        built: 'Jason’s most visible build is the HAECO Bay Management System prototype. He also built a multi-agent FYP pipeline for inventory decisions and co-created SF’s interactive JavaScript AI-training experience.',
        haeco: 'At HAECO, Jason was a Technology Innovation Co-op Intern in the Transformation & Technology Department from Sep 2025 to Jan 2026. He planned the first internal Techathon, supported stakeholder and Lean Excellence work, and represented HAECO in the winning AWS AI Hackathon team.',
        hackathon: "Jason contributed to a web prototype for aircraft maintenance allocation at HAECO’s 23-bay facility. He worked on constraint-based allocation, cost reporting, utilization dashboards and data exports. The team won the AWS AI Hackathon Hong Kong 2025 Grand Prize in a field of 130+ teams.",
        leadership: 'Jason’s leadership evidence includes planning HAECO’s first internal Techathon, serving as MC for Lean Day, leading the hackathon demo and visual story, and co-designing SF’s AI-adoption training experience.',
        skills: 'Jason’s verified skill groups are AI engineering, programming and data, and operations analytics. Public examples include AI agents, multi-agent systems, RAG, MCP, Python, R, SQL, JavaScript, Docker, optimisation, simulation and inventory control.',
        profile: "Jason is a final-year Industrial Engineering and Engineering Management student at HKUST, with expected graduation in January 2027. His work includes a maintenance planning prototype, internal AI tools, inventory analysis and campus IT support."
      },
      'zh-TW': {
        jase: ['JASE 全名係 Jason Adaptive Story Engine，係用故事路線帶你睇 Jason 已核實作品嘅導覽；Jason Bot 就負責自由問答同比較。', 'JASE 即係 Jason Adaptive Story Engine。想有人按目的帶住睇就用 JASE；想直接問經驗、項目或技能就用 Jason Bot。'],
        best: [
          "想睇資源規劃，可以先睇 HAECO Bay Management System。團隊為設有 23 個機位嘅飛機維修設施開發原型。",
          "飛機機位規劃原型展示團隊點樣按維修限制分配機位，並提供成本報告同使用率儀表板。",
          "想睇團隊示範，可以睇 HAECO 原型。團隊開發咗 14 日後展示原型，並獲 2025 年 AWS AI Hackathon 香港總冠軍。"
        ],
        built: 'Jason 最具體嘅 build 係 HAECO 機位管理系統原型；另外亦建立庫存決策 multi-agent FYP pipeline，同 Melvin 共同製作 SF 互動 JavaScript AI 培訓體驗。',
        haeco: 'Jason 喺 2025 年 9 月至 2026 年 1 月擔任 HAECO 轉型及科技部 Technology Innovation Co-op Intern，規劃首個內部 Techathon、協調持份者及 Lean Excellence 工作，並代表 HAECO 參加及贏得 AWS AI Hackathon 香港 2025。',
        hackathon: "Jason 參與開發 HAECO 23 個飛機維修機位嘅分配原型，負責部分限制條件分配功能、成本報告、使用率儀表板同資料匯出。團隊喺有 130 多隊參加嘅 2025 AWS AI Hackathon 香港賽事奪得總冠軍。",
        leadership: 'Jason 嘅領導力證據包括準備 HAECO 首屆內部 Techathon 嘅框架同材料、擔任 Lean Day 司儀、主導 hackathon demo 同視覺敘事，以及共同設計 SF AI 應用培訓。',
        skills: 'Jason 已公開核實嘅能力分為 AI engineering、programming & data 同 operations analytics，包括 AI agents、multi-agent systems、RAG、MCP、Python、R、SQL、JavaScript、Docker、優化、模擬同庫存控制。',
        profile: "Jason 就讀香港科技大學工業工程及工程管理，預計 2027 年 1 月畢業。佢嘅工作包括維修規劃原型、內部 AI 工具、庫存分析同校園 IT 支援。"
      },
      'zh-CN': {
        jase: ['JASE 全名是 Jason Adaptive Story Engine，是按故事路线介绍 Jason 已核实作品的导览；Jason Bot 则负责自由问答和比较。', 'JASE 就是 Jason Adaptive Story Engine。需要按目的引导浏览可使用 JASE；需要直接询问经历、项目或技能可使用 Jason Bot。'],
        best: [
          "如想了解约束条件下的资源规划，可以先看 HAECO Bay Management System。这是适用于 23 个机位的飞机维修规划原型。",
          "机位规划原型展示团队如何按维修约束分配机位，并提供成本报告和利用率看板。",
          "如想查看团队演示，可以打开 HAECO 原型案例。团队开发 14 天后展示原型，并获得 2025 年 AWS AI Hackathon 香港总冠军。"
        ],
        built: 'Jason 最具代表性的开发成果是 HAECO 机位管理系统原型；此外还建立库存决策 multi-agent 毕业项目管道，并与 Melvin 共同制作 SF 互动 JavaScript AI 培训体验。',
        haeco: 'Jason 于 2025 年 9 月至 2026 年 1 月担任 HAECO 转型及科技部 Technology Innovation Co-op Intern，规划首个内部 Techathon、协调相关人员及 Lean Excellence 工作，并代表 HAECO 参加及赢得 AWS AI Hackathon 香港 2025。',
        hackathon: "Jason 参与开发用于 HAECO 23 个飞机维修机位的分配原型，负责部分约束分配、成本报告、利用率看板和数据导出功能。团队在有 130 多支队伍参赛的 2025 AWS AI Hackathon 香港赛区获得总冠军。",
        leadership: 'Jason 的领导力证据包括准备 HAECO 首届内部 Techathon 的框架和材料、担任 Lean Day 司仪、主导黑客松演示和视觉叙事，以及共同设计 SF AI 应用培训。',
        skills: 'Jason 已公开核实的能力分为 AI 工程、编程与数据和运营分析，包括 AI agents、multi-agent systems、RAG、MCP、Python、R、SQL、JavaScript、Docker、优化、模拟和库存控制。',
        profile: "Jason 就读于香港科技大学工业工程及工程管理专业，预计 2027 年 1 月毕业。他的工作包括维修规划原型、内部 AI 工具、库存分析和校园 IT 支持。"
      },
      es: {
        jase: ['JASE significa Jason Adaptive Story Engine. Es la visita guiada por la historia verificada de Jason; Jason Bot sirve para preguntas abiertas y comparaciones.', 'El nombre completo de JASE es Jason Adaptive Story Engine. Úsalo para una ruta guiada y usa Jason Bot cuando quieras preguntar directamente por experiencias, proyectos o habilidades.'],
        best: [
          "Para un ejemplo de planificación con restricciones, consulta el Bay Management System de HAECO. Fue un prototipo para una instalación con 23 puestos de mantenimiento.",
          "El proyecto de planificación de puestos muestra cómo el equipo convirtió las restricciones de mantenimiento en asignaciones, informes de costes y paneles de utilización.",
          "Para ver una demostración, consulta el prototipo de HAECO. El equipo lo presentó tras 14 días de desarrollo y ganó el Gran Premio del AWS AI Hackathon Hong Kong 2025."
        ],
        built: 'La creación más visible de Jason es el prototipo Bay Management System de HAECO. También desarrolló un pipeline multiagente para decisiones de inventario y codiseñó la experiencia JavaScript de capacitación de IA de SF.',
        haeco: 'Jason fue practicante Co-op de Innovación Tecnológica en Transformación y Tecnología de HAECO entre sep 2025 y ene 2026. Preparó el marco y los materiales del primer Techathon interno, apoyó el trabajo con participantes y Lean Excellence, y representó a HAECO en el equipo ganador del AWS AI Hackathon.',
        hackathon: "Jason contribuyó al prototipo web para asignar aeronaves a las 23 bahías de mantenimiento de HAECO. Trabajó en la asignación con restricciones, los informes de costes, los paneles de utilización y la exportación de datos. Su equipo ganó el Gran Premio del AWS AI Hackathon Hong Kong 2025, con más de 130 equipos participantes.",
        leadership: 'Las pruebas de liderazgo de Jason incluyen planificar el primer Techathon interno de HAECO, ejercer de MC en Lean Day, liderar la demo y la narrativa del hackathon y codiseñar la capacitación de adopción de IA de SF.',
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

  function asChatReply(reply, lang) {
    if (!reply) return null;
    const sources = (reply.actions || [])
      .filter(action => action?.link)
      .map(action => ({ display: action.text, action: 'open-url', url: action.link }));
    return {
      text: reply.text, suggestions: [...sources, ...(reply.suggestions || [])].slice(0, 5),
      lang, topic: reply.topic || '', verified: reply.verified === true, unanswered: reply.unanswered === true
    };
  }

  // Unified response — delegates to the same assistant.js pipeline the float chat uses
  function getBotResponse(userMessage, sessionId) {
    const ai = window.jasonAI;
    if (!ai?.generateResponse) {
      return { text: "I'm having trouble accessing my knowledge. Please try again later.", suggestions: [], reaction: 'sad' };
    }
    try {
      // Sync language so bot replies in the same language the user typed
      const lang = detectLang(userMessage);
      if (ai.currentLang !== undefined) ai.currentLang = lang;
      const comparisonResponse = getVerifiedComparisonResponse(userMessage, lang);
      if (comparisonResponse) return comparisonResponse;
      const engine = getSessionEngine(sessionId);
      const session = sessions.find(item => item.id === sessionId);
      const previous = session?.messages.at(-2);
      const contextualReply = engine?.verifiedPortfolioReply(userMessage, lang, previous?.topic);
      if (contextualReply) return asChatReply(contextualReply, lang);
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
        currentPage: 'jasonbot.html',
        requestedMode: ai.responseMode === 'detailed' ? 'detailed' : 'short'
      });
      if (knowledgeResponse?.handled && knowledgeResponse.text) {
        return asChatReply(knowledgeResponse, lang);
      }
      const response = ai.generateResponse(userMessage, '', engine);
      return {
        text: response?.text || "I'm not sure how to answer that. Try asking about Jason's experience, projects, or skills.",
        suggestions: asChatReply(response, lang)?.suggestions || [],
        unanswered: response?.unanswered === true,
        lang
      };
    } catch (e) {
      return { text: "Something went wrong. Please try again.", suggestions: [], reaction: 'sad' };
    }
  }

  function getAlivePreference() {
    const prefs = window.JPStore?.get?.('jase-prefs', {}, { storage: 'local' }) || {};
    return prefs.aliveEnabled && ['alive', 'advanced', 'deep'].includes(prefs.aliveMode) ? 'alive' : null;
  }

  function ensureAliveWorker() {
    if (aliveWorker && aliveMode === 'alive' && aliveLoad) return aliveLoad;
    aliveWorker?.terminate();
    aliveMode = 'alive';
    aliveWorker = new Worker('assets/js/jarvis-alive-worker.js?v=20260717canonical8', { type: 'module', name: 'jase-chat-alive' });
    aliveLoad = new Promise((resolve, reject) => {
      const onMessage = (event) => {
        const message = event.data || {};
        if (message.type === 'ready') resolve();
        if (message.type === 'error' && message.stage === 'load') reject(new Error(message.message));
        if (message.requestId && alivePending.has(message.requestId)) {
          if (message.type === 'complete') {
            alivePending.get(message.requestId).resolve(String(message.text || '').trim());
            alivePending.delete(message.requestId);
          } else if (message.type === 'error') {
            alivePending.get(message.requestId).reject(new Error(message.message));
            alivePending.delete(message.requestId);
          }
        }
      };
      aliveWorker.addEventListener('message', onMessage);
      aliveWorker.addEventListener('error', () => reject(new Error('Enhanced answer mode could not start.')), { once: true });
      aliveWorker.postMessage({ type: 'load' });
    });
    return aliveLoad;
  }

  async function enhanceWithAlive(question, verifiedAnswer, lang) {
    const mode = getAlivePreference();
    if (!mode || !verifiedAnswer) return null;
    await ensureAliveWorker();
    const languageRules = {
      en: 'Use concise natural English.',
      'zh-TW': '用自然香港廣東話繁體中文。',
      'zh-CN': '使用简洁自然的简体中文。',
      es: 'Usa español natural y conciso.'
    };
    const requestId = ++aliveRequestId;
    const result = new Promise((resolve, reject) => alivePending.set(requestId, { resolve, reject }));
    aliveWorker.postMessage({
      type: 'generate',
      requestId,
      messages: [
        {
          role: 'system',
          content: `You are Jason Bot, Jason's portfolio agent. ${languageRules[lang] || languageRules.en} Rewrite only the verified answer below so it sounds natural. Keep every fact unchanged. Add no facts, dates, claims, links or advice. Return only the rewritten answer.`
        },
        { role: 'user', content: `Question: ${question}\n\nVERIFIED ANSWER:\n${verifiedAnswer}` }
      ]
    });
    return result;
  }

  function replaceAssistantMessage(sessionId, message, enhancedText) {
    const session = sessions.find((item) => item.id === sessionId);
    if (!session || !session.messages.includes(message) || !enhancedText || enhancedText === message.text) return;
    const originalText = message.text;

    const candidate = String(enhancedText)
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .replace(/<\/?(?:analysis|final|assistant|system|user)>/gi, '')
      .replace(/[*_]{1,3}/g, '')
      .trim();
    if (!candidate) return;

    // Alive Mode may improve tone, but it must never expand the verified facts.
    const numberTokens = (value) => String(value).match(/\d+(?:[.,]\d+)?/g) || [];
    const verifiedNumbers = new Set(numberTokens(originalText));
    const introducesNumber = numberTokens(candidate).some((token) => !verifiedNumbers.has(token));
    const minimumLength = Math.floor(String(originalText).length * 0.65);
    const maximumLength = Math.max(
      Math.ceil(String(originalText).length * 1.2),
      String(originalText).length + 42
    );
    if (introducesNumber || candidate.length < minimumLength || candidate.length > maximumLength) return;

    message.text = candidate;
    saveSessions(sessionId);
    if (activeId === sessionId) renderMessages();
  }

  function detectLang(text) {
    const lower = String(text || '').toLowerCase();
    if (/[一-鿿]/.test(text)) {
      const preferred = window.JasonRuntimePrefs?.language;
      return window.JasonAssistantEngine?.detectCjkLanguage(text, preferred) || (preferred === 'zh-CN' ? 'zh-CN' : 'zh-TW');
    }
    if (/[áéíóúñ¿¡]/.test(text)) return 'es';
    if (/\b(?:que|quien|como|proyecto|practicas|experiencia|habilidades|significa|liderazgo|educacion)\b/.test(lower)) return 'es';
    // Latin-script questions are English after the Spanish checks above.
    // Do not require pure ASCII: normal English punctuation such as Jason’s
    // otherwise makes the detector fall back to the current UI language.
    if (/[a-z]/i.test(text) && !/^(?:cv|fyp|itso|haeco|sf|jase)$/i.test(lower.trim())) return 'en';
    // No clear signal in the text — fall back to the site language
    return window.JasonRuntimePrefs?.language || document.documentElement.lang || 'en';
  }

  function inferAgentReaction(response = {}) {
    if (response.reaction) return response.reaction;
    const text = normalizeVerifiedQuery(response.text);
    if (/(not fully sure|not sure what|did you want|未完全確定|未完全确定|不太确定|todavia no estoy totalmente seguro)/.test(text)) return 'questionable';
    if (/(trouble|went wrong|could not|error|失敗|失败|出錯|出错|problema|error)/.test(text)) return 'sad';
    return 'happy';
  }

  // ---- Render ----
  function renderSidebar() {
    if (!dom.sessionList) return;
    dom.sessionList.innerHTML = sessions.map(s => `
      <div class="jb-session-item${s.id === activeId ? ' is-active' : ''}" data-sid="${s.id}">
        <span class="jb-session-title">${escHtml(s.title)}</span>
        <span class="jb-session-time">${fmtTime(s.createdAt)}</span>
        <button class="jb-session-delete" data-del="${s.id}" data-ui-icon="close" aria-label="Delete"></button>
      </div>
    `).join('') || `<div class="jb-no-sessions">${window.JasonI18n?.translate?.('jb.noSessions') || 'No chats yet. Start a new one!'}</div>`;
    window.JasonIcons?.apply?.(dom.sessionList);
    updateSaveToggleUI();
  }

  function renderMessages() {
    if (!dom.chatMessages) return;
    const s = sessions.find(s => s.id === activeId);
    if (!s || !s.messages.length) {
      dom.chatMessages.innerHTML = '';
      return;
    }
    dom.chatMessages.innerHTML = s.messages.map(m => {
      const cls = m.sender === 'user' ? 'user' : (m.sender === 'system' ? 'system' : 'assistant');
      const comparison = m.sender === 'assistant' ? renderComparisonMatrix(m.comparison) : '';
      return `<div class="jb-chat-msg ${cls}">${formatMsg(m.text)}${comparison}</div>`;
    }).join('');
    if (pendingReplies.has(activeId)) {
      const thinking = document.createElement('div');
      const lang = document.documentElement.lang;
      const copy = { en: 'Thinking…', 'zh-TW': '思考緊…', 'zh-CN': '正在思考…', es: 'Pensando…' };
      thinking.className = 'jb-chat-msg assistant jb-pending';
      thinking.textContent = copy[lang] || copy.en;
      dom.chatMessages.appendChild(thinking);
    }
    dom.chatSend.disabled = pendingReplies.has(activeId);
    dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
  }

  function renderSuggestions(suggestions) {
    if (!suggestions || !suggestions.length) return;
    const wrap = document.createElement('div');
    wrap.className = 'jb-msg-suggestions';
    suggestions.forEach(q => {
      const btn = document.createElement('button');
      btn.className = 'jb-msg-suggest-btn';
      btn.textContent = typeof q === 'string' ? q : (q.display || q.response || q);
      btn.addEventListener('click', () => {
        if (q && typeof q === 'object' && q.action === 'open-contact') {
          openContactCopilot();
          return;
        }
        if (q && typeof q === 'object' && q.action === 'open-search') {
          document.getElementById('siteSearchToggle')?.click();
          return;
        }
        if (q && typeof q === 'object' && q.action === 'open-url') {
          const url = String(q.url || '');
          if (/^(?:[a-z0-9-]+\.html)(?:#[\w-]+)?$/i.test(url)) window.location.href = url;
          return;
        }
        sendMessage(btn.textContent);
      });
      wrap.appendChild(btn);
    });
    dom.chatMessages.appendChild(wrap);
    dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
  }

  function switchToChat() {
    dom.chatEmpty.style.display = 'none';
    dom.chatActive.style.display = 'flex';
    dom.chatInput.focus();
    renderMessages();
  }

  function switchToEmpty() {
    dom.chatEmpty.style.display = 'flex';
    dom.chatActive.style.display = 'none';
    dom.chatMessages.replaceChildren();
    renderDynamicChips();
    // Focus empty input if available
    setTimeout(() => dom.emptyInput?.focus(), 100);
  }

  function renderDynamicChips() {
    if (!dom.quickChips) return;
    const lang = window.JasonRuntimePrefs?.language || document.documentElement.lang || 'en';
    const pools = {
      en: ['Create a recruiter brief', 'Compare HAECO and SF', 'What did Jason build at HAECO?', 'How can I contact Jason?'],
      'zh-TW': ['整一份招聘摘要', '比較 HAECO 同 SF', 'Jason 喺 HAECO 開發過咩？', '點樣聯絡 Jason？'],
      'zh-CN': ['生成招聘摘要', '比较 HAECO 和 SF', 'Jason 在 HAECO 开发过什么？', '如何联系 Jason？'],
      es: ['Crear un resumen para reclutadores', 'Comparar HAECO y SF', '¿Qué desarrolló Jason en HAECO?', '¿Cómo puedo contactar a Jason?']
    };
    const selected = pools[lang] || pools.en;
    dom.quickChips.innerHTML = selected.map(q => {
      const display = typeof q === 'string' ? q : (q.display || q.response || q);
      const query = typeof q === 'string' ? q : (q.response || q.display || q);
      return `<button class="jb-chip" data-query="${escHtml(query)}">${escHtml(display)}</button>`;
    }).join('');
  }

  // ---- Actions ----
  function newSession() {
    const s = createSession();
    sessions.push(s);
    activeId = s.id;
    saveSessions();
    renderSidebar();
    switchToEmpty();
    dom.sidebar?.classList.remove('is-open');
  }

  function switchSession(id) {
    activeId = id;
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
      activeId = sessions.length ? sessions[sessions.length - 1].id : null;
      if (activeId) {
        const s = sessions.find(s => s.id === activeId);
        if (s && s.messages.length > 0) switchToChat();
        else switchToEmpty();
      } else {
        switchToEmpty();
      }
    }
    saveSessions();
    renderSidebar();
  }

  function clearAll() {
    if (!sessions.length) return;
    if (!confirm('Delete all chat sessions? This cannot be undone.')) return;
    sessions = [];
    activeId = null;
    sessionEngines.clear();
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

  function sendMessage(text) {
    const question = text?.trim();
    if (!question || pendingReplies.has(activeId)) return false;
    if (!activeId) {
      const session = createSession();
      sessions.push(session);
      activeId = session.id;
    }

    const sessionId = activeId;
    const detailed = window.jasonAI?.responseMode === 'detailed';
    const privateTurn = window.jasonAI?.containsSensitiveChatText(question) === true;
    pendingReplies.add(sessionId);
    addMessageToSession(question, 'user', { privateTurn }, sessionId);
    switchToChat();
    renderSidebar();
    setAgentReaction('thinking');

    setTimeout(async () => {
      let response;
      try {
        if (!sessions.some(session => session.id === sessionId)) return;
        response = getBotResponse(question, sessionId);
        const fallback = window.JasonAiFallback;
        if (response.unanswered && !privateTurn && !getAlivePreference()) {
          const answer = await fallback?.answer(question, { lang: response.lang, page: 'jasonbot' });
          if (answer) response = {
            ...response, text: `**${fallback.text(response.lang).label}**\n\n${answer}`, suggestions: [], assisted: true
          };
        }
      } finally {
        pendingReplies.delete(sessionId);
      }
      const reply = addMessageToSession(response.text, 'assistant', {
        comparison: response.comparison || null, lang: response.lang || detectLang(question), topic: response.topic || '', privateTurn
      }, sessionId);
      if (!reply) return;
      if (activeId === sessionId) {
        renderMessages();
        renderSuggestions(response.suggestions);
        renderSidebar();
        setAgentReaction(inferAgentReaction(response), 1200);
      }
      if (detailed && !privateTurn && !response.verified && !response.comparison && !response.unanswered && !response.assisted) {
        enhanceWithAlive(question, reply.text, response.lang || detectLang(question))
          .then(enhanced => replaceAssistantMessage(sessionId, reply, enhanced))
          .catch(() => { /* The verified answer remains visible. */ });
      }
    }, detailed ? 520 : 90);
    return true;
  }

  // ---- Contact co-pilot ----
  let contactReturnFocus = null;

  function setContactStatus(text, state = '') {
    if (!dom.contactStatus) return;
    dom.contactStatus.textContent = text;
    if (state) dom.contactStatus.dataset.state = state;
    else delete dom.contactStatus.dataset.state;
  }

  function syncContactMetadata() {
    if (!dom.contactForm) return;
    const fields = dom.contactForm.elements;
    fields.language.value = window.JasonRuntimePrefs?.language || document.documentElement.lang || 'en';
    fields.return_url.value = window.location.href.split('#')[0];
  }

  function syncContactPurposeOther() {
    const fields = dom.contactForm.elements;
    const other = fields.purpose.value === 'other';
    fields.purpose_other.required = other;
    fields.purpose_other.closest('label').hidden = !other;
    if (!other) fields.purpose_other.value = '';
  }

  function openContactCopilot(prefill = '') {
    if (!dom.contactSheet || !dom.contactForm) return;
    contactReturnFocus = document.activeElement;
    syncContactMetadata();
    if (prefill && !dom.contactForm.elements.message.value) dom.contactForm.elements.message.value = prefill;
    dom.contactPreview.hidden = true;
    dom.contactSheet.hidden = false;
    syncContactPurposeOther();
    document.body.classList.add('jb-contact-open');
    setContactStatus('Nothing is sent until you review and confirm.');
    window.setTimeout(() => dom.contactForm.elements.name?.focus(), 60);
  }

  function closeContactCopilot() {
    if (!dom.contactSheet) return;
    dom.contactSheet.hidden = true;
    document.body.classList.remove('jb-contact-open');
    contactReturnFocus?.focus?.();
  }

  function reviewContactMessage() {
    if (!dom.contactForm || !dom.contactPreview || !dom.contactPreviewBody) return;
    if (!dom.contactForm.reportValidity()) {
      setContactStatus('Please complete the required details before review.', 'error');
      return;
    }
    syncContactMetadata();
    const fields = dom.contactForm.elements;
    const purposeLabel = fields.purpose.options[fields.purpose.selectedIndex]?.text || fields.purpose.value;
    dom.contactPreviewBody.innerHTML = `<dl>
      <dt>Name</dt><dd>${escHtml(fields.name.value.trim())}</dd>
      <dt>Email</dt><dd>${escHtml(fields.email.value.trim())}</dd>
      <dt>Purpose</dt><dd>${escHtml(fields.purpose.value === 'other' ? fields.purpose_other.value.trim() : purposeLabel)}</dd>
      <dt>Organisation</dt><dd>${escHtml(fields.organisation.value.trim() || '—')}</dd>
      <dt>Message</dt><dd>${escHtml(fields.message.value.trim())}</dd>
    </dl>`;
    dom.contactPreview.hidden = false;
    window.JasonSite.prepareContactChallenge(dom.contactForm).catch(() => {});
    setContactStatus('Review complete. Confirm only when every detail is correct.');
    dom.contactPreview.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    dom.contactSend?.focus();
  }

  async function submitContactMessage(event) {
    event.preventDefault();
    if (!dom.contactForm?.reportValidity()) return;
    if (dom.contactPreview?.hidden) {
      reviewContactMessage();
      return;
    }
    if (dom.contactSend.disabled) return;
    dom.contactSend.disabled = true;
    setContactStatus('Sending your message…', 'info');
    try {
      syncContactMetadata();
      await window.JasonSite.submitContact(dom.contactForm);
      dom.contactForm.reset();
      syncContactPurposeOther();
      dom.contactPreview.hidden = true;
      setContactStatus(window.JasonI18n.translate('contact.form.status.success'), 'success');
    } catch (error) {
      setContactStatus(window.JasonSite.contactStatus(error), 'error');
    } finally {
      dom.contactSend.disabled = false;
    }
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
  function bindEvents() {
    dom.modeButtons?.forEach((button) => {
      button.addEventListener('click', () => window.jasonAI?.setResponseMode?.(button.dataset.botMode));
    });
    window.addEventListener('site:botmodechange', (event) => {
      const mode = event.detail?.mode || 'instant';
      dom.modeButtons?.forEach((button) => {
        const active = button.dataset.botMode === mode;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
    });
    window.addEventListener('pagehide', () => aliveWorker?.terminate());
    dom.newChatBtn?.addEventListener('click', newSession);

    dom.clearAllBtn?.addEventListener('click', clearAll);

    dom.saveToggle?.addEventListener('click', toggleSave);

    dom.sessionList?.addEventListener('click', (e) => {
      const item = e.target.closest('.jb-session-item');
      const delBtn = e.target.closest('.jb-session-delete');
      if (delBtn) {
        deleteSession(delBtn.dataset.del, e);
        return;
      }
      if (item) {
        switchSession(item.dataset.sid);
        // Close sidebar on mobile
        dom.sidebar?.classList.remove('is-open');
      }
    });

    dom.sidebarToggle?.addEventListener('click', () => {
      dom.sidebar?.classList.toggle('is-open');
    });

    // Close sidebar when clicking main area on mobile
    dom.main?.addEventListener('click', () => {
      if (window.innerWidth <= 768) {
        dom.sidebar?.classList.remove('is-open');
      }
    });

    dom.chatSend?.addEventListener('click', () => {
      if (sendMessage(dom.chatInput.value)) dom.chatInput.value = '';
    });

    dom.chatInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (sendMessage(dom.chatInput.value)) dom.chatInput.value = '';
      }
    });

    // Empty state input
    dom.emptySend?.addEventListener('click', () => {
      if (sendMessage(dom.emptyInput?.value)) dom.emptyInput.value = '';
    });

    dom.emptyInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (sendMessage(dom.emptyInput.value)) dom.emptyInput.value = '';
      }
    });

    // Quick chips
    dom.quickChips?.addEventListener('click', (e) => {
      const chip = e.target.closest('.jb-chip');
      if (!chip) return;
      sendMessage(chip.dataset.query);
    });

    document.querySelectorAll('[data-jb-contact-close]').forEach((button) => {
      button.addEventListener('click', closeContactCopilot);
    });
    dom.contactReview?.addEventListener('click', reviewContactMessage);
    dom.contactEdit?.addEventListener('click', () => {
      dom.contactPreview.hidden = true;
      setContactStatus('Edit the message, then review it again.');
      dom.contactForm?.elements.message?.focus();
    });
    dom.contactForm?.addEventListener('input', () => {
      if (!dom.contactPreview.hidden) dom.contactPreview.hidden = true;
    });
    dom.contactForm?.elements.purpose.addEventListener('change', syncContactPurposeOther);
    dom.contactForm?.addEventListener('submit', submitContactMessage);
    if (dom.contactSend) dom.contactSend.disabled = false;
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && dom.contactSheet && !dom.contactSheet.hidden) closeContactCopilot();
    });
    window.addEventListener('site:languagechange', () => {
      syncContactMetadata();
      syncSidebarToggleLabel();
    });

    // Backdrop click to close mobile sidebar
    document.addEventListener('click', (e) => {
      if (window.innerWidth > 768) return;
      if (!dom.sidebar?.classList.contains('is-open')) return;
      if (!dom.sidebar.contains(e.target) && e.target !== dom.sidebarToggle && !dom.sidebarToggle?.contains(e.target)) {
        dom.sidebar.classList.remove('is-open');
      }
    });
  }

  // ---- Init ----
  // ---- Eye Tracking (same logic as assistant.js) ----
  let pointerX = window.innerWidth * 0.5;
  let pointerY = window.innerHeight * 0.5;
  let eyeFrame = null;

  function setAgentReaction(reaction = 'idle', duration = 0) {
    document.querySelectorAll('.jb-agent-face').forEach((face) => {
      face.dataset.reaction = reaction;
    });
    window.clearTimeout(setAgentReaction.timer);
    if (duration) {
      setAgentReaction.timer = window.setTimeout(() => setAgentReaction('idle'), duration);
    }
  }

  function trackEyes(clientX, clientY) {
    pointerX = clientX;
    pointerY = clientY;

    const shells = document.querySelectorAll('.chat-bot-shell');
    shells.forEach((shell) => {
      const head = shell.querySelector('.chat-toggle-bot');
      const rect = head?.getBoundingClientRect() || shell.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const offsetX = Math.max(-3, Math.min(3, (clientX - centerX) / 18));
      const offsetY = Math.max(-2.5, Math.min(2.5, (clientY - centerY) / 22));
      shell.style.setProperty('--eye-shift-x', `${offsetX}px`);
      shell.style.setProperty('--eye-shift-y', `${offsetY}px`);
    });
  }

  function initEyeTracking() {
    trackEyes(pointerX, pointerY);
    document.addEventListener('mousemove', (event) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (eyeFrame) return;
      eyeFrame = window.requestAnimationFrame(() => {
        eyeFrame = null;
        trackEyes(pointerX, pointerY);
      });
    }, { passive: true });
    document.addEventListener('pointerdown', () => setAgentReaction('curious', 620), { passive: true });
    [dom.emptyInput, dom.chatInput].filter(Boolean).forEach((input) => {
      input.addEventListener('input', () => setAgentReaction(input.value.trim() ? 'thinking' : 'idle', input.value.trim() ? 700 : 0));
    });
  }

  function init() {
    loadSessions();
    renderSidebar();
    bindEvents();
    syncSidebarToggleLabel();
    window.jasonAI?.setResponseMode?.(window.JasonRuntimePrefs?.botMode || 'instant');
    initEyeTracking();

    // Restore last active session or show empty
    if (sessions.length > 0) {
      activeId = sessions[sessions.length - 1].id;
      const s = sessions.find(s => s.id === activeId);
      if (s && s.messages.length > 0) {
        switchToChat();
      } else {
        switchToEmpty();
      }
    } else {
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
