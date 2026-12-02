(function () {
  const en = (text) => text;
  const zh = (text) => text;

  window.JASE_STORY = {
    version: 2,
    ui: {
      en: {
        back: 'Portfolio', voiceOff: 'Voice off', voiceOn: 'Voice on', map: 'Story map',
        local: 'Local story engine', listening: 'Ready', speaking: 'Speaking', thinking: 'Routing',
        guide: 'Guide me', browse: 'Browse myself', pause: 'Pause story', resume: 'Resume story',
        next: 'Next chapter', returnStory: 'Return to the story', openEvidence: 'Open evidence',
        current: 'Current', upcoming: 'Upcoming', branch: 'Interruption', ruleBased: 'Rule-based now.',
        aliveLater: 'Alive Mode and its optional local model arrive after this Lab is accepted.',
        directLine: 'DIRECT LINE TO JASON', name: 'Name', email: 'Email', visitor: 'You are',
        organisation: 'Organisation', message: 'Message', send: 'Send to Jason',
        routeNone: 'No route selected', routeLabel: 'Route', paused: 'Story paused',
        inputPlaceholder: 'Interrupt or ask about Jason...', purposeQuestion: 'What would make this visit useful?',
        mapIntro: 'JASE changes the sequence to match your purpose. Interruptions become short branches, then return here.',
        contactTitle: 'Continue the conversation.',
        contactIntro: 'Your message is sent here without taking you away from JASE.',
        sending: 'Sending your message...', sent: 'Message sent. You can stay here or continue exploring.',
        sendError: 'The message could not be sent. Please try again.', required: 'Please add your name, email and message.',
        voiceUnavailable: 'This browser has no matching voice. Captions remain on.', aliveMode: 'Alive mode',
        aliveAvailable: 'Alive Mode is optional on suitable devices and keeps questions on this device.',
        aliveActive: 'Alive Mode active.', aliveActiveBody: 'Natural interruptions use the local model; verified evidence still controls every card.',
        unknown: "I do not have verified evidence for that yet. Ask about Jason's AWS, HAECO, SF Supply Chain, skills, leadership, CV or availability.",
        aiAssistedReply: 'AI-assisted reply.',
        noWebgl: 'WebGL unavailable — using the lightweight visual mode.'
      },
      'zh-TW': {
        back: '返作品集', voiceOff: '語音已關', voiceOn: '語音已開', map: '故事地圖',
        local: '本機故事引擎', listening: '準備好', speaking: '講緊', thinking: '揀緊路線',
        guide: '帶我睇', browse: '我自己睇', pause: '暫停故事', resume: '繼續故事',
        next: '下一章', returnStory: '返去原本故事', openEvidence: '睇相關內容',
        current: '而家', upcoming: '之後', branch: '問題分支', ruleBased: '而家用緊規則式引擎。',
        aliveLater: 'Lab 獲確認後，才加入可選擇下載本機模型的 Alive Mode。',
        directLine: '直接聯絡 JASON', name: '姓名', email: '電郵', visitor: '你的身份',
        organisation: '機構', message: '訊息', send: '傳送給 Jason',
        routeNone: '尚未選擇路線', routeLabel: '路線', paused: '故事已暫停',
        inputPlaceholder: '隨時打斷，或者問 JASE 關於 Jason…', purposeQuestion: '今次嚟到，你最想了解啲乜？',
        mapIntro: 'JASE 會按你嘅目的改變章節次序。你中途發問時，我會開一條短分支，答完再返去原本路線。',
        contactTitle: '繼續這段對話。',
        contactIntro: '訊息會直接喺呢度傳送，你唔使離開 JASE。',
        sending: '傳送緊訊息…', sent: '訊息已傳送。你可以留喺呢度或者繼續睇。',
        sendError: '暫時傳送唔到，請再試一次。', required: '請填寫姓名、電郵同訊息。',
        voiceUnavailable: '瀏覽器沒有合適語音，字幕仍會保持顯示。', aliveMode: 'Alive 模式',
        aliveAvailable: '合適裝置可選擇啟用 Alive Mode，問題只會在這部裝置處理。',
        aliveActive: 'Alive Mode 已啟用。', aliveActiveBody: '自然語句交由本機模型理解；所有資料卡仍由已核實實證控制。',
        unknown: '呢一點暫時冇已核實資料。你可以問我 Jason 嘅 AWS、HAECO、順豐供應鏈、技能、領導、履歷或者求職安排。',
        aiAssistedReply: 'AI 輔助回覆。',
        noWebgl: '呢部裝置用唔到 WebGL，已經轉去輕量視覺模式。'
      }
    },
    intro: {
      en: en('I’m JASE. I can guide you through Jason’s projects and work experience.'),
      'zh-TW': zh('我係 JASE，可以帶你睇 Jason 嘅項目同工作經驗。')
    },
    purposePrompt: {
      en: en('What would you like to see first?'),
      'zh-TW': zh('你想先了解邊一方面？')
    },
    depthPrompt: {
      en: 'How much time would you like me to use for this route?',
      'zh-TW': '明白。你想我用幾多時間，帶你睇最相關嘅實證？',
      'zh-CN': '明白。你希望我用多长时间，带你看最相关的资料？',
      es: 'Entendido. ¿Cuánto tiempo quieres dedicar a esta ruta?'
    },
    depths: [
      { id: 'quick', label: { en: 'Quick scan · 2–3 min', 'zh-TW': '快速重點 · 2–3 分鐘', 'zh-CN': '快速重点 · 2–3 分钟', es: 'Resumen · 2–3 min' } },
      { id: 'guided', label: { en: 'Guided story · 4–5 min', 'zh-TW': '完整導覽 · 4–5 分鐘', 'zh-CN': '完整导览 · 4–5 分钟', es: 'Historia guiada · 4–5 min' } },
      { id: 'deep', label: { en: 'Deep dive · 6–8 min', 'zh-TW': '深入了解 · 6–8 分鐘', 'zh-CN': '深入了解 · 6–8 分钟', es: 'En profundidad · 6–8 min' } }
    ],
    purposes: [
      { id: 'hiring', label: { en: 'Recruiter overview', 'zh-TW': '招聘概覽' }, purpose: 'job', visitor: 'recruiter' },
      { id: 'technical', label: { en: 'Show me technical depth', 'zh-TW': '我想睇技術深度' }, purpose: 'projects', visitor: 'industry' },
      { id: 'operations', label: { en: 'Show me business impact', 'zh-TW': '我想睇商業同營運影響' }, purpose: 'collaboration', visitor: 'industry' },
      { id: 'personal', label: { en: 'I want to know Jason', 'zh-TW': '我想了解 Jason 呢個人' }, purpose: 'networking', visitor: '' },
      { id: 'explore', label: { en: 'Surprise me', 'zh-TW': '畀我一條驚喜路線' }, purpose: 'discussion', visitor: '' }
    ],
    routes: {
      hiring: ['aws-project', 'sf', 'inventory', 'itso', 'profile', 'contact'],
      technical: ['aws', 'aws-project', 'aws-team', 'haeco-system', 'sf', 'skills', 'synthesis', 'contact'],
      operations: ['profile', 'haeco', 'aws-project', 'aws-team', 'aws-impact', 'sf', 'operations', 'contact'],
      personal: ['profile', 'origin', 'haeco', 'leadership', 'synthesis', 'contact'],
      explore: ['profile', 'aws', 'aws-project', 'aws-team', 'haeco', 'sf', 'contact']
    },
    routeLabels: {
      hiring: { en: 'Recruiter overview', 'zh-TW': '招聘概覽' },
      technical: { en: 'Technical lens', 'zh-TW': '技術視角' },
      operations: { en: 'Operations lens', 'zh-TW': '營運視角' },
      personal: { en: 'Personal lens', 'zh-TW': '個人故事' },
      explore: { en: 'Curated highlights', 'zh-TW': '精選亮點' }
    },
    tones: {
      welcome: ['#78dcff', '#3277ae', '#c7e4f4', '#d5ad6d', '#56d6c5'],
      profile: ['#61d8c5', '#6cc7ed', '#dcecf4', '#3f79a4', '#d4b875'],
      aws: ['#e3b46f', '#76c8ea', '#2f6f9f', '#d8edf5', '#69d5c4'],
      haeco: ['#77d7f3', '#397eb5', '#b9d8e9', '#5ccdbf', '#c69d60'],
      sf: ['#d9bd78', '#6fcbd5', '#3b789f', '#d6eaf3', '#5cd2b7'],
      human: ['#d7e8f1', '#c7a66a', '#5d9fc4', '#65d1c1', '#91bdd5'],
      contact: ['#e1c37c', '#79cde5', '#3e78a8', '#d8ecf5', '#63d3b7']
    },
    nodes: {
      profile: {
        chapter: { en: 'PROFILE', 'zh-TW': '個人資料' },
        title: { en: 'Education and CV', 'zh-TW': '學歷及履歷' },
        narration: {
          en: en('Jason is a final-year HKUST Industrial Engineering and Engineering Management student. He expects to graduate in January 2027 and has hands-on experience in AI development, automation and enterprise IT.'),
          'zh-TW': zh('Jason 係香港科技大學工業工程及工程管理嘅應屆學生，預計 2027 年 1 月畢業。佢有 AI 開發、自動化同企業 IT 嘅實務經驗。')
        },
        card: {
          media: {
            image: 'assets/images/CV/Me.webp',
            alt: { en: 'Jason Au-Yeung at an AWS event', 'zh-TW': 'Jason Au-Yeung 喺 AWS 活動現場' },
            position: '50% 38%'
          },
          eyebrow: { en: 'PROFILE', 'zh-TW': '個人定位' },
          title: { en: 'HKUST Industrial Engineering and Engineering Management', 'zh-TW': '香港科技大學工業工程及工程管理' },
          body: { en: 'Jason’s CV includes his education, work history and selected projects.', 'zh-TW': '履歷載有 Jason 嘅學歷、工作經驗及重點項目。' },
          metrics: [
            [{ en: 'Jan 2027', 'zh-TW': '2027 年 1 月' }, { en: 'Expected graduation', 'zh-TW': '預計畢業' }],
            [{ en: 'IEEM', 'zh-TW': 'IEEM' }, { en: 'HKUST engineering', 'zh-TW': '科大工程' }]
          ],
          link: 'index.html#resume'
        }, tone: 'profile'
      },
      origin: {
        chapter: { en: '02 / HOW HE THINKS', 'zh-TW': '02 / 思考方式' },
        title: { en: 'Start with the workflow.', 'zh-TW': '先理解工作流程。' },
        narration: {
          en: en("Industrial engineering taught Jason to look beyond a model or interface. He starts with the workflow: who decides, where information breaks, and what a useful system must change."),
          'zh-TW': zh('工業工程令 Jason 唔會淨係睇模型或者介面。佢會先睇工作流程：邊個要做決定、資訊喺邊度斷開，同埋一個有用嘅系統真正要改變啲乜。')
        },
        card: {
          media: {
            logo: 'assets/images/logos/hkust-logo.png',
            logoAlt: { en: 'HKUST', 'zh-TW': '香港科技大學' }
          },
          eyebrow: { en: 'MINDSET', 'zh-TW': '思維' },
          title: { en: 'System first. Technology second.', 'zh-TW': '先看系統，再選技術。' },
          body: { en: 'Operations, data and human adoption are treated as one design problem.', 'zh-TW': '把營運、數據與人的採用視為同一個設計問題。' },
          metrics: [[{ en: '3 lenses', 'zh-TW': '3 個視角' }, { en: 'People · process · technology', 'zh-TW': '人 · 流程 · 技術' }]],
          link: 'index.html#skills'
        }, tone: 'human'
      },
      aws: {
        chapter: { en: '02 / PROOF UNDER PRESSURE', 'zh-TW': '02 / 壓力下的實證' },
        title: { en: 'Fourteen days. One winning system.', 'zh-TW': '十四天，完成一個冠軍系統。' },
        narration: {
          en: en('At AWS AI Hackathon Hong Kong 2025, Jason’s team built a web prototype in fourteen days to support aircraft maintenance scheduling at a 23-bay HAECO facility. The team won the Grand Prize in a competition with 130+ teams.'),
          'zh-TW': zh('喺 AWS AI Hackathon Hong Kong 2025，Jason 嘅團隊用十四日開發網頁原型，支援 HAECO 一個有 23 個機位嘅設施編排飛機維修。賽事有超過 130 支隊伍參加，Jason 嘅團隊獲得總冠軍。')
        },
        card: {
          media: {
            image: 'assets/images/hackathon/13.webp',
            logo: 'assets/images/logos/aws-logo.png',
            alt: { en: 'Jason and the HAECO Bay Management System team receiving their awards', 'zh-TW': 'Jason 同 HAECO Bay Management System 團隊領獎' },
            logoAlt: { en: 'AWS', 'zh-TW': 'AWS' },
            position: '50% 42%'
          },
          eyebrow: { en: 'AWS AI HACKATHON', 'zh-TW': 'AWS AI 黑客松' },
          title: { en: 'From operational problem to a judged prototype.', 'zh-TW': '從營運問題，到可被評審的原型。' },
          body: { en: 'A rapid build shaped around aircraft-bay planning and decision support.', 'zh-TW': '圍繞飛機維修機位規劃與決策支援的快速建設。' },
          metrics: [
            [{ en: 'Grand Prize', 'zh-TW': '總冠軍' }, { en: 'AWS AI Hackathon HK 2025', 'zh-TW': 'AWS AI Hackathon HK 2025' }],
            [{ en: '14 days', 'zh-TW': '14 天' }, { en: 'Build window', 'zh-TW': '開發時間' }],
            [{ en: '130+', 'zh-TW': '130+' }, { en: 'Competing teams', 'zh-TW': '參賽隊伍' }]
          ],
          link: 'hackathon.html'
        }, tone: 'aws'
      },
      'aws-project': {
        chapter: { en: 'AVIATION PLANNING', 'zh-TW': '航空維修規劃', 'zh-CN': '航空维修规划', es: 'PLANIFICACIÓN AERONÁUTICA' },
        title: { en: 'HAECO Bay Management System', 'zh-TW': 'HAECO 機位管理系統', 'zh-CN': 'HAECO 机位管理系统', es: 'Sistema de gestión de posiciones de HAECO' },
        narration: {
          en: en('Jason helped build a web prototype to assign aircraft to maintenance bays at a 23-bay HAECO facility. He contributed to constraint-based allocation, operating-cost reports, utilisation dashboards and data exports. The team won the Grand Prize at AWS AI Hackathon Hong Kong 2025.'),
          'zh-TW': zh('Jason 參與開發網頁原型，為 HAECO 一個有 23 個機位嘅維修設施編排飛機機位。佢參與開發按限制條件分配機位、營運成本報表、使用率儀表板同數據匯出功能。團隊喺 2025 年 AWS AI Hackathon 香港賽事獲得總冠軍。'),
          'zh-CN': 'Jason 参与开发了一个网页原型，为 HAECO 一处有 23 个机位的维修设施分配飞机机位。他参与开发了基于约束的分配、运营成本报告、利用率看板和数据导出功能。团队在 2025 年 AWS AI Hackathon 香港赛事中获得总冠军。',
          es: 'Jason ayudó a crear un prototipo web para asignar aeronaves a 23 posiciones de mantenimiento de HAECO. Contribuyó a la asignación con restricciones, los informes de costes operativos, los paneles de utilización y las exportaciones. El equipo ganó el Gran Premio en AWS AI Hackathon Hong Kong 2025.'
        },
        card: {
          media: { image: 'assets/images/hackathon/14.webp', logo: 'assets/images/logos/aws-logo.png', alt: { en: 'HAECO Bay Management System interface', 'zh-TW': 'HAECO Bay Management System 介面', 'zh-CN': 'HAECO Bay Management System 界面', es: 'Interfaz de HAECO Bay Management System' }, logoAlt: { en: 'AWS', 'zh-TW': 'AWS', 'zh-CN': 'AWS', es: 'AWS' }, position: '22% 58%' },
          eyebrow: { en: 'HAECO BAY MANAGEMENT', 'zh-TW': 'HAECO 機位管理', 'zh-CN': 'HAECO 机位管理', es: 'GESTIÓN DE ESPACIOS HAECO' },
          title: { en: 'Aircraft maintenance bay allocation', 'zh-TW': '飛機維修機位分配', 'zh-CN': '飞机维修机位分配', es: 'Asignación de posiciones de mantenimiento' },
          body: { en: 'The prototype compared feasible bay assignments and showed utilization and operating costs.', 'zh-TW': '原型可比較可行機位方案，並顯示使用率同營運成本。', 'zh-CN': '原型可比较可行的机位分配方案，并显示利用率与运营成本。', es: 'El prototipo comparaba asignaciones viables y mostraba la utilización y los costes operativos.' },
          metrics: [
            [{ en: '14 days', 'zh-TW': '14 日', 'zh-CN': '14 天', es: '14 días' }, { en: 'Concept to live demo', 'zh-TW': '由構思到現場示範', 'zh-CN': '从构思到现场演示', es: 'Del concepto a la demo' }],
            [{ en: '23 bays', 'zh-TW': '23 個機位', 'zh-CN': '23 个机位', es: '23 posiciones' }, { en: 'Maintenance facility', 'zh-TW': '維修設施', 'zh-CN': '维修设施', es: 'Instalación de mantenimiento' }]
          ],
          link: 'hackathon.html#solution'
        }, tone: 'aws'
      },
      'aws-team': {
        chapter: { en: '04 / TEAM HAECO', 'zh-TW': '04 / HAECO 團隊', 'zh-CN': '04 / HAECO 团队', es: '04 / EQUIPO HAECO' },
        title: { en: 'Four roles, one operational story.', 'zh-TW': '四個角色，砌成一個完整方案。', 'zh-CN': '四个角色，组成一个完整方案。', es: 'Cuatro funciones, una historia operativa.' },
        narration: {
          en: en('Team HAECO combined four distinct lenses. Jason connected solution architecture, core development, system integration and the live demo. Derek strengthened testing, debugging, documentation and QA. Peter grounded the build in business requirements and workflow feasibility. Sahil brought maintenance expertise, data realities and operational constraints.'),
          'zh-TW': zh('Team HAECO 將四種視角放埋一齊。Jason 負責方案架構、核心開發、系統整合同現場示範；Derek 集中測試、除錯、文件同 QA；Peter 將商業需求、使用情境同流程可行性帶入方案；Sahil 就提供維修專業、真實數據同現場限制。'),
          'zh-CN': 'Team HAECO 汇集四种视角。Jason 负责方案架构、核心开发、系统集成和现场演示；Derek 负责测试、调试、文档和 QA；Peter 负责商业需求、使用场景和流程可行性；Sahil 提供维修专业知识、真实数据和运营限制。',
          es: 'Team HAECO reunió cuatro perspectivas. Jason conectó arquitectura, desarrollo, integración y demo; Derek reforzó pruebas, depuración y documentación; Peter aportó requisitos y viabilidad; Sahil añadió experiencia de mantenimiento, datos y restricciones reales.'
        },
        card: {
          media: { image: 'assets/images/hackathon/13.webp', logo: 'assets/images/logos/haeco-logo.png', alt: { en: 'Team HAECO receiving the AWS AI Hackathon award', 'zh-TW': 'Team HAECO 接受 AWS AI Hackathon 獎項', 'zh-CN': 'Team HAECO 接受 AWS AI Hackathon 奖项', es: 'Team HAECO recibiendo el premio' }, logoAlt: { en: 'HAECO', 'zh-TW': 'HAECO', 'zh-CN': 'HAECO', es: 'HAECO' }, position: '50% 42%' },
          eyebrow: { en: 'TEAM HAECO', 'zh-TW': 'TEAM HAECO', 'zh-CN': 'TEAM HAECO', es: 'TEAM HAECO' },
          title: { en: 'Technical build, business logic and domain truth.', 'zh-TW': '技術、商業流程同現場知識缺一不可。', 'zh-CN': '技术、商业流程和现场知识缺一不可。', es: 'Tecnología, lógica de negocio y realidad operativa.' },
          body: { en: 'Jason · development and demo. Derek · testing and documentation. Peter · business analysis. Sahil · subject-matter expertise.', 'zh-TW': 'Jason：開發及示範；Derek：測試及文件；Peter：商業分析；Sahil：維修範疇專家。', 'zh-CN': 'Jason：开发及演示；Derek：测试及文档；Peter：商业分析；Sahil：维修领域专家。', es: 'Jason: desarrollo y demo. Derek: pruebas. Peter: análisis. Sahil: conocimiento experto.' },
          metrics: [
            [{ en: '4 members', 'zh-TW': '4 位成員', 'zh-CN': '4 位成员', es: '4 miembros' }, { en: 'Complementary roles', 'zh-TW': '互補角色', 'zh-CN': '互补角色', es: 'Funciones complementarias' }],
            [{ en: 'Grand Prize', 'zh-TW': '總冠軍', 'zh-CN': '总冠军', es: 'Gran Premio' }, { en: 'AWS AI Hackathon HK 2025', 'zh-TW': 'AWS AI Hackathon HK 2025', 'zh-CN': 'AWS AI Hackathon HK 2025', es: 'AWS AI Hackathon HK 2025' }]
          ],
          link: 'hackathon.html#team'
        }, tone: 'human'
      },
      'aws-impact': {
        chapter: { en: '03 / DECISION VALUE', 'zh-TW': '03 / 決策價值' },
        title: { en: 'A prototype with an operational point.', 'zh-TW': '一個有營運目的的原型。' },
        narration: {
          en: en("The hackathon result matters because the system was not AI theatre. It framed a concrete planning problem, made trade-offs visible, and turned complex inputs into a usable decision surface."),
          'zh-TW': zh('呢個黑客松成果重要嘅地方，係佢唔只係 AI 表演。個系統將具體規劃問題講清楚、展示取捨，再將複雜輸入變成真正用得到嘅決策介面。')
        },
        card: {
          media: {
            image: 'assets/images/hackathon/14.webp',
            logo: 'assets/images/logos/aws-logo.png',
            alt: { en: 'The winning HAECO Bay Management System in the AWS Hackathon gallery', 'zh-TW': 'AWS 黑客松得獎項目 HAECO Bay Management System' },
            logoAlt: { en: 'AWS', 'zh-TW': 'AWS' },
            position: '22% 58%'
          },
          eyebrow: { en: 'OPERATIONAL VALUE', 'zh-TW': '營運價值' },
          title: { en: 'Decision support, not decoration.', 'zh-TW': '支援決策，不是裝飾。' },
          body: { en: 'The value sits in the workflow: clearer constraints, faster comparison and a shared view.', 'zh-TW': '價值在工作流程：限制更清晰、比較更快、團隊有共同畫面。' },
          metrics: [[{ en: '1 system', 'zh-TW': '1 個系統' }, { en: 'Planning + explanation', 'zh-TW': '規劃 + 解釋' }]],
          link: 'hackathon.html'
        }, tone: 'aws'
      },
      haeco: {
        chapter: { en: '03 / INSIDE THE ENTERPRISE', 'zh-TW': '03 / 企業內部' },
        title: { en: 'Build is only half the work.', 'zh-TW': '建立，只是工作的一半。' },
        narration: {
          en: en("During a five-month HAECO Co-op in Transformation and Technology, Jason worked inside an aviation operation — building, coordinating and helping people engage with change."),
          'zh-TW': zh('喺 HAECO Transformation and Technology 五個月 Co-op 期間，Jason 喺航空營運環境入面參與開發同協調，亦幫同事投入轉型。')
        },
        card: {
          media: {
            image: 'assets/images/coop/events_8.webp',
            logo: 'assets/images/logos/haeco-logo.png',
            alt: { en: 'Jason at HAECO Hong Kong', 'zh-TW': 'Jason 喺 HAECO Hong Kong' },
            logoAlt: { en: 'HAECO', 'zh-TW': 'HAECO' },
            position: '50% 42%'
          },
          eyebrow: { en: 'HAECO CO-OP', 'zh-TW': 'HAECO CO-OP' },
          title: { en: 'Technology inside a high-stakes operation.', 'zh-TW': '在高要求營運環境內推動科技。' },
          body: { en: 'The role combined transformation work, internal engagement and technical delivery.', 'zh-TW': '工作結合轉型、內部參與和技術交付。' },
          metrics: [
            [{ en: '5 months', 'zh-TW': '5 個月' }, { en: 'Sep 2025 – Jan 2026', 'zh-TW': '2025.09 – 2026.01' }],
            [{ en: 'T&T', 'zh-TW': 'T&T' }, { en: 'Transformation & Technology', 'zh-TW': '轉型與科技' }]
          ],
          link: 'coop.html'
        }, tone: 'haeco'
      },
      'haeco-system': {
        chapter: { en: '03 / SYSTEM DEPTH', 'zh-TW': '03 / 系統深度' },
        title: { en: 'Technical choices answer operational constraints.', 'zh-TW': '技術選擇，回應營運限制。' },
        narration: {
          en: en("The HAECO work shows Jason's preferred technical pattern: understand constraints, structure data, create decision logic, then make the result explainable to the people who use it."),
          'zh-TW': zh('HAECO 嘅工作反映 Jason 慣用嘅技術模式：先了解限制、整理數據、建立決策邏輯，再令使用者明白個結果。')
        },
        card: {
          media: {
            image: 'assets/images/coop/hackathon_1.webp',
            logo: 'assets/images/logos/haeco-logo.png',
            alt: { en: 'Jason with colleagues at HAECO', 'zh-TW': 'Jason 同 HAECO 同事合照' },
            logoAlt: { en: 'HAECO', 'zh-TW': 'HAECO' },
            position: '50% 42%'
          },
          eyebrow: { en: 'SYSTEM PATTERN', 'zh-TW': '系統模式' },
          title: { en: 'Data → logic → usable decision.', 'zh-TW': '數據 → 邏輯 → 可用決策。' },
          body: { en: 'A repeatable approach for AI and optimization work in real organisations.', 'zh-TW': '一套能在真實機構內重複使用的 AI 與優化方法。' },
          metrics: [[{ en: '4 layers', 'zh-TW': '4 層' }, { en: 'Constraint · data · logic · interface', 'zh-TW': '限制 · 數據 · 邏輯 · 介面' }]],
          link: 'coop.html'
        }, tone: 'haeco'
      },
      sf: {
        chapter: { en: 'SUPPLY-CHAIN AUTOMATION', 'zh-TW': '供應鏈自動化' },
        title: { en: 'AI tools at SF Supply Chain', 'zh-TW': '順豐供應鏈嘅 AI 工具' },
        narration: {
          en: en('Jason developed and deployed DI Galaxy Portal, an internal platform for departmental AI tools. He also built a procurement agent for requirements, supplier research, comparisons and draft requests for quotation. He continued part-time after his Digital Intelligence internship.'),
          'zh-TW': zh('Jason 開發並喺內部部署 DI Galaxy Portal，集中各部門嘅 AI 工具。佢亦開發採購智能體，協助釐清需求、搜尋供應商、比較方案同草擬詢價文件。數碼智能實習結束後，佢繼續喺同一團隊兼職。')
        },
        card: {
          media: {
            image: 'assets/images/CV/Me.webp',
            logo: 'assets/images/logos/sf-dhl-logo.png',
            alt: { en: 'Jason Au-Yeung', 'zh-TW': 'Jason Au-Yeung' },
            logoAlt: { en: 'SF Supply Chain in partnership with DHL', 'zh-TW': '順豐供應鏈與 DHL 合作' },
            position: '50% 38%'
          },
          eyebrow: { en: 'SF SUPPLY CHAIN', 'zh-TW': '順豐供應鏈' },
          title: { en: 'Internal rollout and training', 'zh-TW': '內部部署同培訓' },
          body: { en: 'Jason co-owned two departmental AI initiatives and co-designed and delivered training on AI assistants.', 'zh-TW': 'Jason 共同負責兩項部門 AI 計劃，亦同同事一齊設計同開展 AI 助手培訓。' },
          metrics: [
            [{ en: '70+', 'zh-TW': '70+' }, { en: 'Managers trained', 'zh-TW': '受訓經理' }],
            [{ en: '2 of 5', 'zh-TW': '5 項中有 2 項' }, { en: 'AI initiatives co-owned', 'zh-TW': '共同負責嘅 AI 計劃' }]
          ],
          link: 'sf-supply-chain.html#portal'
        }, tone: 'sf'
      },
      inventory: {
        chapter: { en: 'INVENTORY ANALYTICS', 'zh-TW': '庫存分析' },
        title: { en: 'Inventory planning evaluation', 'zh-TW': '庫存規劃評估' },
        narration: {
          en: en('For their HKUST final-year project, Jason and two teammates built and evaluated an inventory decision-support system. They compared it with economic order quantity and reorder point baselines using 34,207 sales records across 50 products and 10 demand scenarios.'),
          'zh-TW': zh('Jason 同兩位隊友喺科大畢業專題開發同評估一套庫存決策支援系統。團隊用 50 款產品嘅 34,207 筆銷售紀錄同 10 個需求情境，將系統同經濟訂購量及補貨點基準比較。')
        },
        card: {
          media: {
            logo: 'assets/images/logos/hkust-logo.png',
            logoAlt: { en: 'HKUST', 'zh-TW': '香港科技大學' }
          },
          eyebrow: { en: 'HKUST FINAL-YEAR PROJECT', 'zh-TW': '科大畢業專題' },
          title: { en: 'Multi-agent inventory decision support', 'zh-TW': '多智能體庫存決策支援' },
          body: { en: 'The system used AutoGen, retrieval-augmented generation and traceable decision logs. The controlled evaluation used a 95% fill-rate target.', 'zh-TW': '系統用咗 AutoGen、檢索增強生成同可追溯決策紀錄。受控評估嘅訂單滿足率目標係 95%。' },
          metrics: [
            [{ en: '16.9%', 'zh-TW': '16.9%' }, { en: 'Lower operating cost', 'zh-TW': '營運成本降幅' }],
            [{ en: '94.8%', 'zh-TW': '94.8%' }, { en: 'Fill rate in evaluation', 'zh-TW': '評估中嘅訂單滿足率' }]
          ],
          link: 'index.html#inventory-project'
        }, tone: 'profile'
      },
      itso: {
        chapter: { en: 'FRONTLINE IT SUPPORT', 'zh-TW': '前線 IT 支援' },
        title: { en: 'Campus IT support at HKUST', 'zh-TW': '科大校園 IT 支援' },
        narration: {
          en: en('Since February 2026, Jason has supported campus IT services as an HKUST ITSO student intern. His work includes Wi-Fi, computer facilities, printing and Duo multi-factor authentication.'),
          'zh-TW': zh('Jason 自 2026 年 2 月起擔任科大 ITSO 學生實習生，支援校園 Wi-Fi、電腦設施、打印服務同 Duo 多重認證。')
        },
        card: {
          media: {
            logo: 'assets/images/logos/hkust-logo.png',
            logoAlt: { en: 'HKUST', 'zh-TW': '香港科技大學' }
          },
          eyebrow: { en: 'HKUST ITSO', 'zh-TW': '科大 ITSO' },
          title: { en: 'ITSO Student Intern', 'zh-TW': 'ITSO 學生實習生' },
          body: { en: 'Information Technology Services Office, February 2026 to present.', 'zh-TW': '資訊科技服務處，2026 年 2 月至今。' },
          metrics: [],
          link: 'index.html#hkust-itso'
        }, tone: 'profile'
      },
      skills: {
        chapter: { en: 'TECHNICAL SKILLS', 'zh-TW': '技術能力' },
        title: { en: 'Programming, analysis and automation', 'zh-TW': '編程、分析同自動化' },
        narration: {
          en: en('Jason works with Python, SQL, R and JavaScript. His experience includes forecasting, AI agents, retrieval-augmented generation, requirements scoping and testing.'),
          'zh-TW': zh('Jason 使用 Python、SQL、R 同 JavaScript，具備預測分析、AI 智能體、檢索增強生成、釐定需求範圍同測試嘅經驗。')
        },
        card: {
          media: {
            logo: 'assets/images/logos/hkust-logo.png',
            logoAlt: { en: 'HKUST', 'zh-TW': '香港科技大學' }
          },
          eyebrow: { en: 'SKILLS', 'zh-TW': '技能' },
          title: { en: 'Data and application development', 'zh-TW': '數據及應用程式開發' },
          body: { en: 'Tools include AutoGen, Docker and Git. See the portfolio for the full skills list.', 'zh-TW': '使用嘅工具包括 AutoGen、Docker 同 Git。完整技能清單可喺作品集查看。' },
          metrics: [],
          link: 'index.html#skills'
        }, tone: 'profile'
      },
      operations: {
        chapter: { en: '05 / REPEATABLE VALUE', 'zh-TW': '05 / 可重複的價值' },
        title: { en: 'Translate between rooms.', 'zh-TW': '在不同專業之間翻譯。' },
        narration: {
          en: en("Across aviation and supply chain, Jason's role is often translation: turn an operational concern into a technical system, then turn that system back into something stakeholders can judge, trust and use."),
          'zh-TW': zh('由航空到供應鏈，Jason 經常做緊「翻譯」角色：將營運問題變成技術系統，再將系統變返做持份者睇得明、信得過同用得到嘅形式。')
        },
        card: {
          media: {
            image: 'assets/images/coop/dept_tt.webp',
            logo: 'assets/images/logos/haeco-logo.png',
            alt: { en: 'HAECO Transformation and Technology team', 'zh-TW': 'HAECO Transformation and Technology 團隊' },
            logoAlt: { en: 'HAECO', 'zh-TW': 'HAECO' },
            position: '50% 43%'
          },
          eyebrow: { en: 'VALUE PATTERN', 'zh-TW': '價值模式' },
          title: { en: 'Operations ↔ technology ↔ people.', 'zh-TW': '營運 ↔ 技術 ↔ 人。' },
          body: { en: 'A cross-functional pattern visible across Jason’s strongest work.', 'zh-TW': '一個在 Jason 主要工作中反覆出現的跨職能模式。' },
          metrics: [[{ en: '2 enterprises', 'zh-TW': '2 間企業' }, { en: 'Aviation + supply chain', 'zh-TW': '航空 + 供應鏈' }]],
          link: 'index.html#experience'
        }, tone: 'sf'
      },
      leadership: {
        chapter: { en: '04 / LEADERSHIP SIGNAL', 'zh-TW': '04 / 領導訊號' },
        title: { en: 'Create the conditions for others to move.', 'zh-TW': '讓其他人也能向前。' },
        narration: {
          en: en("Jason's portfolio includes visible facilitation and ownership: Master of Ceremony at HAECO Lean Day 2025, and lead planning for HAECO Techathon 2026. These are signals of coordination, not claims of title."),
          'zh-TW': zh('Jason 嘅作品集有具體主持同承擔經驗：做過 HAECO Lean Day 2025 司儀，亦主力策劃 HAECO Techathon 2026。呢啲係協調能力嘅實證，唔係職銜包裝。')
        },
        card: {
          media: {
            image: 'assets/images/coop/leanday_12.webp',
            logo: 'assets/images/logos/haeco-logo.png',
            alt: { en: 'Awards at HAECO Lean Day 2025', 'zh-TW': 'HAECO Lean Day 2025 獎項' },
            logoAlt: { en: 'HAECO', 'zh-TW': 'HAECO' },
            position: '50% 34%'
          },
          eyebrow: { en: 'LEADERSHIP', 'zh-TW': '領導' },
          title: { en: 'Ownership made visible.', 'zh-TW': '把承擔變成可見成果。' },
          body: { en: 'Facilitation, planning and technical work reinforce one another.', 'zh-TW': '主持、策劃與技術工作互相強化。' },
          metrics: [
            [{ en: 'MC', 'zh-TW': '司儀' }, { en: 'HAECO Lean Day 2025', 'zh-TW': 'HAECO Lean Day 2025' }],
            [{ en: 'Lead planner', 'zh-TW': '主力策劃' }, { en: 'HAECO Techathon 2026', 'zh-TW': 'HAECO Techathon 2026' }]
          ],
          link: 'index.html#awards'
        }, tone: 'human'
      },
      synthesis: {
        chapter: { en: '05 / THE SIGNAL', 'zh-TW': '05 / 核心訊號' },
        title: { en: 'A builder who can carry context.', 'zh-TW': '一個能帶着脈絡建設的人。' },
        narration: {
          en: en("The pattern is consistent: technical curiosity, operational context, and the communication needed to move people with the system. That combination is the clearest signal in Jason's work so far."),
          'zh-TW': zh('個模式好一致：有技術好奇心、有營運脈絡，亦識得溝通，令其他人願意同個系統一齊行。呢個組合，就係 Jason 而家工作入面最清晰嘅訊號。')
        },
        card: {
          media: {
            image: 'assets/images/coop/reinvent_10.webp',
            logo: 'assets/images/logos/aws-logo.png',
            alt: { en: 'Jason and teammates at AWS re:Invent 2025', 'zh-TW': 'Jason 同隊友喺 AWS re:Invent 2025' },
            logoAlt: { en: 'AWS', 'zh-TW': 'AWS' },
            position: '50% 42%'
          },
          eyebrow: { en: 'JASON’S EDGE', 'zh-TW': 'JASON 的特點' },
          title: { en: 'Build. Translate. Enable.', 'zh-TW': '建設。翻譯。推動。' },
          body: { en: 'A concise way to read the portfolio — and a useful question to test in conversation.', 'zh-TW': '這是閱讀整份作品集的簡潔方式，也是值得在對話中驗證的問題。' },
          metrics: [[{ en: 'AI × IE', 'zh-TW': 'AI × IE' }, { en: 'Technology with operational context', 'zh-TW': '有營運脈絡的科技' }]],
          link: 'index.html'
        }, tone: 'profile'
      },
      contact: {
        chapter: { en: 'NEXT STEPS', 'zh-TW': '下一步' },
        title: { en: 'CV and contact', 'zh-TW': '履歷及聯絡' },
        narration: {
          en: en('Read the CV for more detail or send Jason a message about a role, project or question.'),
          'zh-TW': zh('你可以睇履歷了解更多，亦可以就職位、項目或其他問題留言畀 Jason。')
        },
        card: {
          media: {
            image: 'assets/images/CV/Me.webp',
            alt: { en: 'Jason Au-Yeung', 'zh-TW': 'Jason Au-Yeung' },
            position: '50% 38%'
          },
          eyebrow: { en: 'NEXT STEP', 'zh-TW': '下一步' },
          title: { en: 'Jason’s CV', 'zh-TW': 'Jason 嘅履歷' },
          body: { en: 'View the CV or use the message option on this page to get in touch.', 'zh-TW': '你可以查看履歷，或者喺呢頁留言聯絡 Jason。' },
          metrics: [], link: 'index.html#resume'
        }, tone: 'contact', contact: true
      }
    },
    interruptIntents: [
      { id: 'aws-team', keywords: ['team haeco', 'team member', 'members', 'derek', 'peter', 'sahil', '團隊成員', '隊員', '团队成员'] },
      { id: 'aws-project', keywords: ['bay management', 'bay assignment', 'scheduling platform', '機位管理', '機位安排', '机位管理', '机位安排'] },
      { id: 'aws', keywords: ['aws', 'hackathon', 'grand prize', '冠軍', '黑客松', '比賽'] },
      { id: 'haeco', keywords: ['haeco', '港機', 'aviation', '航空', 'coop', 'co-op'] },
      { id: 'sf', keywords: ['sf', 'supply chain', '順豐', '供应链', 'training', '培訓'] },
      { id: 'itso', keywords: ['itso', 'campus it', 'frontline it', 'it support', '校園 it', '電腦支援', 'duo'] },
      { id: 'inventory', keywords: ['inventory', 'final-year project', 'final year project', 'fyp', '庫存', '畢業專題'] },
      { id: 'skills', keywords: ['skill', 'technical', 'technology', 'python', 'sql', '技術', '技能', '程式'] },
      { id: 'leadership', keywords: ['lead', 'team', 'leadership', 'manager', '領導', '團隊', '管理'] },
      { id: 'profile', keywords: ['who', 'about jason', 'background', 'jason', '他是誰', '關於', '背景'] },
      { id: 'contact', keywords: ['contact', 'email', 'hire', 'available', 'message', '聯絡', '聘請', '電郵', '訊息'] }
    ]
  };
})();
