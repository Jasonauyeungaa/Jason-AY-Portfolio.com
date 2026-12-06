(() => {
  const localized = (en, traditional, simplified, es) => ({ en, 'zh-TW': traditional, 'zh-CN': simplified, es });
  const copy = {
    notes: localized('Case notes', '案例重點', '案例要点', 'Notas del caso'),
    source: localized('View the work', '睇項目詳情', '查看项目详情', 'Ver el trabajo'),
    role: localized('Jason’s role', 'Jason 嘅角色', 'Jason 的角色', 'Papel de Jason'),
    approach: localized('How it worked', '點樣做', '具体做法', 'Cómo funcionó'),
    outcome: localized('Result', '結果', '结果', 'Resultado'),
    teamResult: localized('Team result', '團隊成果', '团队成果', 'Resultado del equipo'),
    rollout: localized('Internal rollout', '內部部署', '内部部署', 'Despliegue interno'),
    review: localized('Human review', '同事審閱', '人工审核', 'Revisión humana'),
    training: localized('Training reach', '培訓對象', '培训对象', 'Alcance de la formación'),
    programme: localized('Programme', '參加計劃', '参与计划', 'Programa'),
    funding: localized('Funding terms', '資助安排', '资助安排', 'Condiciones de financiación'),
    example: localized('One project', '其中一個項目', '其中一个项目', 'Un proyecto'),
    techathon: localized('Internal Techathon', '內部 Techathon', '内部 Techathon', 'Techathon interno'),
    leanDay: localized('Lean Day', '精益日', '精益日', 'Lean Day'),
    scope: localized('Prototype scope', '原型範圍', '原型范围', 'Alcance del prototipo')
  };
  const sf = localized('SF', '順豐', '顺丰', 'SF');
  const inventory = localized('Stock', '庫存', '库存', 'Stock');
  const stories = {
    aws_hackathon: {
      title: localized('Aircraft maintenance bay planning', '飛機維修機位規劃', '飞机维修机位规划', 'Planificación de bahías de mantenimiento'),
      word: 'AWS', shape: 'bays',
      facts: [['role', 'awsOverview'], ['approach', 'bayAllocation'], ['teamResult', 'awsAward']],
      extra: [['approach', 'bayDashboard'], ['scope', 'bayStatus']]
    },
    haeco: {
      title: localized('Technology Innovation co-op at HAECO', 'HAECO 科技創新實習', 'HAECO 科技创新实习', 'Prácticas de innovación en HAECO'),
      word: 'HAECO', shape: 'route',
      facts: [['role', 'haecoOverview'], ['techathon', 'haecoTechathon'], ['leanDay', 'haecoLeanDay']]
    },
    sf_supply_chain: {
      title: localized('Internal AI tools at SF Supply Chain', '順豐供應鏈嘅內部 AI 工具', '顺丰供应链的内部 AI 工具', 'Herramientas internas de IA en SF'),
      word: sf, shape: 'network',
      facts: [['role', 'sfOverview'], ['rollout', 'sfPortal'], ['training', 'sfTraining']],
      extra: [['approach', 'sfTrainingMethod'], ['review', 'sfProcurementReview']]
    },
    procurement: {
      title: localized('Procurement AI Agent', '採購 AI 智能體', '采购 AI 智能体', 'Agente de IA para compras'),
      word: localized('AI', '採購', '采购', 'IA'), shape: 'route',
      facts: [['role', 'sfProcurement'], ['review', 'sfProcurementReview']]
    },
    training: {
      title: localized('AI training at SF Supply Chain', '順豐供應鏈 AI 培訓', '顺丰供应链 AI 培训', 'Formación en IA en SF'),
      word: sf, shape: 'network',
      facts: [['approach', 'sfTrainingMethod'], ['training', 'sfTraining']]
    },
    handsel_project: {
      title: localized('Handsel for creators and brands', 'Handsel 創作者同品牌協作工具', 'Handsel 创作者与品牌协作工具', 'Handsel para creadores y marcas'),
      word: 'Handsel', shape: 'milestones',
      facts: [['role', 'handselBuild'], ['programme', 'handselFunding']],
      extra: [['programme', 'handselProgramme']]
    },
    ideation: {
      title: localized('Handsel in HKSTP Ideation', 'Handsel 同香港科技園 Ideation', 'Handsel 与香港科技园 Ideation', 'Handsel en HKSTP Ideation'),
      word: 'HKSTP', shape: 'milestones',
      facts: [['programme', 'handselProgramme'], ['funding', 'handselFunding']]
    },
    c4t_labs: {
      title: localized('Solutions engineering at C4T Labs', 'C4T Labs 解決方案工程', 'C4T Labs 解决方案工程', 'Ingeniería de soluciones en C4T Labs'),
      word: 'C4T', shape: 'network',
      facts: [['role', 'c4tRole'], ['example', 'c4tHandsel']]
    },
    fyp_project: {
      title: localized('Multi-agent inventory evaluation', '多智能體庫存評估', '多智能体库存评估', 'Evaluación multiagente de inventario'),
      word: inventory, shape: 'stock',
      facts: [['role', 'inventoryOverview'], ['approach', 'inventoryMethod'], ['outcome', 'inventoryResults']]
    },
    energy_project: {
      title: localized('GPU scheduling and electricity prices', 'GPU 排程同電價預測', 'GPU 排程与电价预测', 'Programación de GPU y precios eléctricos'),
      word: 'GPU', shape: 'chip',
      facts: [['role', 'energyOverview'], ['approach', 'energyMethod']]
    }
  };
  const detailStories = {
    sfProcurement: 'procurement', sfProcurementReview: 'procurement',
    sfTraining: 'training', sfTrainingMethod: 'training',
    handselFunding: 'ideation', handselProgramme: 'ideation'
  };

  const answerCards = {
    compare: {
      title: localized('Side by side', '並排比較', '并排比较', 'En paralelo'),
      word: localized('Compare', '比較', '比较', 'Comparar'), shape: 'compare'
    },
    cv: {
      title: localized('Jason’s CV', 'Jason 嘅履歷', 'Jason 的简历', 'CV de Jason'),
      word: localized('CV', '履歷', '简历', 'CV'), shape: 'document'
    },
    links: {
      title: localized('Portfolio links', '作品集連結', '作品集链接', 'Enlaces del portafolio'),
      word: localized('Links', '連結', '链接', 'Enlaces'), shape: 'route'
    },
    contact: {
      title: localized('Contact Jason', '聯絡 Jason', '联系 Jason', 'Contactar a Jason'),
      word: localized('Email', '電郵', '邮件', 'Correo'), shape: 'envelope'
    },
    choices: {
      title: localized('Choose a next step', '揀下一步', '选择下一步', 'Elige cómo seguir'),
      word: localized('Choose', '選擇', '选择', 'Elegir'), shape: 'branch'
    }
  };

  const width = 180;
  const height = 64;
  const hasMotion = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');
  const drawings = {
    bays: 'M5 8H43V17H5ZM5 20H43V29H5ZM5 32H43V41H5Z M15 8V17 M26 20V29 M33 32V41',
    route: 'M10 12H29A8 8 0 0 1 29 28H20A6 6 0 0 0 20 40H40 M34 34L40 40L34 46 M5 12A3 3 0 1 0 11 12A3 3 0 1 0 5 12',
    network: 'M24 11V21M13 35L21 27M35 35L27 27 M19 7A5 5 0 1 0 29 7A5 5 0 1 0 19 7 M8 38A5 5 0 1 0 18 38A5 5 0 1 0 8 38 M30 38A5 5 0 1 0 40 38A5 5 0 1 0 30 38 M20 24A4 4 0 1 0 28 24A4 4 0 1 0 20 24',
    milestones: 'M5 38H15V29H25V19H35V9H43 M9 29A3 3 0 1 0 15 29A3 3 0 1 0 9 29 M19 19A3 3 0 1 0 25 19A3 3 0 1 0 19 19 M29 9A3 3 0 1 0 35 9A3 3 0 1 0 29 9',
    stock: 'M4 9H44V40H4ZM4 25H44 M10 14H23V21H10ZM28 14H38V21H28Z M10 29H19V36H10ZM24 29H38V36H24Z',
    compare: 'M5 7H20V41H5ZM28 7H43V41H28Z M9 16H16 M9 24H16 M9 32H16 M32 16H39 M32 24H39 M32 32H39',
    document: 'M10 5H29L39 15V43H10ZM29 5V15H39 M16 22H32 M16 28H32 M16 34H27',
    envelope: 'M5 10H43V38H5ZM5 10L24 26L43 10 M5 38L17 25 M43 38L31 25',
    branch: 'M7 24H20 M20 24L33 11H43 M20 24L33 37H43 M39 7L43 11L39 15 M39 33L43 37L39 41',
    chip: 'M9 9H39V39H9ZM16 16H32V32H16Z M17 4V9 M24 4V9 M31 4V9 M17 39V44 M24 39V44 M31 39V44 M4 17H9 M4 24H9 M4 31H9 M39 17H44 M39 24H44 M39 31H44'
  };

  function text(value, lang) {
    return typeof value === 'string' ? value : (value[lang] || value.en);
  }

  function pick(message) {
    const facts = window.JASON_ASSISTANT_KNOWLEDGE?.focusedReplies;
    const detail = message.coveredDetails?.[0];
    if (message.privateTurn || !facts || !Object.hasOwn(facts, detail) || facts[detail].topic !== message.topic) return '';
    const key = detailStories[detail] || message.topic;
    return Object.hasOwn(stories, key) ? key : '';
  }

  function node(tag, className, value) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value) element.textContent = value;
    return element;
  }

  function createCard(key, { lang, coveredDetails }, animate) {
    const story = stories[key];
    const facts = window.JASON_ASSISTANT_KNOWLEDGE.focusedReplies;
    const word = text(story.word, lang);
    const card = node('details', 'dot-case');
    card.lang = lang || 'en';
    card.dataset.story = key;

    const heading = node('summary', 'dot-case-heading');
    const headline = node('span', 'dot-case-headline');
    headline.append(node('span', 'dot-case-label', text(copy.notes, lang)), node('strong', 'dot-case-title', text(story.title, lang)));
    const art = createArt(word, story.shape, animate);
    heading.append(headline, art, node('span', 'dot-case-chevron'));

    const body = node('div', 'dot-case-body');
    const definition = node('dl', 'dot-case-details');
    let rows = story.facts.filter(([, id]) => !coveredDetails.includes(id));
    if (!rows.length) rows = story.extra?.filter(([, id]) => !coveredDetails.includes(id)) || [];
    if (!rows.length) rows = story.facts.slice(-1);
    for (const [label, id] of rows) {
      const row = node('div', 'dot-case-fact');
      row.append(node('dt', '', text(copy[label], lang)), node('dd', '', text(facts[id], lang)));
      definition.append(row);
    }
    const link = node('a', 'dot-case-source', text(copy.source, lang));
    link.href = facts[rows[0][1]].source;
    body.append(definition, link);
    card.append(heading, body);

    card.addEventListener('toggle', () => {
      if (!card.open) return;
      unwatch(art);
      animateWord(art, word, story.shape);
    });
    return card;
  }

  const pendingArt = new Map();
  const artObserver = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || entry.intersectionRatio < 0.58) continue;
      const art = entry.target;
      const design = pendingArt.get(art);
      unwatch(art);
      if (design) animateWord(art, design.word, design.shape);
    }
  }, { threshold: 0.58 }) : null;

  function unwatch(art) {
    artObserver?.unobserve(art);
    pendingArt.delete(art);
  }

  function resetArt() {
    artObserver?.disconnect();
    pendingArt.clear();
  }

  function createArt(word, shape, animate) {
    const art = node('span', 'dot-case-art');
    art.setAttribute('aria-hidden', 'true');
    art.append(node('span', 'dot-case-word', word));
    if (animate && artObserver && hasMotion.matches) {
      pendingArt.set(art, { word, shape });
      artObserver.observe(art);
    }
    return art;
  }

  function supportCard(kind, content, lang, animate) {
    const design = answerCards[kind];
    const card = node('section', 'dot-answer-card dot-answer-card--' + kind);
    card.lang = lang || 'en';
    card.dataset.answerCard = kind;
    const header = node('div', 'dot-answer-card-heading');
    header.append(node('h2', 'dot-answer-card-title', text(design.title, lang)),
      createArt(text(design.word, lang), design.shape, animate));
    card.append(header, content);
    return card;
  }

  // Sample the same pixel mask idea as the JASE orb, at chat card size.
  function sampleInk(mask) {
    const rgba = mask.getImageData(0, 0, width, height).data;
    const points = [];
    for (let y = 1; y < height; y += 2) {
      for (let x = 1; x < width; x += 2) {
        if (rgba[(y * width + x) * 4 + 3] >= 128) points.push([x, y]);
      }
    }
    return points;
  }

  function animateWord(art, word, shape) {
    if (!art.isConnected || !hasMotion.matches || art.querySelector('canvas')) return;
    const stencil = document.createElement('canvas');
    stencil.width = width;
    stencil.height = height;
    const mask = stencil.getContext('2d', { willReadFrequently: true });
    const canvas = document.createElement('canvas');
    canvas.width = width * 2;
    canvas.height = height * 2;
    const context = canvas.getContext('2d');
    if (!mask || !context || typeof Path2D !== 'function') return;

    mask.save();
    mask.translate((width - 48) / 2, 8);
    mask.lineWidth = 3.5;
    mask.lineJoin = 'round';
    mask.lineCap = 'round';
    mask.stroke(new Path2D(drawings[shape]));
    mask.restore();
    const shapePoints = sampleInk(mask);
    mask.clearRect(0, 0, width, height);
    mask.font = '780 33px system-ui, sans-serif';
    mask.textAlign = 'center';
    mask.textBaseline = 'middle';
    mask.fillText(word, width / 2, height / 2 + 1, width - 8);
    const letters = sampleInk(mask);
    if (!letters.length || !shapePoints.length) return;

    const colour = getComputedStyle(art).color;
    const count = Math.min(550, letters.length);
    const particles = Array.from({ length: count }, (_, index) => {
      const theta = index * 2.399963;
      const distance = Math.sqrt((index + 1) / count);
      const origin = [width / 2 + Math.cos(theta) * distance * 75, height / 2 + Math.sin(theta) * distance * 26];
      const shapePoint = shapePoints[Math.floor(index * shapePoints.length / count)];
      const letter = letters[Math.floor(index * letters.length / count)];
      return { origin, shapePoint, letter, radius: 0.72 + (index % 4) * 0.1 };
    });
    context.scale(2, 2);
    context.fillStyle = colour;
    art.append(canvas);
    art.classList.add('is-playing');

    let started;
    function frame(time) {
      started ??= time;
      const elapsed = time - started;
      if (!art.isConnected || !hasMotion.matches || elapsed >= 1610) {
        canvas.remove();
        art.classList.remove('is-playing');
        return;
      }

      const formingWord = elapsed >= 630;
      const fraction = Math.min(1, formingWord ? (elapsed - 630) / 550 : elapsed / 370);
      const progress = fraction * fraction * (3 - 2 * fraction);
      context.globalAlpha = 0.45 + 0.54 * Math.min(elapsed / 330, 1);
      context.clearRect(0, 0, width, height);
      context.beginPath();
      for (const { origin, shapePoint, letter, radius } of particles) {
        const from = formingWord ? shapePoint : origin;
        const to = formingWord ? letter : shapePoint;
        const x = from[0] + (to[0] - from[0]) * progress;
        const y = from[1] + (to[1] - from[1]) * progress;
        context.moveTo(x + radius, y);
        context.arc(x, y, radius, 0, Math.PI * 2);
      }
      context.fill();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  window.JasonDotStory = { pick, createCard, supportCard, resetArt };
})();
