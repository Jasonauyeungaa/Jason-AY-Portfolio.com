(() => {
  const COPY = {
    en: {
      welcome: 'Hi. I can show you Jason’s work or help you get in touch.',
      prompts: ['Find a project', 'Open Jason’s CV', 'Draft a message'],
      hello: ['Hi. What would you like to look at?', 'I’m here. Want to see a project or Jason’s CV?', 'I’m here when you’re ready.'],
      thanks: 'You’re welcome.',
      bye: 'See you.',
      stop: 'Okay. We can leave it there.',
      help: 'I can search Jason’s portfolio, open a case study or CV, and prepare a message for you to review.',
      uncertain: 'I’m not sure which part of Jason’s work you mean. A project or company name would help.',
      stats: (count, started, elapsed) => 'You’ve sent ' + count + (count === 1 ? ' message' : ' messages') + ' in this chat. It started at ' + started + ', ' + elapsed + ' ago.',
      time: (clock, date) => 'It’s ' + clock + ' on ' + date + '.',
      draftAbout: topic => 'Hi Jason,\n\nI’d like to get in touch about ' + topic + '.',
      askSearch: 'What should I look for?',
      askOpen: 'Which page would you like me to open?',
      askWhich: 'Which result should I open? You can give me its number.',
      results: 'I found these in Jason’s portfolio. You can open one or ask me for its number.',
      noResults: 'I couldn’t find that in the portfolio. Try a project, company or skill name.',
      opening: name => 'Opening ' + name + '.',
      searchTitle: 'Opening portfolio search.',
      draft: 'I’ve put the details you gave me into the form. You can edit them and review the message.',
      contact: 'Here’s the contact form. You can write your message and review it before sending.',
      contactPrompt: 'Prepare a message for Jason',
      problem: 'I couldn’t open that here. You can use the link below.',
      contactProblem: 'I couldn’t open the draft here. The portfolio contact form is available below.'
    },
    'zh-TW': {
      welcome: '你好。我可以帶你睇 Jason 嘅作品，或者幫你聯絡佢。',
      prompts: ['搵一個項目', '開啟 Jason 嘅履歷', '草擬留言'],
      hello: ['你好。你想睇邊方面？', '我喺度。想睇項目定 Jason 嘅履歷？', '你想繼續嗰陣再話我知。'],
      thanks: '唔使客氣。',
      bye: '遲啲見。',
      stop: '好，暫時停喺呢度。',
      help: '我可以幫你搵作品、開案例同履歷，亦可以預填聯絡表格畀你覆核。',
      uncertain: '我未確定你想問 Jason 邊部分。可以話我知項目或者公司名。',
      stats: (count, started, elapsed) => '你喺呢個對話發咗 ' + count + ' 條訊息。由 ' + started + ' 開始，到而家 ' + elapsed + '。',
      time: (clock, date) => '而家係 ' + date + ' ' + clock + '。',
      draftAbout: topic => 'Jason 你好，\n\n我想同你傾下' + topic + '。',
      askSearch: '你想我搵啲咩？',
      askOpen: '你想開邊一頁？',
      askWhich: '想開邊個結果？你可以話我知第幾個。',
      results: '搵到呢幾個結果。你可以撳入去，或者叫我開第幾個。',
      noResults: '喺作品集搵唔到呢個。可以試下個項目、公司或者技能名。',
      opening: name => '而家開啟「' + name + '」。',
      searchTitle: '而家開啟作品集搜尋。',
      draft: '我已將你提供嘅資料填入表格。你可以修改，再覆核封留言。',
      contact: '聯絡表格開咗。你可以填寫內容，覆核之後再提交。',
      contactPrompt: '準備畀 Jason 嘅留言',
      problem: '暫時開唔到呢一頁。你可以用下面嘅連結。',
      contactProblem: '暫時開唔到草稿。你可以用下面嘅聯絡表格。'
    },
    'zh-CN': {
      welcome: '你好。我可以带你看 Jason 的作品，也可以帮你联系他。',
      prompts: ['找一个项目', '打开 Jason 的简历', '起草留言'],
      hello: ['你好。你想了解哪方面？', '我在。想看项目还是 Jason 的简历？', '你准备好后可以继续问。'],
      thanks: '不客气。',
      bye: '下次见。',
      stop: '好的，先到这里。',
      help: '我可以搜索作品、打开案例和简历，也可以预填联系表单供你核对。',
      uncertain: '我不确定你想了解哪部分。可以告诉我项目或公司名称。',
      stats: (count, started, elapsed) => '你在这次对话中发了 ' + count + ' 条消息。开始时间是 ' + started + '，距今 ' + elapsed + '。',
      time: (clock, date) => '现在是 ' + date + ' ' + clock + '。',
      draftAbout: topic => 'Jason，你好！\n\n我想和你交流一下' + topic + '。',
      askSearch: '你想找什么？',
      askOpen: '你想打开哪个页面？',
      askWhich: '要打开哪条结果？可以告诉我序号。',
      results: '找到以下结果。你可以点击，也可以让我打开其中一条。',
      noResults: '作品集没有找到这个内容。试试项目、公司或技能的名称。',
      opening: name => '正在打开「' + name + '」。',
      searchTitle: '正在打开作品集搜索。',
      draft: '我已把你提供的资料填入表单。你可以修改，再核对留言。',
      contact: '联系表单已打开。你可以填写内容，并在提交前核对。',
      contactPrompt: '准备给 Jason 的留言',
      problem: '暂时无法打开。你可以使用下方链接。',
      contactProblem: '暂时无法打开草稿。也可以使用下方的联系表单。'
    },
    es: {
      welcome: 'Hola. Puedo mostrarte el trabajo de Jason o ayudarte a contactar con él.',
      prompts: ['Buscar un proyecto', 'Abrir el CV de Jason', 'Redactar un mensaje'],
      hello: ['Hola. ¿Qué te gustaría ver?', 'Aquí estoy. ¿Quieres ver un proyecto o el CV de Jason?', 'Aquí estoy cuando quieras continuar.'],
      thanks: 'De nada.',
      bye: 'Hasta luego.',
      stop: 'De acuerdo. Lo dejamos aquí.',
      help: 'Puedo buscar en el portafolio, abrir un caso o el CV y preparar un mensaje para que lo revises.',
      uncertain: 'No tengo claro qué parte del trabajo de Jason te interesa. ¿Qué proyecto o empresa tienes en mente?',
      stats: (count, started, elapsed) => 'Has enviado ' + count + (count === 1 ? ' mensaje' : ' mensajes') + ' en esta conversación. Empezó a las ' + started + ', hace ' + elapsed + '.',
      time: (clock, date) => 'Son las ' + clock + ' del ' + date + '.',
      draftAbout: topic => 'Hola, Jason:\n\nQuisiera ponerme en contacto contigo para hablar de ' + topic + '.',
      askSearch: '¿Qué quieres que busque?',
      askOpen: '¿Qué página quieres abrir?',
      askWhich: '¿Qué resultado quieres abrir? Puedes decirme su número.',
      results: 'Encontré estos resultados. Puedes pulsar uno o indicarme su número.',
      noResults: 'No encontré eso en el portafolio. Prueba con el nombre de un proyecto, una empresa o una habilidad.',
      opening: name => 'Abriendo «' + name + '».',
      searchTitle: 'Abriendo la búsqueda del portafolio.',
      draft: 'He rellenado el formulario con tus datos. Puedes editarlos y revisar el mensaje.',
      contact: 'Aquí tienes el formulario. Puedes escribir y revisar el mensaje antes de enviarlo.',
      contactPrompt: 'Preparar un mensaje para Jason',
      problem: 'No pude abrirlo aquí. Puedes usar el enlace de abajo.',
      contactProblem: 'No pude abrir el borrador. El formulario de contacto está en el enlace de abajo.'
    }
  };

  const ROUTES = [
    ['index.html', 'Home', 'm3.home', ['home', 'portfolio', 'homepage', '首頁', '首页', '作品集', 'inicio', 'portafolio']],
    ['index.html#experience', 'Experience', 'nav.experience', ['work', 'experience', 'work experience', '經驗', '经验', '工作經歷', '工作经历', 'experiencia']],
    ['index.html#projects', 'Projects', 'nav.projects', ['projects', 'selected projects', '項目', '项目', '作品', 'proyectos']],
    ['index.html#education', 'Education', 'nav.education', ['education', 'hkust education', '學歷', '学历', '教育', 'formacion', 'educacion']],
    ['index.html#skills', 'Skills', 'nav.skills', ['skills', 'technical skills', '技能', 'habilidades']],
    ['index.html#awards', 'Awards', 'awards.title', ['awards', 'honours', '獎項', '奖项', 'premios']],
    ['index.html#resume', 'Jason’s CV', 'resume.modal.title', ['cv', 'jason s cv', 'jason cv', 'his cv', 'resume', 'jason s resume', '履歷', '履历', '簡歷', '简历', 'jason 嘅履歷', 'jason 的简历', 'cv de jason', 'curriculum']],
    ['coop.html', 'HAECO Co-op', 'nav.coop', ['haeco', 'haeco co op', 'haeco experience', 'co op', 'coop', '港機', '港机', 'practicas en haeco']],
    ['sf-supply-chain.html', 'SF Supply Chain', 'nav.sf', ['sf', 'sf supply chain', 'sfdsc', '順豐', '顺丰', '順豐供應鏈', '顺丰供应链']],
    ['sf-supply-chain.html#procurement', 'Procurement AI Agent', 'sf.procurement.title', ['procurement', 'procurement ai agent', 'sf procurement', '採購智能體', '采购智能体', 'agente de compras']],
    ['sf-supply-chain.html#portal', 'DI Galaxy Portal', 'sf.portal.title', ['di galaxy', 'di galaxy portal']],
    ['hackathon.html', 'AWS AI Hackathon', 'nav.hackathon', ['aws', 'aws hackathon', 'aws ai hackathon', 'hackathon', '黑客松', 'aws 黑客松', 'hackaton']],
    ['hackathon.html#solution', 'HAECO Bay Management System', 'hackathon.solution.title', ['bay management', 'bay management system', 'haeco bay management system', '機位管理系統', '机位管理系统', '停機坪管理系統']],
    ['hackathon.html#demo', 'Hackathon demo', 'hackathon.demo.title', ['demo', 'hackathon demo', 'aws demo', '演示', '示範', '示范', 'demostracion']],
    ['index.html#c4t-labs', 'C4T Labs', '', ['c4t', 'c4t labs', 'startup company', 'solutions engineer']],
    ['index.html#handsel-project', 'Handsel', '', ['handsel', 'handsel project', '信約', '信约']],
    ['index.html#inventory-project', 'Inventory project', 'project.inventory.title', ['inventory', 'inventory project', 'fyp', 'final year project', '庫存項目', '库存项目', 'proyecto de inventarios']],
    ['jase.html', 'JASE', '', ['jase', 'jase tour', 'guided story', 'guided tour', 'story', '導覽', '导览', 'visita guiada']],
    ['jason-dot.html', 'JASE Dot', 'nav.bot', ['jase dot', 'jason dot', 'dot', 'jason bot', 'portfolio assistant', '作品集助手', 'asistente del portafolio']],
    ['policy.html', 'Privacy policy', 'footer.policy', ['privacy policy', 'privacy', 'policy', '私隱政策', '隐私政策', 'privacidad']]
  ];

  const normalize = value => String(value ?? '').normalize('NFKD').toLowerCase()
    .replace(/\p{M}+/gu, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  const copyFor = lang => COPY[lang] || COPY.en;
  const validLink = href => typeof href === 'string'
    && /^(?:index|coop|hackathon|sf-supply-chain|jase|jason-dot|jasonbot|policy)\.html(?:#[a-z0-9-]+)?$/i.test(href);
  const routeLabel = ([href, label, key], lang) => {
    const translated = key && window.JasonI18n?.translate?.(key, lang);
    return translated && translated !== key ? translated : label;
  };

  const tidyQuery = value => String(value || '').trim()
    .replace(/^[\s:：,，\-]+|[\s?!？！.。]+$/gu, '')
    .replace(/(?:,?\s+please|[，、\s]*唔該|[，、\s]*谢谢|,?\s+por favor)$/iu, '').trim();

  function matchRoute(value) {
    const name = normalize(value)
      .replace(/^(?:the |a |an |your |el |la |los |las )+/u, '')
      .replace(/^(?:關於|关于)\s*/u, '')
      .replace(/\s*(?:(?:\bcase study|\bcase page|\bpage|\bcase|\bpagina|\bcaso)|案例頁|案例页|案例|頁面|页面)$/u, '')
      .trim();
    return ROUTES.find(route => route[3].includes(name));
  }

  const fields = [
    ['name', /^(?:name|full name|my name|姓名|名字|nombre)$/u, 100],
    ['email', /^(?:email|e mail|my email|電郵|电邮|電郵地址|電子郵件|邮箱|correo|correo electronico)$/u, 254],
    ['organisation', /^(?:organisation|organization|company|my company|公司|機構|机构|empresa|organizacion)$/u, 160],
    ['purpose', /^(?:purpose|contact purpose|reason|目的|聯絡目的|联系目的|用途|motivo|proposito)$/u, 240],
    ['message', /^(?:message|msg|訊息|信息|消息|留言|內容|内容|mensaje)$/u, 5000]
  ];
  const contactPatterns = [
    ['job', /\b(?:job|internship|recruit\w*|hiring|interview|empleo|puesto|practicas|contratacion|entrevista)\b|招聘|求職|求职|職位|职位|實習|实习|面試|面试/u],
    ['collaboration', /\b(?:collaborat\w*|partnership|colabora\w*)\b|合作/u],
    ['projects', /\b(?:projects?|hackathon|proyectos?)\b|項目|项目|黑客松/u],
    ['event', /\b(?:event|invitation|evento|invitacion)\b|活動|活动|邀請|邀请/u],
    ['networking', /\b(?:networking|connect|conocer)\b|人脈|人脉|交流/u],
    ['discussion', /\b(?:discussion|conversacion|charla)\b|討論|讨论/u]
  ];

  function parseDraft(question, copy) {
    const label = /(?:^|[\n,;，；]|\s)(full name|my name|my email|my company|e-mail|name|email|organisation|organization|company|contact purpose|purpose|reason|message|msg|姓名|名字|電郵地址|電子郵件|電郵|电邮|邮箱|公司|機構|机构|聯絡目的|联系目的|目的|用途|訊息|信息|消息|留言|內容|内容|correo electr[oó]nico|nombre|correo|empresa|organizaci[oó]n|motivo|prop[oó]sito|mensaje)\s*[:：]\s*/giu;
    const matches = Array.from(question.matchAll(label));
    const messageIndex = matches.findIndex(match => fields.at(-1)[1].test(normalize(match[1])));
    const headers = messageIndex < 0 ? matches : matches.slice(0, messageIndex + 1);
    const metadata = question.slice(0, messageIndex < 0 ? question.length : headers.at(-1).index);
    const result = {};
    headers.forEach((match, index) => {
      const field = fields.find(([, pattern]) => pattern.test(normalize(match[1])));
      if (!field) return;
      const value = question.slice(match.index + match[0].length, headers[index + 1]?.index)
        .trim().replace(/[,;，；]+$/u, '').trim();
      if (value) result[field[0]] = value.slice(0, field[2]);
    });
    if (!result.name) {
      const stated = /(?:\bmy name is\b|\bme llamo\b|\bmi nombre es\b|我叫)\s*([^,;，；\n.!?！？]+)/iu.exec(metadata);
      if (stated?.[1]) result.name = stated[1].trim().slice(0, 100);
    }
    if (!result.email) {
      const address = /(?:\bmy (?:email|e-mail) is\b|\breach me at\b|\bmi correo es\b|我嘅電郵係|我的邮箱是)\s*([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})\b/iu.exec(metadata);
      if (address) result.email = address[1].slice(0, 254);
    }
    if (!result.organisation) {
      const org = /(?:\bmy company is\b|\bi work (?:at|for)\b|\btrabajo en\b|公司係|公司是)\s*([^,;，；\n.!?！？]+)/iu.exec(metadata);
      if (org?.[1]) result.organisation = org[1].trim().slice(0, 160);
    }
    if (!result.message) {
      const stated = /(?:\btell jason that\b|\bsay(?:ing)?\s*[:：]|\bwith (?:this|the) message\s*[:：]|\bmensaje\s+que diga\s*[:：]|內容係\s*[:：]|内容是\s*[:：])\s*([\s\S]+)/iu.exec(question);
      if (stated?.[1]) result.message = stated[1].trim().slice(0, 5000);
      else {
        const request = question.slice(0, matches[0]?.index ?? question.length);
        const topic = /(?:\b(?:message|email) (?:about|regarding)\s+|(?:草擬|起草)\s*(?:留言|訊息|消息)[，,\s]*(?:關於|关于)|\bmensaje (?:sobre|acerca de)\s+)([^;,\n，；]+)/iu.exec(request);
        if (topic?.[1]) result.message = copy.draftAbout(tidyQuery(topic[1]).slice(0, 280));
      }
    }
    const kind = result.purpose || question.slice(0, matches[0]?.index ?? 300);
    const purpose = contactPatterns.find(([, pattern]) => pattern.test(normalize(kind)))?.[0];
    if (purpose) result.purpose = purpose;
    else if (result.purpose) {
      result.purpose_other = result.purpose;
      result.purpose = 'other';
    }
    return result;
  }

  function cleanCommand(question) {
    return question.trim().replace(/^[¿¡]+/u, '')
      .replace(/^(?:please[\s,]+|(?:could|can|would) you\s+|would you mind\s+|(?:i want|i d like|i’d like) to\s+|help me (?=(?:draft|write|prepare|fill|search|find|open)\b)|por favor[\s,]+|(?:puedes|podrias|podrías|quiero)\s+|(?:請|请|可唔可以|可以幫我|可以帮我|幫我|帮我|麻煩你|麻烦你|我想)\s*)+/iu, '').trim();
  }

  const contactCommand = query => (
    /^(?:contact jason|open (?:the |a )?contact form|email jason|(?:tell|ask) jason (?:that |to ))\b/u.test(query)
    || /^message jason\b/u.test(query)
    || /^(?:draft|write|prepare|compose|send) (?:(?:a|an|the|this|my) )?(?:message|email|note|contact draft)(?:\b|$)/u.test(query)
    || /^(?:fill(?: in| out)?|prefill|complete) (?:(?:a|the|this|his) )?(?:contact )?form\b/u.test(query)
    || /^(?:開啟|打開|打开)?聯絡表格|^(?:開啟|打开)?联系表单|^(?:聯絡|联系|搵)\s*jason\b/u.test(query)
    || /^(?:草擬|草拟|起草|填寫|填写|填|預填|预填|發送|发送)(?:一封|一份|呢個|这个|個|个)?\s*(?:留言|訊息|消息|電郵|邮件|聯絡表格|联系表单)/u.test(query)
    || /^(?:(?:abre|abrir) (?:el )?formulario|contacta(?:r)? con jason|(?:redacta(?:r)?|escribe|rellena|envia) (?:un |el )?(?:mensaje|formulario))\b/u.test(query)
  );
  const draftDetail = raw => /^(?:(?:name|email|company|organisation|organization|purpose|message|姓名|電郵|邮箱|公司|目的|留言|nombre|correo|empresa|motivo|mensaje)\s*[:：]|my (?:name|email|company) is\b|reach me at\b|me llamo\b|mi correo es\b|我叫|我嘅電郵係|我的邮箱是)/iu.test(raw);
  const replyLocale = lang => lang === 'zh-TW' ? 'zh-HK' : (COPY[lang] ? lang : 'en');

  function describeStats({ messageCount = 1, createdAt } = {}, lang) {
    const current = new Date();
    const initial = new Date(createdAt ?? current);
    const start = Number.isNaN(initial.getTime()) ? current : initial;
    const seconds = Math.max(0, Math.floor((current - start) / 1000));
    const [unit, divisor] = seconds >= 86400 ? ['day', 86400]
      : seconds >= 3600 ? ['hour', 3600] : seconds >= 60 ? ['minute', 60] : ['second', 1];
    const locale = replyLocale(lang);
    const elapsed = new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' })
      .format(Math.floor(seconds / divisor));
    const time = { hour: 'numeric', minute: '2-digit' };
    if (start.toDateString() !== current.toDateString()) Object.assign(time, { month: 'short', day: 'numeric' });
    return copyFor(lang).stats(messageCount, new Intl.DateTimeFormat(locale, time).format(start), elapsed);
  }

  function describeTime(lang) {
    const now = new Date();
    const locale = replyLocale(lang);
    return copyFor(lang).time(
      new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(now),
      new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric' }).format(now)
    );
  }

  function resultNumber(query) {
    if (/\b(?:first|1|primero|primera|primer)\b|第[一1]/u.test(query)) return 0;
    if (/\b(?:second|2|segundo|segunda)\b|第[二2]/u.test(query)) return 1;
    if (/\b(?:third|3|tercero|tercera|tercer)\b|第[三3]/u.test(query)) return 2;
    return -1;
  }

  class Conversation {
    constructor() {
      this.greetings = 0;
      this.waiting = '';
      this.results = [];
    }

    offerResults(links) {
      this.results = [];
      const seen = new Set();
      for (const link of links) {
        if (!validLink(link?.href) || typeof link.label !== 'string' || seen.has(link.href)) continue;
        seen.add(link.href);
        this.results.push({ href: link.href, label: link.label });
        if (this.results.length === 3) break;
      }
      this.waiting = this.results.length ? 'result' : '';
      return this.results;
    }

    search(query, lang) {
      const copy = copyFor(lang);
      const route = matchRoute(query);
      const exactCV = route?.[0] === 'index.html#resume';
      const hits = exactCV ? [] : window.JasonPortfolioSearch?.find?.(query, lang, 3) || [];
      this.offerResults(hits.length || !route ? hits : [{ href: route[0], label: routeLabel(route, lang) }]);
      this.waiting = this.results.length ? 'result' : 'search';
      return {
        text: this.results.length ? copy.results : copy.noResults,
        actions: this.results.map(({ label, href }, index) => ({ text: (index + 1) + '. ' + label, link: href })),
        results: this.results
      };
    }

    open(target, copy) {
      this.waiting = '';
      return {
        text: copy.opening(target.label),
        actions: [{ text: target.label, link: target.href }],
        effect: { type: 'navigate', href: target.href }
      };
    }

    respond(message, lang, stats) {
      const copy = copyFor(lang);
      const raw = cleanCommand(String(message || ''));
      const query = normalize(raw);
      if (!query) return null;
      if (/^(?:new chat|start (?:a )?new chat|reset chat|重新開始|重新开始|新對話|新对话|nueva conversacion|nuevo chat)$/u.test(query)) return { newChat: true };
      if (/^(?:(?:show (?:me )?(?:the )?)?(?:chat|conversation) (?:stats|statistics|time)|how many messages (?:have i sent|did i send)|聊[天了].*(?:統計|统计|多久)|對話統計|对话统计|發咗幾多條訊息|发了多少条消息|estadisticas (?:de|del) (?:chat|conversacion)|tiempo de conversacion)$/u.test(query)) {
        return { text: describeStats(stats, lang) };
      }
      if (/^(?:time|what time is it(?: now)?|current time|what day is (?:it|today)|今日幾號|今天几号|而家幾點|現在幾點|现在几点|what is today s date|que hora es|que dia es hoy)$/u.test(query)) {
        return { text: describeTime(lang) };
      }
      if (/^(?:no|no thanks|nevermind|never mind|cancel|stop|don t (?:open|search|send|fill)\b.*|do not (?:open|search|send|fill)\b.*|唔使|唔好|唔好.*|取消|不用|不要.*|no gracias|no abras.*|no busques.*|no envies.*|cancela)$/u.test(query)) {
        this.waiting = '';
        this.results = [];
        return { text: copy.stop };
      }
      if (/^(?:hi|hello|hey|hi there|hello there|good morning|good afternoon|good evening|hola|buenos dias|buenas tardes|buenas noches|你好|您好|早晨|早安|午安|哈囉|哈喽|嗨)(?: (?:jase dot|jason dot|dot))?$/u.test(query)) {
        return { text: copy.hello[Math.min(this.greetings++, copy.hello.length - 1)], reaction: 'greeting' };
      }
      if (/^(?:thanks|thank you|thx|gracias|muchas gracias|多謝|多谢|唔該|谢谢)$/u.test(normalize(message))) return { text: copy.thanks };
      if (/^(?:bye|goodbye|see you(?: later)?|再見|再见|拜拜|adios|hasta luego)$/u.test(query)) return { text: copy.bye };
      if (/^(?:help(?: me)?|what (?:can|do) you (?:do|help with)(?: for me)?|how can you help(?: me)?|who are you|你可以做咩|你可以做什么|你識做咩|你能做什么|你有咩用|你係邊個|你是谁|que puedes hacer|en que puedes ayudarme|quien eres)$/u.test(query)) {
        this.waiting = '';
        return { text: copy.help, suggestions: copy.prompts };
      }

      if (contactCommand(query) || (this.waiting === 'contact' && draftDetail(raw))) {
        const fresh = /^(?:draft\b|compose\b|write\b|prepare\b|redacta\w*\b|escribe\b|草擬|草拟|起草)/u.test(query);
        this.waiting = 'contact';
        this.results = [];
        const draft = parseDraft(String(message).slice(0, 6400), copy);
        return {
          text: Object.keys(draft).length ? copy.draft : copy.contact,
          privateTurn: true, display: copy.contactPrompt,
          effect: { type: 'contact', draft, fresh }
        };
      }

      const search = /^(?:search(?: (?:the|this|your) (?:site|portfolio))?(?:\s+for)?|find(?:\s+me)?|look\s+for|buscar|busca|b[uú]scame|encuentra)(?:\s+|[:：]\s*|$)(.*)$/iu.exec(raw)
        || /^(?:搜尋|搜索|搵|找)\s*[:：]?\s*(.*)$/u.exec(raw);
      const open = /^(?:open|go\s+to|take\s+me\s+to|show\s+me|send\s+me|preview|view|abre|abrir|ve\s+a|muestra|ver)(?:\s+|[:：]\s*|$)(.*)$/iu.exec(raw)
        || /^(?:預覽|预览|開啟|打开|打開|想睇|查看|開|睇|去)\s*[:：]?\s*(.*)$/u.exec(raw);
      const target = tidyQuery(open?.[1] || '');
      const key = normalize(target);
      if (open && /^(?:(?:the|la|el) )?(?:search|site search|portfolio search|busqueda|搜尋|搜索)$/u.test(key)) {
        this.waiting = '';
        return { text: copy.searchTitle, effect: { type: 'search-ui' } };
      }
      const ordinal = /^(?:(?:the )?(?:first|second|third|[123])(?: (?:one|result))?|(?:result|option|number|resultado|opcion) [123]|(?:el |la )?(?:primer[oa]?|segund[oa]|tercer[oa])(?: resultado)?|第[一二三123](?:個|个|項|项)?)$/u;
      if ((open && (ordinal.test(key) || /^(?:that one|it|the source|呢個|這個|这个|嗰個|出處|出处)$/u.test(key)))
        || (this.waiting === 'result' && ordinal.test(query))) {
        if (this.waiting !== 'result') return { text: copy.askOpen, suggestions: copy.prompts };
        const index = resultNumber(key || query);
        const result = index >= 0 ? this.results[index] : this.results.length === 1 ? this.results[0] : null;
        if (result) return this.open(result, copy);
        return { text: this.results.length ? copy.askWhich : copy.askOpen, suggestions: this.results.length ? [] : copy.prompts };
      }
      if (open && target) {
        const route = matchRoute(target);
        if (route) return this.open({ href: route[0], label: routeLabel(route, lang) }, copy);
        if (/^(?:show me|send me|muestra)\s/i.test(raw)) {
          this.waiting = '';
          return null;
        }
        return this.search(target, lang);
      }
      if (open) return { text: copy.askOpen, suggestions: copy.prompts };
      if (search) {
        const term = tidyQuery(search[1]);
        if (term && !/^(?:a project|projects?|un proyecto|一個項目|一个项目|作品集)$/iu.test(term)) return this.search(term, lang);
        this.waiting = 'search';
        return { text: copy.askSearch };
      }
      if (this.waiting === 'search' && query.length <= 100
        && !/^(?:what|how|why|where|when|who|can|is|are|do|did|que|como|por que|cual|點樣|为啥|為甚麼|為什麼)\b/u.test(query)) {
        return this.search(tidyQuery(raw), lang);
      }
      this.waiting = '';
      return null;
    }
  }

  function runEffect(effect, { opener } = {}) {
    if (effect?.type === 'contact') {
      if (effect.fresh) window.JasonDotContact?.reset();
      return window.JasonDotContact?.open(effect.draft, { opener }) === true;
    }
    if (effect?.type === 'search-ui') return window.JasonPortfolioSearch?.open('', opener) === true;
    if (effect?.type === 'navigate' && validLink(effect.href)) {
      window.location.assign(effect.href);
      return true;
    }
    return false;
  }

  window.JasonDot = { Conversation, copy: copyFor, runEffect, validLink };
})();
