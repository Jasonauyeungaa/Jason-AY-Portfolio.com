(() => {
  class PortfolioDomContext {
    constructor({ page } = {}) {
      this.page = page || document.body?.dataset.page || 'home';
    }

    normalize(text = '') {
      return text
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    getMain() {
      return document.querySelector('main');
    }

    getSections() {
      return Array.from(document.querySelectorAll('main section[id]'));
    }

    getSection(sectionId) {
      if (!sectionId) return null;
      return document.getElementById(sectionId);
    }

    getSectionTitle(sectionOrId) {
      const section = typeof sectionOrId === 'string' ? this.getSection(sectionOrId) : sectionOrId;
      if (!section) return '';

      const heading = section.querySelector('h1, h2, h3');
      return heading?.textContent?.replace(/\s+/g, ' ').trim() || '';
    }

    getNodeText(node) {
      return node?.textContent?.replace(/\s+/g, ' ').trim() || '';
    }

    containsCjk(text = '') {
      return /[\u3400-\u9fff]/u.test(text);
    }

    formatDetailText(label = '', value = '') {
      const cleanLabel = label.replace(/[：:]\s*$/, '').trim();
      const separator = label.includes('：') ? '：' : ':';
      return cleanLabel && value ? `${cleanLabel}${separator} ${value}` : '';
    }

    getEducationDetailPriority(label = '') {
      const norm = this.normalize(label);
      if (!norm) return 99;
      if (/(minor|副修)/.test(norm)) return 1;
      if (/(final year project|fyp|畢業專題|毕业专题)/.test(norm)) return 2;
      if (/(projects|project|項目|项目)/.test(norm)) return 3;
      if (/(awards|award|honou|honor|獎項|奖项|獎|奖)/.test(norm)) return 4;
      if (/(leadership|class representative|領導|领导|代表)/.test(norm)) return 5;
      if (/(methodologies|methodology|methods|方法)/.test(norm)) return 6;
      if (/(courses|course|課程|课程)/.test(norm)) return 7;
      return 8;
    }

    collectEducationCards(section, mode = 'normal') {
      if (!section) return [];

      return Array.from(section.querySelectorAll('.education-card')).map((card) => {
        const title = this.getNodeText(card.querySelector('h3'));
        const degree = this.getNodeText(card.querySelector('.edu-degree'));
        const period = this.getNodeText(card.querySelector('.edu-period'));
        const detailRoot = card.querySelector('.edu-details');
        const children = detailRoot ? Array.from(detailRoot.children) : [];
        const details = [];
        const seen = new Set();

        children.forEach((child, index) => {
          if (child.tagName !== 'P') return;

          const labelNode = child.querySelector('strong');
          const valueNode = child.querySelector('span');
          const label = this.getNodeText(labelNode);
          const value = this.getNodeText(valueNode);

          if (label && value) {
            const text = this.formatDetailText(label, value);
            if (text && !seen.has(text)) {
              seen.add(text);
              details.push({
                label,
                text,
                priority: this.getEducationDetailPriority(label)
              });
            }
            return;
          }

          if (!label) return;

          const next = children[index + 1];
          if (next?.tagName !== 'UL') return;

          const listItems = Array.from(next.querySelectorAll('li'))
            .map((node) => this.getNodeText(node))
            .filter(Boolean)
            .slice(0, mode === 'short' ? 1 : 2);

          if (!listItems.length) return;

          const joiner = this.containsCjk(label) ? '、' : ' / ';
          const text = this.formatDetailText(label, listItems.join(joiner));

          if (text && !seen.has(text)) {
            seen.add(text);
            details.push({
              label,
              text,
              priority: this.getEducationDetailPriority(label)
            });
          }
        });

        details.sort((a, b) => a.priority - b.priority);

        return {
          title,
          degree,
          period,
          details
        };
      }).filter((card) => card.title || card.degree);
    }

    buildEducationSummary(section, mode = 'normal') {
      const title = this.getSectionTitle(section);
      const cards = this.collectEducationCards(section, mode);
      const highlights = cards
        .flatMap((card) => card.details.slice(0, mode === 'short' ? 1 : 2).map((detail) => detail.text))
        .slice(0, mode === 'short' ? 2 : 4);

      return {
        sectionId: 'education',
        title,
        paragraphs: [],
        tags: [],
        highlights,
        cards,
        url: `${window.location.pathname.split('/').pop() || ''}#education`
      };
    }

    collectTeamCards(section, mode = 'normal') {
      if (!section) return [];

      return Array.from(section.querySelectorAll('.team-focus-copy[data-team-member]'))
        .map((card) => {
          const title = this.getNodeText(card.querySelector('.team-name'));
          const role = this.getNodeText(card.querySelector('.team-main-role strong'));
          const summary = this.getNodeText(card.querySelector('.team-focus-summary'));
          const contributions = Array.from(card.querySelectorAll('.team-details li'))
            .map((node) => this.getNodeText(node))
            .filter(Boolean)
            .slice(0, mode === 'short' ? 1 : 2)
            .map((text) => ({ text }));

          const details = [];

          if (summary) {
            details.push({ text: summary });
          }

          contributions.forEach((item) => {
            if (!details.some((detail) => detail.text === item.text)) {
              details.push(item);
            }
          });

          return {
            title,
            degree: role,
            period: '',
            details
          };
        })
        .filter((card) => card.title);
    }

    buildTeamSummary(section, mode = 'normal') {
      const title = this.getSectionTitle(section);
      const cards = this.collectTeamCards(section, mode);
      const highlights = cards.map((card) => card.title).filter(Boolean);

      return {
        sectionId: 'team',
        title,
        paragraphs: [],
        tags: [],
        highlights,
        cards,
        url: `${window.location.pathname.split('/').pop() || ''}#team`
      };
    }

    collectParagraphs(root, limit = 3) {
      if (!root) return [];
      return Array.from(root.querySelectorAll('p'))
        .map((node) => node.textContent.replace(/\s+/g, ' ').trim())
        .filter((text) => text.length >= 50)
        .slice(0, limit);
    }

    collectListItems(root, limit = 4) {
      if (!root) return [];
      return Array.from(root.querySelectorAll('li'))
        .map((node) => node.textContent.replace(/\s+/g, ' ').trim())
        .filter((text) => text.length >= 12)
        .slice(0, limit);
    }

    collectCardHighlights(root, limit = 3) {
      if (!root) return [];

      const selector = [
        '.award-card h3',
        '.timeline-item h3',
        '.highlight-card h3',
        '.solution-card h3',
        '.feature-item h3',
        '.month-section h3',
        '.task-item h5',
        '.skill-category h3',
        '.policy-card h2',
        '.team-step h3',
        '.rail-card strong',
        '.home-snapshot-item .metric-label',
        '.contact-panel-title',
        '.contact-support-title',
        '.contact-form-heading h3'
      ].join(', ');

      const seen = new Set();
      return Array.from(root.querySelectorAll(selector))
        .map((node) => node.textContent.replace(/\s+/g, ' ').trim())
        .filter((text) => {
          if (!text || text.length < 3 || seen.has(text)) return false;
          seen.add(text);
          return true;
        })
        .slice(0, limit);
    }

    collectTagHighlights(root, limit = 6) {
      if (!root) return [];

      const selector = [
        '.skill-category .tag',
        '.timeline-tags .tag',
        '.award-tags .tag',
        '.challenge-item h4',
        '.feature-list li',
        '.media-chip',
        '.media-caption',
        '.cert-list li',
        '.contact-support-list li'
      ].join(', ');

      const seen = new Set();
      return Array.from(root.querySelectorAll(selector))
        .map((node) => node.textContent.replace(/\s+/g, ' ').trim())
        .filter((text) => {
          if (!text || text.length < 2 || seen.has(text)) return false;
          seen.add(text);
          return true;
        })
        .slice(0, limit);
    }

    buildSectionSummary(sectionId, mode = 'normal') {
      const section = this.getSection(sectionId);
      if (!section) return null;

      if (sectionId === 'education') {
        return this.buildEducationSummary(section, mode);
      }

      if (sectionId === 'team') {
        return this.buildTeamSummary(section, mode);
      }

      const title = this.getSectionTitle(section);
      const paragraphs = this.collectParagraphs(section, mode === 'short' ? 1 : 2);
      const listItems = this.collectListItems(section, mode === 'short' ? 2 : 3);
      const cards = this.collectCardHighlights(section, mode === 'short' ? 2 : 3);
      const tags = this.collectTagHighlights(section, mode === 'short' ? 3 : 6);

      const highlights = [];
      cards.forEach((item) => {
        if (!highlights.includes(item)) highlights.push(item);
      });
      listItems.forEach((item) => {
        if (!highlights.includes(item)) highlights.push(item);
      });
      tags.forEach((item) => {
        if (!highlights.includes(item)) highlights.push(item);
      });

      return {
        sectionId,
        title,
        paragraphs,
        tags,
        highlights: highlights.slice(0, mode === 'short' ? 2 : 4),
        url: `${window.location.pathname.split('/').pop() || ''}#${sectionId}`
      };
    }

    buildPageSummary(mode = 'normal') {
      const main = this.getMain();
      if (!main) return null;

      const pageHeading = main.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()
        || document.title.replace(/\s+/g, ' ').trim();

      const sections = this.getSections();
      const firstParagraphs = [];
      const highlights = [];

      sections.slice(0, mode === 'short' ? 4 : 6).forEach((section) => {
        const title = this.getSectionTitle(section);
        if (title && !highlights.includes(title)) {
          highlights.push(title);
        }
      });

      this.collectParagraphs(main, mode === 'short' ? 1 : 3).forEach((text) => {
        if (!firstParagraphs.includes(text)) firstParagraphs.push(text);
      });

      return {
        title: pageHeading,
        paragraphs: firstParagraphs,
        highlights,
        url: window.location.pathname.split('/').pop() || ''
      };
    }
  }

  class JasonAssistantEngine {
    answerMode(message, requestedMode = 'short') {
      const query = this.normalize(message);
      if (/\b(?:briefly|in short|keep it short|tldr|muy breve|en pocas palabras)\b|簡短啲|简短一点|簡單講|简单说/.test(query)) return 'short';
      if (/^(?:more|mas|多啲|更多)$|\b(?:in detail|tell me more|go deeper|more detail|mas detalle|mas detalles|cuentame mas)\b|詳細講|详细说|講多啲|再講|多一點|讲详细点/.test(query)) return 'detailed';
      return requestedMode === 'detailed' ? 'detailed' : 'short';
    }

    portfolioEvidenceReply(topic, key, lang, mode) {
      const knowledge = this.knowledge || window.JASON_ASSISTANT_KNOWLEDGE;
      const detail = key || knowledge?.topicDefaults?.[topic] || '';
      const focused = knowledge?.focusedReplies?.[detail];
      const translated = knowledge?.careerReplies?.[lang] || knowledge?.careerReplies?.en || {};
      const text = focused ? (focused[lang] || focused.en) : translated[topic];
      if (!text) return null;

      const sourceCopy = {
        en: ['See the source', 'Related work', 'HKSTP programme'],
        'zh-TW': ['睇相關作品', '睇補充資料', '香港科技園計劃'],
        'zh-CN': ['查看相关作品', '查看补充资料', '香港科技园计划'],
        es: ['Ver la fuente', 'Ver trabajo relacionado', 'Programa de HKSTP']
      };
      const label = sourceCopy[lang] || sourceCopy.en;
      const subject = focused?.topic ?? topic;
      const link = focused?.source || knowledge.entries.find(entry => entry.id === subject)?.url;
      const actions = [];
      const addSource = (href, title, external = false) => {
        if (href && !actions.some(action => action.link === href)) actions.push({ text: title, link: href, external });
      };
      addSource(link, label[0]);
      addSource(focused?.relatedSource, label[1]);
      if (key === 'awardsOverview') addSource('index.html#education', translated.openEducation);
      addSource(focused?.programme, label[2], true);

      const details = [];
      const coveredDetails = detail ? [detail] : [];
      if (mode === 'detailed') {
        for (const detailKey of focused?.details || []) {
          const evidence = knowledge.focusedReplies[detailKey];
          const extra = evidence?.[lang] || evidence?.en;
          if (!extra || extra === text || details.includes(extra)) continue;
          details.push(extra);
          coveredDetails.push(detailKey);
          addSource(evidence.source, label[1]);
          addSource(evidence.programme, label[2], true);
        }
      }
      return {
        text: details.length ? text + '\n\n' + details.map(fact => '- ' + fact).join('\n') : text,
        topic: subject, detail, coveredDetails, verified: true, actions,
        suggestions: knowledge.careerFollowups?.[subject]?.[lang] || []
      };
    }

    portfolioLimitReply(lang) {
      const lines = {
        en: ['The public portfolio doesn’t cover that detail. You can ask Jason directly if you need to confirm it.', 'Contact Jason'],
        'zh-TW': ['公開作品集冇交代呢個細節。如果想確認，可以直接問 Jason。', '聯絡 Jason'],
        'zh-CN': ['公开作品集没有说明这个细节。如需确认，可以直接联系 Jason。', '联系 Jason'],
        es: ['Ese dato no figura en el portafolio público. Puedes preguntarle directamente a Jason para confirmarlo.', 'Contactar a Jason']
      };
      const [text, label] = lines[lang] || lines.en;
      return { text, topic: '', verified: true, actions: [{ text: label, link: 'index.html#contact' }], suggestions: [] };
    }

    // Match specific facts before broader story or document retrieval.
    verifiedPortfolioReply(message, lang, previousTopic = '', requestedMode = 'short') {
      const query = this.normalize(message)
        .replace(/\b(?:hceo|haecco)\b/g, 'haeco')
        .replace(/\b(?:hackaton|hackthon)\b/g, 'hackathon')
        .replace(/\b(?:sfds c|sfdcs)\b/g, 'sfdsc');
      const knowledge = this.knowledge || window.JASON_ASSISTANT_KNOWLEDGE;
      if (!query || !knowledge?.focusedReplies) return null;
      const mode = this.answerMode(message, requestedMode);
      const namesCompany = /\bc4t\b|\bsolutions engineer\b|ingenier[oa] de soluciones|解[決决]方案工程[師师]/u.test(query);
      const namesHandsel = /\bhandsel\b|信[約约]/u.test(query);
      const namesProgramme = /\b(?:hkstp|ideation|science (?:and technology )?parks?)\b|科技[園园]/u.test(query);
      const asksFunding = /\b(?:fund(?:ing|ed|s)?|grant|financial support|receiv(?:e|ed)|disburse\w*|paid|100 000)\b|financia|apoyo|recib|資助|资助|撥款|拨款|收到/u.test(query);
      const asksProgramme = namesProgramme || /\b(?:programme|program|cohort|mentorship)\b|plan de ideacion|計劃|计划|入選|入选|批次/u.test(query);
      const contextualFunding = asksFunding && /^(?:and |what |how |did |was |is |has |幾多|有冇|收咗|多少|有没有|(?:y )?cuanto)/u.test(query);
      const contextualProgramme = previousTopic === 'handsel_project' && (asksProgramme || contextualFunding
        || /^(?:and )?(?:how much.*(?:get|paid|receive)|did they get)|實際收咗幾多|实际收到多少|cuanto recibio/.test(query));
      const asksBroaderRole = namesCompany && /\b(?:beyond|besides|apart from|outside of|other than|mas alla|aparte de|ademas de)\b|除[咗了]|以外/u.test(query);
      const compares = /\b(?:compare|comparison|differ\w*|vs|versus|comparar|compara|diferencia)\b|比較|比较|分別|区别|區別|對比|对比/.test(query);
      const startupTopic = namesProgramme || (namesHandsel && !asksBroaderRole) || (namesCompany && asksFunding)
        ? 'handsel_project' : namesCompany ? 'c4t_labs' : '';
      const subjectPatterns = {
        sf_supply_chain: /\bsf(?: supply chain)?\b|sfdsc|di galaxy|procurement|agente de compras|順豐|顺丰|採購|采购/,
        fyp_project: /\b(?:inventory|fyp|eoq|autogen)\b|final year|inventario|proyecto final|庫存|库存|畢業專題|毕业专题/,
        energy_project: /\bgpu\b|cvxpy|electricity price|precios electricos|電價預測|电价预测/,
        aws_hackathon: /hackathon|23 (?:maintenance )?bays?|bay (?:management|allocation|assignment|scheduling)|機位(?:管理|安排|分配)|机位(?:管理|安排|分配)|黑客松|bahias/,
        haeco: /\bhaeco\b|\btechathon\b|\blean day\b|^(?:co op|coop|cooperative placement)(?: experience| internship)?$|港機|港机|精益日/,
        education_hkust: /higher diploma|hku space|diploma superior|高級文憑|高级文凭|\b(?:what (?:did|does) (?:jason|he) study|que estudio? jason|que estudia jason|academic background|expected graduation)\b|讀咩|讀緊咩|读什么专业|读什么|修讀咩|學歷|学历/
      };
      const subjects = Object.keys(subjectPatterns).filter(id => subjectPatterns[id].test(query));
      if (startupTopic) subjects.push(startupTopic);
      if (compares && namesCompany && namesHandsel && startupTopic === 'handsel_project') subjects.push('c4t_labs');
      // HAECO also built the bay prototype. Keep both subjects only in an explicit comparison.
      const explicit = subjects.filter(id => compares || id !== 'haeco' || !subjects.includes('aws_hackathon'));
      const asksPrivateOrUnsupported = /\b(?:salary|personal phone|private email|home address|equity stake|shareholding|visa sponsorship|pilot licen[cs]e|repair (?:aircraft|planes)|fly (?:a |an |the )?(?:plane|aircraft|747)|vision model|headcount)\b|人工幾多|薪[酬資资水]|私人電[話邮郵]|私人电话|住址|持股|股權|股权|飛機師|飞行执照|模型架構|模型架构|salario|telefono personal|domicilio|licencia de piloto/.test(query)
        || /\bhow many\b.*\b(?:employs?|employees|staff)\b/.test(query);
      if (asksPrivateOrUnsupported) return this.portfolioLimitReply(lang);
      if (explicit.length <= 2 && namesCompany && namesHandsel && !asksBroaderRole && (compares || /\b(?:part of|relationship|same|related to|pertenece|relacion)\b|關係|关系|有關|有关/.test(query))) {
        return this.portfolioEvidenceReply('c4t_labs', 'c4tHandsel', lang, mode);
      }
      if (explicit.length > 1) {
        if (!compares) return null;
        const replies = explicit.map(topic => this.portfolioEvidenceReply(topic, '', lang, mode));
        if (replies.some(reply => !reply)) return null;
        const primary = replies.flatMap(reply => reply.actions.slice(0, 1));
        const related = replies.flatMap(reply => reply.actions.slice(1));
        const seen = new Set();
        const actions = [...primary, ...related].filter(action => {
          if (seen.has(action.link)) return false;
          seen.add(action.link);
          return true;
        });
        return {
          text: replies.map(reply => reply.text).join('\n\n'), topic: 'portfolio_comparison',
          comparedTopics: explicit, verified: true, actions
        };
      }
      const followUp = /^(?:and\s+)?(?:tell me more|go deeper|explain (?:that|more)|(?:what (?:were|was) (?:the|its) )?results?|when did (?:he|they|it) start|how much (?:less|lower|was saved)|how (?:did|does) (?:that|it) work|was it (?:deployed|released)|did it (?:reach|meet|hit)|more detail|what (?:did|was) (?:he|his)|what about (?:the|his)|cuentame mas|mas detalles|y el resultado|cuando empezo|cuanto ahorro)\b|^(?:講多啲|再講|詳細啲|結果|幾時開始|慳咗幾多|有冇達標|有冇上線|佢做咗|多一點|再說|结果|什么时候开始|达标了吗|上线了吗|讲详细点)/u.test(query);
      const contextTopic = previousTopic === 'portfolio_comparison' ? '' : previousTopic;
      const asksForMore = followUp || /^(?:more|mas|多啲|更多)$/.test(query);
      const topic = explicit[0] || (contextualProgramme ? 'handsel_project' : asksForMore ? contextTopic : '');
      const asksAwards = /\b(?:awards?|honou?rs?|achievements?|recognitions?|premios?|logros?)\b|獎項|奖项|榮譽|荣誉|成就/u.test(query);
      const asksGrandPrize = /\b(?:grand prize|gran premio)\b|總冠軍|总冠军/u.test(query);
      if (!topic && /^(?:(?:so )?what (?:did|does|has) jason (?:do|done)|what is jason s (?:experience|work experience)|tell me about jason s (?:work|experience)|jason (?:喺.*)?(?:做過咩|做過啲咩|做过什么|做什么)(?:工作)?|(?:que hizo|en que trabaja) jason)$/u.test(query)) {
        return this.portfolioEvidenceReply('experience_summary', 'workOverview', lang, mode);
      }
      if (asksForMore && !topic && !asksAwards && !asksGrandPrize) {
        const clarify = {
          en: 'Which part would you like to know more about? You can ask about SF Supply Chain, HAECO, Handsel or the inventory project.',
          'zh-TW': '你想聽多啲邊部分？可以問順豐供應鏈、HAECO、Handsel 或庫存項目。',
          'zh-CN': '你想了解哪一部分？可以问顺丰供应链、HAECO、Handsel 或库存项目。',
          es: '¿Qué parte te interesa? Puedes preguntar por SF Supply Chain, HAECO, Handsel o el proyecto de inventarios.'
        };
        return { text: clarify[lang] || clarify.en, topic: '', actions: [], verified: true };
      }
      const asksDate = /\b(?:when|start|started|date|finish\w*|ended|cuando|fecha|empezo|incorporo|termino)\b|幾時|何時|开始|開始|什么时候|何时/.test(query);
      const asksCost = /result|cost|budget|sav(?:e|ed|ing)|lower|fill rate|target|outcome|ahorro|resultado|coste|objetivo|成本|慳|結果|结果|達標|达标|滿足率|满足率/.test(query);
      const asksTraining = /\b(?:train\w*|formacion|formo|capacita\w*)\b|培訓|培训/.test(query);
      let detail = '';
      if (/\b(?:available|availability|start work|can (?:he|jason) start working|disponibilidad|disponible)\b|幾時可以返工|可以到職|可以到岗|求職安排|求职安排/.test(query)) detail = 'availability';
      else if (/higher diploma|hku space|diploma superior|高級文憑|高级文凭/.test(query)) detail = 'higherDiploma';
      else if (!topic && /\b(?:technical skills|programming skills|pytorch|ai tools|habilidades tecnicas)\b|技術技能|技术技能|編程技能|编程技能|技術能力|技术能力/u.test(query)) detail = 'technicalSkills';
      else if (/\btechathon\b/.test(query)) detail = 'haecoTechathon';
      else if (/\blean day\b|精益日/.test(query)) detail = 'haecoLeanDay';
      else if (asksTraining && (topic === 'sf_supply_chain'
        || (!topic && /\b(?:managers?|gerentes?)\b|經理|经理/.test(query)))) detail = 'sfTraining';
      else if (topic === 'sf_supply_chain' && asksDate) detail = 'sfDates';
      else if (topic === 'sf_supply_chain' && /procurement|agente de compras|採購|采购|\brfq\b/.test(query)) detail = 'sfProcurement';
      else if (topic === 'sf_supply_chain' && /di galaxy|portal/.test(query)) detail = 'sfPortal';
      else if (topic === 'sf_supply_chain' && /initiative|co own|how many teams|other teams|cross team|iniciativa|項目.*負責|项目.*负责/.test(query)) detail = 'sfInitiatives';
      else if (topic === 'handsel_project' && (asksFunding || asksProgramme || contextualProgramme)) detail = 'handselFunding';
      else if (topic === 'c4t_labs') detail = 'c4tRole';
      else if (topic === 'fyp_project' && (asksCost || /省咗|节省/.test(query))) detail = 'inventoryResults';
      else if (topic === 'fyp_project' && /\b(?:data|records|dataset|scenarios?|baseline|benchmarks?|datos|escenarios)\b|數據|数据|基準|基准|情境|情景|記錄|记录/.test(query)) detail = 'inventoryMethod';
      else if (topic === 'aws_hackathon' && /\b(?:production|deploy\w*|live system|deployed|launch)\b|上線|上线|正式使用|投入營運|投入运营|produccion/.test(query)) detail = 'bayStatus';
      else if ((topic === 'aws_hackathon' && (asksAwards || asksGrandPrize || /\b(?:outcome|results?|won|gan[oó]|resultado)\b|成果|結果|结果/.test(query))) || (!topic && asksGrandPrize)) detail = 'awsAward';
      else if (topic === 'aws_hackathon' && /(?:how|method|algorith|constraint|assign|allocat)|點樣|如何|分配|约束|約束|como|restriccion/.test(query)) detail = 'bayAllocation';
      else if (asksAwards && (!topic || topic === 'awards_summary')) detail = 'awardsOverview';
      else if (!topic && /\b(?:cv|curriculum vitae|download.*resume|preview.*resume)\b|履[歷历]|[簡简][歷历]/.test(query)) {
        return this.portfolioEvidenceReply('resume_cv', '', lang, mode);
      }
      else if (followUp && topic === 'aws_hackathon') detail = 'bayAllocation';
      // Ambiguous references to a numbered project deserve options, not a guess.
      if (!detail && followUp && /(?:second|third|segundo|tercer|第二|第三).*(?:project|proyecto|項目|项目)/.test(query)) return null;
      return this.portfolioEvidenceReply(topic, detail, lang, mode);
    }

    static detectCjkLanguage(text, preferred = 'zh-TW') {
      if (!/[\u3400-\u9fff]/u.test(text)) return null;
      if (/[喺嘅咩點樣啲佢哋]/u.test(text)) return 'zh-TW';
      if (/[简体书写们这关术应顺环队购从训习资发毕项历经传时么]/u.test(text)) return 'zh-CN';
      if (/[簡體書寫們這關術應順環隊購從訓習資發畢項歷經傳時麼]/u.test(text)) return 'zh-TW';
      return preferred === 'zh-CN' ? 'zh-CN' : 'zh-TW';
    }

    static isContactIntent(message) {
      const query = String(message || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().normalize('NFKC')
        .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
      const deliberateContact = /^(?:(?:please|how (?:can|could|do|should) i|(?:can|could|would) (?:i|you(?: help me)?)|(?:i want|i would like|i d like) to) )?(?:(?:contact|email|message|write to|reach(?: out to)?|talk (?:to|with)|speak (?:to|with)|get in touch with|hire) (?:jason|him)\b|(?:send|leave) (?:an? )?(?:email|message|note) (?:to|for) (?:jason|him)\b)/;
      const chineseContact = /^(?:(?:我想|想|請問|请问|想問|想问|點樣|点样|怎樣|怎样|怎麼|怎么|如何|我可以|可以|可唔可以|能不能|幫我|帮我)\s*)*(?:(?:聯絡|联络|聯繫|联系|搵|找|留言(?:俾|畀|給|给)?|電郵(?:俾|畀|給|给)?|电邮(?:給|给)?|寄信(?:俾|畀|給|给)?)\s*(?:jason|佢|他)|(?:同|跟)\s*(?:jason|佢|他)\s*(?:傾|聊|講|谈))/;
      const spanishContact = /^(?:(?:como (?:puedo|podria)|(?:puedes|podrias) ayudarme a|quiero|me gustaria|quisiera) )?(?:contactar(?: a| con)?|hablar con|escribir a|ponerme en contacto con|enviar (?:un )?(?:mensaje|correo) a) jason\b/;
      return deliberateContact.test(query) || chineseContact.test(query) || spanishContact.test(query)
        || /^(?:contact form|formulario de contacto|聯絡表格|联系表单)$/.test(query);
    }

    static containsPrivateChatText(text) {
      return /[^\s@]+@[^\s@]+\.[^\s@]+|(?:\+?\d[\s().-]*){8,}|\b(?:password|private key|access token|secret key)\b|密碼|密码|私鑰|私钥/i.test(text);
    }

    constructor({ page, domContext } = {}) {
      this.page = page || document.body?.dataset.page || 'home';
      this.domContext = domContext || new PortfolioDomContext({ page: this.page });
      this.entries = [];
      this.entryIndex = null;
      this.suggestedQueries = {};
      this.memory = {
        lastEntries: [],
        lastMode: 'normal',
        lastQuery: '',
        lastSectionId: null
      };
    }

    setKnowledge(data = {}) {
      this.knowledge = data;
      this.entries = Array.isArray(data.entries) ? data.entries.slice() : [];
      this.suggestedQueries = data.suggestedQueries || {};
      this.entryIndex = null;
    }

    getCopy(lang = 'en') {
      const copy = {
        en: {
          sectionSummary: 'Section Summary',
          pageSummary: 'Page Summary',
          assistantIntroTitle: 'About JASE Dot',
          quickTake: 'Quick take',
          keyPoints: 'Key points',
          relatedLinks: 'Open related section',
          sectionSummaryLead: 'Here is the quick read of the part you are on.',
          sectionHighlightsLead: 'This section focuses on',
          basedOnCurrentSection: 'I kept this answer tied to the section currently on screen.',
          basedOnCurrentPage: 'I kept this answer tied to the page you are viewing.',
          askNext: 'You can also ask:',
          noMatch: "I'm not fully sure which part you mean yet. Did you want Jason's HAECO work, the hackathon project, skills, education, awards, experience, contact details, or a summary of this page or section?",
          promptQuestion: 'Want the 20-second summary of',
          promptAction: 'Summarize this section',
          pagePromptQuestion: 'Want the quick summary of this page?',
          pagePromptAction: 'Summarize this page',
          assistantIntro: "I’m JASE Dot, the chat interface for JASE. Ask me about Jason’s projects, open his CV or draft a message. For a guided story, JASE chooses examples based on what you want to see.",
          assistantFollowup: 'Try asking about HAECO, the hackathon project, skills, education, or the section you are looking at now.',
          openPage: 'Open page',
          openSection: 'Open section'
        },
        'zh-TW': {
          sectionSummary: '部分摘要',
          pageSummary: '頁面摘要',
          quickTake: '重點摘要',
          keyPoints: '重點',
          relatedLinks: '打開相關部分',
          sectionSummaryLead: '以下是你目前看到這部分的快速整理。',
          sectionHighlightsLead: '這個部分主要在講',
          basedOnCurrentSection: '我把回答聚焦在你目前螢幕上的這一部分。',
          basedOnCurrentPage: '我把回答聚焦在你目前正在看的頁面。',
          askNext: '你也可以問：',
          noMatch: '我未完全確定你想問哪一部分。你是想問 Jason 的黑客松、港機 Co-op、項目、技能、教育、獎項、經驗、聯絡資訊，還是目前頁面或這個部分的摘要？',
          promptQuestion: '想看這個部分的 20 秒摘要嗎：',
          promptAction: '總結這個部分',
          pagePromptQuestion: '想看這一頁的快速摘要嗎？',
          pagePromptAction: '總結這一頁',
          openPage: '打開頁面',
          openSection: '打開部分',
          assistantIntroTitle: '關於 JASE Dot',
          assistantIntro: "我係 JASE Dot，你可以喺度同 JASE 傾偈、搵 Jason 嘅項目、開履歷或者草擬訊息。想睇故事，JASE 會按你嘅興趣揀例子。",
          assistantFollowup: '試試問關於 HAECO、黑客松項目、技能、教育，或你正在看的這一部分。'
        },
        'zh-CN': {
          sectionSummary: '部分摘要',
          pageSummary: '页面摘要',
          quickTake: '重点摘要',
          keyPoints: '重点',
          relatedLinks: '打开相关部分',
          sectionSummaryLead: '下面是你现在看到这一部分的快速整理。',
          sectionHighlightsLead: '这部分主要在讲',
          basedOnCurrentSection: '我把回答聚焦在你现在屏幕上的这一部分。',
          basedOnCurrentPage: '我把回答聚焦在你当前正在看的页面。',
          askNext: '你也可以问：',
          noMatch: '我还不太确定你想问哪一部分。你是想问 Jason 的黑客松、港机 Co-op、项目、技能、教育、奖项、经验、联络信息，还是当前页面或这个部分的摘要？',
          promptQuestion: '想看这个部分的 20 秒摘要吗：',
          promptAction: '总结这个部分',
          pagePromptQuestion: '想看这一页的快速摘要吗？',
          pagePromptAction: '总结这一页',
          openPage: '打开页面',
          openSection: '打开部分',
          assistantIntroTitle: '关于 JASE Dot',
          assistantIntro: "我是 JASE Dot，你可以在这里与 JASE 对话、查找 Jason 的项目、打开简历或起草消息。JASE 也会按你的兴趣安排导览。",
          assistantFollowup: '试试问关于 HAECO、黑客松项目、技能、教育，或你正在看的这一部分。'
        },
        es: {
          sectionSummary: 'Resumen de la sección',
          pageSummary: 'Resumen de la página',
          quickTake: 'Resumen rápido',
          keyPoints: 'Puntos clave',
          relatedLinks: 'Abrir sección relacionada',
          sectionSummaryLead: 'Aquí tienes la lectura rápida de la parte que estás viendo.',
          sectionHighlightsLead: 'Esta sección se centra en',
          basedOnCurrentSection: 'Mantengo esta respuesta enfocada en la sección que tienes en pantalla.',
          basedOnCurrentPage: 'Mantengo esta respuesta enfocada en la página que estas viendo.',
          askNext: 'También puedes preguntar:',
          noMatch: 'Todavía no estoy totalmente seguro de qué parte quieres decir. Quieres preguntar por el hackathon, el Co-op en HAECO, proyectos, habilidades, educación, premios, experiencia, contacto o un resumen de esta página o sección?',
          promptQuestion: 'Quieres el resumen de 20 segundos de',
          promptAction: 'Resume esta sección',
          pagePromptQuestion: 'Quieres el resumen rápido de esta página?',
          pagePromptAction: 'Resume esta página',
          openPage: 'Abrir página',
          openSection: 'Abrir sección',
          assistantIntroTitle: 'Acerca de JASE Dot',
          assistantIntro: "Soy JASE Dot, el chat de JASE. Puedo mostrarte proyectos, abrir el CV o preparar un mensaje. JASE adapta el recorrido a tus intereses.",
          assistantFollowup: 'Prueba a preguntar sobre HAECO, el proyecto del hackathon, habilidades, educación o la sección que estás viendo ahora.'
        }
      };

      const selected = copy[lang] || copy.en;
      if (!['jase', 'jarvis-lab'].includes(this.page)) return selected;

      const jaseIdentity = {
        en: {
          assistantIntroTitle: 'About JASE',
          assistantIntro: "I'm JASE — the Jason Adaptive Story Engine. I guide each visitor through a verified, adaptive story about Jason. JASE Dot is my quick question-and-answer assistant across the portfolio.",
          assistantFollowup: 'Tell me why you are here, ask about Jason, or choose a guided route.'
        },
        'zh-TW': {
          assistantIntroTitle: '關於 JASE',
          assistantIntro: '我係 JASE，即係 Jason Adaptive Story Engine。我會按每位訪客嘅目的，用已核實內容編排一條認識 Jason 嘅互動故事。JASE Dot 係同我傾偈嘅入口。',
          assistantFollowup: '你可以話我知今次嚟嘅目的、直接問 Jason，或者揀一條導覽路線。'
        },
        'zh-CN': {
          assistantIntroTitle: '关于 JASE',
          assistantIntro: '我是 JASE，即 Jason Adaptive Story Engine。我会按每位访客的目的，用已核实内容编排一条认识 Jason 的互动故事。JASE Dot 是与我对话的入口。',
          assistantFollowup: '你可以告诉我这次到访的目的、直接询问 Jason，或选择一条导览路线。'
        },
        es: {
          assistantIntroTitle: 'Acerca de JASE',
          assistantIntro: 'Soy JASE, el Jason Adaptive Story Engine. Creo una historia interactiva y verificada sobre Jason según el objetivo de cada visitante. Puedes hablar conmigo a través de JASE Dot.',
          assistantFollowup: 'Dime qué te trae, pregunta por Jason o elige una ruta guiada.'
        }
      };
      return { ...selected, ...(jaseIdentity[lang] || jaseIdentity.en) };
    }

    normalize(text = '') {
      return text
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    tokenize(text = '') {
      const normalized = this.normalize(text);
      if (/\p{Script=Han}/u.test(normalized) && typeof Intl.Segmenter === 'function') {
        this.wordSegmenter ||= new Intl.Segmenter('zh', { granularity: 'word' });
        return Array.from(this.wordSegmenter.segment(normalized))
          .filter(part => part.isWordLike && part.segment.length > 1)
          .map(part => part.segment);
      }
      return (normalized.match(/[\p{L}\p{N}]+/gu) || [])
        .filter((token) => token.length > 1);
    }

    isNearMatch(a, b) {
      // Tolerates a single typo (substitution, insertion, or deletion).
      if (Math.abs(a.length - b.length) > 1) return false;
      let i = 0;
      let j = 0;
      let edits = 0;
      while (i < a.length && j < b.length) {
        if (a[i] === b[j]) {
          i += 1;
          j += 1;
          continue;
        }
        if (edits) return false;
        edits = 1;
        if (a.length > b.length) i += 1;
        else if (a.length < b.length) j += 1;
        else {
          i += 1;
          j += 1;
        }
      }
      return edits + (a.length - i) + (b.length - j) <= 1;
    }

    tokenMatchStrength(queryToken, tokens) {
      if (tokens.includes(queryToken)) return 1;
      if (queryToken.length < 4) return 0;

      let best = 0;
      for (const token of tokens) {
        // Prefix matches only count when the words are close in length
        // ("hackathons"/"hackathon" yes, "spaceship"/"space" no).
        if (
          token.length >= 4 &&
          Math.abs(token.length - queryToken.length) <= 3 &&
          (token.startsWith(queryToken) || queryToken.startsWith(token))
        ) {
          best = Math.max(best, 0.7);
        } else if (queryToken.length >= 5 && this.isNearMatch(queryToken, token)) {
          best = Math.max(best, 0.8);
        }
      }
      return best;
    }

    unique(items) {
      return Array.from(new Set(items.filter(Boolean)));
    }

    getDefaultSuggestions(lang = 'en', limit = 4) {
      return this.unique(this.suggestedQueries[lang] || this.suggestedQueries.en || []).slice(0, limit);
    }

    joinList(items = [], lang = 'en') {
      const values = this.unique(items);
      if (values.length <= 1) return values[0] || '';
      if (values.length === 2) {
        const connector = lang === 'es' ? ' y ' : (lang === 'zh-TW' || lang === 'zh-CN' ? '、' : ' and ');
        return values.join(connector);
      }

      const last = values[values.length - 1];
      const leading = values.slice(0, -1);

      if (lang === 'zh-TW' || lang === 'zh-CN') {
        return `${leading.join('、')}、${last}`;
      }

      const tail = lang === 'es' ? ` y ${last}` : `, and ${last}`;
      return `${leading.join(', ')}${tail}`;
    }

    composeHighlightSentence(summary, lang = 'en') {
      const copy = this.getCopy(lang);
      const items = this.unique([
        ...(summary?.highlights || []),
        ...(summary?.tags || [])
      ]).slice(0, 4);

      if (!items.length) return '';
      return `${copy.sectionHighlightsLead} ${this.joinList(items, lang)}.`;
    }

    buildSectionSuggestions(sectionId, lang = 'en', summary = null) {
      const copy = this.getCopy(lang);
      const title = summary?.title || sectionId;
      const dynamicPrompt = {
        en: `Tell me about the ${title} section`,
        'zh-TW': `告訴我「${title}」這部分的重點`,
        'zh-CN': `告诉我“${title}”这部分的重点`,
        es: `Cuéntame sobre la sección "${title}"`
      };
      const promptCatalog = this.getPromptCatalog(lang);
      const sectionPrompts = promptCatalog[sectionId] || [];

      return this.unique([
        dynamicPrompt[lang] || dynamicPrompt.en,
        ...sectionPrompts.map((prompt) => prompt.query),
        copy.pagePromptAction,
        ...(this.suggestedQueries[lang] || this.suggestedQueries.en || [])
      ]).slice(0, 4);
    }

    getSharedIdlePrompts(summary, lang = 'en') {
      const title = summary?.title || '';
      const prompts = {
        en: [
          { label: 'Ask me anything', question: `Want the quick version of ${title}?`, query: 'Summarize this section' },
          { label: 'Anything I can do?', question: 'Anything I can do for you here?', query: 'Summarize this section' },
          { label: 'Need a hand?', question: 'You can ask me anything about this part.', query: 'Tell me about this section' }
        ],
        'zh-TW': [
          { label: '隨便問我', question: `想快速了解「${title}」嗎？`, query: '總結這個部分' },
          { label: '需要我幫忙嗎？', question: '這裡有什麼想讓我解釋的嗎？', query: '總結這個部分' },
          { label: '我可以幫你', question: '你可以直接問我這部分的內容。', query: '告訴我這個部分的重點' }
        ],
        'zh-CN': [
          { label: '随便问我', question: `想快速了解“${title}”吗？`, query: '总结这个部分' },
          { label: '需要我帮忙吗？', question: '这里有什么想让我解释的吗？', query: '总结这个部分' },
          { label: '我可以帮你', question: '你可以直接问我这部分的内容。', query: '告诉我这个部分的重点' }
        ],
        es: [
          { label: 'Pregúntame algo', question: `Quieres la versión rápida de ${title}?`, query: 'Resume esta sección' },
          { label: 'Puedo ayudar?', question: 'Hay algo de esta parte que quieras que explique?', query: 'Resume esta sección' },
          { label: 'Estoy aquí', question: 'Puedes preguntarme cualquier cosa sobre esta sección.', query: 'Cuéntame sobre esta sección' }
        ]
      };

      return prompts[lang] || prompts.en;
    }

    getPromptCatalog(lang = 'en') {
      const catalog = {
        en: {
          home: [
            { label: 'Start here', question: "Want the quick version of who Jason is?", query: 'Tell me about Jason' },
            { label: 'Did you know?', question: 'Did you know Jason combines IEEM, big data, and hands-on HAECO project work in one story?', query: 'Tell me about Jason' }
          ],
          awards: [
            { label: 'Awards', question: 'This is where the big wins are. Want the short breakdown?', query: 'What awards has Jason won?' },
            { label: 'Did you know?', question: 'Did you know the AWS hackathon result is the headline achievement here?', query: 'Why did the hackathon project win?' }
          ],
          experience: [
            { label: 'Experience', question: 'Want the short version of Jason’s work experience so far?', query: "What is Jason's experience?" },
            { label: 'Did you know?', question: 'HAECO is the main work story in this portfolio. Want the key highlights?', query: 'What did Jason do at HAECO?' }
          ],
          projects: [
            { label: 'Projects', question: 'Not sure where to start? I can point out the most important project first.', query: 'What projects should I look at first?' },
            { label: 'Did you know?', question: 'The Bay Management System is the flagship project here. Want the plain-English version?', query: 'What is the Bay Management System?' }
          ],
          education: [
            { label: 'Education', question: 'Want the short version of Jason’s academic background?', query: "What is Jason's education background?" },
            { label: 'Did you know?', question: 'This section ties engineering, data, and his final-year project together. Want the summary?', query: 'Summarize this section' }
          ],
          skills: [
            { label: 'Skills', question: 'Want the focused breakdown of Jason’s technical and soft skills?', query: "What are Jason's skills?" },
            { label: 'Did you know?', question: 'His skills mix programming, AI tools, and operations thinking. Want the quick version?', query: 'Summarize this section' }
          ],
          contact: [
            { label: 'Contact', question: 'Want the quickest way to send Jason a message?', query: 'How can I contact Jason?' },
            { label: 'Did you know?', question: 'This section now centers on the message form and CV. Want the short version?', query: 'Summarize this section' }
          ],
          overview: [
            { label: 'HAECO Co-op', question: 'Want the quick story of Jason’s five months at HAECO?', query: 'What did Jason do at HAECO?' },
            { label: 'Did you know?', question: 'This whole page is basically the HAECO chapter of the portfolio. Want the summary?', query: 'Summarize this page' }
          ],
          highlights: [
            { label: 'Highlights', question: 'This section has the biggest HAECO moments. Want the short version?', query: 'What did Jason do at HAECO?' },
            { label: 'Did you know?', question: 'The hackathon win, Techathon, and Lean Day all connect here. Want me to tie them together?', query: 'Summarize this section' }
          ],
          timeline: [
            { label: 'Timeline', question: 'Want the internship story month by month, without reading the whole timeline?', query: 'Summarize the timeline section' },
            { label: 'Did you know?', question: 'This is where you can see how the work built up over five months. Want the condensed version?', query: 'Summarize this section' }
          ],
          gallery: [
            { label: 'Gallery', question: 'These photos make more sense with context. Want the story behind them?', query: "What's the story behind these photos?" },
            { label: 'Did you know?', question: 'The gallery ties together hackathon, Techathon, Lean Day, and re:Invent moments.', query: 'Summarize this section' }
          ],
          learnings: [
            { label: 'Takeaways', question: 'Want the main things Jason took away from the internship?', query: 'What did Jason learn from HAECO?' },
            { label: 'Did you know?', question: 'This section is more about growth than tasks. Want the quick read?', query: 'Summarize this section' }
          ],
          award: [
            { label: 'Grand Prize', question: 'Want the simple version of why this project won?', query: 'Why did the hackathon project win?' },
            { label: 'Did you know?', question: 'This page starts with the result, but the real story is how the project solved the bay assignment problem.', query: 'What is the Bay Management System?' }
          ],
          challenge: [
            { label: 'The problem', question: 'Want the bay assignment problem explained without the jargon?', query: 'What was the challenge?' },
            { label: 'Did you know?', question: 'The challenge here is not just scheduling, it is handling constraints and constant changes.', query: 'Summarize this section' }
          ],
          solution: [
            { label: 'The solution', question: 'Want the plain-English explanation of how this system works?', query: 'What is the Bay Management System?' },
            { label: 'Did you know?', question: 'This section is the core of the project. Want the feature-by-feature version?', query: 'What are the key features?' }
          ],
          demo: [
            { label: 'Demo', question: 'Want context before you watch the demo?', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'The three-minute demo was a big part of communicating the product clearly.', query: 'Who made the demo video?' }
          ],
          features: [
            { label: 'Features', question: 'Want the short version of what the product can actually do?', query: 'What are the key features?' },
            { label: 'Did you know?', question: 'This is where the project turns from concept into a usable tool.', query: 'Summarize this section' }
          ],
          details: [
            { label: 'Details', question: 'Want the quick version of the hackathon timeline, requirements, and judging rules?', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'This section gives the competition format, submission rules, and scale at a glance.', query: 'Tell me about this section' }
          ],
          media: [
            { label: 'Impact', question: 'Want the quick version of the interviews and public visibility?', query: 'What impact did the project have?' },
            { label: 'Did you know?', question: 'The project reached re:Invent after the competition. Want that story?', query: 'Tell me about re:Invent' }
          ],
          reflection: [
            { label: 'Reflection', question: 'Want the main takeaways from this project, not just the result?', query: 'What are the main takeaways?' },
            { label: 'Did you know?', question: 'This section explains what the project says about Jason’s way of working.', query: 'Summarize this section' }
          ]
        }
      };

      return catalog[lang] || catalog.en;
    }

    getIdlePromptCatalog(lang = 'en') {
      const catalog = {
        en: {
          default: [
            { label: 'Need a hand?', question: 'Anything here you want me to explain?', query: 'Summarize this section' },
            { label: 'If you want', question: 'I can break this part down for you.', query: 'Summarize this section' },
            { label: 'Did anything stand out?', question: 'If something here caught your eye, ask me about it.', query: 'Tell me about this section' }
          ],
          home: [
            { label: 'Need a hand?', question: 'Want a quick intro to Jason before you keep scrolling?', query: 'Tell me about Jason' },
            { label: 'If you want', question: 'I can give you the short version of this whole page.', query: 'Summarize this page' },
            { label: 'Did you know?', question: 'Did you know Jason’s profile connects HKUST engineering, HAECO experience, and the AWS hackathon win?', query: 'Tell me about Jason' }
          ],
          awards: [
            { label: 'Need a hand?', question: 'Want me to explain which award matters most here?', query: 'What awards has Jason won?' },
            { label: 'If you want', question: 'I can connect these awards back to the hackathon and HAECO story.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'The AWS result is the one most people ask about first.', query: 'Why did the hackathon project win?' }
          ],
          experience: [
            { label: 'Need a hand?', question: 'Want the short version of Jason’s work experience?', query: "What is Jason's experience?" },
            { label: 'If you want', question: 'I can tell you which role had the biggest impact.', query: 'What did Jason do at HAECO?' },
            { label: 'Did you know?', question: 'HAECO is the main experience story behind a lot of the portfolio.', query: 'What did Jason do at HAECO?' }
          ],
          projects: [
            { label: 'Need a hand?', question: 'Want help picking which project to open first?', query: 'What projects should I look at first?' },
            { label: 'If you want', question: 'I can give you the plain-English version of the flagship project.', query: 'What is the Bay Management System?' },
            { label: 'Did you know?', question: 'The Bay Management System is usually the best place to start here.', query: 'What is the Bay Management System?' }
          ],
          education: [
            { label: 'Need a hand?', question: 'Want the short version of Jason’s academic background?', query: "What is Jason's education background?" },
            { label: 'If you want', question: 'I can connect this section to his final-year project and skills.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'This section explains why the portfolio leans so hard into data and systems.', query: 'Summarize this section' }
          ],
          skills: [
            { label: 'Need a hand?', question: 'Want the focused breakdown of Jason’s skills?', query: "What are Jason's skills?" },
            { label: 'If you want', question: 'I can separate the programming, AI, and soft-skill parts for you.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'This section mixes technical tools with operations thinking, not just software skills.', query: 'Summarize this section' }
          ],
          contact: [
            { label: 'Need a hand?', question: 'Need the fastest way to contact Jason?', query: 'How can I contact Jason?' },
            { label: 'If you want', question: 'I can point you to the contact form or the CV.', query: 'How can I contact Jason?' },
            { label: 'Did you know?', question: 'The fastest route here is the on-site message form.', query: 'How can I contact Jason?' }
          ],
          overview: [
            { label: 'Need a hand?', question: 'Want the quick story of Jason’s time at HAECO?', query: 'What did Jason do at HAECO?' },
            { label: 'If you want', question: 'I can turn this page into a 30-second summary.', query: 'Summarize this page' },
            { label: 'Did you know?', question: 'This page ties together the hackathon, Techathon, Lean Day, and internship work.', query: 'Summarize this page' }
          ],
          highlights: [
            { label: 'Need a hand?', question: 'Want me to connect these highlights into one story?', query: 'What did Jason do at HAECO?' },
            { label: 'If you want', question: 'I can explain which highlight matters most and why.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'A lot of the portfolio’s strongest moments all pass through this section.', query: 'Summarize this section' }
          ],
          timeline: [
            { label: 'Need a hand?', question: 'Want the month-by-month story without opening every part?', query: 'Summarize the timeline section' },
            { label: 'If you want', question: 'I can compress this whole timeline into the main milestones.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'This is the best place to see how the internship actually unfolded over time.', query: 'Summarize this section' }
          ],
          gallery: [
            { label: 'Need a hand?', question: 'Want the context behind what you’re seeing in these photos?', query: "What's the story behind these photos?" },
            { label: 'If you want', question: 'I can explain how the gallery connects to the written story.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'These images cover more than one event, not just the hackathon.', query: 'Summarize this section' }
          ],
          learnings: [
            { label: 'Need a hand?', question: 'Want the main takeaways from this part?', query: 'What did Jason learn from HAECO?' },
            { label: 'If you want', question: 'I can turn this section into the short reflective version.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'This section is more about growth and judgment than a task list.', query: 'Summarize this section' }
          ],
          award: [
            { label: 'Need a hand?', question: 'Want the simple reason this project won?', query: 'Why did the hackathon project win?' },
            { label: 'If you want', question: 'I can explain what made the result impressive without the buzzwords.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'The headline result is only half the story, the real value is in the problem it solved.', query: 'What is the Bay Management System?' }
          ],
          challenge: [
            { label: 'Need a hand?', question: 'Want the challenge explained in plain language?', query: 'What was the challenge?' },
            { label: 'If you want', question: 'I can translate the bay assignment problem into a simple example.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'This problem is harder than it looks because it changes in real time.', query: 'Summarize this section' }
          ],
          solution: [
            { label: 'Need a hand?', question: 'Want the simple version of how this system works?', query: 'What is the Bay Management System?' },
            { label: 'If you want', question: 'I can break the solution into problem, method, and output.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'This section is the core of the whole project story.', query: 'What are the key features?' }
          ],
          demo: [
            { label: 'Need a hand?', question: 'Want the context before you watch the demo?', query: 'Summarize this section' },
            { label: 'If you want', question: 'I can tell you what the demo is meant to show.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'The demo helped make the product understandable fast.', query: 'Who made the demo video?' }
          ],
          features: [
            { label: 'Need a hand?', question: 'Want the short version of the most important features?', query: 'What are the key features?' },
            { label: 'If you want', question: 'I can separate the practical features from the nice-to-have ones.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'This is where the project really stops being an idea and starts looking like a product.', query: 'Summarize this section' }
          ],
          details: [
            { label: 'Need a hand?', question: 'Want the hackathon rules, timing, and scale in one quick summary?', query: 'Summarize this section' },
            { label: 'If you want', question: 'I can pull the timeline, requirements, and judging criteria into one short answer.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'This section shows the official competition setup, not just Jason’s project outcome.', query: 'Tell me about this section' }
          ],
          media: [
            { label: 'Need a hand?', question: 'Want the quick story of the interviews and visibility?', query: 'What impact did the project have?' },
            { label: 'If you want', question: 'I can explain why the project kept getting attention after the competition.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'The project made it all the way to re:Invent after the win.', query: 'Tell me about re:Invent' }
          ],
          reflection: [
            { label: 'Need a hand?', question: 'Want the main takeaway from this reflection section?', query: 'What are the main takeaways?' },
            { label: 'If you want', question: 'I can turn this into the short “what this project says about Jason” version.', query: 'Summarize this section' },
            { label: 'Did you know?', question: 'This section matters because it shows judgment, not just output.', query: 'Summarize this section' }
          ]
        }
      };

      return catalog[lang] || catalog.en;
    }

    isSmallTalk(norm) {
      return /^(hi|hello|hey|hola|你好|您好|早安|午安|晚安|thanks|thank you|謝謝|谢谢|多謝|gracias|bye|goodbye|再見|再见|adios)$/.test(norm);
    }

    isUtilityQuery(norm) {
      return /(^time$|^date$|^clock$|what time|current time|time now|what day|what date|today s date|today date|chat stats|conversation time|聊天時間|聊天时间|幾點|几点|現在幾點|现在几点|幾號|几号|日期|時間|时间|qué hora|hora actual|fecha)/.test(norm);
    }

    detectSummaryIntent(norm) {
      if (/(summarize|summary|overview|what is this page about|quick summary|what is this|what am i looking at|what happened here|總結|总结|摘要|概覽|概览|resume|resumen)/.test(norm)) {
        if (/(section|this section|part|here|this area|部分|這個部分|这个部分|呢部分|本部分|seccion)/.test(norm)) {
          return 'section_summary';
        }
        if (/(page|this page|portfolio|頁面|页面|這一頁|这一页|本頁|本页|呢頁|呢页|pagina)/.test(norm)) {
          return 'page_summary';
        }
      }
      return null;
    }

    detectSectionFocusIntent(norm) {
      return /(tell me about this section|tell me about the .+ section|告訴我這個部分的重點|告訴我「.+」這部分的重點|告诉我这个部分的重点|告诉我“.+”这部分的重点|cuentame sobre esta seccion|cuentame sobre la seccion ".+"|cuéntame sobre esta sección|cuéntame sobre la sección ".+")/.test(norm);
    }

    isFollowUp(norm) {
      return /(tell me more|more detail|shorter|short version|technical side|why|how about|what about|expand|再多一點|更多|短一點|短一点|技術面|技术面|mas detalle|mas corto)/.test(norm);
    }

    findEntryById(id) {
      return this.entries.find((entry) => entry.id === id) || null;
    }

    detectDirectIntent(norm) {
      if (/(who are you|what are you|what can you do|what do you do|introduce yourself|who is this bot|who r you|what can u do|what does jase stand for|jase meaning|jase stand for|jase 全名|什麼是 jase|什么是 jase)/.test(norm)) {
        return 'assistant_intro';
      }

      if (/(what did jason do at haeco|tell me about haeco|haeco experience|haeco work|what happened at haeco|what did he do at haeco|what was his role at haeco|what did jason work on at haeco)/.test(norm)) {
        return 'haeco_overview';
      }

      if (/(sf supply chain|sf dhl|dhl partnership|digital intelligence|順豐供應鏈|顺丰供应链)/.test(norm)) {
        return 'sf_supply_chain';
      }

      if (/(bay management|aws hackathon|hackathon project|grand prize|why did .* win|黑客松|黑客松|總冠軍|总冠军)/.test(norm)) {
        return 'hackathon_project';
      }

      if (/(techathon|techathon 2026|lean day|master of ceremony|mc role|司儀|司仪)/.test(norm)) {
        return 'leadership_projects';
      }

      if (/(final year project|fyp|inventory control|畢業專題|毕业专题)/.test(norm)) {
        return 'fyp';
      }

      if (/(available|availability|hire jason|recruit jason|start date|notice period|open to work|招聘|求職|求职)/.test(norm)) {
        return 'availability';
      }

      if (/(resume|cv|curriculum vitae|履歷|履历|簡歷|简历)/.test(norm)) {
        return 'resume';
      }

      if (/(who is jason|tell me about jason|about jason|what is jason about|who is he|tell me about him)/.test(norm)) {
        return 'about_jason';
      }

      if (/(what awards|awards|achievements)/.test(norm)) {
        return 'awards';
      }

      if (/(what are jason s skills|skills|programming languages|ai tools)/.test(norm)) {
        return 'skills';
      }

      if (/(education|academic background|where did jason study|what did jason study|university|degree|graduat)/.test(norm)) {
        return 'education';
      }

      if (/(how can i contact|contact jason|reach jason|get in touch|send a message|email jason)/.test(norm)) {
        return 'contact';
      }

      if (/(what is jason s experience|work experience|experience background|work history|jobs|internships)/.test(norm)) {
        return 'experience';
      }

      return null;
    }

    getEntriesByIds(ids = []) {
      return ids.map((id) => this.findEntryById(id)).filter(Boolean);
    }

    buildDirectResponse(intent, lang, context = {}) {
      const copy = this.getCopy(lang);

      if (intent === 'assistant_intro') {
        const lines = [
          `**${copy.assistantIntroTitle}**`,
          '',
          copy.assistantIntro,
          '',
          copy.assistantFollowup
        ];

        return {
          handled: true,
          text: lines.join('\n'),
          actions: [],
          suggestions: this.getDefaultSuggestions(lang),
          entries: []
        };
      }

      const intentEntries = {
        haeco_overview: ['coop_page_summary', 'coop_highlights_summary', 'coop_duration'],
        sf_supply_chain: ['sf_supply_chain', 'experience_summary'],
        hackathon_project: ['hackathon_page_summary', 'hackathon_award_summary', 'bay_system'],
        leadership_projects: ['techathon_organize', 'lean_day_mc', 'awards_summary'],
        fyp: ['fyp_project', 'education_hkust'],
        availability: ['availability_hiring', 'contact_summary', 'resume_cv'],
        resume: ['resume_cv', 'about_jason', 'experience_summary'],
        about_jason: ['about_jason', 'skills_summary', 'education_summary'],
        awards: ['awards_summary', 'hackathon_prize', 'lean_day_mc'],
        skills: ['skills_summary', 'skills_programming', 'skills_ai'],
        education: ['education_summary', 'education_hkust', 'education_hku'],
        contact: ['contact_summary', 'contact_email', 'resume_cv'],
        experience: ['experience_summary', 'coop_duration', 'hkust_itso']
      };

      const entries = this.getEntriesByIds(intentEntries[intent] || []);
      if (!entries.length) return null;

      return this.composeEntryResponse(entries.map((entry, index) => ({ entry, score: 10 - index })), lang, context);
    }

    getStopwords() {
      if (!this._stopwords) {
        this._stopwords = new Set([
          'tell', 'me', 'about', 'the', 'a', 'an', 'is', 'are', 'was', 'were',
          'what', 'whats', 'who', 'whos', 'how', 'why', 'when', 'where',
          'do', 'does', 'did', 'can', 'could', 'would', 'should', 'please',
          'show', 'give', 'know', 'want', 'like', 'explain', 'question', 'his', 'her', 'their', 'its',
          'of', 'for', 'to', 'in', 'on', 'at', 'and', 'or', 'with', 'from',
          'you', 'your', 'i', 'my', 'we', 'us', 'he', 'she', 'they', 'it',
          'jason', 'de', 'la', 'el', 'los', 'las', 'que', 'es', 'son', 'cual', 'cuales',
          'como', 'sobre', 'y', 'o', 'un', 'una', 'en', 'por', 'para'
        ]);
      }
      return this._stopwords;
    }

    scoreEntry(query, entryIndex, context = {}) {
      const { entry, haystack, tokens } = entryIndex;
      const norm = this.normalize(query);
      const stopwords = this.getStopwords();
      const allTokens = this.unique(this.tokenize(query));
      const meaningful = allTokens.filter((token) => !stopwords.has(token));
      // Filler words ("tell me about...") must not dominate scoring; fall back
      // to the full token list only when the query is nothing but filler.
      const queryTokens = meaningful.length ? meaningful : allTokens;
      const aliases = this.unique([entry.title, ...(entry.aliases || []), ...(entry.keywords || [])]);

      let score = 0;
      const latin = /^[a-z0-9\s]+$/.test(norm);

      aliases.forEach((alias) => {
        const aliasNorm = this.normalize(alias);
        if (!aliasNorm) return;
        if (norm === aliasNorm) {
          score += 5.2;
          return;
        }
        if (stopwords.has(aliasNorm)) return;
        // Very short aliases (like the language "R") must match as whole words,
        // otherwise they substring-match almost any sentence.
        if (aliasNorm.length <= 2) {
          if (new RegExp(`(^|\\s)${aliasNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`).test(norm)) {
            score += 2.7;
          }
          return;
        }
        const containsAlias = /^[a-z0-9\s]+$/.test(aliasNorm)
          ? ` ${norm} `.includes(` ${aliasNorm} `)
          : norm.includes(aliasNorm);
        if (containsAlias) score += aliasNorm.includes(' ') ? 4.2 : 2.7;
      });

      if (haystack.includes(norm) && norm.length >= 8) score += 2.5;
      const explicitMatch = score > 0;

      let overlap = 0;
      let exactHits = 0;
      queryTokens.forEach((token) => {
        const strength = this.tokenMatchStrength(token, tokens);
        if (strength === 1) exactHits++;
        if (strength > 0) {
          overlap += strength;
          score += (token.length >= 6 ? 1.1 : 0.75) * strength;
        }
      });

      // Long questions need direct evidence, not a context bonus on one generic term.
      if (latin && queryTokens.length >= 2 && !explicitMatch &&
          (exactHits < 2 || overlap / queryTokens.length < 0.4)) return 0;

      if (queryTokens.length > 0) {
        score += (overlap / queryTokens.length) * 2.2;
      }

      // Bigram proximity: pairs of adjacent query tokens appearing together
      // in the entry's text are a strong signal of semantic relevance.
      if (queryTokens.length >= 2) {
        let bigramHits = 0;
        for (let i = 0; i < queryTokens.length - 1; i++) {
          const bigram = queryTokens[i] + ' ' + queryTokens[i + 1];
          if (haystack.includes(bigram)) {
            bigramHits++;
            score += 1.8;
          }
        }
        if (queryTokens.length >= 3 && bigramHits >= 2) {
          // Multiple adjacent pairs matching = very strong signal
          score += 1.4;
        }
      }

      // Order bonus: tokens that appear in the entry in the same order
      // as the query get an extra weight (natural language proximity)
      if (queryTokens.length >= 2 && overlap > 0) {
        const indices = queryTokens
          .map((token) => tokens.indexOf(token))
          .filter((idx) => idx >= 0);
        if (indices.length >= 2) {
          let orderedPairs = 0;
          for (let i = 0; i < indices.length - 1; i++) {
            if (indices[i] < indices[i + 1]) orderedPairs++;
          }
          score += (orderedPairs / (indices.length - 1)) * 1.2;
        }
      }

      // No text relevance means no answer: context and priority bonuses must
      // never push an unrelated entry past the confidence gate on their own.
      if (score === 0) return 0;

      if (entry.page === context.currentPage) score += 0.7;
      if (entry.section === context.currentSectionId) score += 1.1;

      if (context.summaryIntent === 'section_summary' && entry.type === 'section_summary') score += 1.5;
      if (context.summaryIntent === 'page_summary' && entry.type === 'page_summary') score += 1.5;

      if (context.lastEntries?.length) {
        const lastIds = new Set(context.lastEntries.map((item) => item.id));
        if (lastIds.has(entry.id)) score += 1.2;
        if ((entry.related || []).some((id) => lastIds.has(id))) score += 0.9;
      }

      if (entry.priority) score += Math.min(entry.priority / 20, 0.6);

      return score;
    }

    retrieveEntries(query, context = {}) {
      this.entryIndex ||= this.entries.map(entry => {
        const text = [
          entry.title, entry.summary_short, entry.summary_long,
          ...(entry.facts || []), ...(entry.keywords || []), ...(entry.aliases || [])
        ].join(' ');
        return { entry, haystack: this.normalize(text), tokens: this.tokenize(text) };
      });
      return this.entryIndex
        .map((entryIndex) => ({
          entry: entryIndex.entry,
          score: this.scoreEntry(query, entryIndex, context)
        }))
        .filter((item) => item.score > 1.2)
        .sort((a, b) => b.score - a.score)
        .slice(0, 4);
    }

    focusMatches(matches = []) {
      if (matches.length <= 1) return matches;
      const leadScore = matches[0].score;
      // A low absolute cutoff protects broad queries, while the relative cutoff
      // stops a very strong exact/alias match from importing unrelated facts.
      const cutoff = Math.max(1.8, leadScore * 0.45);
      return [matches[0], ...matches.slice(1).filter((item) => item.score >= cutoff)].slice(0, 3);
    }

    buildActions(entries, lang) {
      const copy = this.getCopy(lang);
      return this.unique(entries.map((entry, index) => {
        if (!entry?.url) return null;
        return {
          text: `${index === 0 ? copy.openSection : copy.relatedLinks}: ${entry.title}`,
          link: entry.url
        };
      })).slice(0, 2);
    }

    buildSuggestions(entries, lang, context = {}) {
      const suggestions = [];
      if (lang === 'en') {
        entries.forEach((entry) => {
          (entry.followups || []).forEach((question) => suggestions.push(question));
        });
      }

      if (context.currentSectionId) {
        suggestions.push(this.getCopy(lang).promptAction);
      }
      suggestions.push(this.getCopy(lang).pagePromptAction);

      const defaults = this.suggestedQueries[lang] || this.suggestedQueries.en || [];
      defaults.forEach((question) => suggestions.push(question));

      return this.unique(suggestions).slice(0, 4);
    }

    composeSectionFocusResponse(sectionId, lang, context = {}) {
      if (!sectionId) return null;

      const matches = this.entries
        .filter((entry) => entry.page === context.currentPage && entry.section === sectionId)
        .sort((a, b) => (b.priority || 0) - (a.priority || 0))
        .slice(0, 3)
        .map((entry, index) => ({ entry, score: 10 - index }));

      if (!matches.length) {
        return this.composeSectionSummary(sectionId, lang, context.mode || 'normal');
      }

      return this.composeEntryResponse(matches, lang, context);
    }

    softmax(scores, temperature = 1.6) {
      if (!scores.length) return [];
      const max = Math.max(...scores);
      const exps = scores.map((score) => Math.exp((score - max) / temperature));
      const total = exps.reduce((sum, value) => sum + value, 0) || 1;
      return exps.map((value) => value / total);
    }

    composeEntryResponse(matches, lang, context = {}) {
      const lead = matches[0]?.entry;
      if (!lead) return { handled: false };
      const entries = [lead];
      const mode = context.mode || 'short';
      const curated = this.portfolioEvidenceReply(lead.id, '', lang, mode);
      if (curated) return { ...curated, handled: true, entries };

      const copy = this.getCopy(lang);
      if (lang !== 'en') {
        if (!lead.url) return { handled: false };
        const open = {
          'zh-TW': '我未搵到直接回答呢條問題嘅資料。你可以睇呢個相關部分。',
          'zh-CN': '我没找到能直接回答这个问题的资料。你可以查看这个相关部分。',
          es: 'No encontré datos que respondan directamente. Puedes consultar esta sección relacionada.'
        };
        return {
          handled: true,
          unanswered: true,
          text: open[lang] || copy.noMatch,
          actions: [{ text: copy.openSection, link: lead.url }],
          suggestions: this.buildSuggestions(entries, lang, context),
          entries
        };
      }

      const summary = lead.summary_short || lead.summary_long || lead.title;
      const lines = [summary];
      if (mode === 'detailed') {
        const terms = this.tokenize(context.query || '').filter(term => !this.getStopwords().has(term));
        const facts = this.unique(lead.facts || [])
          .filter(fact => !this.normalize(summary).includes(this.normalize(fact)))
          .map(fact => ({ fact, hits: terms.filter(term => this.tokenize(fact).includes(term)).length }))
          .sort((a, b) => b.hits - a.hits)
          .slice(0, 3);
        if (facts.length) lines.push('', ...facts.map(({ fact }) => '- ' + fact));
        else if (lead.summary_long && lead.summary_long !== summary) lines[0] = lead.summary_long;
      }
      return {
        handled: true,
        text: lines.join('\n'),
        actions: this.buildActions(entries, lang),
        suggestions: this.buildSuggestions(entries, lang, context),
        confidence: this.softmax(matches.map(item => item.score))[0] || 0,
        topic: lead.id,
        entries
      };
    }

    composeSectionSummary(sectionId, lang, mode = 'normal') {
      if (!this.domContext) return null;
      const copy = this.getCopy(lang);
      const summary = this.domContext.buildSectionSummary(sectionId, mode);
      if (!summary) return null;

      const lines = [];
      lines.push(`**${summary.title || sectionId}**`);
      lines.push('');
      lines.push(copy.sectionSummaryLead);
      const fallbackSummary = this.composeHighlightSentence(summary, lang);

      if (summary.paragraphs.length) {
        lines.push('');
        lines.push(summary.paragraphs[0]);
      } else if (fallbackSummary) {
        lines.push('');
        lines.push(fallbackSummary);
      }

      if (mode !== 'short' && summary.paragraphs[1]) {
        lines.push('');
        lines.push(summary.paragraphs[1]);
      }

      if (summary.cards?.length) {
        summary.cards.forEach((card) => {
          lines.push('');
          lines.push(`**${card.title}**`);

          if (card.degree) {
            lines.push(card.degree);
          }

          if (card.period) {
            lines.push(card.period);
          }

          card.details
            .slice(0, mode === 'short' ? 1 : 2)
            .forEach((detail) => lines.push(`- ${detail.text}`));
        });
      }

      if (summary.highlights.length && !summary.cards?.length) {
        lines.push('');
        lines.push(`**${copy.keyPoints}**`);
        summary.highlights.forEach((item) => lines.push(`- ${item}`));
      }

      lines.push('');
      lines.push(copy.basedOnCurrentSection);

      return {
        handled: true,
        text: lines.join('\n'),
        actions: summary.url ? [{ text: `${copy.openSection}: ${summary.title || sectionId}`, link: summary.url }] : [],
        suggestions: this.buildSectionSuggestions(sectionId, lang, summary),
        entries: []
      };
    }

    composePageSummary(lang, mode = 'normal') {
      if (!this.domContext) return null;
      const copy = this.getCopy(lang);
      const summary = this.domContext.buildPageSummary(mode);
      if (!summary) return null;

      const lines = [];
      lines.push(`**${copy.pageSummary}: ${summary.title}**`);
      lines.push('');

      if (summary.paragraphs.length) {
        lines.push(summary.paragraphs[0]);
      }

      if (mode !== 'short' && summary.paragraphs[1]) {
        lines.push('');
        lines.push(summary.paragraphs[1]);
      }

      if (summary.highlights.length) {
        lines.push('');
        lines.push(`**${copy.keyPoints}**`);
        summary.highlights.forEach((item) => lines.push(`- ${item}`));
      }

      lines.push('');
      lines.push(copy.basedOnCurrentPage);

      return {
        handled: true,
        text: lines.join('\n'),
        actions: summary.url ? [{ text: `${copy.openPage}: ${summary.title}`, link: summary.url }] : [],
        suggestions: this.unique(this.suggestedQueries[lang] || this.suggestedQueries.en || []).slice(0, 4),
        entries: []
      };
    }

    respond({ message, lang = 'en', currentPage, currentSectionId, requestedMode } = {}) {
      const norm = this.normalize(message);
      if (!norm || this.isSmallTalk(norm) || this.isUtilityQuery(norm)) return null;

      const mode = this.answerMode(message, requestedMode);
      const summaryIntent = this.detectSummaryIntent(norm);
      const sectionFocusIntent = this.detectSectionFocusIntent(norm);
      const directIntent = this.detectDirectIntent(norm);

      if (directIntent) {
        const directResponse = this.buildDirectResponse(directIntent, lang, {
          mode,
          summaryIntent,
          currentPage,
          currentSectionId,
          lastEntries: this.isFollowUp(norm) ? this.memory.lastEntries : []
        });
        if (directResponse) {
          this.memory.lastEntries = directResponse.entries || [];
          this.memory.lastMode = mode;
          this.memory.lastQuery = message;
          this.memory.lastSectionId = currentSectionId || null;
          return directResponse;
        }
      }

      if (summaryIntent === 'section_summary' && currentSectionId) {
        const response = this.composeSectionSummary(currentSectionId, lang, mode);
        if (response) {
          this.memory.lastEntries = [];
          this.memory.lastMode = mode;
          this.memory.lastQuery = message;
          this.memory.lastSectionId = currentSectionId;
          return response;
        }
      }

      if (sectionFocusIntent && currentSectionId) {
        if (lang !== 'en') {
          const response = this.composeSectionSummary(currentSectionId, lang, mode);
          if (response) {
            this.memory.lastEntries = [];
            this.memory.lastMode = mode;
            this.memory.lastQuery = message;
            this.memory.lastSectionId = currentSectionId;
            return response;
          }
        }

        const response = this.composeSectionFocusResponse(currentSectionId, lang, {
          mode,
          summaryIntent,
          currentPage,
          currentSectionId,
          lastEntries: this.isFollowUp(norm) ? this.memory.lastEntries : []
        });
        if (response) {
          this.memory.lastEntries = response.entries || [];
          this.memory.lastMode = mode;
          this.memory.lastQuery = message;
          this.memory.lastSectionId = currentSectionId;
          return response;
        }
      }

      if (summaryIntent === 'page_summary') {
        const response = this.composePageSummary(lang, mode);
        if (response) {
          this.memory.lastEntries = [];
          this.memory.lastMode = mode;
          this.memory.lastQuery = message;
          this.memory.lastSectionId = currentSectionId || null;
          return response;
        }
      }

      const context = {
        mode, query: norm,
        summaryIntent,
        currentPage,
        currentSectionId,
        lastEntries: this.isFollowUp(norm) ? this.memory.lastEntries : []
      };
      const matches = this.retrieveEntries(message, context);

      // Confidence gate: when the best match is below threshold, try broader
      // retrieval with relaxed scoring before falling back to the legacy handler.
      if (!matches.length || matches[0].score < 1.8) {
        // Try section summary if query references "this" / "here" / the section
        if (currentSectionId && /(this|here|section|部分|這裡|这里|seccion)/.test(norm)) {
          const sectionResponse = this.composeSectionSummary(currentSectionId, lang, mode);
          if (sectionResponse) {
            this.memory.lastEntries = [];
            this.memory.lastMode = mode;
            this.memory.lastQuery = message;
            this.memory.lastSectionId = currentSectionId;
            return sectionResponse;
          }
        }
        // Try page summary for portfolio-level questions
        if (/(page|portfolio|site|website|頁面|页面|pagina|sitio)/.test(norm)) {
          const pageResponse = this.composePageSummary(lang, mode);
          if (pageResponse) {
            this.memory.lastEntries = [];
            this.memory.lastMode = mode;
            this.memory.lastQuery = message;
            this.memory.lastSectionId = currentSectionId || null;
            return pageResponse;
          }
        }
        // Try context-aware re-query — if user was looking at a section, summarize it
        if (currentSectionId && matches.length && matches[0].score > 0.8) {
          const weakResponse = this.composeEntryResponse(matches.slice(0, 2), lang, context);
          if (weakResponse) {
            weakResponse.suggestions = (weakResponse.suggestions || []).concat(
              this.getDefaultSuggestions(lang, 2)
            ).slice(0, 4);
            this.memory.lastEntries = weakResponse.entries || [];
            this.memory.lastMode = mode;
            this.memory.lastQuery = message;
            this.memory.lastSectionId = currentSectionId || null;
            return weakResponse;
          }
        }
        // Nothing worked — let the legacy handler try
        return { handled: false };
      }

      const response = this.composeEntryResponse(this.focusMatches(matches), lang, context);
      this.memory.lastEntries = response.entries || [];
      this.memory.lastMode = mode;
      this.memory.lastQuery = message;
      this.memory.lastSectionId = currentSectionId || null;
      return response;
    }

    getSectionPrompt({ sectionId, lang = 'en', mode = 'default', cycle = 0 } = {}) {
      if (!sectionId) return null;

      const copy = this.getCopy(lang);
      const summary = this.domContext.buildSectionSummary(sectionId, 'short');
      if (!summary?.title) return null;

      const promptCatalog = mode === 'idle' ? this.getIdlePromptCatalog(lang) : this.getPromptCatalog(lang);
      const baseVariants = promptCatalog[sectionId] || promptCatalog.default || promptCatalog.home || [];
      const variants = mode === 'idle'
        ? [...baseVariants, ...this.getSharedIdlePrompts(summary, lang)]
        : baseVariants;
      const pool = variants.length ? variants : [{
        label: summary.title,
        question: `${copy.promptQuestion} ${summary.title}?`,
        query: lang === 'en' ? 'Summarize this section' : copy.promptAction
      }];
      const base = sectionId.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
      const index = Math.abs(base + cycle) % pool.length;
      const variant = pool[index];

      return {
        label: variant.label || summary.title,
        question: variant.question || `${copy.promptQuestion} ${summary.title}?`,
        query: variant.query || (lang === 'en' ? 'Summarize this section' : copy.promptAction)
      };
    }

    getAutocompleteSuggestions({ input, lang = 'en', currentSectionId } = {}) {
      const norm = this.normalize(input);
      if (!norm || norm.length < 2) return [];

      const suggestions = [];

      (this.suggestedQueries[lang] || this.suggestedQueries.en || []).forEach((question) => {
        if (this.normalize(question).includes(norm)) suggestions.push(question);
      });

      this.entries.forEach((entry) => {
        const candidates = [entry.title, ...(entry.followups || []), ...(entry.aliases || [])];
        candidates.forEach((candidate) => {
          if (this.normalize(candidate).includes(norm)) suggestions.push(candidate);
        });
      });

      if ('summarize this page'.includes(norm) || /summ|page|section|頁|页|摘要|resum/.test(norm)) {
        suggestions.push(this.getCopy(lang).pagePromptAction);
        if (currentSectionId) suggestions.push(this.getCopy(lang).promptAction);
      }

      return this.unique(suggestions).slice(0, 6);
    }
  }

  window.PortfolioDomContext = PortfolioDomContext;
  window.JasonAssistantEngine = JasonAssistantEngine;
})();
