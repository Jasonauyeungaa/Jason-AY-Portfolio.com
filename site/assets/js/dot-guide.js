(() => {
  const languages = ['en', 'zh-TW', 'zh-CN', 'es'];
  const publicEmail = 'wcauyeungaa@connect.ust.hk';
  const emailHref = 'mailto:' + publicEmail;
  const local = (values, lang) => values[languages.indexOf(lang)] || values[0];
  const choice = (response, ...labels) => ({ response, labels });
  const hiring = choice('I’m hiring', 'I’m hiring', '我想了解招聘配對', '我在招人', 'Estoy contratando');
  const explore = choice('I want to explore projects', 'Explore Jason’s work', '睇下 Jason 嘅作品', '了解 Jason 的作品', 'Explorar el trabajo de Jason');
  const contact = choice('Draft a message', 'Get in touch', '聯絡 Jason', '联系 Jason', 'Contactar a Jason');
  const emailChoice = choice('Jason email address', 'Jason’s public email', 'Jason 嘅公開電郵', 'Jason 的公开邮箱', 'El correo público de Jason');
  const cv = choice('Open Jason’s CV', 'Open Jason’s CV', '開啟 Jason 嘅履歷', '打开 Jason 的简历', 'Abrir el CV de Jason');
  const award = choice('Did the AWS AI Hackathon project win the Grand Prize?', 'The competition result', '比賽結果', '比赛结果', 'El resultado de la competición');

  const topics = {
    aws: [
      ['the AWS hackathon', 'AWS 黑客松', 'AWS 黑客松', 'el hackathon de AWS'],
      choice('What did Jason contribute to the AWS AI Hackathon?', 'Jason’s contribution', 'Jason 做咗邊部分', 'Jason 的贡献', 'La contribución de Jason'),
      choice('How did the bay allocation work?', 'How the bay planner worked', '維修機位點樣分配', '维修机位如何分配', 'Cómo se asignaban los puestos')
    ],
    haeco: [
      ['the HAECO co-op', 'HAECO 實習', 'HAECO 实习', 'las prácticas en HAECO'],
      choice('What did Jason do at HAECO?', 'Jason’s role at HAECO', 'Jason 喺 HAECO 做過咩', 'Jason 在 HAECO 做了什么', 'El papel de Jason en HAECO'),
      choice('What was Jason’s role at HAECO Lean Day?', 'His part in Lean Day', 'Lean Day 嘅工作', 'Lean Day 的工作', 'Su papel en Lean Day')
    ],
    sf: [
      ['SF Supply Chain', '順豐供應鏈', '顺丰供应链', 'SF Supply Chain'],
      choice('What did Jason build at SF Supply Chain?', 'What Jason built', 'Jason 做過邊啲工具', 'Jason 开发了哪些工具', 'Qué desarrolló Jason'),
      choice('How did the procurement agent work?', 'How the procurement agent worked', '採購智能體點樣運作', '采购智能体如何工作', 'Cómo funcionaba el agente de compras')
    ],
    handsel: [
      ['Handsel', 'Handsel', 'Handsel', 'Handsel'],
      choice('What did Jason build for Handsel?', 'Jason’s contribution to Handsel', 'Jason 喺 Handsel 負責咩', 'Jason 为 Handsel 开发了什么', 'La contribución de Jason a Handsel'),
      choice('How much funding can Handsel receive from HKSTP Ideation?', 'The HKSTP programme and funding', '香港科技園計劃同資助', '香港科技园计划与资助', 'El programa de HKSTP y la financiación')
    ],
    inventory: [
      ['the inventory project', '庫存項目', '库存项目', 'el proyecto de inventarios'],
      choice('What data did the inventory project use?', 'What the team tested', '團隊點樣評估', '团队如何评估', 'Qué evaluó el equipo'),
      choice('Did the inventory project meet its fill rate target?', 'The fill-rate target', '有冇達到需求滿足率目標', '是否达到需求满足率目标', 'El objetivo de tasa de servicio')
    ],
    energy: [
      ['the GPU scheduling project', 'GPU 排程項目', 'GPU 调度项目', 'el proyecto de planificación de GPU'],
      choice('What did Jason do in the GPU scheduling project?', 'Jason’s work on scheduling', 'Jason 點樣做排程', 'Jason 如何做调度', 'El trabajo de Jason en la planificación'),
      choice('Explain the electricity price forecasting project in detail', 'The forecasting methods', '電價預測用咗咩方法', '电价预测用了什么方法', 'Los métodos de pronóstico')
    ],
    education: [
      ['Jason’s studies at HKUST', 'Jason 喺科大嘅學業', 'Jason 在港科大的学业', 'los estudios de Jason en HKUST'],
      choice('What did Jason study?', 'What Jason studied', 'Jason 喺科大讀咩', 'Jason 学了什么', 'Qué estudió Jason'), cv
    ],
    cv: [['Jason’s CV', 'Jason 嘅履歷', 'Jason 的简历', 'el CV de Jason'], cv, hiring],
    contact: [['getting in touch with Jason', '聯絡 Jason', '联系 Jason', 'contactar a Jason'], emailChoice, contact]
  };

  const specific = {
    'sf:procurement': topics.sf[2],
    'sf:training': choice('How many managers did Jason train at SF Supply Chain?', 'Who the training reached', '培訓有幾多位經理參加', '培训覆盖了多少名经理', 'A cuántos gerentes llegó la formación'),
    'haeco:leanday': topics.haeco[2],
    'aws:solution': topics.aws[2]
  };
  const workChoices = [
    choice(topics.haeco[1].response, 'HAECO co-op', 'HAECO 實習', 'HAECO 实习', 'Prácticas en HAECO'),
    choice(topics.sf[1].response, 'SF Supply Chain', '順豐供應鏈', '顺丰供应链', 'SF Supply Chain'),
    choice('What did Jason do at C4T Labs?', 'C4T Labs', 'C4T Labs', 'C4T Labs', 'C4T Labs')
  ];
  const detailsByTopic = {
    sf_supply_chain: {
      sfProcurement: topics.sf[2],
      sfTraining: specific['sf:training'],
      sfInitiatives: choice('How did Jason work with other teams at SF Supply Chain?', 'How he worked with other teams', '佢點樣同其他團隊合作', '他如何与其他团队合作', 'Cómo colaboró con otros equipos'),
      sfDates: choice('When did Jason start at SF Supply Chain?', 'When he joined', '幾時加入順豐', '什么时候加入顺丰', 'Cuándo se incorporó')
    },
    haeco: {
      haecoTechathon: choice('What did Jason do for HAECO’s Techathon?', 'Internal Techathon', '內部 Techathon', '内部 Techathon', 'Techathon interno'),
      haecoLeanDay: topics.haeco[2],
      awsOverview: topics.aws[1]
    },
    aws_hackathon: { bayAllocation: topics.aws[2], awsAward: award },
    handsel_project: { handselBuild: topics.handsel[1], handselFunding: topics.handsel[2] },
    c4t_labs: { c4tHandsel: choice('How are C4T Labs and Handsel related?', 'The Handsel project', 'Handsel 項目', 'Handsel 项目', 'El proyecto Handsel') },
    fyp_project: { inventoryMethod: topics.inventory[1], inventoryResults: topics.inventory[2] },
    energy_project: { energyMethod: topics.energy[2] }
  };
  const sourceNames = {
    'coop.html#overview': ['HAECO co-op', 'HAECO 實習', 'HAECO 实习', 'Prácticas en HAECO'],
    'coop.html#techathon': ['HAECO Techathon', 'HAECO Techathon', 'HAECO Techathon', 'HAECO Techathon'],
    'coop.html#leanday': ['HAECO Lean Day', 'HAECO Lean Day', 'HAECO Lean Day', 'HAECO Lean Day'],
    'sf-supply-chain.html#workstreams': ['SF Supply Chain work', '順豐供應鏈工作', '顺丰供应链工作', 'Trabajo en SF Supply Chain'],
    'sf-supply-chain.html#portal': ['DI Galaxy Portal', 'DI Galaxy Portal', 'DI Galaxy Portal', 'DI Galaxy Portal'],
    'sf-supply-chain.html#procurement': ['Procurement AI agent', '採購 AI 智能體', '采购 AI 智能体', 'Agente de IA para compras'],
    'sf-supply-chain.html#training': ['AI training', 'AI 培訓', 'AI 培训', 'Formación en IA'],
    'hackathon.html#solution': ['Bay Management System', '飛機維修機位管理系統', '飞机维修机位管理系统', 'Sistema de gestión de puestos'],
    'hackathon.html#features': ['Bay planner features', '機位規劃功能', '机位规划功能', 'Funciones del planificador'],
    'hackathon.html#award': ['AWS Hackathon award', 'AWS 黑客松獎項', 'AWS 黑客松奖项', 'Premio del hackathon de AWS'],
    'index.html#experience': ['Work experience', '工作經驗', '工作经历', 'Experiencia laboral'],
    'index.html#c4t-labs': ['C4T Labs', 'C4T Labs', 'C4T Labs', 'C4T Labs'],
    'index.html#handsel-project': ['Handsel project', 'Handsel 項目', 'Handsel 项目', 'Proyecto Handsel'],
    'index.html#inventory-project': ['Inventory project', '庫存項目', '库存项目', 'Proyecto de inventario']
  };
  const copy = {
    start: ['What brings you here?', '你今日想了解邊方面？', '你今天想了解哪方面？', '¿Qué te trae por aquí?'],
    resume: ['Want to continue with {topic}?', '想唔想繼續睇「{topic}」？', '想继续了解「{topic}」吗？', '¿Quieres seguir con {topic}?'],
    clarify: ['Are you asking about {topic}?', '你係想問「{topic}」？', '你想问的是「{topic}」吗？', '¿Te refieres a {topic}?'],
    unclear: [
      'Which part of Jason’s work did you have in mind? A company or project name helps me narrow it down.',
      '你想問 Jason 邊段經驗？可以話我知公司名或者項目名。',
      '你想问 Jason 的哪段经历？可以告诉我公司或项目的名称。',
      '¿Sobre qué parte del trabajo de Jason preguntas? Puedes decirme el nombre de la empresa o del proyecto.'
    ],
    hiring: ['What would help you assess Jason’s experience?', '想先睇履歷，定比較兩段工作經驗？', '想先看简历，还是比较两段工作经历？', '¿Prefieres ver su CV o comparar dos experiencias?'],
    explore: ['Where would you like to start?', '你想由邊個案例睇起？', '你想先看哪个案例？', '¿Con qué caso quieres empezar?'],
    chooseWork: ['Which role would you like to look at first?', '你想先睇邊段工作經驗？', '你想先看哪段工作经历？', '¿Qué experiencia quieres ver primero?'],
    nextDetail: ['Want to see {topic}?', '想唔想睇下「{topic}」？', '想看看「{topic}」吗？', '¿Quieres ver «{topic}»?'],
    email: ['Jason’s public email is ', 'Jason 嘅公開聯絡電郵係 ', 'Jason 的公开联系邮箱是 ', 'El correo público de Jason es '],
    mailApp: ['Open email app', '開啟電郵程式', '打开邮件应用', 'Abrir la aplicación de correo'],
    offerDraft: ['Would you like help drafting a message?', '想唔想我幫你起草一封電郵？', '要我帮你起草一封邮件吗？', '¿Quieres ayuda para redactar un mensaje?'],
    draftReason: ['What’s the message about?', '你想同 Jason 傾邊方面？', '你想和 Jason 聊哪方面？', '¿De qué trata el mensaje?'],
    context: ['Reading suggestions', '閱讀建議', '阅读建议', 'Sugerencias de lectura'],
    contextHelp: [
      'Use recently viewed portfolio sections in this tab.',
      '用呢個分頁最近睇過嘅作品集部分。',
      '使用这个标签页最近看过的作品集内容。',
      'Usar las secciones recientes del portafolio en esta pestaña.'
    ]
  };
  const present = (items, lang) => items.map(item => ({ display: local(item.labels, lang), response: item.response }));
  const topicCopy = (key, topic, lang) => local(copy[key], lang).replace('{topic}', local(topic[0], lang));
  const topicFor = key => Object.hasOwn(topics, key) ? topics[key] : null;
  const normalize = value => value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const affirmative = /^(?:yes(?: please)?|yeah|yep|sure|ok(?:ay)?|go ahead|please do|好(?:呀|啊|吖)?|得|可以|係|系|是(?:的)?|行|si(?: por favor)?|claro|vale)$/u;
  const more = /^(?:more(?: details?)?|tell me more|go deeper|explain more|講多啲|再講|詳細啲|更多|多啲|再说一点|讲详细点|mas(?: detalles)?|cuentame mas)$/u;

  function asksPublicEmail(query) {
    return /^(?:(?:(?:what (?:is|s)|whats|give me|can (?:i have|you (?:give me|show me))|show me|may i have|i need|tell me|find|share) )?(?:(?:the |public )?(?:jason(?: s|s)?|his) )?(?:public )?(?:email|e mail)(?: address)?(?: for jason)?(?: please)?|(?:請問|请问|想知|想知道|畀我|給我|给我)?\s*(?:jason\s*(?:嘅|的)?\s*)?(?:公開|公开)?(?:電郵|電郵地址|電子郵件|电邮|邮箱|电子邮件)(?:\s*(?:係咩|是什麼|是什么|是多少))?|(?:cual es |dame |dime |busca )?(?:el )?correo(?: electronico)?(?: publico)?(?: de jason)?)$/u.test(query);
  }

  function contactChoices(lang) {
    const recruit = choice('Draft a message about a job opportunity', 'Job opportunity', '工作機會', '工作机会', 'Oportunidad laboral');
    const collaborate = choice('Draft a message about project collaboration', 'Project collaboration', '項目合作', '项目合作', 'Colaboración en un proyecto');
    return { text: local(copy.draftReason, lang), suggestions: present([recruit, collaborate, contact], lang) };
  }

  function emailReply(lang) {
    return {
      text: local(copy.email, lang) + '**' + publicEmail + '**' + (lang.startsWith('zh') ? '。' : '.'),
      actions: [{ text: local(copy.mailApp, lang), link: emailHref }],
      topic: 'contact_email',
      followUp: { text: local(copy.offerDraft, lang), kind: 'draft', choices: present([contact], lang) }
    };
  }

  function resolve(message, lang, previous) {
    const query = normalize(message);
    if (asksPublicEmail(query)) return { reply: emailReply(lang) };
    const next = previous?.followUp;
    if (affirmative.test(query)) {
      if (next?.kind === 'draft') return { reply: contactChoices(lang) };
      if (next?.kind === 'contact') return { reply: emailReply(lang) };
      if (next?.accept) return { question: next.accept, followUp: true };
      if (next?.choices?.length) return { reply: { text: next.text, suggestions: next.choices } };
      return { reply: { text: local(copy.chooseWork, lang), suggestions: present(workChoices, lang) } };
    }
    if (more.test(query) && next?.accept && (previous.coveredDetails?.length > 1 || previous.readDetails?.length > 1)) {
      return { question: next.accept, followUp: true };
    }
    if (more.test(query) && !previous?.topic && next?.accept) return { question: next.accept, followUp: true };
    if (more.test(query) && !next?.accept && next?.choices?.length) {
      return { reply: { text: next.text, suggestions: next.choices } };
    }
    return { question: message };
  }

  function continueReply(reply, lang, previous) {
    if (!reply || reply.followUp || !reply.verified) return reply;
    const branches = detailsByTopic[reply.topic];
    if (!branches && reply.topic !== 'experience_summary') return reply;
    const prior = previous?.topic === reply.topic ? previous.readDetails || [] : [];
    const readDetails = [...new Set([...prior, ...(reply.coveredDetails || [])])];
    const available = Object.entries(branches || {}).filter(([key]) => !readDetails.includes(key)).map(([, item]) => item);
    const choices = present(available.length ? available.slice(0, 2) : workChoices, lang);
    const leadingChoice = lang === 'en'
      ? choices[0].display.replace(/^(?:How|Who|When|The|His|Her)\b/u, word => word.toLowerCase()) : choices[0].display;
    const text = available.length
      ? local(copy.nextDetail, lang).replace('{topic}', leadingChoice)
      : local(copy.chooseWork, lang);
    const accept = available.length ? choices[0].response : undefined;
    return { ...reply, readDetails, suggestions: [], followUp: { text, choices, accept } };
  }

  function sourceLabel(link, fallback, lang) {
    return Object.hasOwn(sourceNames, link) ? local(sourceNames[link], lang) : fallback;
  }

  function intro(lang, hint = window.JasonDotContext?.getHint()) {
    const topic = topicFor(hint?.topic);
    if (!topic) return { question: local(copy.start, lang), choices: present([hiring, explore, contact], lang) };
    const current = specific[hint.topic + ':' + hint.section];
    const firstTwo = [...new Set([current, ...topic.slice(1)].filter(Boolean))].slice(0, 2);
    return { question: topicCopy('resume', topic, lang), choices: present([...firstTwo, explore], lang), contextual: true };
  }

  function purpose(message, lang) {
    const query = message.trim().toLowerCase().replace(/[’']/g, '').replace(/[.!?。！？]+$/u, '');
    if (['im hiring', 'i am hiring', '我想了解招聘配對', '我在招人', 'estoy contratando'].includes(query)) {
      const compare = choice('Compare HAECO and SF Supply Chain', 'Compare HAECO and SF', '比較 HAECO 同順豐', '比较 HAECO 和顺丰', 'Comparar HAECO y SF');
      return { text: local(copy.hiring, lang), suggestions: present([cv, compare], lang) };
    }
    if (['i want to explore projects', 'explore projects', 'explore jasons work', '睇下 jason 嘅作品', '了解 jason 的作品', 'explorar el trabajo de jason'].includes(query)) {
      const cases = [
        choice(topics.aws[1].response, 'Aircraft maintenance planning', '飛機維修機位規劃', '飞机维修机位规划', 'Planificación de mantenimiento aéreo'),
        choice(topics.sf[1].response, 'AI tools in supply chain', '供應鏈 AI 工具', '供应链 AI 工具', 'Herramientas de IA en la cadena de suministro'),
        choice(topics.inventory[1].response, 'Inventory evaluation', '庫存評估', '库存评估', 'Evaluación de inventarios')
      ];
      return { text: local(copy.explore, lang), suggestions: present(cases, lang) };
    }
    return null;
  }

  async function intentReply(text, lang) {
    try {
      const prediction = await window.JasonDotIntent?.predict(text);
      const topic = topicFor(prediction?.topic);
      if (!topic) return null;
      const aboutAward = prediction.topic === 'aws' && /\b(?:win|won|place first|winner|prize|gan[oó]|premio)\b|冠軍|冠军|獎|奖/iu.test(text);
      const prompts = aboutAward ? [award, topic[1]] : topic.slice(1);
      const question = topicCopy('clarify', topic, lang);
      const suggestions = present(prompts, lang);
      const followUp = prediction.topic === 'contact' ? { kind: 'contact' } : { accept: suggestions[0].response };
      return { text: question, suggestions, followUp, reaction: 'curious' };
    } catch {
      return null;
    }
  }

  function unclear(lang) {
    return { text: local(copy.unclear, lang), suggestions: present([explore, hiring], lang), reaction: 'curious' };
  }

  function refreshControls() {
    const context = window.JasonDotContext;
    const lang = window.JasonRuntimePrefs?.language || 'en';
    document.querySelectorAll('[data-dot-context-toggle]').forEach(control => {
      control.hidden = !context;
      if (!context) return;
      control.setAttribute('aria-pressed', String(context.isEnabled()));
      control.textContent = local(copy.context, lang);
      control.title = local(copy.contextHelp, lang);
    });
  }

  document.addEventListener('click', event => {
    const context = window.JasonDotContext;
    if (event.target.closest?.('[data-dot-context-toggle]') && context) context.setEnabled(!context.isEnabled());
  });
  window.addEventListener('site:dotcontextchange', refreshControls);
  window.addEventListener('site:languagechange', refreshControls);
  window.JasonDotGuide = { intro, purpose, intentReply, unclear, resolve, continueReply, sourceLabel, emailHref, refreshControls };
})();
