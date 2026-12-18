(() => {
  // Enabled only after the Worker is deployed and its origin is in the site's CSP.
  const configuredEndpoint = "https://jason-portfolio-answer.jasonayc0122.workers.dev/answer";
  const languages = ['en', 'zh-TW', 'zh-CN', 'es'];
  const pages = ['index', 'jasonbot', 'jase', 'coop', 'hackathon', 'sf-supply-chain', 'policy'];
  const copy = {
    en: { label: 'AI-assisted answer', notice: 'Detailed mode may send your current question to Cloudflare to find relevant portfolio evidence. Avoid sharing personal details.' },
    'zh-TW': { label: 'AI 輔助回答', notice: '詳細模式可能將今次問題傳送畀 Cloudflare，以配對相關作品。請避免輸入個人資料。' },
    'zh-CN': { label: 'AI 辅助回答', notice: '详细模式可能将当前问题发送给 Cloudflare，以匹配相关作品。请避免输入个人资料。' },
    es: { label: 'Respuesta con ayuda de IA', notice: 'El modo detallado puede enviar tu pregunta actual a Cloudflare para buscar ejemplos relevantes. Evita compartir datos personales.' }
  };
  const previewNotices = {
    en: 'Cloudflare preview may send your current question to find relevant portfolio evidence. Avoid sharing personal details.',
    'zh-TW': 'Cloudflare 預覽可能會傳送今次問題，以配對相關作品。請避免輸入個人資料。',
    'zh-CN': 'Cloudflare 预览可能发送当前问题，以匹配相关作品。请避免输入个人资料。',
    es: 'La vista previa de Cloudflare puede enviar tu pregunta actual para buscar ejemplos relevantes. Evita compartir datos personales.'
  };

  function parseEndpoint(value) {
    if (!value) return null;
    try {
      const url = new URL(value);
      const local = window.location.origin === url.origin &&
        ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
      if ((url.protocol === 'https:' || local) && !url.username && !url.password &&
          url.pathname === '/answer' && !url.search && !url.hash) return url.href;
    } catch (_) { /* Leave the fallback off if configuration is invalid. */ }
    return null;
  }

  const local = window.location.origin === 'http://127.0.0.1:4318';
  const preview = window.location.origin === 'http://127.0.0.1:4319';
  const endpoint = local || preview ? '/answer' : parseEndpoint(configuredEndpoint);
  let retryAfter = 0;

  const guidance = /\b(?:where (?:should|do) i start|which (?:case|project|example|experience)|start with|looking for (?:a|an) (?:case|example)|recommend (?:a|an) (?:case|project)|qu[eé] (?:caso|proyecto)|por d[oó]nde (?:empiezo|empezar))\b|由邊度開始|睇邊個|邊個案例|邊個項目|哪个案例|哪个项目|从哪里开始/i;
  const goals = [
    [/\b(?:buying|purchases?|suppliers?|sourcing|rfqs?|vendor selection|purchasing|procurement|proveedores?|compras)\b|供應商|供应商|採購|采购/i, 'How did the SF procurement agent work?'],
    [/\b(?:aircraft|aviation|hangars?|bay allocation|maintenance bays?|mantenimiento a[eé]reo)\b|航空|飛機維修|飞机维修|機位規劃|机位规划/i, 'What did Jason contribute to the AWS AI Hackathon?'],
    [/\b(?:gpu|electricity|electricidad)\b|電價|电价/i, 'What did Jason do in the GPU scheduling project?'],
    [/\b(?:inventory|stockouts?|inventarios?)\b|庫存|库存|缺貨|缺货/i, 'What data did the inventory project use?'],
    [/\b(?:creators?|handsel|marketplace|milestone payments?|creadores?)\b|創作者|创作者|里程碑付款/i, 'What did Jason build for Handsel?'],
    [/\b(?:training|upskilling|workshops?|formaci[oó]n)\b|培訓|培训|工作坊/i, 'How many managers did Jason train at SF Supply Chain?']
  ];
  const sourceTopics = {
    'index.html#handsel-project': 'handsel_project',
    'index.html#inventory-project': 'fyp_project',
    'index.html#gpu-scheduling': 'energy_project',
    'index.html#c4t-labs': 'c4t_labs',
    'index.html#education': 'education_hkust',
    'coop.html#highlights': 'haeco',
    'sf-supply-chain.html#context': 'sf_supply_chain',
    'sf-supply-chain.html#training': 'sf_supply_chain',
    'hackathon.html#solution': 'aws_hackathon'
  };

  // Interpret visitor goals locally. Facts, source links and chapter IDs stay
  // under the portfolio engine's control, even when the cloud is available.
  const request = /\b(?:hiring|recruiting|looking for|need someone|want to see|show me|recommend|interested in|we need|busco|contratando|necesito|quiero ver)\b|想睇|想看|招聘|想搵|想找|有冇人|想了解|推薦|推荐/i;
  const labels = [
    ['SF · Procurement','順豐 · 採購','顺丰 · 采购','SF · Compras'],
    ['HAECO · Bay planning','港機 · 機位規劃','港机 · 机位规划','HAECO · Planificación'],
    ['HKUST · GPU scheduling','科大 · GPU 排程','科大 · GPU 调度','HKUST · Programación de GPU'],
    ['HKUST · Inventory','科大 · 庫存管理','科大 · 库存管理','HKUST · Inventario'],
    ['Handsel · Product','Handsel · 產品','Handsel · 产品','Handsel · Producto'],
    ['SF · AI training','順豐 · AI 培訓','顺丰 · AI 培训','SF · Formación en IA']
  ];
  // A follow-up uses the current conversation's topic only. Never send history.
  function visitorReply(question, lang, previous, engine) {
    if (!engine || isPrivate(question) || window.JasonAssistantEngine?.isContactIntent?.(question)) return null;
    const q = question.trim().toLowerCase().replace(/[.!?。！？]+$/u, '');
    const i = Math.max(0, languages.indexOf(lang));
    const choose = (...values) => values[i];
    if (/\b(?:not|except|without|instead|compare|versus|vs|salary|don't|no soy)\b|比較|比较|唔想|唔係|不是|不要|不想/i.test(q)) return null;
    const topic = previous?.topic;
    const flight = ['haeco','aws_hackathon'].includes(topic);
    const supply = topic === 'sf_supply_chain';
    const result = (text, key, actions) => ({text, topic:key, actions, verified:true});
    const action = (n,link) => ({text:labels[n][i],link});
    const aircraft = action(1,'hackathon.html#solution');
    const agent = action(0,'sf-supply-chain.html#procurement');
    const training = action(5,'sf-supply-chain.html#training');
    const portal = {text:'DI Galaxy',link:'sf-supply-chain.html#workstreams'};
    const cv = {text:choose('View CV','睇履歷','查看简历','Ver CV'),link:'index.html#resume'};
    const contact = {text:choose('Contact Jason','聯絡 Jason','联系 Jason','Contactar a Jason'),link:'index.html#contact'};
    if ((flight || supply) && /^(?:(?:so |and )?(?:did (?:it|that|the prototype|the agent) (?:go live|ship)|was (?:it|that|the prototype|the agent) (?:actually )?(?:deployed|released|used in production)|is it (?:live|in production))|(?:咁|那)?(?:佢|個原型|個系統|它)?(?:有冇|有沒有|有没有|係咪|是否)?(?:真係|已經|已经)?(?:正式)?(?:上線|上线|落地)(?:咗|了)?(?:未|嗎|吗|呀|㗎)?|se puso en producción)$/iu.test(q)) {
      if (flight) return result(choose(
        'The HAECO case shows a working prototype for 23 maintenance bays. I can’t confirm it went into production.',
        'HAECO 呢個係可以示範嘅原型，支援 23 個維修機位。公開資料未有確認正式上線。',
        'HAECO 展示的是支持 23 个维修机位的原型。公开资料没有确认正式上线。',
        'El caso de HAECO muestra un prototipo para 23 puestos de mantenimiento. No puedo confirmar su uso en producción.'
      ),topic,[aircraft]);
      return result(choose(
        'Jason deployed DI Galaxy internally at SF. He also built the procurement agent, but the portfolio doesn’t confirm whether that agent went live.',
        '順豐嘅 DI Galaxy 已經喺公司內部上線。Jason 亦開發咗採購助手，至於助手有冇正式上線，公開資料未有確認。',
        '顺丰的 DI Galaxy 已在内部上线。Jason 也开发了采购助手，公开资料没有确认助手是否已上线。',
        'Jason desplegó DI Galaxy internamente en SF. También creó el agente de compras, aunque no consta si llegó a producción.'
      ),topic,[portal,agent]);
    }
    if ((flight || supply) && /^(?:what about the other (?:one|case)|and the other one|what else can you show me|另一個呢|咁另一個呢|另一个呢|y el otro)$/u.test(q)) {
      const n = flight ? 0 : 1;
      const reply = engine.verifiedPortfolioReply(goals[n][1],lang,'','instant');
      return reply && {...reply,actions:[flight ? agent : aircraft]};
    }
    if (goals.some(([pattern])=>pattern.test(q)) || /\b(?:haeco|hkust|sf|aws|cv|resume|contact|email)\b|履歷|简历|聯絡|联系|港機|順豐/.test(q)) return null;
    const roles = [
      /\b(?:recruiter|hiring manager|talent acquisition|hr|hr manager|hr professional|recruiting|reclutador[a]?|recursos humanos)\b|招聘經理|招聘经理|人事部|人力資源|人力资源/u,
      /\b(?:software engineer|engineer|engineering lead|technical reviewer|technical interview|technical depth|implementation details|ingenier[oa])\b|工程師|工程师|技術細節|技术细节/u,
      /\b(?:partner|partnership|collaborate|collaboration|collaborating|colaborar|colaboración)\b|合作/u
    ];
    const matches = roles.flatMap((pattern,k)=>pattern.test(q)?[k]:[]);
    if (matches.length!==1 || !/(?:^i['’]?m |^i am |^we |^as |^i work |^i represent |^i want |^i would |^i['’]d |^show me |^soy |^quiero |^busco |^me interesa |^我|^想|^合作|^技術|^技术|^工程|^招聘|^hr$|^recruiter$|^engineer$|^partner$)/u.test(q)) return null;
    if (matches[0]===0) return result(choose(
      'For a hiring review, start with SF Supply Chain. Jason built a procurement agent and helped train over 70 managers to use AI assistants. His CV gives you the timeline.',
      '如果你想評估 Jason 嘅工作經驗，可以先睇順豐。佢開發咗採購助手，亦參與培訓超過 70 位經理用 AI。履歷有齊工作時間線。',
      '建议先看顺丰。Jason 开发了采购助手，也参与培训了 70 多位经理使用 AI。简历列出了工作时间线。',
      'Para evaluar su experiencia, empieza por SF. Jason creó un agente de compras y ayudó a formar a más de 70 gerentes en el uso de asistentes de IA.'
    ),'sf_supply_chain',[agent,training,cv]);
    if (matches[0]===1) return result(choose(
      'I’d look at the HAECO prototype. Jason worked on assigning aircraft to 23 maintenance bays under scheduling constraints. The solution shows how the allocation works.',
      '想睇技術細節，可以由 HAECO 原型開始。Jason 參與機位分配功能，按排程限制將飛機分配到 23 個維修機位。',
      '想了解技术细节，可以先看 HAECO 原型。Jason 参与开发了根据排程约束分配 23 个维修机位的功能。',
      'Mira el prototipo de HAECO. Jason trabajó en la asignación de aviones a 23 puestos de mantenimiento con restricciones de planificación.'
    ),'aws_hackathon',[aircraft,{text:'HAECO',link:'coop.html#highlights'}]);
    return result(choose(
      'For a product collaboration, I’d show you Handsel. Jason built account settings and the deals list for a platform that helps creators and brands manage contracts and payments.',
      '想傾產品合作，可以先睇 Handsel。平台幫創作者同品牌管理合約同付款，Jason 負責帳戶設定同交易列表。',
      '想聊产品合作，可以先看 Handsel。平台帮助创作者和品牌管理合同与付款，Jason 负责账户设置和交易列表。',
      'Para una colaboración de producto, mira Handsel. Jason creó los ajustes de cuenta y la lista de acuerdos para una plataforma de contratos y pagos.'
    ),'handsel_project',[action(4,'index.html#handsel-project'),contact]);
  }

  let trail;
  function pointToEvidence(origin, target) {
    if (typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) return;
    requestAnimationFrame(() => {
      const from = document.querySelector(origin);
      const to = Array.from(document.querySelectorAll(target)).at(-1);
      if (!from || !to || !from.animate) return;
      const a=from.getBoundingClientRect(), b=to.getBoundingClientRect();
      if (!a.width || !b.width || b.bottom<0 || b.top>innerHeight) return;
      const x=a.left+a.width/2, y=a.top+a.height/2;
      const dx=b.left+Math.min(b.width/2,38)-x, dy=b.top+b.height/2-y;
      trail?.remove();
      const layer=document.createElement('span');
      layer.setAttribute('aria-hidden','true');
      layer.dataset.jaseTrail='';
      Object.assign(layer.style,{position:'fixed',inset:'0',pointerEvents:'none',zIndex:'2147483646',overflow:'hidden'});
      document.body.append(layer);
      trail=layer;
      const color=getComputedStyle(to).color;
      for(let n=0;n<16;n++){
        const dot=document.createElement('i');
        const size=1+n%3;
        Object.assign(dot.style,{position:'absolute',left:x+'px',top:y+'px',width:size+'px',height:size+'px',borderRadius:'50%',background:color,boxShadow:'0 0 5px currentColor',color});
        layer.append(dot);
        const bend=(n%2?1:-1)*(12+2*n);
        const path=[0,.25,.5,.75,1].map(t=>({
          transform:'translate('+(dx*t+bend*Math.sin(Math.PI*t))+'px,'+(dy*t-24*Math.sin(Math.PI*t)+Math.cos(n)*8*t)+'px)',
          opacity:t===1?0:t===0 ? .15 : .85
        }));
        dot.animate(path,{duration:510,delay:n*11,easing:'ease-in-out',fill:'both'});
      }
      setTimeout(()=>layer.remove(),720);
    });
  }

  function recommend(question, lang, engine) {
    if (!engine || isPrivate(question) || !(guidance.test(question) || request.test(question))) return null;
    if (/\b(?:compare|compara\w*|versus|vs|difference|salary|not|except|without|instead)\b|比較|比较|分別|区别|薪金|唔想|不要|不想/i.test(question)) return null;
    const matches = goals.flatMap(([pattern],i) => pattern.test(question) ? [i] : []);
    if (!matches.length && /\b(?:ai agents?|business operations|workflow automation|automate manual work|agentes? de ia|automatizaci[oó]n)\b|業務流程|业务流程|自動化|自动化|智能體|智能体/i.test(question)) matches.push(0);
    if (!matches.length) return null;
    const locale = Math.max(0,languages.indexOf(lang));
    const choices = matches.slice(0,2).map(i => {
      const reply = engine.verifiedPortfolioReply(goals[i][1],lang,'','instant');
      if (!reply?.actions?.[0]?.link) return null;
      return { reply, action:{...reply.actions[0],text:labels[i][locale]} };
    }).filter(Boolean);
    if (!choices.length) return null;
    const actions = choices.map(c=>c.action);
    if (choices.length > 1) {
      const [a,b] = actions.map(action=>action.text);
      return {actions, verified:true, text:[
        'Which would you like to explore first, '+a+' or '+b+'?',
        '想先睇「'+a+'」定「'+b+'」？',
        '想先看「'+a+'」还是「'+b+'」？',
        '¿Qué prefieres explorar primero, '+a+' o '+b+'?'
      ][locale]};
    }
    const { reply,action } = choices[0];
    const lead = ['I’d start with '+action.text+'.','我建議先睇「'+action.text+'」。',
      '建议先看「'+action.text+'」。','Empezaría por '+action.text+'.'][locale];
    return {...reply,actions,text:lead+' '+reply.text};
  }

  function isPrivate(question) {
    return /[^\s@]+@[^\s@]+\.[^\s@]+|(?:\+?\d[\s().-]*){8,}|\b(?:password|private key|access token|secret key)\b|密碼|密码|私鑰|私钥/i.test(question);
  }

  async function answer(rawQuestion, { lang = 'en', page = 'index' } = {}) {
    const question = String(rawQuestion ?? '').trim().replace(/\s+/g, ' ');
    if (!endpoint || question.length < 3 || question.length > 500 || isPrivate(question) || Date.now() < retryAfter) return null;

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), local || preview ? 30000 : 18000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          lang: languages.includes(lang) ? lang : 'en',
          page: pages.includes(page) ? page : 'index'
        }),
        signal: controller.signal
      });
      if (response.status === 429) {
        const seconds = Number(response.headers.get('Retry-After')) || 60;
        retryAfter = Date.now() + Math.min(86400, Math.max(1, seconds)) * 1000;
      }
      if (!response.ok) {
        if (response.status === 503) retryAfter = Date.now() + 60000;
        return null;
      }
      const data = await response.json();
      const text = typeof data?.answer === 'string' ? data.answer.trim() : '';
      if (!text || text.length > 1200 || !Array.isArray(data.sources)) return null;
      const sources = data.sources.filter(source => source && typeof source.label === 'string'
        && source.label.trim().length > 0 && source.label.length <= 120
        && typeof source.href === 'string' && /^(?:index|coop|hackathon|sf-supply-chain|jase|jasonbot|policy)\.html(?:#[a-z0-9-]+)?$/i.test(source.href))
        .slice(0, 3);
      if (!sources.length) return null;
      const topics = new Set(sources.map(source => sourceTopics[source.href]));
      return { text, sources, topic: topics.size === 1 ? [...topics][0] : undefined };
    } catch (_) {
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  }

  function syncNotices(lang = document.documentElement.lang) {
    const locale = lang === 'zh-HK' ? 'zh-TW' : lang;
    document.querySelectorAll('[data-ai-fallback-notice]').forEach(note => {
      note.hidden = !endpoint || local;
      note.textContent = !endpoint ? '' : preview
        ? previewNotices[locale] || previewNotices.en
        : (copy[locale] || copy.en).notice;
      if (note.id === 'jaseAiNotice' && endpoint && !local && !preview) {
        const label = document.createElement('label');
        const toggle = document.createElement('input');
        toggle.type = 'checkbox';
        toggle.id = 'jaseDetailed';
        toggle.checked = window.JasonRuntimePrefs?.botMode === 'detailed';
        toggle.addEventListener('change', () => {
          const botMode = toggle.checked ? 'detailed' : 'instant';
          window.JasonRuntimePrefs.botMode = botMode;
          window.JPStore?.set('prefs', { ...window.JPStore.get('prefs', {}), botMode });
        });
        label.append(toggle, ' ', ({'zh-TW':'詳細模式','zh-CN':'详细模式',es:'Modo detallado'})[locale] || 'Detailed mode');
        note.prepend(label, document.createElement('br'));
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => syncNotices(), { once: true });
  window.addEventListener('site:languagechange', event => syncNotices(event.detail?.lang));

  window.JasonAiFallback = {
    wantsExplanation: question => Boolean(endpoint) && (guidance.test(question) ||
      /compare|difference between|versus|比較|比较|分別|区别|compara|diferencia|explain|in detail|walk me through|break down|詳細|解釋|解释|详细|explica/i.test(question)),
    recommend, visitorReply, pointToEvidence,
    canRequest: mode => Boolean(endpoint) && (local || preview || mode === 'detailed'),
    answer,
    syncNotices,
    text: lang => copy[lang] || copy.en
  };
})();
