(function () {
  const story = window.JASE_STORY;
  if (!story) return;

  Object.assign(story.ui.en, {
    previous: 'Previous', pause: 'Pause auto', resume: 'Resume auto',
    swipeHint: 'Swipe the evidence card or use the controls.',
    voiceAuto: 'Auto voice', voiceFeminine: 'Feminine voice', voiceMasculine: 'Masculine voice',
    stageKicker: 'INTERACTIVE PORTFOLIO GUIDE', stageTitle: 'Meet JASE.',
    stageLead: 'A guided overview of Jason’s projects and work experience.',
    chooseLensTitle: 'Choose an overview', chooseLensLead: 'Start with the work most relevant to you.',
    purposeChapter: '00 / ONE PURPOSE QUESTION', emptyMap: 'Choose a guided visit to reveal the route',
    messageJason: 'Message Jason here', chooseRoute: 'Choose another story route', openPortfolio: 'Open full portfolio',
    continueQuestion: 'How would you like to continue?', aliveBranchChapter: 'ALIVE / LOCAL BRANCH',
    aliveBranchLead: 'Verified evidence selected by local AI',
    skipLink: 'Skip to JASE content', openMapLabel: 'Open story map', closeMapLabel: 'Close story map',
    interruptLabel: 'Ask JASE or interrupt the story', sendQuestionLabel: 'Send question',
    closeAliveLabel: 'Close Alive Mode', closeContactLabel: 'Close contact form', cancelDownloadLabel: 'Cancel download',
    clarify: 'I can help, but I want to route this accurately. Are you asking about Jason’s experience, technical skills, business impact, teamwork, or availability?'
  });

  Object.assign(story.ui['zh-TW'], {
    previous: '上一章', pause: '暫停自動播放', resume: '恢復自動播放',
    swipeHint: '左右滑動實證卡，或者用下面控制鍵。',
    voiceAuto: '自動揀聲線', voiceFeminine: '偏女性聲線', voiceMasculine: '偏男性聲線',
    stageKicker: '互動作品集導覽', stageTitle: '認識 JASE。',
    stageLead: '帶你了解 Jason 嘅項目同工作經驗。',
    chooseLensTitle: '揀選導覽', chooseLensLead: '由同你最相關嘅工作開始。',
    purposeChapter: '00 / 一條目的問題', emptyMap: '選擇導覽後顯示路線',
    messageJason: '喺呢度傳訊息畀 Jason', chooseRoute: '揀另一條故事路線', openPortfolio: '睇完整作品集',
    continueQuestion: '你想點樣繼續？', aliveBranchChapter: 'ALIVE / 本機分支',
    aliveBranchLead: '本機 AI 揀出嘅已核實實證',
    skipLink: '跳到 JASE 主要內容', openMapLabel: '開啟故事地圖', closeMapLabel: '關閉故事地圖',
    interruptLabel: '向 JASE 提問或打斷故事', sendQuestionLabel: '送出問題',
    closeAliveLabel: '關閉 Alive Mode', closeContactLabel: '關閉聯絡表格', cancelDownloadLabel: '取消下載',
    clarify: '我可以幫你，不過想先分清楚方向。你係想問 Jason 嘅工作經驗、技術能力、商業影響、團隊合作，定係求職安排？'
  });

  story.ui['zh-CN'] = {
    back: '返回作品集', voiceOff: '语音已关', voiceOn: '语音已开', map: '故事地图',
    local: '本地故事引擎', listening: '已准备', speaking: '正在说话', thinking: '正在理解',
    guide: '带我看看', browse: '我自己看', previous: '上一章', pause: '暂停自动播放', resume: '恢复自动播放', next: '下一章',
    returnStory: '返回原本故事', openEvidence: '查看相关内容', current: '当前', upcoming: '之后', branch: '问题分支',
    ruleBased: '当前使用规则引擎。', directLine: '直接联系 JASON', name: '姓名', email: '邮箱', visitor: '你的身份',
    organisation: '机构', message: '信息', send: '发送给 Jason', routeNone: '尚未选择路线', routeLabel: '路线', paused: '故事已暂停',
    inputPlaceholder: '随时打断，或者询问 JASE 关于 Jason…', purposeQuestion: '这次到访，你最想了解什么？',
    mapIntro: '选择章节即可直接跳转。你也可以在任何章节暂停并提问。',
    contactTitle: '继续这段对话。', contactIntro: '信息会在这里发送，你无需离开 JASE。',
    sending: '正在发送信息…', sent: '信息已发送。你可以留在这里继续浏览。', sendError: '暂时无法发送，请重试。',
    required: '请填写姓名、邮箱和信息。', voiceUnavailable: '浏览器没有合适的语音，字幕会继续显示。', aliveMode: 'Alive 模式',
    aliveAvailable: '合适的设备可选择 Alive 模式，问题只在这台设备上处理。', aliveActive: 'Alive 模式已启用。',
    aliveActiveBody: '本地 AI 负责理解自然提问；所有资料卡仍由已核实内容控制。',
    unknown: '这一点暂时没有已核实资料。你可以问 Jason 的 AWS、HAECO、顺丰供应链、技能、领导经验、履历或求职安排。',
    aiAssistedReply: 'AI 辅助回复。',
    noWebgl: '这台设备无法使用 WebGL，已切换到轻量视觉模式。',
    voiceAuto: '自动选择声音', voiceFeminine: '偏女性声音', voiceMasculine: '偏男性声音',
    stageKicker: '互动作品集导览', stageTitle: '认识 JASE。', stageLead: '了解 Jason 的项目和工作经历。',
    chooseLensTitle: '选择导览', chooseLensLead: '从与你最相关的工作开始。',
    purposeChapter: '00 / 一个目的问题', emptyMap: '选择导览后显示路线', messageJason: '在这里给 Jason 留言',
    chooseRoute: '选择另一条故事路线', openPortfolio: '查看完整作品集', continueQuestion: '你想怎样继续？',
    aliveBranchChapter: 'ALIVE / 本地分支', aliveBranchLead: '本地 AI 选择的已核实资料',
    skipLink: '跳到 JASE 主要内容', openMapLabel: '打开故事地图', closeMapLabel: '关闭故事地图',
    interruptLabel: '向 JASE 提问或打断故事', sendQuestionLabel: '发送问题',
    closeAliveLabel: '关闭 Alive 模式', closeContactLabel: '关闭联系表单', cancelDownloadLabel: '取消下载',
    clarify: '我可以帮你，但想先确认方向。你想了解 Jason 的工作经历、技术能力、商业影响、团队合作，还是求职安排？',
    swipeHint: '左右滑动资料卡，或者使用下方控制键。'
  };

  story.ui.es = {
    back: 'Portafolio', voiceOff: 'Voz desactivada', voiceOn: 'Voz activada', map: 'Mapa',
    local: 'Motor local', listening: 'Listo', speaking: 'Hablando', thinking: 'Comprendiendo',
    guide: 'Guíame', browse: 'Explorar por mi cuenta', previous: 'Anterior', pause: 'Pausar avance', resume: 'Reanudar avance', next: 'Siguiente capítulo',
    returnStory: 'Volver a la historia', openEvidence: 'Ver evidencia', current: 'Actual', upcoming: 'Después', branch: 'Interrupción',
    ruleBased: 'Motor basado en reglas.', directLine: 'CONTACTO DIRECTO CON JASON', name: 'Nombre', email: 'Correo', visitor: 'Tu perfil',
    organisation: 'Organización', message: 'Mensaje', send: 'Enviar a Jason', routeNone: 'Sin ruta seleccionada', routeLabel: 'Ruta', paused: 'Historia en pausa',
    inputPlaceholder: 'Interrumpe o pregunta sobre Jason…', purposeQuestion: '¿Qué haría útil esta visita?',
    mapIntro: 'Elige un capítulo para ir directamente. También puedes pausar y preguntar en cualquier momento.',
    contactTitle: 'Continuemos la conversación.', contactIntro: 'Tu mensaje se envía aquí sin sacarte de JASE.',
    sending: 'Enviando tu mensaje…', sent: 'Mensaje enviado. Puedes seguir explorando aquí.', sendError: 'No se pudo enviar. Inténtalo de nuevo.',
    required: 'Añade tu nombre, correo y mensaje.', voiceUnavailable: 'No hay una voz adecuada. Los subtítulos siguen visibles.', aliveMode: 'Modo Alive',
    aliveAvailable: 'El modo Alive es opcional y procesa las preguntas en este dispositivo.', aliveActive: 'Modo Alive activo.',
    aliveActiveBody: 'La IA local entiende preguntas naturales; las tarjetas siguen limitadas a evidencia verificada.',
    unknown: 'Todavía no hay evidencia verificada sobre eso. Pregunta por AWS, HAECO, SF Supply Chain, habilidades, liderazgo, CV o disponibilidad.',
    aiAssistedReply: 'Respuesta asistida por IA.',
    noWebgl: 'WebGL no está disponible; se usa el modo visual ligero.',
    voiceAuto: 'Voz automática', voiceFeminine: 'Voz femenina', voiceMasculine: 'Voz masculina',
    stageKicker: 'GUÍA INTERACTIVA DEL PORTAFOLIO', stageTitle: 'Conoce a JASE.',
    stageLead: 'Un recorrido por los proyectos y la experiencia profesional de Jason.',
    chooseLensTitle: 'Elige un recorrido', chooseLensLead: 'Empieza por el trabajo más relacionado con lo que buscas.',
    purposeChapter: '00 / UNA PREGUNTA ÚTIL', emptyMap: 'Elige una visita guiada para revelar la ruta',
    messageJason: 'Enviar un mensaje a Jason', chooseRoute: 'Elegir otra ruta', openPortfolio: 'Abrir el portafolio completo',
    continueQuestion: '¿Cómo quieres continuar?', aliveBranchChapter: 'ALIVE / RAMA LOCAL',
    aliveBranchLead: 'Evidencia verificada elegida por la IA local',
    skipLink: 'Saltar al contenido de JASE', openMapLabel: 'Abrir mapa de la historia', closeMapLabel: 'Cerrar mapa de la historia',
    interruptLabel: 'Pregunta a JASE o interrumpe la historia', sendQuestionLabel: 'Enviar pregunta',
    closeAliveLabel: 'Cerrar modo Alive', closeContactLabel: 'Cerrar formulario de contacto', cancelDownloadLabel: 'Cancelar descarga',
    clarify: 'Puedo ayudarte, pero quiero dirigir bien la respuesta. ¿Preguntas por la experiencia, habilidades técnicas, impacto empresarial, trabajo en equipo o disponibilidad de Jason?',
    swipeHint: 'Desliza la tarjeta de evidencia o usa los controles.'
  };

  const tourLabels = {
    en: {
      stageKicker: 'GUIDED PORTFOLIO', stageTitle: 'Jason Au-Yeung',
      stageLead: 'AI tools and automation for aviation and supply-chain teams.',
      welcome: 'Hi, I’m JASE. What brings you here?', visitPrompt: 'What should we look at first?',
      orbLabel: 'Interactive JASE. Hold or drag to add energy. Use the left and right arrow keys to rotate.',
      hiringPrompt: 'Which skills should I show you first?', explorePrompt: 'Which projects would you like to explore?',
      orbHello: 'HELLO', orbFocus: 'EXPLORE', visitHiring: 'I’m hiring', visitExplore: 'I’m exploring',
      visitEngineering: 'AI and engineering', visitOperations: 'Operations', visitStartup: 'Startup work', guide: 'Quick tour', inputPlaceholder: 'Ask about Jason’s work…', interruptLabel: 'Ask about Jason',
      tour: 'Your tour', tailoredTour: 'Your tour', question: 'Your question',
      continueTour: 'Continue the tour', returnStory: 'Return to the tour', chooseRoute: 'Start over',
      openEvidence: 'View related work', emptyMap: 'Start the tour or ask about a project.',
      mapIntro: 'Ask about a project to bring related chapters forward, or choose where to go next.',
      continueQuestion: 'Keep in touch', previous: 'Back', pause: 'Pause', resume: 'Play', next: 'Next',
      branch: 'Question'
    },
    'zh-TW': {
      stageKicker: '作品集導覽', stageTitle: '認識 Jason Au-Yeung',
      stageLead: '為航空同供應鏈團隊開發 AI 同自動化工具。',
      welcome: '你好，我係 JASE。今次嚟想做咩？', visitPrompt: '你想先睇 Jason 邊方面嘅工作？',
      orbLabel: '長按或拖曳幫 JASE 加能量，用左右方向鍵旋轉。',
      hiringPrompt: '你想先睇 Jason 邊方面嘅能力？', explorePrompt: '你對邊類項目最有興趣？',
      orbHello: '你好', orbFocus: '探索', visitHiring: '我想招聘', visitExplore: '我想了解佢',
      visitEngineering: 'AI 同工程', visitOperations: '營運', visitStartup: '初創項目', guide: '快速導覽', inputPlaceholder: '問 Jason 嘅工作…', interruptLabel: '問關於 Jason 嘅問題',
      tour: '你嘅導覽', tailoredTour: '你嘅導覽', question: '你嘅問題',
      continueTour: '繼續導覽', returnStory: '返去原本導覽', chooseRoute: '重新開始',
      openEvidence: '睇相關作品', emptyMap: '開始導覽，或者直接問一個項目。',
      mapIntro: '問一個項目，相關章節就會排前啲。你亦可以揀下一個想睇嘅章節。',
      continueQuestion: '保持聯絡', previous: '上一章', pause: '暫停', resume: '播放', next: '下一章',
      branch: '提問'
    },
    'zh-CN': {
      stageKicker: '作品集导览', stageTitle: '认识 Jason Au-Yeung',
      stageLead: '为航空和供应链团队开发 AI 和自动化工具。',
      welcome: '你好，我是 JASE。这次想来了解什么？', visitPrompt: '想先看 Jason 哪方面的工作？',
      orbLabel: '长按或拖动给 JASE 补充能量，用左右方向键旋转。',
      hiringPrompt: '你想先了解 Jason 哪方面的能力？', explorePrompt: '你对哪类项目最感兴趣？',
      orbHello: '你好', orbFocus: '探索', visitHiring: '我想招聘', visitExplore: '我想了解他',
      visitEngineering: 'AI 与工程', visitOperations: '运营', visitStartup: '初创项目', guide: '快速导览', inputPlaceholder: '询问 Jason 的工作…', interruptLabel: '询问关于 Jason 的问题',
      tour: '你的导览', tailoredTour: '你的导览', question: '你的问题',
      continueTour: '继续导览', returnStory: '返回原导览', chooseRoute: '重新开始',
      openEvidence: '查看相关作品', emptyMap: '开始导览，或直接询问一个项目。',
      mapIntro: '询问一个项目，相关章节会提前。也可以直接选择下一个章节。',
      continueQuestion: '保持联系', previous: '上一章', pause: '暂停', resume: '播放', next: '下一章',
      branch: '提问'
    },
    es: {
      stageKicker: 'GUÍA DEL PORTAFOLIO', stageTitle: 'Conoce a Jason Au-Yeung',
      stageLead: 'Herramientas de IA y automatización para aviación y cadena de suministro.',
      welcome: 'Hola, soy JASE. ¿Qué te trae por aquí?', visitPrompt: '¿Qué parte del trabajo de Jason quieres ver primero?',
      orbLabel: 'Mantén pulsado o arrastra para dar energía a JASE. Usa las flechas izquierda y derecha para girar.',
      hiringPrompt: '¿Qué habilidades quieres ver primero?', explorePrompt: '¿Qué proyectos te gustaría explorar?',
      orbHello: 'HOLA', orbFocus: 'EXPLORA', visitHiring: 'Estoy contratando', visitExplore: 'Quiero explorar',
      visitEngineering: 'IA e ingeniería', visitOperations: 'Operaciones', visitStartup: 'Startups', guide: 'Recorrido breve', inputPlaceholder: 'Pregunta por el trabajo de Jason…', interruptLabel: 'Pregunta sobre Jason',
      tour: 'Tu recorrido', tailoredTour: 'Tu recorrido', question: 'Tu pregunta',
      continueTour: 'Continuar el recorrido', returnStory: 'Volver al recorrido', chooseRoute: 'Volver a empezar',
      openEvidence: 'Ver el trabajo relacionado', emptyMap: 'Inicia el recorrido o pregunta por un proyecto.',
      mapIntro: 'Pregunta por un proyecto para adelantar los capítulos relacionados o elige el siguiente.',
      continueQuestion: 'Mantén el contacto', previous: 'Anterior', pause: 'Pausar', resume: 'Reproducir', next: 'Siguiente',
      branch: 'Pregunta'
    }
  };
  Object.entries(tourLabels).forEach(([locale, labels]) => Object.assign(story.ui[locale], labels));

  const packs = {
    'zh-CN': {
      nodes: {
        profile: ['个人资料', 'Jason Au-Yeung', 'Jason 在香港科技大学学习工业工程及工程管理。他在港机为飞机维修规划原型开发功能，并在顺丰供应链开发团队日常使用的 AI 工具。', '个人资料', '香港科技大学工业工程及工程管理', '简历记录了 Jason 的学历、工作经历和重点项目。'],
        origin: ['02 / 思考方式', '先理解工作流程。', '工业工程让 Jason 不会只看模型或界面。他会先看工作流程：谁要做决定、信息在哪里断开，以及一个有用的系统真正需要改变什么。', '思维', '先看系统，再选技术。', '把运营、数据与人的采用视为同一个设计问题。'],
        aws: ['02 / 压力下的实证', '十四天，完成一个冠军系统。', '在 AWS AI Hackathon Hong Kong 2025，Jason 的团队用十四天完成 HAECO Bay Management System。赛事有超过 130 支队伍参加，Jason 的团队获得总冠军。', 'AWS AI 黑客松', '从运营问题到可评审的原型。', '围绕飞机维修机位规划与决策支持的快速开发。'],
        'aws-impact': ['03 / 决策价值', '一个有运营目的的原型。', '这个成果不是 AI 表演。系统明确规划问题、展示取舍，并把复杂输入转化成真正可用的决策界面。', '运营价值', '支持决策，不是装饰。', '价值在工作流程：限制更清晰、比较更快、团队有共同视图。'],
        haeco: ['03 / 企业内部', '建设只是工作的一半。', '在 HAECO Transformation and Technology 五个月 Co-op 期间，Jason 在航空运营环境中参与开发、协调，并帮助同事投入转型。', 'HAECO CO-OP', '飞机维修规划与 Techathon', '工作结合转型、内部参与和技术交付。'],
        'haeco-system': ['03 / 系统深度', '技术选择回应运营限制。', 'HAECO 的工作反映 Jason 的技术模式：先了解限制、整理数据、建立决策逻辑，再让使用者理解结果。', '系统模式', '数据 → 逻辑 → 可用决策。', '一套可在真实机构中重复使用的 AI 与优化方法。'],
        sf: ['供应链自动化', '顺丰供应链的 AI 工具', 'Jason 开发并在内部部署 DI Galaxy Portal，集中各部门的 AI 工具。他还开发了采购智能体，用于明确需求、调研供应商、比较方案和起草询价文件。数字智能实习结束后，他在同一团队继续兼职。', '顺丰供应链', '内部部署与培训', 'Jason 与三个团队设计运营 AI 方案，并与同事共同设计和开展 AI 助手培训。'],
        inventory: ['库存分析', '库存规划评估', 'Jason 和两位队友在科大毕业设计中开发并评估了一套库存决策支持系统。团队使用 50 种产品的 34,207 条销售记录和 10 个需求情景，将系统与经济订货量及再订货点基准进行比较。', '科大毕业设计', '多智能体库存决策支持', '系统采用 AutoGen、检索增强生成和可追溯决策日志。受控评估的订单满足率目标为 95%。'],
        itso: ['一线 IT 支持', '科大校园 IT 支持', '自 2026 年 2 月起，Jason 担任科大 ITSO 学生实习生，支持校园 Wi-Fi、计算机设施、打印服务和 Duo 多因素认证。', '科大 ITSO', 'ITSO 学生实习生', '信息技术服务处，2026 年 2 月至今。'],
        skills: ['技术能力', '编程、分析与自动化', 'Jason 使用 Python、SQL、R 和 JavaScript，具备预测分析、AI 智能体、检索增强生成、需求范围界定及测试经验。', '技能', '数据与应用开发', '使用的工具包括 AutoGen、Docker 和 Git。完整技能列表可在作品集中查看。'],
        operations: ['工作方式', 'Jason 如何工作', '在顺丰供应链，Jason 与三个团队梳理需求、测试 AI 方案并整理文档。在港机停机位项目中，团队根据飞机和停机位的限制设计分配原型。', '港机 · 顺丰供应链', '从梳理需求到开发原型', '作品集记录了 Jason 如何与运营团队合作，并按实际需求开发工具。'],
        leadership: ['04 / 领导信号', '让其他人也能向前。', 'Jason 担任 HAECO Lean Day 2025 司仪，并为公司的首届内部 Techathon 准备框架和材料。', '领导力', '主持 Lean Day 和筹备 Techathon', '主持、策划与技术工作互相强化。'],
        synthesis: ['05 / 核心信号', '一个能带着背景建设的人。', '模式很一致：技术好奇心、运营背景，以及推动团队采用系统所需的沟通能力。这个组合是 Jason 工作中最清晰的信号。', 'JASON 的特点', '建设。翻译。推动。', '这是阅读整份作品集的简洁方式，也是值得在对话中验证的问题。'],
        contact: ['下一步', '简历与联系', '你可以查看简历了解更多，或就职位、项目和其他问题给 Jason 留言。', '下一步', 'Jason 的简历', '查看简历，或使用本页的留言选项联系 Jason。']
      }
    },
    es: {
      nodes: {
        profile: ['PERFIL', 'Jason Au-Yeung', 'Jason estudia Ingeniería Industrial y Gestión de Ingeniería en HKUST. En HAECO desarrolló funciones para un prototipo de planificación de mantenimiento de aeronaves. En SF Supply Chain creó herramientas de IA para el trabajo diario de los equipos.', 'PERFIL', 'Ingeniería Industrial y Gestión de Ingeniería en HKUST', 'Consulta su formación, trayectoria profesional y proyectos destacados.'],
        origin: ['02 / CÓMO PIENSA', 'Empezar por el flujo de trabajo.', 'La ingeniería industrial enseñó a Jason a mirar más allá del modelo o la interfaz: quién decide, dónde se rompe la información y qué debe cambiar un sistema útil.', 'MENTALIDAD', 'Primero el sistema; después la tecnología.', 'Operaciones, datos y adopción humana forman un solo problema de diseño.'],
        aws: ['02 / PRUEBA BAJO PRESIÓN', 'Catorce días. Un sistema ganador.', 'En AWS AI Hackathon Hong Kong 2025, el equipo de Jason creó HAECO Bay Management System en catorce días. Ganó el Gran Premio en una competición con más de 130 equipos.', 'AWS AI HACKATHON', 'De un problema operativo a un prototipo evaluado.', 'Desarrollo rápido centrado en la planificación de espacios de mantenimiento aeronáutico y apoyo a decisiones.'],
        'aws-impact': ['03 / VALOR DE DECISIÓN', 'Un prototipo con propósito operativo.', 'El resultado no fue teatro de IA: definió un problema de planificación, hizo visibles las compensaciones y convirtió entradas complejas en una superficie útil de decisión.', 'VALOR OPERATIVO', 'Apoyo a decisiones, no decoración.', 'Restricciones más claras, comparaciones más rápidas y una visión compartida.'],
        haeco: ['03 / DENTRO DE LA EMPRESA', 'Construir es solo la mitad del trabajo.', 'Durante cinco meses de Co-op en Transformation and Technology de HAECO, Jason trabajó dentro de una operación aeronáutica: desarrollando, coordinando y ayudando a las personas a participar en el cambio.', 'HAECO CO-OP', 'Planificación del mantenimiento y Techathon', 'El rol combinó transformación, participación interna y entrega técnica.'],
        'haeco-system': ['03 / PROFUNDIDAD DEL SISTEMA', 'Las decisiones técnicas responden a restricciones operativas.', 'El patrón de Jason es entender restricciones, estructurar datos, crear lógica de decisión y hacer el resultado comprensible para quien lo usa.', 'PATRÓN DE SISTEMA', 'Datos → lógica → decisión útil.', 'Un enfoque repetible para IA y optimización en organizaciones reales.'],
        sf: ['AUTOMATIZACIÓN DE LA CADENA DE SUMINISTRO', 'Herramientas de IA en SF Supply Chain', 'Jason desarrolló y desplegó DI Galaxy Portal, una plataforma interna para las herramientas de IA de distintos departamentos. También creó un agente de compras para aclarar requisitos, investigar proveedores, comparar opciones y preparar solicitudes de cotización. Continuó a tiempo parcial tras sus prácticas en Inteligencia Digital.', 'SF SUPPLY CHAIN', 'Despliegue interno y formación', 'Jason trabajó con tres equipos en soluciones de IA para sus operaciones y ayudó a diseñar e impartir formación.'],
        inventory: ['ANÁLISIS DE INVENTARIO', 'Evaluación de la planificación de inventario', 'Jason y dos compañeros crearon y evaluaron un sistema de apoyo a decisiones de inventario en su proyecto de fin de grado en HKUST. Lo compararon con los métodos de cantidad económica de pedido y punto de reposición usando 34 207 registros de ventas de 50 productos en 10 escenarios de demanda.', 'PROYECTO DE FIN DE GRADO EN HKUST', 'Apoyo multiagente a decisiones de inventario', 'El sistema utilizó AutoGen, generación aumentada por recuperación y registros de decisiones trazables. La evaluación controlada fijó un objetivo de cobertura de demanda del 95 %.'],
        itso: ['SOPORTE DE TI', 'Soporte informático del campus de HKUST', 'Desde febrero de 2026, Jason da soporte a los servicios informáticos del campus como becario de ITSO en HKUST. Su trabajo abarca Wi-Fi, salas informáticas, impresión y autenticación multifactor con Duo.', 'HKUST ITSO', 'Becario de ITSO', 'Oficina de Servicios de Tecnología de la Información, desde febrero de 2026.'],
        skills: ['CAPACIDADES TÉCNICAS', 'Programación, análisis y automatización', 'Jason trabaja con Python, SQL, R y JavaScript. Tiene experiencia en previsión, agentes de IA, generación aumentada por recuperación, definición de requisitos y pruebas.', 'CAPACIDADES', 'Datos y desarrollo de aplicaciones', 'Utiliza herramientas como AutoGen, Docker y Git. El portafolio recoge la lista completa de capacidades.'],
        operations: ['FORMA DE TRABAJAR', 'Cómo trabaja Jason', 'En SF Supply Chain, Jason trabajó con tres equipos para definir necesidades, probar soluciones de IA y documentar el trabajo. En HAECO, el equipo diseñó el prototipo de asignación según las restricciones de las aeronaves y los espacios de mantenimiento.', 'HAECO · SF SUPPLY CHAIN', 'De los requisitos al prototipo', 'El portafolio muestra cómo Jason trabajó con equipos de operaciones y creó herramientas según sus requisitos.'],
        leadership: ['04 / SEÑAL DE LIDERAZGO', 'Crear las condiciones para que otros avancen.', 'Jason fue maestro de ceremonias en HAECO Lean Day 2025 y preparó el marco y los materiales del primer Techathon interno de la empresa.', 'LIDERAZGO', 'Presentación de Lean Day y organización de Techathon', 'Facilitación, planificación y trabajo técnico se refuerzan entre sí.'],
        synthesis: ['05 / LA SEÑAL', 'Un constructor que conserva el contexto.', 'El patrón es constante: curiosidad técnica, contexto operativo y comunicación para que las personas avancen con el sistema. Es la señal más clara del trabajo de Jason.', 'VENTAJA DE JASON', 'Construir. Traducir. Habilitar.', 'Una forma breve de leer el portafolio y una buena pregunta para conversar.'],
        contact: ['SIGUIENTES PASOS', 'CV y contacto', 'Consulta el CV para ver más detalles o envía a Jason un mensaje sobre un puesto, un proyecto o una pregunta.', 'SIGUIENTE PASO', 'CV de Jason', 'Consulta el CV o usa la opción de mensaje de esta página para ponerte en contacto.']
      }
    }
  };

  Object.entries(packs).forEach(([locale, pack]) => {
    Object.entries(pack.nodes).forEach(([id, values]) => {
      const node = story.nodes[id];
      if (!node) return;
      node.chapter[locale] = values[0];
      node.title[locale] = values[1];
      node.narration[locale] = values[2];
      node.card.eyebrow[locale] = values[3];
      node.card.title[locale] = values[4];
      node.card.body[locale] = values[5];
      if (node.card.media?.alt) node.card.media.alt[locale] = values[4];
      if (node.card.media?.logoAlt) node.card.media.logoAlt[locale] = node.card.media.logoAlt.en;
    });
  });

  const metricTranslations = {
    'zh-CN': {
      'Jan 2027': '2027 年 1 月', 'Expected graduation': '预计毕业', 'HKUST engineering': '科大工程', '3 lenses': '3 个视角',
      'People · process · technology': '人 · 流程 · 技术', 'Grand Prize': '总冠军', '14 days': '14 天',
      'Build window': '开发时间', 'Competing teams': '参赛队伍', '1 system': '1 个系统',
      'Planning + explanation': '规划 + 解释', '5 months': '5 个月', 'Transformation & Technology': '转型与科技',
      '4 layers': '4 层', 'Constraint · data · logic · interface': '限制 · 数据 · 逻辑 · 界面',
      'Managers trained': '受训经理', 'Internal portal deployed': '已部署内部平台',
      'Lower operating cost': '运营成本降幅', 'Fill rate in evaluation': '评估中的订单满足率', '2 enterprises': '2 家企业',
      'Aviation + supply chain': '航空 + 供应链', 'Master of Ceremony': '司仪', 'Framework and materials': '框架和材料',
      'Technology with operational context': '具备运营背景的科技'
    },
    es: {
      'Jan 2027': 'ene. 2027', 'Expected graduation': 'Graduación prevista', 'HKUST engineering': 'Ingeniería en HKUST', '3 lenses': '3 perspectivas',
      'People · process · technology': 'Personas · proceso · tecnología', 'Grand Prize': 'Gran Premio', '14 days': '14 días',
      'Build window': 'Tiempo de desarrollo', 'Competing teams': 'Equipos participantes', '1 system': '1 sistema',
      'Planning + explanation': 'Planificación + explicación', '5 months': '5 meses', 'Transformation & Technology': 'Transformación y Tecnología',
      '4 layers': '4 capas', 'Constraint · data · logic · interface': 'Restricción · datos · lógica · interfaz',
      'Managers trained': 'Responsables formados', 'Internal portal deployed': 'Portal interno desplegado',
      '16.9%': '16,9 %', '94.8%': '94,8 %', 'Lower operating cost': 'Menor coste operativo',
      'Fill rate in evaluation': 'Cobertura de demanda en la evaluación', '2 enterprises': '2 empresas',
      'Aviation + supply chain': 'Aviación + cadena de suministro', 'Master of Ceremony': 'Maestro de ceremonias',
      'Framework and materials': 'Marco y materiales', 'Technology with operational context': 'Tecnología con contexto operativo'
    }
  };
  Object.entries(story.nodes).forEach(([, node]) => {
    node.card.metrics.forEach(([value, label]) => {
      Object.entries(metricTranslations).forEach(([locale, dictionary]) => {
        if (value && typeof value === 'object' && !value[locale]) value[locale] = dictionary[value.en] || value.en;
        if (label && typeof label === 'object' && !label[locale]) label[locale] = dictionary[label.en] || label.en;
      });
    });
  });

  const extraKeywords = {
    aws: ['大奖', '冠军系统', 'hackatón', 'premio', 'competición'],
    haeco: ['港机', 'aviación', 'prácticas', 'cooperativa'],
    sf: ['顺丰', '供应链', '培训', 'cadena de suministro', 'formación'],
    itso: ['校园 IT', '计算机支持', '多因素认证', 'soporte informático', 'servicios informáticos'],
    inventory: ['库存', '毕业设计', 'inventario', 'fin de grado'],
    skills: ['技术', '技能', '编程', 'habilidades', 'técnico', 'programación'],
    leadership: ['领导', '团队', '管理', 'liderazgo', 'equipo', 'gestión'],
    profile: ['他是谁', '关于 Jason', '背景', 'quién', 'perfil', 'trayectoria'],
    contact: ['联系', '邮箱', '招聘', 'disponible', 'contratar', 'contacto', 'correo']
  };
  story.interruptIntents.forEach((intent) => intent.keywords.push(...(extraKeywords[intent.id] || [])));

})();
