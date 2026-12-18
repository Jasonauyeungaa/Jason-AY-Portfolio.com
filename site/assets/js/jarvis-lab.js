import * as THREE from '../vendor/three-0.185.1.module.min.js';

const JASE_BUILD = 'portfolio-particles-20261207';
document.documentElement.dataset.jarvisBuild = JASE_BUILD;

const story = window.JASE_STORY;
const renderQuality = () => document.documentElement.dataset.quality || 'balanced';
const sceneDpr = () => Math.min(devicePixelRatio || 1, { low: 1, balanced: 1.25, full: 1.65 }[renderQuality()]);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const gsap = window.gsap || null;

if (!story) throw new Error('JASE story data did not load.');

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const random = (min, max) => min + Math.random() * (max - min);

const elements = {
  skipLink: $('.skip-link'),
  topbar: $('.lab-topbar'),
  loading: $('#labLoading'),
  stage: $('#jarvisStage'),
  stageTitle: $('#stageTitle'),
  stageLead: $('#stageLead'),
  chapter: $('#chapterLabel'),
  routeMeta: $('#routeMeta'),
  orbFrame: $('#orbFrame'),
  orbStatus: $('#orbStatus'),
  canvas: $('#orbCanvas'),
  glitterCanvas: $('#glitterCanvas'),
  caption: $('#captionText'),
  entryActions: $('#entryActions'),
  visitPurposePanel: $('#visitPurpose'),
  visitFocusPanel: $('#visitFocus'),
  guideButton: $('#guideButton'),
  backLink: $('.lab-back'),
  purposePanel: $('#purposePanel'),
  purposeQuestion: $('#purposeQuestion'),
  purposeOptions: $('#purposeOptions'),
  storyControls: $('#storyControls'),
  previousButton: $('#previousButton'),
  pauseButton: $('#pauseButton'),
  nextButton: $('#nextButton'),
  progress: $('#storyProgressBar'),
  interruptForm: $('#interruptForm'),
  interruptInput: $('#interruptInput'),
  questionEvidence: $('#questionEvidence'),
  returnButton: $('#returnButton'),
  returnButtonLabel: $('#returnButtonLabel'),
  conversationDock: $('#conversationDock'),
  evidenceWrap: $('#evidenceWrap'),
  evidenceCard: $('#evidenceCard'),
  sandLayer: $('#sandLayer'),
  cardEyebrow: $('#cardEyebrow'),
  cardIndex: $('#cardIndex'),
  cardMedia: $('#cardMedia'),
  cardMediaImage: $('#cardMediaImage'),
  cardMediaLogoWrap: $('#cardMediaLogoWrap'),
  cardMediaLogo: $('#cardMediaLogo'),
  cardMediaBrand: $('#cardMediaBrand'),
  cardTitle: $('#cardTitle'),
  cardBody: $('#cardBody'),
  cardMetrics: $('#cardMetrics'),
  cardLink: $('#cardLink'),
  evidenceScrollCue: $('#evidenceScrollCue'),
  mapButton: $('#mapButton'),
  storyMap: $('#storyMap'),
  mapTitle: $('#mapTitle'),
  mapIntro: $('#mapIntro'),
  mapRoute: $('#mapRoute'),
  voiceButton: $('#voiceButton'),
  aliveButton: $('#aliveButton'),
  alivePanel: $('#alivePanel'),
  aliveTitle: $('#aliveTitle'),
  aliveIntro: $('#aliveIntro'),
  aliveStateBadge: $('#aliveStateBadge'),
  aliveEnableButton: $('#aliveEnableButton'),
  aliveSecondaryButton: $('#aliveSecondaryButton'),
  aliveCacheButton: $('#aliveCacheButton'),
  aliveModelSelect: $('#aliveModelSelect'),
  aliveModelLabel: $('#aliveModelLabel'),
  aliveModelMark: $('#aliveModelMark'),
  aliveModelName: $('#aliveModelName'),
  aliveModelMeta: $('#aliveModelMeta'),
  aliveModelSize: $('#aliveModelSize'),
  deviceChecks: $('#deviceChecks'),
  aliveProgress: $('#aliveProgress'),
  aliveProgressLabel: $('#aliveProgressLabel'),
  aliveProgressValue: $('#aliveProgressValue'),
  aliveProgressBar: $('#aliveProgressBar'),
  aliveProgressDetail: $('#aliveProgressDetail'),
  aliveProgressStages: $('#aliveProgressStages'),
  aliveError: $('#aliveError'),
  alivePrivacyTitle: $('#alivePrivacyTitle'),
  alivePrivacyBody: $('#alivePrivacyBody'),
  engineModeTitle: $('#engineModeTitle'),
  engineModeBody: $('#engineModeBody'),
  aliveTracker: $('#aliveTracker'),
  aliveTrackerOpen: $('#aliveTrackerOpen'),
  aliveTrackerCancel: $('#aliveTrackerCancel'),
  aliveTrackerTitle: $('#aliveTrackerTitle'),
  aliveTrackerDetail: $('#aliveTrackerDetail'),
  aliveTrackerValue: $('#aliveTrackerValue'),
  aliveTrackerBar: $('#aliveTrackerBar'),
  counterCurrent: $('#counterCurrent'),
  counterTotal: $('#counterTotal'),
  contactPanel: $('#contactPanel'),
  contactTitle: $('#contactTitle'),
  contactIntro: $('#contactIntro'),
  contactForm: $('#jarvisContactForm'),
  contactStatus: $('#contactStatus'),
  contactPurpose: $('#contactPurpose'),
  contactLanguage: $('#contactLanguage'),
  contactReturnUrl: $('#contactReturnUrl'),
};

const runtimeLanguage = window.JasonRuntimePrefs?.language || document.documentElement.lang || 'en';
const legacyPrefs = window.JPStore?.get('jarvis-lab-prefs', {}, { storage: 'local' }) || {};
const savedPrefs = window.JPStore?.get('jase-prefs', legacyPrefs, { storage: 'local' }) || legacyPrefs;
const supportedLanguages = ['en', 'zh-TW', 'zh-CN', 'es'];
const normalizeLanguage = (value) => {
  const language = String(value || '').toLowerCase();
  if (language.startsWith('zh-hk') || language.startsWith('zh-tw') || language.startsWith('yue')) return 'zh-TW';
  if (language.startsWith('zh')) return 'zh-CN';
  if (language.startsWith('es')) return 'es';
  return 'en';
};

const state = {
  language: normalizeLanguage(window.JPStore?.get('prefs', {})?.language || savedPrefs.language || runtimeLanguage),
  voice: savedPrefs.voice === true,
  visitPurpose: '',
  visitFocus: '',
  tailored: false,
  questionLed: false,
  route: [],
  index: -1,
  nodeId: null,
  nodeToken: 0,
  paused: reducedMotion,
  branch: false,
  branchTarget: null,
  resumeIndex: null,
  visitedChapters: new Set(),
  timer: null,
  idleNudgeTimer: null,
  progressTween: null,
  currentCaption: '',
  evidenceNarrationStage: -1,
  evidenceManualUntil: 0,
  lastViewportWidth: window.innerWidth,
};

state.alive = {
  checked: false,
  eligible: false,
  checks: [],
  status: 'idle',
  worker: null,
  ready: false,
  loading: false,
  pending: false,
  requestId: 0,
  response: '',
  baseAnswer: '',
  baseTarget: null,
  question: '',
  history: [],
  mode: savedPrefs.aliveMode === 'light' ? 'light' : ['alive', 'advanced', 'deep'].includes(savedPrefs.aliveMode) ? 'alive' : 'light',
  files: new Map(),
  progress: 0,
  phase: 'download',
  loadedBytes: 0,
  totalBytes: 0,
  speed: 0,
  eta: null,
  lastSampleAt: 0,
  lastSampleBytes: 0,
  trackerDismissed: false,
  trackerTimer: null,
  loadTimer: null,
  error: ''
};

const aliveModels = {
  light: {
    mark: '01', name: 'Instant Verified', size: '0 MB',
    meta: 'curated knowledge + deterministic routing', storage: 0
  },
  alive: {
    mark: 'Q3', name: 'Qwen3 0.6B', size: '~570 MB',
    meta: 'q4f16 · WebGPU · four-language local answers', storage: 1024 ** 3
  }
};

const aliveCopy = {
  en: {
    title: 'Make JASE alive.',
    intro: "Download one multilingual model in the background. Qwen understands the intent; Jason's verified story engine controls the facts.",
    checking: 'Checking device', suitable: 'Suitable device', unsuitable: 'Rule-based only', loading: 'Downloading', ready: 'Alive and ready',
    enable: 'Enable Alive Mode', cancel: 'Cancel download', disable: 'Turn off Alive Mode', close: 'Close', notNow: 'Not now', remove: 'Remove cached AI model',
    preparing: 'Preparing model…', downloading: 'Downloading model…', cached: 'The first load is downloaded and cached by this browser.',
    privateTitle: 'Private by design.', privateBody: "Your questions and the model's answers are processed on this device. They are not sent to Jason or an AI API.",
    unsupported: 'This device does not meet the safe performance requirements. Rule-based JASE will continue without any download.', timeout: 'This model took too long to prepare on this device. Instant Verified is still ready.',
    readyMessage: 'Alive Mode is ready. Ask naturally — I will still show only verified evidence from this portfolio.',
    disabledMessage: 'Alive Mode is off. The verified rule-based story is still active.',
    cacheRemoved: 'The cached AI model has been removed from this browser.',
    thinking: 'Understanding your question locally…', modelLabel: 'Choose response mode',
    lightOption: 'Instant Verified · no download', aliveOption: 'JASE Alive · Qwen3 0.6B',
    trackerTitle: 'JASE is downloading', trackerReady: 'JASE Alive is ready', trackerDetail: 'Keep exploring — progress stays here.',
    preparingDevice: 'Preparing on this device', cachedModel: 'Using the model saved on this device', eta: 'left',
    stages: ['Download', 'Save', 'Prepare', 'Ready'],
    checks: { secure: 'Secure browser context', browser: 'Chrome / Edge desktop preview', webgpu: 'Local AI runtime', compute: 'Suitable CPU / memory', storage: 'Enough local storage' }
  },
  'zh-TW': {
    title: 'JASE 回答模式',
    intro: '即時模式唔使下載。揀 Alive 可以喺裝置上用 Qwen 理解問題，再按 Jason 嘅作品資料回答。',
    checking: '檢查緊裝置', suitable: '呢部裝置可以用', unsuitable: '只用規則模式', loading: '下載緊', ready: 'Alive 已準備好',
    enable: '啟用 Alive Mode', cancel: '取消下載', disable: '關閉 Alive Mode', close: '關閉', notNow: '而家唔下載', remove: '移除已快取 AI 模型',
    preparing: '準備緊模型…', downloading: '下載緊模型…', cached: '第一次下載之後，模型會快取喺呢個瀏覽器。',
    privateTitle: '私隱優先。', privateBody: '你嘅問題同模型回答只會喺呢部裝置處理，唔會傳送畀 Jason 或任何 AI API。',
    unsupported: '呢部裝置未符合安全效能要求，JASE 會繼續用規則模式，唔會下載模型。', timeout: '呢部裝置準備模型時間太長，已自動返回即時已核實模式。',
    readyMessage: 'Alive Mode 已準備好。你可以自然咁問我；我仍然只會顯示作品集入面已核實嘅內容。',
    disabledMessage: 'Alive Mode 已關閉，已核實嘅規則式故事仍然會運作。',
    cacheRemoved: '已經喺呢個瀏覽器移除 AI 模型快取。',
    thinking: '喺本機理解緊你嘅問題…', modelLabel: '選擇回答模式',
    lightOption: '即時已核實 · 免下載', aliveOption: 'JASE Alive · Qwen3 0.6B',
    trackerTitle: 'JASE 背景下載緊', trackerReady: 'JASE Alive 已準備好', trackerDetail: '你可以繼續睇，進度會留喺呢度。',
    preparingDevice: '喺呢部裝置準備緊', cachedModel: '使用呢部裝置已儲存嘅模型', eta: '剩餘',
    stages: ['下載', '儲存', '準備', '完成'],
    checks: { secure: '安全瀏覽器環境', browser: 'Chrome／Edge 桌面預覽', webgpu: '本機 AI 執行環境', compute: '合適 CPU／記憶體', storage: '足夠本機儲存空間' }
  },
  'zh-CN': {
    title: 'JASE 回答模式', intro: '即时模式无需下载。选择 Alive 可在设备上用 Qwen 理解问题，再根据 Jason 的作品资料回答。',
    checking: '正在检查设备', suitable: '这台设备可以使用', unsuitable: '仅使用规则模式', loading: '正在下载', ready: 'Alive 已准备好',
    enable: '启用 Alive 模式', cancel: '取消下载', disable: '关闭 Alive 模式', close: '关闭', notNow: '暂不下载', remove: '移除已缓存 AI 模型',
    preparing: '正在准备模型…', downloading: '正在下载模型…', cached: '首次下载后，模型会缓存在这个浏览器。',
    privateTitle: '隐私优先。', privateBody: '你的问题与模型结果只在这台设备上处理，不会发送给 Jason 或 AI API。',
    unsupported: '这台设备未达到安全性能要求，JASE 会继续使用规则模式。', timeout: '这台设备准备模型时间过长，已自动返回即时已核实模式。', readyMessage: 'Alive 模式已准备好。你可以自然提问，资料仍然只来自已核实的作品集。',
    disabledMessage: 'Alive 模式已关闭，规则故事仍然可用。', cacheRemoved: '已从这个浏览器移除 AI 模型缓存。', thinking: '正在本地理解你的问题…',
    modelLabel: '选择回答模式', lightOption: '即时已核实 · 免下载', aliveOption: 'JASE Alive · Qwen3 0.6B',
    trackerTitle: 'JASE 正在后台下载', trackerReady: 'JASE Alive 已准备好', trackerDetail: '你可以继续浏览，进度会保留在这里。',
    preparingDevice: '正在这台设备上准备', cachedModel: '正在使用本机已保存的模型', eta: '剩余', stages: ['下载', '保存', '准备', '完成'],
    checks: { secure: '安全浏览器环境', browser: 'Chrome／Edge 桌面预览', webgpu: '本机 AI 运行环境', compute: '合适的 CPU／内存', storage: '足够的本地存储空间' }
  },
  es: {
    title: 'Da vida a JASE.', intro: 'Descarga un único modelo multilingüe en segundo plano. Qwen entiende la intención y el motor verificado protege los hechos.',
    checking: 'Comprobando dispositivo', suitable: 'Dispositivo compatible', unsuitable: 'Solo reglas', loading: 'Descargando', ready: 'Alive está listo',
    enable: 'Activar modo Alive', cancel: 'Cancelar descarga', disable: 'Desactivar modo Alive', close: 'Cerrar', notNow: 'Ahora no', remove: 'Eliminar modelo guardado',
    preparing: 'Preparando modelo…', downloading: 'Descargando modelo…', cached: 'Después de la primera descarga, el modelo queda guardado en este navegador.',
    privateTitle: 'Privacidad por diseño.', privateBody: 'Las preguntas y resultados se procesan en este dispositivo y no se envían a Jason ni a una API de IA.',
    unsupported: 'Este dispositivo no cumple los requisitos de rendimiento. JASE seguirá con reglas, sin descargar nada.', timeout: 'El modelo tardó demasiado en prepararse. El modo verificado instantáneo sigue disponible.', readyMessage: 'El modo Alive está listo. Pregunta con naturalidad; la evidencia seguirá limitada al portafolio verificado.',
    disabledMessage: 'El modo Alive está desactivado. La historia basada en reglas sigue disponible.', cacheRemoved: 'El modelo guardado se eliminó de este navegador.', thinking: 'Comprendiendo tu pregunta localmente…',
    modelLabel: 'Modo de respuesta', lightOption: 'Verificado al instante · sin descarga', aliveOption: 'JASE Alive · Qwen3 0.6B',
    trackerTitle: 'JASE se está descargando', trackerReady: 'JASE Alive está listo', trackerDetail: 'Puedes seguir explorando; el progreso permanece aquí.',
    preparingDevice: 'Preparando en este dispositivo', cachedModel: 'Usando el modelo guardado en este dispositivo', eta: 'restantes', stages: ['Descarga', 'Guardar', 'Preparar', 'Listo'],
    checks: { secure: 'Contexto seguro', browser: 'Vista previa en Chrome / Edge de escritorio', webgpu: 'Entorno de IA local', compute: 'CPU y memoria adecuados', storage: 'Espacio local suficiente' }
  }
};

const aliveText = (key) => aliveCopy[state.language]?.[key] || aliveCopy.en[key] || key;

const idleNudgeCopy = {
  en: 'Still deciding where to begin? Ask me about Jason’s projects, internships, skills, or leadership.',
  'zh-TW': '仲諗緊由邊度開始？你可以問我 Jason 嘅項目、實習、技能或者領導經驗。',
  'zh-CN': '还在想从哪里开始？你可以问我 Jason 的项目、实习、技能或领导经历。',
  es: '¿Aún decides por dónde empezar? Pregúntame por los proyectos, prácticas, habilidades o liderazgo de Jason.'
};

const idleAttentionCopy = {
  en: { greeting: 'HI', name: 'JASON' },
  'zh-TW': { greeting: '你好', name: 'JASON' },
  'zh-CN': { greeting: '你好', name: 'JASON' },
  es: { greeting: 'HOLA', name: 'JASON' }
};

const localized = (value, fallback = '') => {
  if (value == null) return fallback;
  if (typeof value === 'string') return value;
  return value[state.language] || value.en || fallback;
};

const ui = (key) => story.ui[state.language]?.[key] || story.ui.en[key] || key;
const matchMediaHigh = matchMedia('(dynamic-range: high)');
const visitPromptText = () => ui(state.visitPurpose === 'hiring' ? 'hiringPrompt' : state.visitPurpose === 'explore' ? 'explorePrompt' : 'welcome');

const syncRouteLabels = () => {
  elements.routeMeta.hidden = !state.route.length;
  elements.routeMeta.textContent = ui(state.tailored ? 'tailoredTour' : 'tour');
  elements.returnButtonLabel.textContent = ui(state.questionLed ? 'continueTour' : 'returnStory');
};

const evidenceCopy = {
  en: { more: 'More evidence ↓' },
  'zh-TW': { more: '仲有內容 ↓' },
  'zh-CN': { more: '更多内容 ↓' },
  es: { more: 'Más evidencia ↓' }
};

const logoBrandLabels = {
  c4t: 'C4T Labs',
  aws: 'AWS',
  haeco: 'HAECO',
  'sf-dhl': 'SF × DHL',
  hkust: 'HKUST',
  brand: 'Project evidence'
};

const basicAssistant = {
  engine: null,
  lastUserQuery: '',
  lastTopic: '',
};

const tabStorage = { storage: 'session' };
const activeChatKey = 'dot-active-session';
const storyProgressKey = 'jase-story-progress';
const chatLifetime = 30 * 24 * 60 * 60 * 1000;
const sessionLastTouch = (session) => Math.max(
  Number(session.updatedAt) || 0,
  Number(session.messages.at(-1)?.time) || 0,
  Date.parse(session.createdAt || '') || 0
);
const readSharedBotSessions = () => {
  const sessions = window.JPStore?.get('sessions', []);
  return Array.isArray(sessions) ? sessions.filter(session => session?.id
    && Array.isArray(session.messages) && Date.now() - sessionLastTouch(session) < chatLifetime) : [];
};

const detectMessageLanguage = (text) => {
  const value = String(text || '');
  const chinese = window.JasonAssistantEngine?.detectCjkLanguage(value, state.language);
  if (chinese) return chinese;
  if (/[áéíóúñ¿¡]/iu.test(value)) return 'es';
  return 'en';
};

const restoreChatContext = () => {
  const activeId = window.JPStore?.get(activeChatKey, '', tabStorage);
  const messages = readSharedBotSessions().find(session => session.id === activeId)?.messages || [];
  const publicMessages = messages.filter(message => typeof message.text === 'string' &&
    !message.privateTurn && !window.JasonAssistantEngine?.containsPrivateChatText(message.text));
  const latestQuestion = publicMessages.findLast(message => message.sender === 'user');
  const latestAnswer = publicMessages.findLast(message => message.sender === 'assistant' && message.topic);
  basicAssistant.lastUserQuery = latestQuestion?.text.slice(0, 500) || '';
  basicAssistant.lastTopic = latestAnswer?.topic || '';
  state.alive.history = publicMessages.slice(-6).map(message => ({
    role: message.sender === 'user' ? 'user' : 'assistant',
    content: message.text.slice(0, 1600)
  }));
  // Older history entries did not store a topic. Recover it from the last question.
  if (latestQuestion && !basicAssistant.lastTopic) {
    const answer = basicAssistant.engine?.respond({
      message: latestQuestion.text, lang: detectMessageLanguage(latestQuestion.text),
      currentPage: 'jase.html', requestedMode: 'short'
    });
    basicAssistant.lastTopic = answer?.topic || '';
  }
};

const initBasicAssistant = () => {
  if (!window.JasonAssistantEngine || !window.JASON_ASSISTANT_KNOWLEDGE) return;
  basicAssistant.engine = new window.JasonAssistantEngine({ page: 'jarvis-lab' });
  basicAssistant.engine.setKnowledge(window.JASON_ASSISTANT_KNOWLEDGE);
  restoreChatContext();
};

const saveSharedJaseExchange = (question, answer, response = {}) => {
  const store = window.JPStore;
  if (!store || !question || !answer || response.unsupported ||
      window.JasonAssistantEngine?.containsPrivateChatText(question) ||
      window.JasonAssistantEngine?.containsPrivateChatText(answer) ||
      window.JasonAssistantEngine?.isContactIntent(question)) return;
  const now = Date.now();
  const activeId = store.get(activeChatKey, '', tabStorage);
  const sessions = readSharedBotSessions();
  const active = sessions.find(session => session.id === activeId);
  const session = active || {
    id: 'jb_' + crypto.randomUUID(),
    title: question.slice(0, 40),
    messages: [],
    createdAt: new Date(now).toISOString()
  };
  session.messages = [...session.messages,
    { text: question.slice(0, 500), sender: 'user', time: now },
    {
      text: answer.slice(0, 1600), sender: 'assistant', time: now + 1, topic: response.topic || '',
      suggestions: (response.sources || []).filter(source => window.JasonDot?.validLink(source.link))
        .slice(0, 3).map(source => ({ display: source.text, action: 'open-url', url: source.link }))
    }
  ];
  session.updatedAt = now + 1;
  const updated = [...sessions.filter(item => item !== active), session].slice(-5);
  if (store.set('sessions', updated)) store.set(activeChatKey, session.id, tabStorage);
};

const saveStoryProgress = () => {
  const resumeIndex = state.branch ? state.resumeIndex ?? state.index : state.index;
  if (!state.route[resumeIndex]) return;
  window.JPStore?.set(storyProgressKey, {
    route: state.route,
    index: resumeIndex,
    topic: chapterTopics[state.route[resumeIndex]] || '',
    purpose: state.visitPurpose,
    focus: state.visitFocus,
    visited: [...state.visitedChapters],
    tailored: state.tailored
  }, tabStorage);
};

const restoreStoryProgress = () => {
  const progress = window.JPStore?.get(storyProgressKey, null, tabStorage);
  if (!Array.isArray(progress?.route) || progress.route.length > Object.keys(story.nodes).length ||
      !progress.route.every(id => Object.hasOwn(story.nodes, id)) ||
      !Number.isInteger(progress.index) || !progress.route[progress.index]) return false;
  state.route = progress.route;
  state.index = progress.index;
  state.visitPurpose = ['explore', 'hiring'].includes(progress.purpose) ? progress.purpose : '';
  state.visitFocus = ['engineering', 'startup', 'operations'].includes(progress.focus) ? progress.focus : '';
  state.visitedChapters = new Set(Array.isArray(progress.visited) ? progress.visited : []);
  state.tailored = Boolean(progress.tailored);
  // Returning to a tour should not advance the chapter while the visitor settles in.
  state.paused = true;
  applyContactDefaults();
  document.body.dataset.jaseEntry = 'ready';
  glitter.setCaptureEnabled(true);
  showNode(state.route[state.index]);
  return true;
};

const setHidden = (element, hidden) => {
  if (element) element.hidden = Boolean(hidden);
};

const setOrbState = (key) => {
  const label = $('[data-ui]', elements.orbStatus);
  if (label) label.textContent = ui(key);
  elements.orbFrame.classList.toggle('is-speaking', key === 'speaking');
  document.body.dataset.jaseState = key;
};

const hasShownIdleNudge = () => {
  try { return window.sessionStorage.getItem('jase:idle-nudge-shown') === '1'; } catch (_) { return false; }
};

const scheduleIdleNudge = () => {
  window.clearTimeout(state.idleNudgeTimer);
  if (hasShownIdleNudge()) {
    orb?.cancelIdleAttentionSequence?.();
    return;
  }
  state.idleNudgeTimer = window.setTimeout(() => {
    state.idleNudgeTimer = null;
    const stillAtEntry = !state.route.length
      && !state.nodeId
      && !state.branch
      && !state.visitPurpose
      && document.activeElement !== elements.interruptInput
      && elements.purposePanel.hidden
      && !elements.entryActions.hidden
      && document.visibilityState === 'visible';
    if (!stillAtEntry || orb.dragging || feeding) return;
    try { window.sessionStorage.setItem('jase:idle-nudge-shown', '1'); } catch (_) { /* session-only enhancement */ }
    const prompt = idleNudgeCopy[state.language] || idleNudgeCopy.en;
    elements.caption.textContent = prompt;
    state.currentCaption = prompt;
    if (reducedMotion) {
      setOrbState('listening');
      return;
    }
    setOrbState('speaking');
    orb.setSpeaking(true);
    orb.playIdleAttentionSequence(idleAttentionCopy[state.language] || idleAttentionCopy.en, () => {
      orb.setSpeaking(false);
      setOrbState('listening');
    });
  }, 12000);
};

const savePrefs = () => {
  window.JPStore?.set('jase-prefs', {
    language: state.language,
    voice: state.voice,
    aliveMode: state.alive.mode,
    aliveEnabled: state.alive.ready
  }, { storage: 'local' });
};

const formatBytes = (bytes) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
  return `${Math.round(bytes / 1024 ** 2)} MB`;
};

const formatDuration = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '';
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))}s`;
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.round(seconds % 60);
  return `${minutes}m ${remainder}s`;
};

const checkAliveDevice = async ({ force = false } = {}) => {
  if (state.alive.checked && !force) return state.alive.eligible;
  const generative = state.alive.mode === 'alive';
  const localhost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const secure = window.isSecureContext || localhost;
  const cores = navigator.hardwareConcurrency || 0;
  const memory = navigator.deviceMemory || null;
  const compute = generative
    ? cores >= 8 && (memory == null || memory >= 8)
    : cores >= 2 && (memory == null || memory >= 2);
  const userAgent = navigator.userAgent || '';
  const desktopChromium = window.innerWidth > 820
    && /(Chrome|Chromium|Edg)\//.test(userAgent)
    && !/(Mobile|Android|CriOS)/.test(userAgent);
  let webgpu = !generative;
  if (generative) {
    try {
      const adapter = await navigator.gpu?.requestAdapter?.({ powerPreference: 'high-performance' });
      webgpu = Boolean(adapter && adapter.features?.has('shader-f16'));
    } catch (_) { webgpu = false; }
  }

  let storage = true;
  let storageDetail = '';
  try {
    const estimate = await navigator.storage?.estimate?.();
    if (estimate?.quota) {
      const free = Math.max(0, estimate.quota - (estimate.usage || 0));
      storage = free >= aliveModels[state.alive.mode].storage;
      storageDetail = formatBytes(free);
    }
  } catch (_) { storage = true; }

  state.alive.checks = [
    { id: 'secure', pass: secure },
    ...(generative ? [{ id: 'browser', pass: desktopChromium }] : []),
    ...(generative ? [{ id: 'webgpu', pass: webgpu }] : []),
    { id: 'compute', pass: compute },
    { id: 'storage', pass: storage, detail: storageDetail }
  ];
  state.alive.eligible = secure && webgpu && compute && storage && (!generative || desktopChromium);
  state.alive.checked = true;
  updateAliveUI();
  return state.alive.eligible;
};

const renderDeviceChecks = () => {
  elements.deviceChecks.replaceChildren();
  const labels = aliveText('checks');
  state.alive.checks.forEach((check) => {
    const item = document.createElement('li');
    item.className = check.pass ? 'is-pass' : 'is-fail';
    const dot = document.createElement('i');
    dot.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = `${labels[check.id]}${check.detail ? ` · ${check.detail}` : ''}`;
    item.append(dot, label);
    elements.deviceChecks.appendChild(item);
  });
};

const updateAliveUI = () => {
  const alive = state.alive;
  const model = aliveModels[alive.mode];
  const localizedPanel = {
    en:['On this device','Four languages','Instant answers'],
    'zh-TW':['裝置上運行','支援四種語言','即時回答'],
    'zh-CN':['设备上运行','支持四种语言','即时回答'],
    es:['En este dispositivo','Cuatro idiomas','Respuestas al instante']
  }[state.language];
  document.querySelector('#alivePanel .panel-kicker').textContent = localizedPanel[0];
  elements.aliveTitle.textContent = aliveText('title');
  elements.aliveIntro.textContent = aliveText('intro');
  elements.alivePrivacyTitle.textContent = aliveText('privateTitle');
  elements.alivePrivacyBody.textContent = aliveText('privateBody');
  elements.aliveCacheButton.textContent = aliveText('remove');
  elements.aliveModelLabel.textContent = aliveText('modelLabel');
  elements.aliveModelSelect.options[0].textContent = aliveText('lightOption');
  elements.aliveModelSelect.options[1].textContent = aliveText('aliveOption');
  elements.aliveModelSelect.value = alive.mode;
  elements.aliveModelSelect.disabled = alive.loading || alive.ready;
  elements.aliveModelMark.textContent = model.mark;
  elements.aliveModelName.textContent = model.name;
  elements.aliveModelMeta.textContent = alive.mode === 'light' ? localizedPanel[2] : 'WebGPU · '+localizedPanel[1];
  elements.aliveModelSize.textContent = model.size;
  renderDeviceChecks();

  let badge = aliveText('checking');
  let badgeState = '';
  let primary = aliveText('enable');
  let secondary = aliveText('notNow');
  if (alive.loading) {
    badge = aliveText('loading');
    badgeState = 'ready';
    primary = aliveText('cancel');
  } else if (alive.ready) {
    badge = aliveText('ready');
    badgeState = 'ready';
    primary = aliveText('disable');
    secondary = aliveText('close');
  } else if (alive.checked && alive.eligible) {
    badge = aliveText('suitable');
    badgeState = 'ready';
  } else if (alive.checked) {
    badge = aliveText('unsuitable');
    badgeState = 'blocked';
  }

  elements.aliveStateBadge.textContent = badge;
  elements.aliveStateBadge.dataset.state = badgeState;
  elements.aliveEnableButton.firstChild.textContent = `${primary} `;
  elements.aliveEnableButton.disabled = alive.checked && !alive.eligible && !alive.loading && !alive.ready;
  elements.aliveSecondaryButton.textContent = secondary;
  elements.aliveButton.setAttribute('aria-pressed', String(alive.ready));
  elements.aliveButton.setAttribute('aria-label', `${aliveText('title')} ${badge}`);
  elements.aliveButton.classList.toggle('is-loading', alive.loading);
  elements.aliveCacheButton.hidden = !alive.ready;
  elements.aliveProgress.hidden = !alive.loading;
  const contextualNote = alive.error;
  elements.aliveError.hidden = !contextualNote;
  elements.aliveError.textContent = contextualNote || '';
  elements.aliveProgressLabel.textContent = alive.phase === 'download' ? aliveText('downloading') : aliveText('preparing');
  elements.aliveProgressValue.textContent = `${Math.round(alive.progress)}%`;
  elements.aliveProgressBar.style.width = `${alive.progress}%`;
  const progressParts = [];
  if (alive.loadedBytes > 0) progressParts.push(`${formatBytes(alive.loadedBytes)}${alive.totalBytes > 0 ? ` / ${formatBytes(alive.totalBytes)}` : ''}`);
  if (alive.speed > 0) progressParts.push(`${(alive.speed / 1024 ** 2).toFixed(1)} MB/s`);
  if (alive.eta != null) progressParts.push(`${aliveText('eta')} ${formatDuration(alive.eta)}`);
  elements.aliveProgressDetail.textContent = progressParts.join(' · ') || aliveText(alive.phase === 'prepare' ? 'preparingDevice' : 'cached');
  const stageOrder = ['download', 'cache', 'prepare', 'ready'];
  const currentStage = stageOrder.indexOf(alive.phase);
  $$('#aliveProgressStages li').forEach((item, index) => {
    item.textContent = aliveText('stages')[index];
    item.classList.toggle('is-complete', index < currentStage || alive.ready);
    item.classList.toggle('is-active', index === currentStage && !alive.ready);
  });

  const trackerVisible = !alive.trackerDismissed && elements.alivePanel.hidden && (alive.loading || alive.ready);
  elements.aliveTracker.hidden = !trackerVisible;
  elements.aliveTracker.classList.toggle('is-ready', alive.ready);
  elements.aliveTrackerTitle.textContent = alive.ready ? aliveText('trackerReady') : aliveText('trackerTitle');
  elements.aliveTrackerDetail.textContent = alive.ready ? aliveText('readyMessage') : (progressParts.join(' · ') || aliveText('trackerDetail'));
  elements.aliveTrackerValue.textContent = alive.ready ? '100%' : `${Math.round(alive.progress)}%`;
  elements.aliveTrackerBar.style.width = `${alive.ready ? 100 : alive.progress}%`;

  if (!alive.checked) {
    elements.aliveError.hidden = true;
  } else if (!alive.eligible && !alive.ready && !alive.error) {
    elements.aliveError.hidden = false;
    elements.aliveError.textContent = aliveText('unsupported');
  }

  const buttonLabel = $('[data-ui]', elements.aliveButton);
  if (buttonLabel) buttonLabel.textContent = ui('aliveMode');
  elements.engineModeTitle.textContent = ui(alive.ready ? 'aliveActive' : 'ruleBased');
  elements.engineModeBody.textContent = ui(alive.ready ? 'aliveActiveBody' : 'aliveAvailable');
  $('.map-engine-note__icon')?.replaceChildren(document.createTextNode(alive.ready ? 'AI' : 'R'));
};

class GlitterField {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas?.getContext?.('2d', { alpha: true }) || null;
    this.stars = [];
    this.frame = null;
    this.lastTime = performance.now();
    this.visible = true;
    this.direction = 1;
    this.width = 1;
    this.height = 1;
    this.dpr = 1;
    this.activity = 0;
    this.lastPaintTime = 0;
    this.lastCaptureAt = performance.now();
    this.manualCaptureUntil = 0;
    this.boostUntil = 0;
    this.captureEnabled = false;
    this.absorbKnowledge = null;
    this.orbZone = document.querySelector('.orb-zone');
    this.palette = ['#8edcf4', '#d9eaf1', '#d7b87a'];
    if (!this.context) return;
    this.resize = this.resize.bind(this);
    this.draw = this.draw.bind(this);
    window.addEventListener('resize', this.resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      this.visible = !document.hidden;
      this.lastTime = performance.now();
    });
    this.resize();
    if (reducedMotion) this.renderStatic();
    else this.frame = window.requestAnimationFrame(this.draw);
  }

  get count() {
    const width = window.innerWidth || 1024;
    if (renderQuality() === 'low') return 100;
    const lowPower = (navigator.deviceMemory && navigator.deviceMemory <= 4)
      || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    if (reducedMotion) return 150;
    if (width < 600) return lowPower ? 180 : 240;
    if (width < 1024) return lowPower ? 240 : 300;
    return lowPower ? 280 : 360;
  }

  makeStar(atFarPlane = false) {
    return {
      // A rectangular field avoids reading as a second, viewport-sized orb.
      x: random(-1.08, 1.08),
      y: random(-1.08, 1.08),
      z: atFarPlane ? random(0.92, 1.08) : random(0.5, 1.08),
      previousZ: 1,
      phase: random(0, Math.PI * 2),
      wobble: random(0.002, 0.012),
      size: random(0.55, 1.45),
      speed: random(0.72, 1.3),
      sparkle: Math.random() < 0.12 ? random(1.8, 3.2) : 1,
      color: this.palette[Math.floor(Math.random() * this.palette.length)],
      capture: null
    };
  }

  setAbsorber(callback) {
    this.absorbKnowledge = typeof callback === 'function' ? callback : null;
  }

  setCaptureEnabled(enabled) {
    this.captureEnabled = Boolean(enabled) && !reducedMotion;
    if (this.captureEnabled) this.lastCaptureAt = performance.now();
  }

  boost(duration = 1600) {
    if (reducedMotion) return;
    this.boostUntil = Math.max(this.boostUntil, performance.now() + duration);
  }

  resize() {
    if (!this.canvas || !this.context) return;
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, rect.width || window.innerWidth || 1);
    this.height = Math.max(1, rect.height || window.innerHeight || 1);
    this.dpr = sceneDpr();
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.context.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.stars = Array.from({ length: this.count }, () => this.makeStar());
    this.context.clearRect(0, 0, this.width, this.height);
    if (reducedMotion) this.renderStatic();
  }

  project(star, z, time = 0) {
    const depth = Math.max(0.08, z);
    const near = 1 - Math.min(depth, 1);
    const scale = 0.55 + near * 0.6;
    const turbulence = Math.sin(time * 0.00042 + star.phase)
      * star.wobble * near * Math.min(this.width, this.height);
    return {
      x: this.width / 2 + star.x * this.width * 0.5 * scale + turbulence,
      y: this.height / 2 + star.y * this.height * 0.5 * scale + turbulence * 0.38
    };
  }

  paintStar(star, time, staticFrame = false) {
    const current = this.project(star, star.z, time);
    const previous = this.project(star, star.previousZ || star.z, time);
    const near = 1 - Math.min(star.z, 1);
    const glitter = !staticFrame && Math.sin(time * 0.004 + star.phase * 3) > 0.965 ? star.sparkle : 1;
    const radius = Math.max(0.32, (0.35 + near * 1.7) * star.size * glitter);
    this.context.strokeStyle = star.color;
    this.context.fillStyle = star.color;
    this.context.globalAlpha = Math.min(0.74, 0.12 + near * 0.48) * (glitter > 1 ? 1 : 0.72);
    if (!staticFrame && near > 0.36) {
      this.context.lineWidth = Math.max(0.35, radius * 0.42);
      this.context.beginPath();
      this.context.moveTo(previous.x, previous.y);
      this.context.lineTo(current.x, current.y);
      this.context.stroke();
    }
    this.context.beginPath();
    this.context.arc(current.x, current.y, radius, 0, Math.PI * 2);
    this.context.fill();
  }

  beginCapture(star, time, startOverride = null, source = 'ambient') {
    if (!star || star.capture || !this.orbZone) return false;
    const canvasBounds = this.canvas.getBoundingClientRect();
    const projected = this.project(star, star.z, time);
    const start = startOverride ? {
      x: clamp(startOverride.x - canvasBounds.left, 0, canvasBounds.width),
      y: clamp(startOverride.y - canvasBounds.top, 0, canvasBounds.height)
    } : projected;
    const orbBounds = this.orbZone.getBoundingClientRect();
    const targetX = orbBounds.left + orbBounds.width / 2 - canvasBounds.left;
    const targetY = orbBounds.top + orbBounds.height / 2 - canvasBounds.top;
    const dx = targetX - start.x;
    const dy = targetY - start.y;
    const bend = random(-0.24, 0.24) * Math.min(this.width, this.height);
    star.capture = {
      source,
      startedAt: time,
      duration: random(980, 1420),
      startX: start.x,
      startY: start.y,
      controlX: start.x + dx * 0.48 - (dy / Math.max(1, Math.hypot(dx, dy))) * bend,
      controlY: start.y + dy * 0.48 + (dx / Math.max(1, Math.hypot(dx, dy))) * bend
    };
    return true;
  }

  captureFromPoint(clientX, clientY) {
    if (!this.captureEnabled || reducedMotion) return false;
    // Manual clicks can overlap: retire only ambient journeys so a second
    // click never removes a still-travelling dot created by the first click.
    this.stars.forEach((star, index) => {
      if (star.capture?.source === 'ambient') this.stars[index] = this.makeStar(true);
    });
    const manualInFlight = this.stars.reduce((total, star) => total + (star.capture?.source === 'manual' ? 1 : 0), 0);
    if (manualInFlight >= (renderQuality() === 'low' ? 12 : 24)) return false;
    const candidate = this.stars.find((star) => !star.capture);
    if (!candidate) return false;
    const now = performance.now();
    const started = this.beginCapture(candidate, now, { x: clientX, y: clientY }, 'manual');
    if (started) {
      this.lastCaptureAt = now;
      this.manualCaptureUntil = now + 1900;
      this.boost(1500);
    }
    return started;
  }

  paintCapture(star, time) {
    const capture = star.capture;
    if (!capture || !this.orbZone) return false;
    const canvasBounds = this.canvas.getBoundingClientRect();
    const orbBounds = this.orbZone.getBoundingClientRect();
    const targetX = orbBounds.left + orbBounds.width / 2 - canvasBounds.left;
    const targetY = orbBounds.top + orbBounds.height / 2 - canvasBounds.top;
    const progress = clamp((time - capture.startedAt) / capture.duration, 0, 1);
    const eased = capture.source === 'manual' ? progress * (.55 + .45 * progress) : 1 - Math.pow(1 - progress, 3);
    const inverse = 1 - eased;
    const x = inverse * inverse * capture.startX
      + 2 * inverse * eased * capture.controlX
      + eased * eased * targetX;
    const y = inverse * inverse * capture.startY
      + 2 * inverse * eased * capture.controlY
      + eased * eased * targetY;
    const previousProgress = Math.max(0, progress - 0.055);
    const previousEased = capture.source === 'manual'
      ? previousProgress * (.55 + .45 * previousProgress)
      : 1 - Math.pow(1 - previousProgress, 3);
    const previousInverse = 1 - previousEased;
    const previousX = previousInverse * previousInverse * capture.startX
      + 2 * previousInverse * previousEased * capture.controlX
      + previousEased * previousEased * targetX;
    const previousY = previousInverse * previousInverse * capture.startY
      + 2 * previousInverse * previousEased * capture.controlY
      + previousEased * previousEased * targetY;
    const arrival = Math.sin(Math.min(1, progress) * Math.PI);
    const radius = (1.15 + arrival * 1.45) * star.size;
    this.context.globalAlpha = 0.96;
    this.context.strokeStyle = star.color;
    this.context.lineWidth = Math.max(0.7, radius * 0.62);
    this.context.beginPath();
    this.context.moveTo(previousX, previousY);
    this.context.lineTo(x, y);
    this.context.stroke();
    this.context.shadowColor = star.color;
    this.context.shadowBlur = 12 + arrival * 10;
    this.context.fillStyle = star.color;
    this.context.beginPath();
    this.context.arc(x, y, radius, 0, Math.PI * 2);
    this.context.fill();
    this.context.shadowBlur = 0;
    if (progress < 1) return false;
    this.absorbKnowledge?.(capture.source === 'manual' ? 11 : 1);
    return true;
  }

  renderStatic() {
    if (!this.context) return;
    this.context.clearRect(0, 0, this.width, this.height);
    this.context.save();
    this.context.globalCompositeOperation = 'lighter';
    this.stars.forEach((star) => this.paintStar(star, 0, true));
    this.context.restore();
  }

  draw(time) {
    this.frame = window.requestAnimationFrame(this.draw);
    if (!this.visible || !this.context) return;
    const engaged = document.body.dataset.jaseState === 'speaking'
      || this.orbZone?.classList.contains('is-interacting')
      || Boolean(document.body.dataset.jaseWord);
    const boosted = engaged || time < this.boostUntil;
    const targetActivity = boosted ? 1 : 0;
    this.activity += (targetActivity - this.activity) * 0.08;
    const frameInterval = renderQuality() === 'low' ? 50 : boosted ? (1000 / 45) : (1000 / 24);
    if (time - this.lastPaintTime < frameInterval) return;
    this.lastPaintTime = time;
    const delta = clamp((time - this.lastTime) / 1000, 0, 0.05);
    this.lastTime = time;
    this.context.save();
    this.context.globalCompositeOperation = 'destination-out';
    this.context.fillStyle = 'rgba(0, 0, 0, 0.23)';
    this.context.fillRect(0, 0, this.width, this.height);
    this.context.restore();
    this.context.save();
    this.context.globalCompositeOperation = 'lighter';
    const inFlight = this.stars.reduce((total, star) => total + (star.capture ? 1 : 0), 0);
    const captureInterval = boosted ? 720 : 2350;
    const captureLimit = boosted ? 4 : 2;
    if (this.captureEnabled
      && time >= this.manualCaptureUntil
      && time - this.lastCaptureAt >= captureInterval
      && inFlight < captureLimit) {
      const candidate = this.stars.find((star) => !star.capture && star.z > 0.24 && star.z < 0.92);
      if (candidate && this.beginCapture(candidate, time)) this.lastCaptureAt = time;
    }
    this.stars.forEach((star, index) => {
      if (star.capture) {
        if (this.paintCapture(star, time)) this.stars[index] = this.makeStar(true);
        return;
      }
      star.previousZ = star.z;
      const travelSpeed = 0.018 + this.activity * 0.07;
      star.z -= delta * travelSpeed * star.speed * this.direction;
      if (star.z < 0.1 || star.z > 1.12) this.stars[index] = this.makeStar(true);
      else this.paintStar(star, time, false);
    });
    this.context.restore();
  }
}

class ParticleOrb {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.points = null;
    this.geometry = null;
    this.material = null;
    this.base = null;
    this.shapeBase = null;
    this.shapeFrom = null;
    this.shapeTo = null;
    this.shapeTargets = null;
    this.shapeProgress = 1;
    this.shapeDuration = 1;
    this.shapeName = 'sphere';
    this.shapeReturnTimer = null;
    this.phase = null;
    this.displacement = null;
    this.velocity = null;
    this.sourceColors = null;
    this.targetColors = null;
    this.toneTween = null;
    this.particleCount = 0;
    this.speaking = 0;
    this.targetSpeaking = 0;
    this.pointer = { x: 0, y: 0, influence: 0 };
    this.pointerTarget = { x: 0, y: 0, influence: 0 };
    this.touchImpulse = 0;
    this.clickBloom = 0;
    this.dragging = false;
    this.activePointerId = null;
    this.dragYaw = 0;
    this.dragPitch = 0;
    this.dragVelocity = 0;
    this.pitchVelocity = 0;
    this.lastPointerX = 0;
    this.lastPointerY = 0;
    this.lastDragRippleAt = 0;
    this.groupOffset = { x: 0, y: 0 };
    this.groupTarget = { x: 0, y: 0 };
    this.returnAt = 0;
    this.autoYaw = 0;
    this.rotationSpeed = (Math.PI * 2) / 34;
    this.driftDirection = Math.random() > 0.5 ? 1 : -1;
    this.baseParticleSize = 0.04;
    this.baseMaterialOpacity = 1;
    this.materialOpacityTarget = 1;
    this.haloMaterials = [];
    this.haloOpacity = [0.18, 0.035];
    this.lightTheme = document.documentElement.dataset.theme === 'light';
    this.tonePalette = story.tones.welcome;
    this.interactionRotation = new THREE.Matrix4();
    this.knowledgeGeometry = null;
    this.knowledgeMaterial = null;
    this.knowledgePoints = null;
    this.knowledgePositions = null;
    this.knowledgeColors = null;
    this.knowledgeSources = null;
    this.knowledgeOffsets = null;
    this.knowledgeCount = 0;
    this.charge = 0;
    this.knowledgeMax = 0;
    this.wordMode = false;
    this.wordTargets = new Map();
    this.topicWordTimer = null;
    this.openingTimer = null;
    this.idleAttentionTimers = [];
    this.interactionReady = reducedMotion;
    this.exiting = false;
    this.lastRippleAt = 0;
    this.startedAt = performance.now();
    this.lastElapsed = 0;
    this.resizeObserver = null;
    this.frame = null;
    this.visible = true;
    this.init();
  }

  init() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: renderQuality() !== 'low',
        powerPreference: renderQuality() === 'full' ? 'high-performance' : 'default'
      });
      this.renderer.setPixelRatio(sceneDpr());
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.42;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 30);
      this.camera.position.z = 6.25;

      const isCompact = window.matchMedia('(max-width: 820px)').matches;
      const count = reducedMotion ? (isCompact ? 1050 : 1450)
        : { low: 1050, balanced: 1900, full: 3200 }[renderQuality()];
      this.particleCount = count;
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      this.base = new Float32Array(count * 3);
      this.phase = new Float32Array(count);
      this.displacement = new Float32Array(count * 3);
      this.velocity = new Float32Array(count * 3);
      this.sourceColors = new Float32Array(count * 3);
      this.targetColors = new Float32Array(count * 3);

      const palette = this.makeTonePalette(this.tonePalette);
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let index = 0; index < count; index += 1) {
        const y = 1 - (index / (count - 1)) * 2;
        const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = golden * index + random(-0.055, 0.055);
        const radius = 2.0 + random(-0.16, 0.18);
        const offset = index * 3;
        const x = Math.cos(theta) * radiusAtY * radius;
        const py = y * radius;
        const z = Math.sin(theta) * radiusAtY * radius;
        positions[offset] = x;
        positions[offset + 1] = py;
        positions[offset + 2] = z;
        this.base[offset] = x;
        this.base[offset + 1] = py;
        this.base[offset + 2] = z;
        this.phase[index] = random(0, Math.PI * 2);

        const color = palette[(index % 6) % palette.length].clone();
        color.offsetHSL(random(-0.025, 0.025), random(-0.05, 0.08), random(-0.02, 0.14));
        colors[offset] = color.r;
        colors[offset + 1] = color.g;
        colors[offset + 2] = color.b;
        this.sourceColors[offset] = color.r;
        this.sourceColors[offset + 1] = color.g;
        this.sourceColors[offset + 2] = color.b;
      }

      const makeTarget = (mapper) => {
        const target = new Float32Array(count * 3);
        for (let index = 0; index < count; index += 1) {
          const offset = index * 3;
          const value = mapper(index, offset, index / Math.max(1, count - 1));
          target[offset] = value[0];
          target[offset + 1] = value[1];
          target[offset + 2] = value[2];
        }
        return target;
      };
      this.shapeTargets = {
        // A torn photosphere with a denser inner cloud and polar filaments.
        sphere: makeTarget((i, o) => {
          const x = this.base[o], y = this.base[o+1], z = this.base[o+2];
          const core = i % 7 === 0;
          if (i % 5 === 0) {
            const a = golden*i, lane = i%3;
            const r = 1.36 + .21*Math.sin(3*a+lane) + .05*x;
            return [r*Math.cos(a),.46*r*Math.sin(a)+.67*Math.sin(2*a+lane),r*Math.sin(a)];
          }
          const radius = core ? .08 + .35 * Math.sin(this.phase[i]) ** 2
            : .69 + .061*Math.sin(4*x+2*z)*Math.cos(3*y-z) + .04*Math.sin(this.phase[i]);
          const angle = .67*y + .18*Math.sin(y*5);
          return [(x*Math.cos(angle)-z*Math.sin(angle))*radius, y*radius,
            (x*Math.sin(angle)+z*Math.cos(angle))*radius];
        }),
        bloom: makeTarget((i,o) => {
          const a = golden*i;
          const r = 1.04 + .6*Math.cos(5*a) + .14*this.base[o];
          return [r*Math.cos(a),r*Math.sin(a),.6*Math.sin(a*5)+this.base[o+2]*.13];
        }),
        ring: makeTarget(i => window.jaseGrain('eclipse',i)),
        flight: makeTarget(i => window.jaseGrain('flight',i)),
        routes: makeTarget((i,o,p) => {
          const lane = i%5-2;
          const u = p*2-1;
          const node = i%4===0;
          const x = node ? Math.sign(u)*1.43 : u*1.43;
          const jitter = node ? .135 : .065;
          return [x+this.base[o]*jitter,lane*(.27+.37*u*u)+this.base[o+1]*jitter,
            .69*Math.sin(p*Math.PI)*(lane+.4)+this.base[o+2]*jitter];
        }),
        galaxy: makeTarget(i => window.jaseGrain('spiral',i)),
      };
      this.shapeBase = new Float32Array(this.base);
      this.shapeFrom = new Float32Array(this.base);
      this.shapeTo = new Float32Array(this.base);

      this.geometry = new THREE.BufferGeometry();
      this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const dotCanvas = document.createElement('canvas');
      dotCanvas.width = 32;
      dotCanvas.height = 32;
      const dotContext = dotCanvas.getContext('2d');
      const dotGradient = dotContext?.createRadialGradient(16, 16, 0, 16, 16, 16);
      if (dotContext && dotGradient) {
        dotGradient.addColorStop(0, 'rgba(255,255,255,1)');
        dotGradient.addColorStop(0.16, 'rgba(255,255,255,1)');
        dotGradient.addColorStop(0.44, 'rgba(255,255,255,0.92)');
        dotGradient.addColorStop(0.72, 'rgba(255,255,255,0.3)');
        dotGradient.addColorStop(1, 'rgba(255,255,255,0)');
        dotContext.fillStyle = dotGradient;
        dotContext.fillRect(0, 0, 32, 32);
      }
      const dotTexture = new THREE.CanvasTexture(dotCanvas);
      dotTexture.colorSpace = THREE.SRGBColorSpace;
      this.material = new THREE.PointsMaterial({
        size: isCompact ? 0.058 : 0.043,
        sizeAttenuation: true,
        transparent: true,
        opacity: this.baseMaterialOpacity,
        map: dotTexture,
        alphaTest: 0.018,
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.baseParticleSize = this.material.size;
      this.points = new THREE.Points(this.geometry, this.material);
      this.scene.add(this.points);
      const haloMaterial = this.material.clone();
      haloMaterial.size *= 1.72;
      haloMaterial.opacity = this.haloOpacity[0];
      const halo = new THREE.Points(this.geometry, haloMaterial);
      halo.renderOrder = -1;
      this.points.add(halo);
      const haloFarMaterial = this.material.clone();
      haloFarMaterial.size *= 2.75;
      haloFarMaterial.opacity = this.haloOpacity[1];
      const haloFar = new THREE.Points(this.geometry, haloFarMaterial);
      haloFar.renderOrder = -2;
      this.points.add(haloFar);
      this.haloMaterials = [haloMaterial, haloFarMaterial];

      this.knowledgeMax = Math.floor(count*.48);
      this.knowledgePositions = new Float32Array(this.knowledgeMax * 3);
      this.knowledgeColors = new Float32Array(this.knowledgeMax * 3);
      this.knowledgeSources = new Int32Array(this.knowledgeMax);
      this.knowledgeOffsets = new Float32Array(this.knowledgeMax * 3);
      this.knowledgeGeometry = new THREE.BufferGeometry();
      this.knowledgeGeometry.setAttribute('position', new THREE.BufferAttribute(this.knowledgePositions, 3));
      this.knowledgeGeometry.setAttribute('color', new THREE.BufferAttribute(this.knowledgeColors, 3));
      this.knowledgeGeometry.setDrawRange(0, 0);
      this.knowledgeMaterial = this.material.clone();
      this.knowledgeMaterial.size *= 1.24;
      this.knowledgeMaterial.opacity = 1;
      this.knowledgePoints = new THREE.Points(this.knowledgeGeometry, this.knowledgeMaterial);
      this.knowledgePoints.renderOrder = 2;
      this.points.add(this.knowledgePoints);
      this.applyThemeLighting();
      new MutationObserver(() => {
        const light = document.documentElement.dataset.theme === 'light';
        if (light === this.lightTheme) return;
        this.lightTheme = light;
        this.applyThemeLighting();
        this.setTone(this.tonePalette, { immediate: true });
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      document.body.dataset.jaseKnowledge = `0/${this.knowledgeMax}`;

      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas.parentElement);
      this.resize();

      const trackPointer = (event) => {
        const frame = this.canvas.parentElement;
        const eventTarget = event.target instanceof Element ? event.target : null;
        if (!event.isPrimary || (this.dragging && this.activePointerId !== event.pointerId)) return;
        if (event.type === 'pointerdown' && event.button !== 0) return;
        const isControlTarget = Boolean(eventTarget?.closest(
          'button, a, input, select, textarea, [role="button"], [role="dialog"], .conversation-dock, .lab-topbar, .evidence-card'
        ));

        if ((isControlTarget || !this.interactionReady || this.wordMode) && !this.dragging) {
          this.pointerTarget.influence = 0;
          this.groupTarget.x = 0;
          this.groupTarget.y = 0;
          frame.classList.remove('is-interacting');
          frame.parentElement?.classList.remove('is-interacting');
          return;
        }

        const bounds = frame.getBoundingClientRect();
        const radius = Math.max(1, Math.min(bounds.width, bounds.height) / 2);
        const x = (event.clientX - (bounds.left + bounds.width / 2)) / radius;
        const y = (event.clientY - (bounds.top + bounds.height / 2)) / radius;
        const distance = Math.hypot(x, y);
        const influence = clamp((1.05 - distance) * 5, 0, 1);
        this.pointerTarget.x = clamp(x, -1.2, 1.2);
        this.pointerTarget.y = clamp(y, -1.2, 1.2);
        this.pointerTarget.influence = influence;
        // The energy core stays centred. Pointer input separates nearby dots
        // rather than translating or enlarging the whole formation.
        this.groupTarget.x = 0;
        this.groupTarget.y = 0;
        this.returnAt = event.pointerType === 'mouse' ? 0 : performance.now() + 440;
        const startedOnOrb = eventTarget === frame || Boolean(eventTarget && frame.contains(eventTarget));
        const insideOrb = distance <= 1;
        if (event.type === 'pointerdown' && startedOnOrb && insideOrb && influence > 0.03) {
          this.activePointerId = event.pointerId;
          this.dragging = true;
          this.lastPointerX = event.clientX;
          this.lastPointerY = event.clientY;
          this.lastDragRippleAt = performance.now();

          this.energizeAt(x, y, 1);
          try { frame.setPointerCapture?.(event.pointerId); } catch (_) { /* pointer capture is optional */ }
        } else if (event.type === 'pointermove' && this.dragging) {
          const deltaX = event.clientX - this.lastPointerX;
          const deltaY = event.clientY - this.lastPointerY;
          this.lastPointerX = event.clientX;
          this.lastPointerY = event.clientY;
          if (!reducedMotion && insideOrb && performance.now() - this.lastDragRippleAt >= 42) {
            const travel = Math.hypot(deltaX, deltaY);
            if (travel > 1) {
              this.energizeAt(x, y, clamp(travel / 30, 0.14, 0.62));
              this.lastDragRippleAt = performance.now();
            }
          }
        }
        frame.classList.toggle('is-interacting', influence > 0.03);
        frame.parentElement?.classList.toggle('is-interacting', influence > 0.03);
      };
      window.addEventListener('pointermove', trackPointer, { passive: true });
      window.addEventListener('pointerdown', trackPointer, { passive: true });
      const finishPointer = (event) => {
        if (event.pointerId !== this.activePointerId) return;
        this.activePointerId = null;
        this.dragging = false;
        if (event.type !== 'pointerup') {
          this.returnToCenter();
          return;
        }
        this.touchImpulse = Math.max(this.touchImpulse, 0.58);
        this.returnAt = event.pointerType === 'mouse' ? 0 : performance.now() + 280;
      };
      window.addEventListener('pointerup', finishPointer, { passive: true });
      window.addEventListener('pointercancel', finishPointer, { passive: true });
      this.canvas.parentElement.addEventListener('lostpointercapture', finishPointer, { passive: true });
      this.canvas.parentElement.addEventListener('pointerleave', () => {
        if (this.dragging) return;
        this.pointerTarget.influence = 0;
        this.returnToCenter();
      }, { passive: true });
      const resetInteraction = () => {
        this.activePointerId = null;
        this.dragging = false;
        this.returnToCenter();
      };
      window.addEventListener('blur', resetInteraction);
      document.addEventListener('visibilitychange', resetInteraction);
      this.canvas.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        if (!this.interactionReady) return;
        const direction = event.key === 'ArrowLeft' ? -1 : 1;
        this.dragYaw += direction * 0.22;
        if (reducedMotion) {
          this.points.rotation.y = this.dragYaw;
          return;
        }
        this.dragVelocity = direction * 0.022;
        this.touchImpulse = Math.max(this.touchImpulse, 0.7);
        this.clickBloom = 1;
      });
      document.addEventListener('visibilitychange', () => {
        this.visible = !document.hidden;
        if (this.visible) this.startedAt = performance.now() - this.lastElapsed * 1000;
      });
      document.documentElement.classList.add('webgl-ready');
      if (reducedMotion) {
        const staticKnowledge = Math.round(this.knowledgeMax * 0.42);
        for (let index = 0; index < staticKnowledge; index += 1) this.absorbKnowledge(1, false);
      }
      this.animate();
    } catch (error) {
      document.documentElement.classList.add('webgl-fallback');
      console.warn('JASE particle renderer unavailable:', error);
    }
  }

  resize() {
    if (!this.renderer || !this.camera) return;
    const bounds = this.canvas.getBoundingClientRect();
    const width = Math.max(1, bounds.width);
    const height = Math.max(1, bounds.height);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (this.points) {
      const frameBounds = this.canvas.parentElement.getBoundingClientRect();
      const visualSize = Math.max(1, Math.min(frameBounds.width, frameBounds.height));
      const renderSize = Math.max(1, Math.min(width, height));
      this.points.scale.setScalar(Math.min(1, visualSize / renderSize));
    }
  }

  setSpeaking(active) {
    this.targetSpeaking = active ? 1 : 0;
    if (active) this.clickBloom = Math.max(this.clickBloom, 0.72);
  }

  absorbKnowledge(strength = 1, pulse = true) {
    if (!this.knowledgeGeometry || !this.geometry || !this.knowledgeSources || !this.knowledgeOffsets) return;
    if (pulse && !reducedMotion && strength > 1) {
      this.charge = Math.min(1, this.charge + strength / 236);
    }
    const additions = Math.max(1, Math.min(48, Math.round(strength * (pulse && strength > 1 ? 1.6 : 1))));
    const sourcePositions = this.geometry.getAttribute('position');
    const sourceColors = this.geometry.getAttribute('color');
    for (let addition = 0; addition < additions; addition += 1) {
      if (this.knowledgeCount >= this.knowledgeMax) break;
      const slot = this.knowledgeCount;
      const source = (slot * 97 + Math.floor(random(0, Math.max(1, this.particleCount)))) % this.particleCount;
      const slotOffset = slot * 3;
      const sourceOffset = source * 3;
      const jitter = random(0.035, 0.135);
      const angle = random(0, Math.PI * 2);
      this.knowledgeSources[slot] = source;
      this.knowledgeOffsets[slotOffset] = Math.cos(angle) * jitter;
      this.knowledgeOffsets[slotOffset + 1] = Math.sin(angle) * jitter;
      this.knowledgeOffsets[slotOffset + 2] = random(-0.045, 0.045);
      this.knowledgePositions[slotOffset] = sourcePositions.array[sourceOffset] + this.knowledgeOffsets[slotOffset];
      this.knowledgePositions[slotOffset + 1] = sourcePositions.array[sourceOffset + 1] + this.knowledgeOffsets[slotOffset + 1];
      this.knowledgePositions[slotOffset + 2] = sourcePositions.array[sourceOffset + 2] + this.knowledgeOffsets[slotOffset + 2];
      this.knowledgeColors[slotOffset] = Math.min(1, sourceColors.array[sourceOffset] * 1.12 + 0.04);
      this.knowledgeColors[slotOffset + 1] = Math.min(1, sourceColors.array[sourceOffset + 1] * 1.12 + 0.04);
      this.knowledgeColors[slotOffset + 2] = Math.min(1, sourceColors.array[sourceOffset + 2] * 1.12 + 0.04);
      this.knowledgeCount += 1;
    }
    this.knowledgeGeometry.setDrawRange(0, this.knowledgeCount);
    this.knowledgeGeometry.getAttribute('position').needsUpdate = true;
    this.knowledgeGeometry.getAttribute('color').needsUpdate = true;
    document.body.dataset.jaseKnowledge = `${this.knowledgeCount}/${this.knowledgeMax}`;
    if (pulse && !reducedMotion) this.knowledgeMaterial.opacity = 1;
  }

  createWordTarget(text = 'JASE') {
    const label = String(text || 'JASE').trim().toUpperCase();
    if (this.wordTargets.has(label)) return this.wordTargets.get(label);
    const mask = document.createElement('canvas');
    mask.width = 1024;
    mask.height = 320;
    const context = mask.getContext('2d', { willReadFrequently: true });
    if (!context) return this.shapeTargets.sphere;
    let fontSize = 224;
    context.font = `600 ${fontSize}px "Avenir Next", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    const measured = context.measureText(label).width;
    if (measured > 900) fontSize *= 900 / measured;
    context.clearRect(0, 0, mask.width, mask.height);
    context.fillStyle = '#fff';
    context.font = `600 ${fontSize}px "Avenir Next", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(label, mask.width / 2, mask.height / 2);
    const pixels = context.getImageData(0, 0, mask.width, mask.height).data;
    const ink = [];
    let minX = mask.width;
    let maxX = 0;
    let minY = mask.height;
    let maxY = 0;
    for (let y = 0; y < mask.height; y += 2) {
      for (let x = 0; x < mask.width; x += 2) {
        if (pixels[(y * mask.width + x) * 4 + 3] <= 96) continue;
        ink.push([x, y]);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
    if (!ink.length) return this.shapeTargets.sphere;
    const inkWidth = Math.max(1, maxX - minX);
    const inkHeight = Math.max(1, maxY - minY);
    const ratio = inkWidth / inkHeight;
    const visualHeight = Math.min(1.38, 3.75 / ratio);
    const visualWidth = ratio * visualHeight;
    const target = new Float32Array(this.particleCount * 3);
    for (let index = 0; index < this.particleCount; index += 1) {
      const point = ink[(index * 7919) % ink.length];
      const offset = index * 3;
      target[offset] = ((point[0] - (minX + maxX) / 2) / inkWidth) * visualWidth;
      target[offset + 1] = -((point[1] - (minY + maxY) / 2) / inkHeight) * visualHeight;
      target[offset + 2] = Math.sin(this.phase[index] * 2.1) * 0.07;
    }
    if (this.wordTargets.size >= 12) this.wordTargets.delete(this.wordTargets.keys().next().value);
    this.wordTargets.set(label, target);
    return target;
  }

  setShapeTarget(name, target, duration = 1.05) {
    if (!target || !this.shapeBase) return;
    this.shapeName = name;
    document.body.dataset.jaseShape = name;
    if (reducedMotion) {
      this.shapeBase.set(target);
      this.shapeProgress = 1;
      const position = this.geometry?.getAttribute('position');
      if (position) {
        position.array.set(target);
        position.needsUpdate = true;
      }
      return;
    }
    this.shapeFrom.set(this.shapeBase);
    this.shapeTo.set(target);
    this.shapeProgress = 0;
    this.shapeDuration = Math.max(0.45, duration);
    this.clickBloom = Math.max(this.clickBloom, 0.88);
  }

  setShape(name = 'sphere', duration = 1.05) {
    const target = this.shapeTargets?.[name] || this.shapeTargets?.sphere;
    const shapeName = Object.prototype.hasOwnProperty.call(this.shapeTargets, name) ? name : 'sphere';
    this.setShapeTarget(shapeName, target, duration);
  }

  showTopicWord(text, followShape = 'sphere', options = {}) {
    window.clearTimeout(this.openingTimer);
    this.openingTimer = null;
    window.clearTimeout(this.topicWordTimer);
    this.topicWordTimer = null;
    if (reducedMotion || !text) {
      this.wordMode = false;
      this.interactionReady = true;
      this.setNarrativeShape(followShape);
      return;
    }
    window.clearTimeout(this.shapeReturnTimer);
    this.shapeReturnTimer = null;
    this.wordMode = true;
    this.interactionReady = false;
    this.returnToCenter();
    document.body.dataset.jaseWord = String(text).toUpperCase();
    const assembleMs = options.assembleMs ?? 720;
    const holdMs = options.holdMs ?? 1050;
    this.setShapeTarget('word', this.createWordTarget(text), assembleMs / 1000);
    this.topicWordTimer = window.setTimeout(() => {
      this.wordMode = false;
      this.interactionReady = true;
      delete document.body.dataset.jaseWord;
      this.setNarrativeShape(followShape);
      this.topicWordTimer = null;
      options.onComplete?.();
    }, assembleMs + holdMs);
  }

  clearIdleAttentionSequence() {
    this.idleAttentionTimers.forEach((timer) => window.clearTimeout(timer));
    this.idleAttentionTimers = [];
  }

  cancelIdleAttentionSequence() {
    if (!this.idleSequenceActive) return;
    this.idleSequenceActive = false;
    this.setSpeaking(false);
    this.clearIdleAttentionSequence();
    window.clearTimeout(this.topicWordTimer);
    this.topicWordTimer = null;
    if (!this.wordMode && this.shapeName !== 'galaxy') return;
    this.wordMode = false;
    this.interactionReady = true;
    delete document.body.dataset.jaseWord;
    this.setNarrativeShape('sphere');
  }

  playIdleAttentionSequence(labels, onComplete = null) {
    this.clearIdleAttentionSequence();
    if (reducedMotion) {
      onComplete?.();
      return;
    }
    this.idleSequenceActive = true;
    this.showTopicWord(labels.greeting, 'galaxy', {
      assembleMs: 520,
      holdMs: 720,
      onComplete: () => {
        this.idleAttentionTimers.push(window.setTimeout(() => {
          this.showTopicWord(labels.name, 'sphere', {
            assembleMs: 560,
            holdMs: 900,
            onComplete: () => { this.idleSequenceActive = false; onComplete?.(); }
          });
        }, 920));
      }
    });
  }

  playOpeningSequence() {
    this.interactionReady = true;
    this.wordMode = false;
    if (!this.shapeTargets || reducedMotion) {
      if (this.shapeTargets) this.setShape('sphere', 0);
      return 180;
    }
    this.setShape('galaxy', 0);
    this.shapeBase.set(this.shapeTargets.galaxy);
    this.shapeProgress = 1;
    this.assembleFromField();
    this.openingTimer = window.setTimeout(() => {
      this.setNarrativeShape('sphere');
      this.openingTimer = null;
    }, 1650);
    return 2450;
  }

  setNarrativeShape(name = 'sphere') {
    window.clearTimeout(this.shapeReturnTimer);
    this.shapeReturnTimer = null;
    document.body.dataset.jaseNarrativeShape = name;
    if (name === 'sphere') {
      this.setShape(name, 0.82);
      return;
    }
    if (reducedMotion) {
      this.setShape(name, 0.82);
      this.shapeReturnTimer = window.setTimeout(() => {
        this.setShape('sphere', 0.82);
        document.body.dataset.jaseNarrativeShape = 'sphere';
        this.shapeReturnTimer = null;
      }, 1750);
      return;
    }
    this.setShape(name, 0.78);
    this.energyPulse(0.28);
    this.shapeReturnTimer = window.setTimeout(() => {
      this.setShape('sphere', 1.3);
      document.body.dataset.jaseNarrativeShape = 'sphere';
      this.shapeReturnTimer = null;
    }, 3900);
  }

  energyPulse(strength = 0.3) {
    if (reducedMotion || this.exiting || !this.velocity || !this.shapeBase) return;
    for (let index = 0; index < this.particleCount; index += 1) {
      const offset = index * 3;
      const x = this.shapeBase[offset];
      const y = this.shapeBase[offset + 1];
      const z = this.shapeBase[offset + 2];
      const length = Math.max(0.001, Math.hypot(x, y, z));
      const energy = strength * (0.55 + Math.sin(this.phase[index] * 2.4) * 0.18 + Math.random() * 0.28);
      this.velocity[offset] += (x / length) * energy;
      this.velocity[offset + 1] += (y / length) * energy;
      this.velocity[offset + 2] += (z / length) * energy;
    }
    this.clickBloom = Math.max(this.clickBloom, strength * 1.8);
  }

  energizeAt(pointerX = 0, pointerY = 0, strength = 1) {
    if (reducedMotion || this.exiting || !this.velocity || !this.shapeBase) return;
    this.absorbKnowledge(Math.ceil(26*strength));
    this.touchImpulse = Math.max(this.touchImpulse, strength);
    this.clickBloom = Math.max(this.clickBloom, strength * 1.4);
    const clickX = pointerX * 2.05;
    const clickY = -pointerY * 2.05;
    this.interactionRotation.makeRotationFromEuler(this.points.rotation);
    const rotation = this.interactionRotation.elements;
    for (let index = 0; index < this.particleCount; index += 1) {
      const offset = index * 3;
      const x = this.shapeBase[offset];
      const y = this.shapeBase[offset + 1];
      const z = this.shapeBase[offset + 2];
      const screenX = rotation[0] * x + rotation[4] * y + rotation[8] * z;
      const screenY = rotation[1] * x + rotation[5] * y + rotation[9] * z;
      const screenZ = rotation[2] * x + rotation[6] * y + rotation[10] * z;
      const dx = screenX - clickX;
      const dy = screenY - clickY;
      const distance = Math.max(0.08, Math.hypot(dx, dy));
      const frontFacing = clamp((screenZ + 1.2) / 3.2, 0.12, 1);
      if (distance > .84) continue;
      const local = Math.exp(-(distance * distance) / .24) * frontFacing;
      const radialLength = Math.max(0.001, Math.hypot(screenX, screenY, screenZ));
      const localImpulse = .28 * 8.4 * strength * local * (0.74 + Math.random() * 0.42);
      const impulseX = (dx / distance) * localImpulse;
      const impulseY = (dy / distance) * localImpulse;
      const impulseZ = (screenZ / radialLength) * localImpulse * 0.18;
      this.velocity[offset] += rotation[0] * impulseX + rotation[1] * impulseY + rotation[2] * impulseZ;
      this.velocity[offset + 1] += rotation[4] * impulseX + rotation[5] * impulseY + rotation[6] * impulseZ;
      this.velocity[offset + 2] += rotation[8] * impulseX + rotation[9] * impulseY + rotation[10] * impulseZ;
    }
  }

  rippleFromScroll(direction = 1, strength = 0.24) {
    if (reducedMotion || this.exiting || !this.velocity) return;
    const now = performance.now();
    if (now - this.lastRippleAt < 72) return;
    this.lastRippleAt = now;
    for (let index = 0; index < this.particleCount; index += 1) {
      const offset = index * 3;
      const phase = this.phase[index];
      const wave = Math.sin(phase * 2.8 + index * 0.017);
      this.velocity[offset] += Math.cos(phase) * strength * 0.16;
      this.velocity[offset + 1] += direction * strength * (0.16 + Math.abs(wave) * 0.18);
      this.velocity[offset + 2] += wave * strength * 0.12;
    }
    this.clickBloom = Math.max(this.clickBloom, 0.2);
  }

  assembleFromField() {
    if (reducedMotion || !this.displacement || !this.velocity || !this.shapeBase) return;
    this.exiting = false;
    this.materialOpacityTarget = this.baseMaterialOpacity;
    this.material.opacity = 0.12;
    for (let index = 0; index < this.particleCount; index += 1) {
      const offset = index * 3;
      const x = this.shapeBase[offset];
      const y = this.shapeBase[offset + 1];
      const z = this.shapeBase[offset + 2];
      const length = Math.max(0.001, Math.hypot(x, y, z));
      const spread = random(1.15, 2.75);
      this.displacement[offset] = (x / length) * spread + random(-0.58, 0.58);
      this.displacement[offset + 1] = (y / length) * spread + random(-0.58, 0.58);
      this.displacement[offset + 2] = (z / length) * spread + random(-0.58, 0.58);
      this.velocity[offset] = -this.displacement[offset] * random(0.08, 0.18);
      this.velocity[offset + 1] = -this.displacement[offset + 1] * random(0.08, 0.18);
      this.velocity[offset + 2] = -this.displacement[offset + 2] * random(0.08, 0.18);
    }
    this.clickBloom = 1;
  }

  disperseForExit() {
    if (reducedMotion || !this.displacement || !this.velocity || !this.shapeBase) return;
    window.clearTimeout(this.shapeReturnTimer);
    window.clearTimeout(this.topicWordTimer);
    window.clearTimeout(this.openingTimer);
    this.shapeReturnTimer = null;
    this.topicWordTimer = null;
    this.openingTimer = null;
    this.wordMode = false;
    this.interactionReady = false;
    delete document.body.dataset.jaseWord;
    this.exiting = true;
    this.materialOpacityTarget = 0;
    this.returnToCenter();
    for (let index = 0; index < this.particleCount; index += 1) {
      const offset = index * 3;
      const x = this.shapeBase[offset];
      const y = this.shapeBase[offset + 1];
      const z = this.shapeBase[offset + 2];
      const length = Math.max(0.001, Math.hypot(x, y, z));
      const burst = random(1.65, 3.15);
      this.velocity[offset] = (x / length) * burst + random(-0.42, 0.42);
      this.velocity[offset + 1] = (y / length) * burst - random(0.08, 0.78);
      this.velocity[offset + 2] = (z / length) * burst + random(-0.36, 0.36);
    }
    this.clickBloom = 1;
  }

  returnToCenter() {
    this.pointerTarget.x = 0;
    this.pointerTarget.y = 0;
    this.pointerTarget.influence = 0;
    this.groupTarget.x = 0;
    this.groupTarget.y = 0;
    this.returnAt = 0;
    this.canvas?.parentElement?.classList.remove('is-interacting');
    this.canvas?.parentElement?.parentElement?.classList.remove('is-interacting');
    document.body.dataset.jasePosition = 'center';
  }

  makeTonePalette(values) {
    const hsl = { h: 0, s: 0, l: 0 };
    return values.map(value => {
      const color = new THREE.Color(value);
      color.getHSL(hsl, THREE.SRGBColorSpace);
      const saturation = this.lightTheme
        ? clamp(hsl.s * 1.15, 0.56, 0.9)
        : clamp(hsl.s, 0.34, 0.89);
      const lightness = this.lightTheme
        ? clamp(0.17 + hsl.l * 0.25, 0.24, 0.4)
        : clamp(hsl.l * 0.86 + 0.13, 0.53, 0.91);
      return color.setHSL(hsl.h, saturation, lightness, THREE.SRGBColorSpace);
    });
  }

  applyThemeLighting() {
    const light = this.lightTheme;
    const blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    this.haloOpacity = light ? [0.085, 0.018] : [0.22, 0.045];
    for (const material of [this.material, ...this.haloMaterials, this.knowledgeMaterial]) {
      material.blending = blending;
    }
    this.renderer.toneMapping = light ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  }

  setTone(paletteValues, { immediate = false } = {}) {
    if (!this.geometry || !paletteValues?.length) return;
    this.tonePalette = paletteValues;
    this.toneTween?.kill?.();
    this.toneTween = null;
    const palette = this.makeTonePalette(paletteValues);
    const colorAttribute = this.geometry.getAttribute('color');
    this.sourceColors.set(colorAttribute.array);
    for (let index = 0; index < this.phase.length; index += 1) {
      const offset = index * 3;
      const sector = Math.floor((Math.atan2(this.base[offset+1],this.base[offset]) + Math.PI) * 3 / Math.PI);
      const color = palette[(index % 4 ? sector : index % 6) % palette.length];
      this.targetColors[offset] = color.r;
      this.targetColors[offset + 1] = color.g;
      this.targetColors[offset + 2] = color.b;
    }

    const blend = { value: 0 };
    const update = () => {
      for (let index = 0; index < colorAttribute.array.length; index += 1) {
        colorAttribute.array[index] = THREE.MathUtils.lerp(
          this.sourceColors[index],
          this.targetColors[index],
          blend.value
        );
      }
      colorAttribute.needsUpdate = true;
    };

    if (gsap && !reducedMotion && !immediate) {
      this.toneTween = gsap.to(blend, {
        value: 1,
        duration: 0.72,
        ease: 'power2.inOut',
        onUpdate: update,
        onComplete: () => { this.toneTween = null; }
      });
    } else {
      blend.value = 1;
      update();
    }
  }

  animate = () => {
    this.frame = window.requestAnimationFrame(this.animate);
    if (!this.visible || !this.renderer || !this.points) return;

    const elapsed = (performance.now() - this.startedAt) / 1000;
    const quality = renderQuality();
    if (!reducedMotion && elapsed - this.lastElapsed < ({ low: 1/24, balanced: 1/36, full: 0 }[quality])) return;
    const deltaTime = clamp(elapsed - this.lastElapsed, 0, 0.05);
    this.lastElapsed = elapsed;
    this.charge *= Math.exp(-deltaTime * .11);
    const charge = this.charge;
    const level = String(Math.round(charge * 100));
    if (document.body.dataset.jaseCharge !== level) document.body.dataset.jaseCharge = level;
    this.speaking += (this.targetSpeaking - this.speaking) * 0.075;
    this.pointer.x += (this.pointerTarget.x - this.pointer.x) * .29;
    this.pointer.y += (this.pointerTarget.y - this.pointer.y) * .29;
    this.pointer.influence += (this.pointerTarget.influence - this.pointer.influence) * 0.12;
    if (this.dragging && !reducedMotion && this.interactionReady && this.pointerTarget.influence > 0 &&
        performance.now() - this.lastDragRippleAt >= 125) {
      this.energizeAt(this.pointerTarget.x, this.pointerTarget.y, .49);
      this.lastDragRippleAt = performance.now();
    }
    this.touchImpulse *= 0.92;
    this.clickBloom *= 0.91;
    this.dragVelocity *= this.dragging ? 0.6 : 0.945;
    this.pitchVelocity *= this.dragging ? 0.6 : 0.88;
    if (!reducedMotion && !this.dragging) {
      this.dragYaw += this.dragVelocity;
      this.dragPitch = clamp(this.dragPitch + this.pitchVelocity, -0.78, 0.78) * 0.986;
    }
    if (!this.dragging && this.returnAt > 0 && performance.now() >= this.returnAt) this.returnToCenter();
    this.groupOffset.x += (this.groupTarget.x - this.groupOffset.x) * 0.085;
    this.groupOffset.y += (this.groupTarget.y - this.groupOffset.y) * 0.085;
    this.points.position.x = this.groupOffset.x;
    this.points.position.y = this.groupOffset.y;
    if (Math.abs(this.groupOffset.x) > 0.025 || Math.abs(this.groupOffset.y) > 0.025) {
      document.body.dataset.jasePosition = 'engaged';
    } else if (!this.dragging && this.groupTarget.x === 0 && this.groupTarget.y === 0) {
      document.body.dataset.jasePosition = 'center';
    }
    if (this.shapeProgress < 1 && this.shapeBase && this.shapeFrom && this.shapeTo) {
      this.shapeProgress = Math.min(1, this.shapeProgress + deltaTime / this.shapeDuration);
      const eased = 1 - Math.pow(1 - this.shapeProgress, 3);
      for (let index = 0; index < this.shapeBase.length; index += 1) {
        this.shapeBase[index] = THREE.MathUtils.lerp(this.shapeFrom[index], this.shapeTo[index], eased);
      }
    }
    const activity = this.wordMode ? 0 : clamp(this.speaking + this.touchImpulse, 0, 1);

    if (!this.wordMode) this.autoYaw += deltaTime * (this.rotationSpeed + this.speaking * 0.045) * this.driftDirection;
    const position = this.geometry.getAttribute('position');
    const overall = 1 - .065*charge + Math.sin(elapsed * 1.35) * 0.016 * activity;

    const talkPulse = (this.wordMode ? 0 : this.speaking) * (
      Math.sin(elapsed * 9.2) * 0.036 +
      Math.sin(elapsed * 14.7) * 0.018 +
      Math.sin(elapsed * 4.1) * 0.022
    );

    this.material.opacity += (this.materialOpacityTarget - this.material.opacity) * (this.exiting ? 0.13 : 0.065);
    if (this.haloMaterials.length) {
      const glowResponse = (matchMediaHigh.matches ? 2.12 : 1.88) + charge * .77 + this.clickBloom * .21 + this.speaking * .38;
      this.haloMaterials[0].opacity = this.material.opacity * (this.haloOpacity[0] / this.baseMaterialOpacity) * glowResponse;
      this.haloMaterials[1].opacity = this.material.opacity * (this.haloOpacity[1] / this.baseMaterialOpacity) * glowResponse;
    }

    if (!reducedMotion) {
      const ring = this.shapeName === 'ring';
      const ribbon = this.shapeName === 'routes' || this.shapeName === 'flight';
      const galaxy = this.shapeName === 'galaxy';
      const frontFacingShape = ring || ribbon || galaxy;
      const viewYaw = frontFacingShape ? Math.sin(elapsed * 0.65) * 0.26 + Math.sin(this.dragYaw) * 0.52 : this.autoYaw + this.dragYaw;
      const targetRotationY = this.wordMode ? 0 : viewYaw;
      const targetRotationX = this.wordMode ? 0 : this.dragPitch;
      const spin = galaxy ? Math.sin(elapsed * .72) * .42 : 0;
      const ringTilt = ring ? Math.sin(elapsed * 0.88) * 0.18 : 0;
      const targetRotationZ = spin + (this.wordMode ? 0 : ringTilt + Math.sin(elapsed * 0.17) * 0.04 * activity);
      const yawDelta = targetRotationY - this.points.rotation.y;
      this.points.rotation.y += Math.atan2(Math.sin(yawDelta), Math.cos(yawDelta)) * (this.wordMode ? 0.16 : 0.1);
      this.points.rotation.x += (targetRotationX - this.points.rotation.x) * (this.wordMode ? 0.16 : 0.03);
      this.points.rotation.z += (targetRotationZ - this.points.rotation.z) * 0.12;
      this.interactionRotation.makeRotationFromEuler(this.points.rotation);
      const rotation = this.interactionRotation.elements;
      const pointerX = this.pointer.x * 2.05;
      const pointerY = -this.pointer.y * 2.05;
      const currents = this.shapeName === 'sphere';
      const flowAmplitude = this.wordMode ? 0 : (currents ? .115 : ribbon ? .035 : ring ? .058 : .022);
      const spring = this.exiting ? 0 : 13;
      const damping = Math.exp(-(this.exiting ? 0.32 : 6.8) * deltaTime);
      for (let index = 0; index < this.phase.length; index += 1) {
        const offset = index * 3;
        const localWave = Math.sin(elapsed * 1.8 + this.phase[index]) * 0.013 * activity;
        const verticalVoice = this.speaking * Math.sin(elapsed * 8 + this.phase[index] * 2.2) * 0.028;
        const baseX = this.shapeBase[offset];
        const baseY = this.shapeBase[offset + 1];
        const baseZ = this.shapeBase[offset + 2];
        const screenX = rotation[0] * baseX + rotation[4] * baseY + rotation[8] * baseZ;
        const screenY = rotation[1] * baseX + rotation[5] * baseY + rotation[9] * baseZ;
        const screenZ = rotation[2] * baseX + rotation[6] * baseY + rotation[10] * baseZ;
        const frontFacing = clamp((screenZ + 0.55) / 2.55, 0, 1);
        const hoverDx = screenX - pointerX;
        const hoverDy = screenY - pointerY;
        const hoverDistance = Math.max(0.08, Math.hypot(hoverDx, hoverDy));
        const localHover = Math.exp(-(hoverDistance**2) / .15) * (.45+.55*frontFacing) * this.pointer.influence;
        const hoverPush = localHover * (this.dragging ? -.32 : .72) * (.61 + .24*Math.sin(this.phase[index]));
        const twist = .4*Math.sin(this.phase[index]+elapsed*4);
        const screenPushX = (hoverDx - hoverDy*twist) / hoverDistance * hoverPush;
        const screenPushY = (hoverDy + hoverDx*twist) / hoverDistance * hoverPush;
        const localPushX = rotation[0] * screenPushX + rotation[1] * screenPushY;
        const localPushY = rotation[4] * screenPushX + rotation[5] * screenPushY;
        const localPushZ = rotation[8] * screenPushX + rotation[9] * screenPushY;
        const scale = overall + talkPulse + localWave + this.touchImpulse * .018;
        const flow = baseX * 2.4 + baseY * .8 - elapsed * (currents ? 1.28 : 2.7) + (currents ? index % 6 : 0);
        const flowY = Math.sin(flow) * flowAmplitude;
        const flowZ = Math.cos(flow + baseZ * 0.85) * flowAmplitude * 0.72;
        this.velocity[offset] = (this.velocity[offset] - this.displacement[offset] * spring * deltaTime) * damping;
        this.velocity[offset + 1] = (this.velocity[offset + 1] - this.displacement[offset + 1] * spring * deltaTime) * damping;
        this.velocity[offset + 2] = (this.velocity[offset + 2] - this.displacement[offset + 2] * spring * deltaTime) * damping;
        this.displacement[offset] += this.velocity[offset] * deltaTime;
        this.displacement[offset + 1] += this.velocity[offset + 1] * deltaTime;
        this.displacement[offset + 2] += this.velocity[offset + 2] * deltaTime;
        position.array[offset] = baseX * scale + localPushX + this.displacement[offset];
        position.array[offset + 1] = baseY * scale + localPushY + verticalVoice + flowY + this.displacement[offset + 1];
        position.array[offset + 2] = baseZ * scale + localPushZ + flowZ + this.displacement[offset + 2];
      }
      position.needsUpdate = true;
      this.material.size = this.baseParticleSize * (1 + .19*charge) * (this.wordMode ? 1.18 : (1.14 + this.speaking * 0.26));
    }
    if (this.knowledgeCount > 0 && this.knowledgeGeometry) {
      const knowledgePosition = this.knowledgeGeometry.getAttribute('position');
      const knowledgeColor = this.knowledgeGeometry.getAttribute('color');
      const sourceColor = this.geometry.getAttribute('color');
      for (let slot = 0; slot < this.knowledgeCount; slot += 1) {
        const slotOffset = slot * 3;
        const sourceOffset = this.knowledgeSources[slot] * 3;
        knowledgePosition.array[slotOffset] = position.array[sourceOffset] + this.knowledgeOffsets[slotOffset];
        knowledgePosition.array[slotOffset + 1] = position.array[sourceOffset + 1] + this.knowledgeOffsets[slotOffset + 1];
        knowledgePosition.array[slotOffset + 2] = position.array[sourceOffset + 2] + this.knowledgeOffsets[slotOffset + 2];
        knowledgeColor.array[slotOffset] = Math.min(1, sourceColor.array[sourceOffset] * 1.12 + 0.04);
        knowledgeColor.array[slotOffset + 1] = Math.min(1, sourceColor.array[sourceOffset + 1] * 1.12 + 0.04);
        knowledgeColor.array[slotOffset + 2] = Math.min(1, sourceColor.array[sourceOffset + 2] * 1.12 + 0.04);
      }
      knowledgePosition.needsUpdate = true;
      knowledgeColor.needsUpdate = true;
      this.knowledgeMaterial.size = this.material.size * 1.24;
      this.knowledgeMaterial.opacity = this.material.opacity;
    }
    this.renderer.render(this.scene, this.camera);
  };
}

const glitter = new GlitterField(elements.glitterCanvas);
const orb = new ParticleOrb(elements.canvas);
let activeQuality = renderQuality();
window.addEventListener('site:materialchange', () => {
  const next = renderQuality();
  if (activeQuality === next) return;
  activeQuality = next;
  glitter.resize();
  orb.renderer?.setPixelRatio(sceneDpr());
});
glitter.setAbsorber((strength) => orb.absorbKnowledge(strength));

const backgroundKnowledgeBlocker = [
  'button', 'a', 'input', 'select', 'textarea', 'label', '[role="dialog"]',
  '.lab-topbar', '.evidence-card',
  '.conversation-dock', '.alive-tracker', '.lab-loading'
].join(', ');

// A held pointer feeds the same star pool as taps. Never capture a UI action.
let feeding = null;
function endFeed(event) {
  if (event.pointerId != null && feeding?.id !== event.pointerId) return;
  if (!feeding) return;
  document.body.classList.remove('is-feeding');
  const glow = feeding.glow;
  glow.animate([{opacity:1,scale:1},{opacity:0,scale:1.8}],{duration:780}).onfinish = () => glow.remove();
  window.clearInterval(feeding.timer);
  feeding = null;
}
window.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button || reducedMotion || !glitter.captureEnabled ||
      !(event.target instanceof Element) || event.target.closest(backgroundKnowledgeBlocker)) return;
  // The render canvas extends past the visible sphere, especially on phones.
  if (orb.dragging || event.target.closest('.appearance-panel')) return;
  endFeed({});
  const source = { id:event.pointerId, x:event.clientX, y:event.clientY };
  feeding = source;
  try { event.target.setPointerCapture?.(event.pointerId); } catch (_) { /* window still tracks the pointer */ }
  document.body.classList.add('is-feeding');
  source.glow = document.createElement('i');
  source.glow.setAttribute('aria-hidden','true');
  source.glow.className = 'energy-source';
  source.glow.style.left = source.x+'px';
  source.glow.style.top = source.y+'px';
  document.querySelector('.lab-atmosphere').append(source.glow);
  for (let i = 0; i < 6; i++) {
    glitter.captureFromPoint(source.x+Math.cos(i)*i*3,source.y+Math.sin(i)*i*3);
  }
  source.timer = window.setInterval(() => {
    glitter.captureFromPoint(source.x,source.y);
    glitter.captureFromPoint(source.x+random(-8,8),source.y+random(-8,8));
  },renderQuality()==='low' ? 210 : 132);
}, {passive:true});
window.addEventListener('pointermove', event => {
  if (event.pointerId !== feeding?.id) return;
  feeding.x = event.clientX;
  feeding.y = event.clientY;
  feeding.glow.style.left = feeding.x+'px';
  feeding.glow.style.top = feeding.y+'px';
},{passive:true});
for (const type of ['pointerup','pointercancel','lostpointercapture','blur','pagehide']) window.addEventListener(type,endFeed);
document.addEventListener('visibilitychange',endFeed);

const driftLabelForTone = (toneName = 'welcome') => {
  const driftLabelsByLanguage = {
    en: { welcome: 'JASE', profile: 'PROFILE', aws: 'AWS', haeco: 'HAECO', sf: 'SF', human: 'PEOPLE', contact: 'CONNECT' },
    'zh-TW': { welcome: 'JASE', profile: '人物', aws: 'AWS', haeco: 'HAECO', sf: 'SF', human: '團隊', contact: '聯絡' },
    'zh-CN': { welcome: 'JASE', profile: '人物', aws: 'AWS', haeco: 'HAECO', sf: 'SF', human: '团队', contact: '联系' },
    es: { welcome: 'JASE', profile: 'PERFIL', aws: 'AWS', haeco: 'HAECO', sf: 'SF', human: 'EQUIPO', contact: 'CONTACTO' }
  };
  const driftLabels = driftLabelsByLanguage[state.language] || driftLabelsByLanguage.en;
  return driftLabels[toneName] || 'JASE';
};

const applyTone = (toneName = 'welcome', { showLabel = true } = {}) => {
  const palette = story.tones[toneName] || story.tones.welcome;
  glitter.boost(toneName === 'welcome' ? 1100 : 2100);
  const root = document.documentElement;
  ['a', 'b', 'c', 'd', 'e'].forEach((key, index) => root.style.setProperty(`--tone-${key}`, palette[index]));
  orb.setTone(palette);
  const shapeByTone = {
    welcome: 'sphere', profile: 'sphere', aws: 'ring', haeco: 'flight', sf: 'routes', human: 'bloom', contact: 'sphere'
  };
  const narrativeShape = shapeByTone[toneName] || 'sphere';
  if (showLabel) orb.showTopicWord(driftLabelForTone(toneName), narrativeShape);
  else orb.setNarrativeShape(narrativeShape);
  if (toneName === 'welcome' || toneName === 'contact') orb.returnToCenter();
  document.body.dataset.jaseTone = toneName;
};

const browsePortfolio = (href = 'index.html') => {
  if (document.body.classList.contains('is-browsing-out')) {
    window.location.href = href;
    return;
  }
  clearStoryTimer();
  cancelSpeech();
  state.nodeToken += 1;
  orb.disperseForExit();
  document.body.classList.add('is-browsing-out');
  window.setTimeout(() => { window.location.href = href; }, reducedMotion ? 180 : 720);
};

const playEntryTransition = () => {
  document.body.dataset.jaseEntry = reducedMotion ? 'reduced' : 'energy-core';
  document.body.classList.add('is-jase-entering');
  glitter.setCaptureEnabled(true);
  const duration = orb.playOpeningSequence();
  window.setTimeout(() => {
    glitter.setCaptureEnabled(true);
    glitter.boost(1800);
    document.body.classList.remove('is-jase-entering');
    document.body.dataset.jaseEntry = 'ready';
  }, duration);
};

const updateVoiceButton = () => {
  elements.voiceButton.setAttribute('aria-pressed', String(state.voice));
  elements.voiceButton.title = ui(state.voice ? 'voiceOn' : 'voiceOff');
  const label = $('[data-ui]', elements.voiceButton);
  if (label) {
    label.dataset.ui = state.voice ? 'voiceOn' : 'voiceOff';
    label.textContent = ui(state.voice ? 'voiceOn' : 'voiceOff');
  }
};

const updateLanguage = () => {
  const htmlLanguages = { en: 'en', 'zh-TW': 'zh-HK', 'zh-CN': 'zh-CN', es: 'es' };
  document.documentElement.lang = htmlLanguages[state.language] || 'en';
  window.JasonAiFallback?.syncNotices(state.language);
  $$('[data-ui]').forEach((element) => {
    const key = element.dataset.ui;
    if (key === 'voiceOff' || key === 'voiceOn') return;
    element.textContent = ui(key);
  });
  updateVoiceButton();
  elements.interruptInput.placeholder = ui('inputPlaceholder');
  elements.skipLink.textContent = ui('skipLink');
  elements.canvas.setAttribute('aria-label', ui('orbLabel'));
  elements.mapButton.setAttribute('aria-label', ui('openMapLabel'));
  $('label[for="interruptInput"]')?.replaceChildren(document.createTextNode(ui('interruptLabel')));
  $('button[type="submit"]', elements.interruptForm)?.setAttribute('aria-label', ui('sendQuestionLabel'));
  $('[data-close-map].panel-close', elements.storyMap)?.setAttribute('aria-label', ui('closeMapLabel'));
  $('[data-close-alive].panel-close', elements.alivePanel)?.setAttribute('aria-label', ui('closeAliveLabel'));
  $('[data-close-contact].panel-close', elements.contactPanel)?.setAttribute('aria-label', ui('closeContactLabel'));
  elements.aliveTrackerCancel.setAttribute('aria-label', ui('cancelDownloadLabel'));
  elements.purposeQuestion.textContent = ui('purposeQuestion');
  elements.mapIntro.textContent = ui('mapIntro');
  elements.contactTitle.textContent = ui('contactTitle');
  elements.contactIntro.textContent = ui('contactIntro');
  elements.contactLanguage.value = state.language;
  if (!state.nodeId && !state.route.length) {
    elements.chapter.textContent = ui('stageKicker');
    elements.stageTitle.textContent = ui('stageTitle').replaceAll('Au-Yeung','Au‑Yeung');
    elements.stageLead.textContent = ui('stageLead');
  }
  syncRouteLabels();
  if (!elements.purposePanel.hidden && story.nodes[state.nodeId]?.contact) renderContactChoices();
  renderMap();
  translateContactOptions();
  updateAliveUI();
  syncStoryControls();
};

const applyLanguageSelection = (language) => {
  state.language = supportedLanguages.includes(language) ? language : 'en';
  window.JasonRuntimePrefs.language = state.language;
  window.JPStore?.set('prefs', { ...window.JPStore.get('prefs', {}), language: state.language });
  savePrefs();
  cancelSpeech();
  updateLanguage();
  if (state.nodeId && story.nodes[state.nodeId]) {
    showNode(state.nodeId, { branch: state.branch });
  } else {
    state.nodeToken += 1;
    typeCaption(visitPromptText(), state.nodeToken, 'welcome', { immediate: true });
    elements.stageTitle.textContent = ui('stageTitle').replaceAll('Au-Yeung','Au‑Yeung');
    elements.stageLead.textContent = ui('stageLead');
  }
};

window.JasonRuntimePrefs.setLanguage = applyLanguageSelection;

const translateContactOptions = () => {
  const labelsByLanguage = {
    en: ['Prefer not to say', 'Recruiter / hiring team', 'Industry professional', 'Potential collaborator', 'Student', 'Other'],
    'zh-TW': ['不透露', '招聘人員／團隊', '業界人士', '潛在合作夥伴', '學生', '其他'],
    'zh-CN': ['不透露', '招聘人员／团队', '行业人士', '潜在合作伙伴', '学生', '其他'],
    es: ['Prefiero no decirlo', 'Selección / contratación', 'Profesional del sector', 'Posible colaborador', 'Estudiante', 'Otro']
  };
  const labels = labelsByLanguage[state.language] || labelsByLanguage.en;
  $$('select[name="visitor_type"] option', elements.contactForm).forEach((option, index) => { option.textContent = labels[index]; });
};

const clearStoryTimer = () => {
  if (state.timer) window.clearTimeout(state.timer);
  state.timer = null;
  if (state.progressTween) state.progressTween.kill?.();
  state.progressTween = null;
  if (elements.progress) elements.progress.style.width = '0%';
};

let activeSpeechResolve = null;
const narrator = new Audio();
// Non-English system recordings are for private preview only.
const previewAudio = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const recordedLanguages = previewAudio ? ['en','zh-TW','zh-CN','es'] : ['en'];
const recordings = Object.fromEntries(recordedLanguages.map(lang=>[lang,new Map([
  ...Object.entries(story.nodes).map(([id,node])=>[node.narration[lang],id]),
  ...['welcome','hiringPrompt','explorePrompt'].map(id=>[story.ui[lang][id],id])
]) ]));

const cancelSpeech = () => {
  narrator.onended = narrator.onerror = null;
  narrator.pause();
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  activeSpeechResolve?.({ spoken: false, cancelled: true });
  activeSpeechResolve = null;
  orb.setSpeaking(false);
  elements.orbFrame.classList.remove('is-speaking');
};

const selectVoice = () => {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const desiredByLanguage = {
    en: ['en-GB', 'en-HK', 'en-US', 'en'],
    'zh-TW': ['zh-HK', 'yue-HK', 'yue'],
    'zh-CN': ['zh-CN', 'cmn-CN', 'zh-SG', 'cmn'],
    es: ['es-ES', 'es-MX', 'es-US', 'es']
  };
  const desired = desiredByLanguage[state.language] || desiredByLanguage.en;
  const matches = voices.filter((voice) => desired.some((prefix) => voice.lang.toLowerCase().startsWith(prefix.toLowerCase())));
  if (!matches.length) return null;
  const feminine = /samantha|serena|hazel|libby|sonia|karen|moira|victoria|zira|aria|jenny|hiugaai|hiumaan|sin[- ]?ji|ting[- ]?ting|monica|paulina|helena|elvira|sabina|soledad|female|mujer|女/i;
  return desired.map(prefix => matches.find(v => v.lang.toLowerCase().startsWith(prefix.toLowerCase()) && feminine.test(v.name))).find(Boolean) || matches[0];
};

const speak = (text, tone = 'profile') => {
  cancelSpeech();
  const clip = state.voice && recordings[state.language]?.get(text);
  if (clip) return new Promise(resolve => {
    const finish = result => {
      if (activeSpeechResolve !== finish) return;
      activeSpeechResolve = null;
      narrator.onended = narrator.onerror = null;
      orb.setSpeaking(false);
      setOrbState('listening');
      resolve(result);
    };
    activeSpeechResolve = finish;
    narrator.onended = () => finish({spoken:true});
    const fallback = () => {
      if (activeSpeechResolve !== finish) return;
      activeSpeechResolve = null;
      resolve(speakDevice(text,tone));
    };
    narrator.onerror = fallback;
    narrator.src = 'assets/audio/'+(state.language==='en'?'':state.language+'-')+clip+'.mp3';
    orb.setSpeaking(true);
    setOrbState('speaking');
    narrator.preservesPitch = false;
    narrator.playbackRate = state.language === 'en' ? 1.055 : 1;
    narrator.play().catch(fallback);
  });
  return speakDevice(text,tone);
};

const speakDevice = (text,tone) => {
  if (!state.voice || !('speechSynthesis' in window)) return Promise.resolve({ spoken: false });
  const voice = selectVoice();
  if (!voice) {
    elements.voiceButton.title = ui('voiceUnavailable');
    return Promise.resolve({ spoken: false });
  }
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text.replace(/\bHKUST\b/gi,'H K U S T')
      .replace(/\bHAECO\b/gi,state.language.startsWith('zh')?'港機':'Hay-co')
      .replace(/Au[-‑ ]Yeung/gi,state.language.startsWith('zh')?'歐陽':'Owyoung'));
    let settled = false;
    const finish = (detail) => {
      if (settled) return;
      settled = true;
      if (activeSpeechResolve === finish) activeSpeechResolve = null;
      orb.setSpeaking(false);
      setOrbState('listening');
      resolve(detail);
    };
    activeSpeechResolve = finish;
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = ['zh-TW', 'zh-CN'].includes(state.language) ? 0.94 : 0.96;
    utterance.pitch = tone === 'human' ? 1.04 : tone === 'aws' ? 0.98 : 1;
    utterance.volume = 0.92;
    utterance.addEventListener('start', () => {
      orb.setSpeaking(true);
      setOrbState('speaking');
    });
    utterance.addEventListener('end', () => finish({ spoken: true }));
    utterance.addEventListener('error', () => finish({ spoken: false }));
    window.speechSynthesis.speak(utterance);
  });
};

const updateEvidenceOverflow = () => {
  if (!elements.evidenceCard || elements.evidenceCard.hidden) return;
  const scrollable = elements.evidenceCard.scrollHeight > elements.evidenceCard.clientHeight + 8;
  const atEnd = !scrollable
    || elements.evidenceCard.scrollTop + elements.evidenceCard.clientHeight >= elements.evidenceCard.scrollHeight - 12;
  elements.evidenceCard.classList.toggle('is-scrollable', scrollable);
  elements.evidenceCard.classList.toggle('is-at-end', atEnd);
};

const syncDockSafeArea = () => {
  const height = Math.ceil(elements.conversationDock?.getBoundingClientRect().height || 172);
  const topbarHeight = Math.ceil($('.lab-topbar')?.getBoundingClientRect().height || 76);
  document.documentElement.style.setProperty('--dock-safe-height', `${height}px`);
  document.documentElement.style.setProperty('--topbar-safe-height', `${topbarHeight}px`);
  updateEvidenceOverflow();
  const widthChanged = Math.abs(window.innerWidth - state.lastViewportWidth) > 1;
  state.lastViewportWidth = window.innerWidth;
  if (widthChanged && !elements.evidenceCard.hidden) {
    const currentProgress = (Math.max(0, state.evidenceNarrationStage) + 0.5) / 4;
    window.requestAnimationFrame(() => syncEvidenceToNarration(currentProgress, { force: true }));
  }
};

const syncEvidenceToNarration = (progress, { force = false } = {}) => {
  if (!elements.evidenceCard || elements.evidenceCard.hidden) return;
  if (!force && performance.now() < state.evidenceManualUntil) return;
  const stage = clamp(Math.floor(clamp(progress, 0, 0.9999) * 4), 0, 3);
  if (!force && stage === state.evidenceNarrationStage) return;
  state.evidenceNarrationStage = stage;
  const targets = [elements.cardMedia.hidden ? elements.cardTitle : elements.cardMedia, elements.cardBody, elements.cardMetrics, elements.cardLink];
  const target = targets[stage] || elements.cardTitle;
  if (!target || (target === elements.cardMetrics && !target.childElementCount)) return;

  $$('.is-narration-focus', elements.evidenceCard).forEach((item) => item.classList.remove('is-narration-focus'));
  target.classList.add('is-narration-focus');
  window.setTimeout(() => target.classList.remove('is-narration-focus'), 950);
  if (reducedMotion) return;

  updateEvidenceOverflow();
  if (elements.evidenceCard.classList.contains('is-scrollable')) {
    const cardTop = elements.evidenceCard.getBoundingClientRect().top;
    const targetTop = target.getBoundingClientRect().top;
    const nextTop = elements.evidenceCard.scrollTop + targetTop - cardTop - 22;
    elements.evidenceCard.scrollTo({ top: Math.max(0, nextTop), behavior: 'smooth' });
  }
};

const typeCaption = async (text, token, tone = 'profile', { syncEvidence = false, immediate = false } = {}) => {
  state.currentCaption = text;
  elements.caption.textContent = '';
  setOrbState('speaking');
  orb.setSpeaking(true);
  const speechDone = speak(text, tone);
  if (reducedMotion || immediate) {
    elements.caption.textContent = text;
    if (syncEvidence) syncEvidenceToNarration(0, { force: true });
    if (!state.voice) {
      orb.setSpeaking(false);
      setOrbState('listening');
    }
    await speechDone;
    return;
  }

  const units = Array.from(text);
  for (let index = 0; index < units.length; index += 1) {
    if (token !== state.nodeToken) return;
    elements.caption.textContent += units[index];
    if (syncEvidence) syncEvidenceToNarration((index + 1) / Math.max(1, units.length));
    const char = units[index];
    const delay = /[.!?。！？]/.test(char) ? 115 : /[,;:，；：]/.test(char) ? 62 : state.language.startsWith('zh') ? 35 : 20;
    await new Promise((resolve) => window.setTimeout(resolve, delay));
  }
  if (syncEvidence) syncEvidenceToNarration(1, { force: true });
  await speechDone;
  if (token !== state.nodeToken) return;
  if (!state.voice) {
    orb.setSpeaking(false);
    setOrbState('listening');
  }
};

const readingDwell = (text) => {
  if (state.voice) return 2600;
  const length = Array.from(String(text || '')).length;
  const estimate = state.language.startsWith('zh') ? length * 62 : length * 34;
  return clamp(estimate, 5200, 11000);
};

const makeSand = (palette) => {
  elements.sandLayer.replaceChildren();
  const count = reducedMotion ? 0 : (window.innerWidth < 600 ? 38 : 70);
  for (let index = 0; index < count; index += 1) {
    const grain = document.createElement('i');
    grain.className = 'sand-grain';
    grain.style.left = `${random(5, 95)}%`;
    grain.style.top = `${random(7, 93)}%`;
    grain.style.setProperty('--size', `${random(1.2, 4.2)}px`);
    grain.style.setProperty('--grain-color', palette[index % palette.length]);
    elements.sandLayer.appendChild(grain);
  }
};

const dissolveCard = () => new Promise((resolve) => {
  if (elements.evidenceCard.hidden) {
    resolve();
    return;
  }
  const node = story.nodes[state.nodeId];
  const palette = story.tones[node?.tone] || story.tones.welcome;
  makeSand(palette);
  const grains = $$('.sand-grain', elements.sandLayer);
  if (!gsap || reducedMotion) {
    elements.evidenceCard.hidden = true;
    elements.sandLayer.replaceChildren();
    resolve();
    return;
  }
  const timeline = gsap.timeline({
    onComplete: () => {
      elements.evidenceCard.hidden = true;
      elements.sandLayer.replaceChildren();
      gsap.set(elements.evidenceCard, { clearProps: 'all' });
      resolve();
    }
  });
  timeline.to(elements.evidenceCard, {
    opacity: 0,
    y: 18,
    rotateX: -5,
    filter: 'blur(8px)',
    duration: 0.52,
    ease: 'power2.in'
  });
  timeline.fromTo(grains,
    { opacity: 0, scale: 0.35 },
    {
      opacity: 1,
      scale: () => random(0.5, 1.4),
      x: () => random(-70, 100),
      y: () => random(20, 155),
      rotation: () => random(-180, 180),
      duration: 0.52,
      stagger: { each: 0.006, from: 'random' },
      ease: 'power1.out'
    }, 0.05);
  timeline.to(grains, { opacity: 0, y: '+=60', duration: 0.55, stagger: 0.002, ease: 'power1.in' }, 0.34);
});

const renderCard = (node) => {
  const card = node.card;
  elements.cardEyebrow.textContent = localized(card.eyebrow);
  elements.cardIndex.textContent = state.branch
    ? ui('branch')
    : `${String(state.index + 1).padStart(2, '0')} / ${String(state.route.length).padStart(2, '0')}`;
  elements.cardTitle.textContent = localized(card.title);
  elements.cardBody.textContent = localized(card.body);
  const media = card.media || null;
  const hasImage = Boolean(media?.image);
  const hasLogo = Boolean(media?.logo);
  const logoBrand = hasLogo
    ? (media.logo.match(/(aws|haeco|sf-dhl|hkust|c4t)-(?:logo|mark)/i)?.[1]?.toLowerCase() || 'brand')
    : '';
  elements.cardMedia.hidden = !hasImage && !hasLogo;
  elements.cardMedia.classList.toggle('is-logo-only', !hasImage && hasLogo);
  elements.cardMedia.classList.toggle('has-image-logo', hasImage && hasLogo);
  elements.cardMedia.dataset.logoBrand = logoBrand;
  elements.cardMedia.style.setProperty('--media-position', media?.position || '50% 50%');
  if (hasImage) {
    elements.cardMediaImage.src = media.image;
    elements.cardMediaImage.alt = localized(media.alt, '');
  } else {
    elements.cardMediaImage.removeAttribute('src');
    elements.cardMediaImage.alt = '';
  }
  elements.cardMediaLogoWrap.hidden = !hasLogo;
  if (hasLogo) {
    elements.cardMediaLogo.src = media.logo;
    elements.cardMediaLogo.alt = localized(media.logoAlt, '');
    elements.cardMediaBrand.textContent = logoBrandLabels[logoBrand] || logoBrandLabels.brand;
  } else {
    elements.cardMediaLogo.removeAttribute('src');
    elements.cardMediaLogo.alt = '';
    elements.cardMediaBrand.textContent = '';
  }
  elements.cardMetrics.replaceChildren();
  card.metrics.forEach(([value, label]) => {
    const wrap = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = localized(value);
    dd.textContent = localized(label);
    wrap.append(dt, dd);
    elements.cardMetrics.appendChild(wrap);
  });
  elements.cardLink.href = card.link;
  const linkText = $('[data-ui]', elements.cardLink);
  if (linkText) linkText.textContent = ui('openEvidence');
  elements.evidenceScrollCue.textContent = evidenceCopy[state.language]?.more || evidenceCopy.en.more;
  elements.evidenceCard.scrollTop = 0;
  state.evidenceNarrationStage = -1;
  const newEvidence = elements.evidenceCard.dataset.source !== card.link;
  elements.evidenceCard.dataset.source = card.link;
  elements.evidenceCard.hidden = false;
  // Only the public evidence panel receives the burst. Never sample the chat.
  if (newEvidence && !reducedMotion && !navigator.connection?.saveData &&
      document.documentElement.dataset.quality !== 'low' && Element.prototype.animate) {
    const orbBox = elements.orbFrame.getBoundingClientRect();
    const panel = elements.evidenceCard.getBoundingClientRect();
    if (orbBox.width && panel.width && panel.top < innerHeight && panel.bottom > 0) {
      const x = orbBox.left + orbBox.width / 2, y = orbBox.top + orbBox.height / 2;
      const vertical = panel.top >= y;
      const endX = vertical ? panel.left + panel.width / 2 : panel.left;
      const endY = vertical ? panel.top : panel.top + panel.height / 2;
      const point = (a,b) => 'translate3d(' + a + 'px,' + b + 'px,0)';
      for (let i=0; i<28; i++) {
        const dot = document.createElement('i');
        dot.className = 'evidence-grain';
        dot.setAttribute('aria-hidden','true');
        dot.style.setProperty('--scatter', String(i * 13));
        document.body.append(dot);
        const offset = (i/27 - .5) * Math.min(240, vertical ? panel.width : panel.height);
        const animation = dot.animate([
          {transform:point(x,y),opacity:0},
          {transform:point((x+endX)/2+offset*.22,(y+endY)/2+offset*.4-36),opacity:.92,offset:.52},
          {transform:point(endX+(vertical?offset:0),endY+(vertical?0:offset)),opacity:0}
        ], {duration:480+i%5*36,delay:i%7*18,fill:'both',easing:'ease-in-out'});
        animation.onfinish = animation.oncancel = () => dot.remove();
      }
    }
  }
  window.requestAnimationFrame(updateEvidenceOverflow);
  elements.cardMediaImage.onload = updateEvidenceOverflow;
  elements.cardMediaLogo.onload = updateEvidenceOverflow;
  if (gsap && !reducedMotion) {
    gsap.fromTo(elements.evidenceCard,
      { opacity: 0, y: 9 },
      { opacity: 1, y: 0, duration: 0.32, ease: 'power2.out' }
    );
  }
};

const renderMap = () => {
  elements.mapRoute.replaceChildren();
  if (!state.route.length) {
    const empty = document.createElement('li');
    empty.innerHTML = `<span class="map-route__node"></span><span class="map-route__title"></span><span class="map-route__state"></span>`;
    $('.map-route__title', empty).textContent = ui('emptyMap');
    elements.mapRoute.appendChild(empty);
    return;
  }
  state.route.forEach((nodeId, index) => {
    const node = story.nodes[nodeId];
    const item = document.createElement('li');
    const isQuestion = state.branch && nodeId === state.branchTarget;
    const isCurrent = isQuestion || (!state.branch && index === state.index);
    item.classList.toggle('is-active', isCurrent);
    item.classList.toggle('is-branch', isQuestion);
    const visited = state.visitedChapters.has(nodeId);
    if (visited) item.classList.add('is-complete');
    const marker = document.createElement('span');
    marker.className = 'map-route__node';
    const title = document.createElement('span');
    title.className = 'map-route__title';
    title.textContent = localized(node.title);
    const status = document.createElement('span');
    status.className = 'map-route__state';
    status.textContent = isQuestion ? ui('branch') : isCurrent ? ui('current') : visited ? '✓' : String(index + 1).padStart(2, '0');
    marker.setAttribute('aria-hidden', 'true');
    const jump = document.createElement('button');
    jump.type = 'button';
    jump.className = 'map-route__jump';
    jump.dataset.chapterIndex = String(index);
    if (isCurrent) jump.setAttribute('aria-current', 'step');
    jump.append(marker, title, status);
    item.append(jump);
    elements.mapRoute.appendChild(item);
  });
};

const syncStoryControls = () => {
  if (!elements.previousButton || !elements.nextButton || !elements.pauseButton) return;
  const atStart = state.index <= 0;
  const atEnd = state.index >= state.route.length - 1;
  elements.previousButton.disabled = !state.route.length || state.branch || atStart;
  elements.nextButton.disabled = !state.route.length || state.branch || atEnd;
  elements.pauseButton.setAttribute('aria-pressed', String(state.paused));
  elements.pauseButton.textContent = ui(state.paused ? 'resume' : 'pause');
};

const scheduleNext = (duration = 9000) => {
  clearStoryTimer();
  if (state.paused || state.branch || !elements.storyMap.hidden || story.nodes[state.nodeId]?.contact) return;
  if (gsap && !reducedMotion) {
    gsap.set(elements.progress, { width: '0%' });
    state.progressTween = gsap.to(elements.progress, { width: '100%', duration: duration / 1000, ease: 'none' });
  }
  state.timer = window.setTimeout(() => {
    if (!state.paused && !state.branch) nextChapter();
  }, duration);
};

const renderContactChoices = () => {
  elements.purposeOptions.replaceChildren();
  const message = document.createElement('button');
  message.type = 'button';
  message.dataset.action = 'contact';
  message.textContent = ui('messageJason');
  const revisit = document.createElement('button');
  revisit.type = 'button';
  revisit.dataset.action = 'restart';
  revisit.textContent = ui('chooseRoute');
  elements.purposeOptions.append(message, revisit);
  elements.purposeQuestion.textContent = ui('continueQuestion');
  setHidden(elements.purposePanel, false);
};

const showNode = async (nodeId, { branch = false, focusChapter = false } = {}) => {
  const node = story.nodes[nodeId];
  if (!node) return;
  clearStoryTimer();
  cancelSpeech();
  state.nodeToken += 1;
  const token = state.nodeToken;
  await dissolveCard();
  if (token !== state.nodeToken) return;

  state.nodeId = nodeId;
  state.branch = branch;
  state.branchTarget = branch ? nodeId : null;
  if (!branch) {
    state.visitedChapters.add(nodeId);
    state.questionLed = false;
    setHidden(elements.questionEvidence, true);
  }
  saveStoryProgress();
  document.body.classList.add('story-active');
  applyTone(node.tone);
  elements.chapter.textContent = localized(node.chapter);
  elements.stageTitle.textContent = localized(node.title).replaceAll('Au-Yeung','Au‑Yeung');
  elements.stageLead.textContent = '';
  syncRouteLabels();
  elements.counterCurrent.textContent = branch ? '↳' : String(state.index + 1).padStart(2, '0');
  elements.counterTotal.textContent = String(state.route.length).padStart(2, '0');
  renderMap();
  renderCard(node);

  setHidden(elements.entryActions, true);
  setHidden(elements.storyControls, branch || node.contact);
  setHidden(elements.interruptForm, false);
  setHidden(elements.returnButton, !branch);
  if (!node.contact) setHidden(elements.purposePanel, true);
  syncStoryControls();
  if (focusChapter) elements.cardTitle.focus({ preventScroll: true });

  await typeCaption(localized(node.narration), token, node.tone, { syncEvidence: true });
  if (token !== state.nodeToken) return;
  if (node.contact && !branch) {
    renderContactChoices();
    return;
  }
  if (!branch) scheduleNext(readingDwell(localized(node.narration)));
};

const nextChapter = () => {
  if (!state.route.length || state.branch) return;
  const nextIndex = state.index + 1;
  if (nextIndex >= state.route.length) return;
  state.index = nextIndex;
  showNode(state.route[state.index]);
};

const previousChapter = () => {
  if (!state.route.length || state.branch) return;
  const previousIndex = state.index - 1;
  if (previousIndex < 0) return;
  state.index = previousIndex;
  showNode(state.route[state.index]);
};

const buildTour = story.buildTour;

const showVisitPrompt = ({ focus = false } = {}) => {
  const choosingTopic = Boolean(state.visitPurpose);
  setHidden(elements.visitPurposePanel, choosingTopic);
  setHidden(elements.visitFocusPanel, !choosingTopic);
  if (focus) {
    const panel = choosingTopic ? elements.visitFocusPanel : elements.visitPurposePanel;
    panel.querySelector('button').focus({ preventScroll: true });
  }
  typeCaption(visitPromptText(), ++state.nodeToken, 'welcome', { immediate: true });
  if (orb.shapeTargets && choosingTopic) {
    const hiring = state.visitPurpose === 'hiring';
    orb.showTopicWord(hiring ? 'CV' : ui('orbFocus'), hiring ? 'flight' : 'galaxy', { assembleMs: 540, holdMs: 760 });
  }
};

const startGuide = (focus = '') => {
  state.visitFocus = focus;
  if (['hiring', 'explore'].includes(state.visitPurpose) && ['engineering','operations','startup'].includes(focus)) {
    const root = document.documentElement;
    window.JasonRuntimePrefs.applyMaterial(root.dataset.accentChoice, root.dataset.glassChoice, focus);
    try { sessionStorage.setItem('jase:visit-v1', JSON.stringify({purpose: state.visitPurpose, focus})); } catch { /* optional */ }
  }
  state.route = buildTour({ purpose: state.visitPurpose, focus });
  state.index = 0;
  state.resumeIndex = null;
  state.tailored = Boolean(focus);
  state.questionLed = false;
  state.visitedChapters.clear();
  state.paused = reducedMotion;
  setHidden(elements.entryActions, true);
  showNode(state.route[0], { focusChapter: true });
};

const adaptRoute = (target) => {
  if (!story.nodes[target] || target === 'contact') return;
  const proposed = buildTour({ purpose: state.visitPurpose, focus: state.visitFocus, anchor: target });
  if (!state.route.length || state.questionLed || state.route[state.index] === 'contact') {
    state.route = proposed;
    state.index = 0;
    state.resumeIndex = 1;
    state.questionLed = true;
    state.visitedChapters.clear();
  } else {
    // Keep the current chapter and earlier stops in place. Prioritise the
    // requested topic and its related chapters before the remaining stops.
    const earlier = state.route.slice(0, state.index + 1);
    const remaining = state.route.slice(state.index + 1).filter(id => id !== 'contact');
    const preferred = proposed.slice(0, 2);
    const upcoming = [...new Set([...preferred, ...remaining])].filter(id => !earlier.includes(id));
    state.route = [...earlier, ...upcoming.slice(0, Math.max(3, remaining.length)), 'contact'];
    state.resumeIndex = state.index;
  }
  state.tailored = true;
  state.visitedChapters.add(target);
  syncRouteLabels();
};

const beginQuestion = (response) => {
  const { target } = response;
  if (target) adaptRoute(target);
  if (!state.route.length && target === 'contact') {
    state.route = ['contact'];
    state.index = 0;
    state.resumeIndex = 0;
    state.questionLed = true;
    syncRouteLabels();
  }
  state.branch = state.route.length > 0;
  if (state.branch && state.resumeIndex === null) state.resumeIndex = state.index;
  setQuestionEvidence(response);
  setHidden(elements.storyControls, true);
  setHidden(elements.returnButton, !state.branch);
  setHidden(elements.entryActions, state.branch);
  saveStoryProgress();
};

const pauseStory = () => {
  state.paused = !state.paused;
  clearStoryTimer();
  syncStoryControls();
  if (state.paused) {
    cancelSpeech();
    setOrbState('listening');
  } else {
    scheduleNext(7500);
  }
};

const findIntent = (query) => {
  const normalized = query.toLowerCase().trim();
  const words = (value) => ` ${value.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
  const queryWords = words(normalized);
  return story.interruptIntents.find(intent => intent.keywords.some(keyword => {
    const term = keyword.toLowerCase().trim();
    if (/[\u3400-\u9fff]/u.test(term)) return normalized.includes(term);
    return queryWords.includes(words(term));
  }))?.id || null;
};

const handleRuleInterrupt = async (question) => {
  const fallback = window.JasonAiFallback;
  let response = getBasicAssistantResponse(question);
  const plan = !response.unsupported && !window.JasonAssistantEngine?.isContactIntent?.(question) && !window.JasonAssistantEngine?.containsPrivateChatText?.(question) &&
    (fallback?.visitorReply?.(question, state.language, {topic:basicAssistant.lastTopic}, basicAssistant.engine) ||
     fallback?.recommend(question, state.language, basicAssistant.engine));
  if (plan) response = {
    answer: plan.text, sources: plan.actions, topic: plan.topic, verified: true,
    target: detailChapters[plan.detail] || topicChapters[plan.topic] || null
  };
  const { target } = response;
  clearStoryTimer();
  cancelSpeech();
  const token = ++state.nodeToken;
  beginQuestion(response);
  if (target && story.nodes[target]) {
    await showAliveBranchEvidence(target);
  } else {
    renderMap();
  }
  if (token !== state.nodeToken) return;

  let answer = response.answer;
  if (!plan && fallback?.canRequest(window.JasonRuntimePrefs?.botMode) &&
      (response.unhandled || fallback.wantsExplanation(question)) && !response.unsupported &&
      !window.JasonAssistantEngine?.isContactIntent?.(question) && !window.JasonAssistantEngine?.containsPrivateChatText?.(question)) {
    setOrbState('thinking');
    orb.setSpeaking(false);
    let reply;
    try {
      reply = await fallback.answer(question, { lang: state.language, page: 'jase' });
    } catch (_) {
      reply = null;
    }
    if (token !== state.nodeToken) return;
    if (reply) {
      answer = ui('aiAssistedReply') + ' ' + reply.text;
      response = {
        ...response,
        topic: reply.topic,
        sources: reply.sources.map(source => ({ text: source.label, link: source.href })),
        unhandled: false
      };
      const guidedChapter = topicChapters[reply.topic];
      if (guidedChapter && guidedChapter !== target && story.nodes[guidedChapter]) {
        beginQuestion({ ...response, target: guidedChapter });
        await showAliveBranchEvidence(guidedChapter);
        if (token !== state.nodeToken) return;
      }
      setQuestionEvidence(response);
    }
  }
  await typeCaption(answer, token, 'human', { immediate: true });
  if (token !== state.nodeToken) return;
  saveSharedJaseExchange(question, answer, response);
  if (response.unhandled || response.unsupported) return;
  basicAssistant.lastUserQuery = question;
  basicAssistant.lastTopic = response.topic || '';

};

const buildAliveMessages = (question, verifiedAnswer) => {
  const languageRules = {
    en: 'Answer in concise natural English.',
    'zh-TW': 'Answer in natural Hong Kong Cantonese Traditional Chinese.',
    'zh-CN': 'Answer in concise natural Simplified Chinese.',
    es: 'Answer in concise natural Spanish.'
  };
  const languageRule = languageRules[state.language] || languageRules.en;
  const system = [
    'You are JASE, the on-device guide for Jason Au-Yeung’s portfolio.',
    languageRule,
    'Rewrite ONLY the VERIFIED ANSWER below so it sounds like a natural conversation.',
    'Keep every fact, number, date, role and result unchanged. Add no claims, duties, opinions, links or advice.',
    'Use at most 58 words. No markdown, routing tags or explanation.',
    'VERIFIED ANSWER:',
    verifiedAnswer
  ].join('\n');
  return [
    { role: 'system', content: system },
    { role: 'user', content: question }
  ];
};

const showAliveBranchEvidence = async (target) => {
  const node = story.nodes[target];
  if (!node) return;
  const token = state.nodeToken;
  await dissolveCard();
  if (token !== state.nodeToken) return;
  state.nodeId = target;
  state.branch = true;
  state.branchTarget = target;
  document.body.classList.add('story-active');
  applyTone(node.tone);
  elements.chapter.textContent = ui('question');
  elements.stageTitle.textContent = localized(node.title).replaceAll('Au-Yeung','Au‑Yeung');
  elements.stageLead.textContent = '';
  elements.counterCurrent.textContent = '↳';
  elements.counterTotal.textContent = String(state.route.length).padStart(2, '0');
  renderCard(node);
  renderMap();
  if (node.contact) renderContactChoices();
  else setHidden(elements.purposePanel, true);
};

const detectQuestionFormat = (question) => {
  const text = String(question || '').toLowerCase();
  if (/\b(?:salary|compensation|phone|address|age|visa)\b|薪酬|人工|電話|地址|年齡|签证|工资|电话|dirección|salario|teléfono/.test(text)) return 'unsupported';
  if (/impact|result|value|why|benefit|成效|影響|價值|點解|结果|影响|价值|为什么|impacto|resultado|valor|por qué/.test(text)) return 'impact';
  if (/hire|fit|role|teammate|team member|available|招聘|合適|隊友|團隊|聘请|适合|团队|contratar|puesto|equipo|disponible/.test(text)) return 'recruiter';
  if (/example|detail|explain|how|what did|show me|具體|例子|點樣|詳細|講多|多啲|更多|如何|详细|例如|ejemplo|detalle|cómo|explícame/.test(text)) return 'detail';
  return 'short';
};

const composeHybridAnswer = (question, target) => {
  const format = detectQuestionFormat(question);
  if (format === 'unsupported' || !target || !story.nodes[target]) return ui(format === 'unsupported' ? 'unknown' : 'clarify');
  const node = story.nodes[target];
  const summary = localized(node.narration);
  const evidence = localized(node.card.body);
  const metrics = node.card.metrics
    .map(([value, label]) => `${localized(value)} ${localized(label)}`)
    .filter(Boolean)
    .join(' · ');
  if (format === 'impact') return [evidence, metrics].filter(Boolean).join(' ');
  if (format === 'detail' && evidence !== summary) return [summary, evidence].join(' ');
  return summary;
};

const basicSmallTalkAnswer = (question) => {
  const normalized = String(question || '').trim().toLowerCase();
  const messages = {
    en: {
      hello: "Hello. I can answer quick questions from JASE's verified portfolio knowledge, or guide you through the story.",
      thanks: "You're welcome. Ask about Jason's experience, projects, skills, awards, or how to contact him.",
      bye: 'See you. You can return to the story whenever you like.'
    },
    'zh-TW': {
      hello: '你好。我可以用 JASE 已核實嘅作品集資料答簡單問題，亦可以繼續帶你行故事路線。',
      thanks: '唔使客氣。你可以問 Jason 嘅工作經驗、項目、技能、獎項，或者點樣聯絡佢。',
      bye: '下次見。你隨時都可以返去繼續個故事。'
    },
    'zh-CN': {
      hello: '你好。我可以根据 JASE 已核实的作品集资料回答简单问题，也可以继续带你浏览故事。',
      thanks: '不用客气。你可以问 Jason 的工作经历、项目、技能、奖项，或者怎样联系他。',
      bye: '下次见。你随时可以返回故事。'
    },
    es: {
      hello: 'Hola. Puedo responder preguntas sencillas con el conocimiento verificado de JASE o seguir guiándote por la historia.',
      thanks: 'De nada. Pregunta por la experiencia, los proyectos, las habilidades, los premios o el contacto de Jason.',
      bye: 'Hasta pronto. Puedes volver a la historia cuando quieras.'
    }
  };
  const copy = messages[state.language] || messages.en;
  if (/^(hi|hello|hey|hola|你好|您好|哈囉|哈喽|嗨|早安|午安|晚安)[!.。！ ]*$/iu.test(normalized)) return copy.hello;
  if (/^(thanks|thank you|多謝|唔該|謝謝|谢谢|gracias)[!.。！ ]*$/iu.test(normalized)) return copy.thanks;
  if (/^(bye|goodbye|再見|再见|拜拜|adios|adiós)[!.。！ ]*$/iu.test(normalized)) return copy.bye;
  return '';
};

const assistantEntriesTarget = (entries = []) => {
  const evidenceText = entries.flatMap((entry) => [
    entry?.id,
    entry?.topic,
    entry?.title,
    ...(entry?.keywords || []),
    ...(entry?.aliases || [])
  ]).filter(Boolean).join(' ').toLowerCase();
  if (/handsel/.test(evidenceText)) return 'handsel';
  if (/c4t/.test(evidenceText)) return 'c4t';
  if (/sf_supply|dhl|supply chain/.test(evidenceText)) return 'sf';
  if (/hackathon|bay_system|grand prize|aws/.test(evidenceText)) return 'aws';
  if (/haeco|coop|aviation/.test(evidenceText)) return 'haeco';
  if (/skill|programming|language|education/.test(evidenceText)) return 'skills';
  if (/award|leadership|lean_day|techathon/.test(evidenceText)) return 'leadership';
  if (/contact|hiring|availability|resume|cv/.test(evidenceText)) return 'contact';
  if (/profile|about_jason/.test(evidenceText)) return 'profile';
  return findIntent(evidenceText);
};

const cleanAssistantText = (text) => String(text || '')
  .replace(/\*\*/g, '')
  .replace(/\n\s*[-•]\s*/g, ' · ')
  .replace(/\s*\n+\s*/g, ' ')
  .replace(/\s{2,}/g, ' ')
  .trim();

const chapterTopics = { aws: 'aws_hackathon', 'aws-project': 'aws_hackathon', sf: 'sf_supply_chain', inventory: 'fyp_project', haeco: 'haeco', c4t: 'c4t_labs', handsel: 'handsel_project', ideation: 'handsel_project', procurement: 'sf_supply_chain', energy: 'energy_project' };
const topicChapters = { aws_hackathon: 'aws-project', sf_supply_chain: 'sf', fyp_project: 'inventory', haeco: 'haeco', c4t_labs: 'c4t', handsel_project: 'handsel', education_hkust: 'profile', availability: 'contact', energy_project: 'energy', skills_summary: 'skills' };
const detailChapters = { handselFunding: 'ideation', sfProcurement: 'procurement' };

const setQuestionEvidence = (reply) => {
  const sources = reply?.sources || (reply?.source ? [{ link: reply.source, text: ui('openEvidence') }] : []);
  const links = sources.filter(source => source.link).map(source => {
    const link = document.createElement('a');
    link.className = 'return-action';
    link.href = source.link;
    link.textContent = source.text || ui('openEvidence');
    if (source.external) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    return link;
  });
  elements.questionEvidence.replaceChildren(...links);
  setHidden(elements.questionEvidence, !links.length);
  commands?.offerResults(links.map(link => ({ href: link.getAttribute('href'), label: link.textContent })));
  if (links.length) window.JasonAiFallback?.pointToEvidence?.('#orbFrame','#questionEvidence a:first-child');
};

const getBasicAssistantResponse = (question) => {
  const smallTalk = basicSmallTalkAnswer(question);
  if (smallTalk) return { answer: smallTalk, target: null };

  if (detectQuestionFormat(question) === 'unsupported' || window.JasonAssistantEngine?.containsPrivateChatText(question)) {
    return { answer: ui('unknown'), target: null, unsupported: true };
  }

  const previousTopic = basicAssistant.lastTopic || chapterTopics[state.nodeId];
  const verified = basicAssistant.engine?.verifiedPortfolioReply(question, state.language, previousTopic);
  if (verified) return {
    answer: cleanAssistantText(verified.text),
    target: verified.topic && !verified.comparedTopics ? detailChapters[verified.detail] || topicChapters[verified.topic] || findIntent(question) : null,
    topic: verified.topic,
    sources: verified.actions,
    verified: true
  };
  if (/\b(?:fly (?:a|an) (?:plane|aircraft)|pilot licen[cs]e|would jason fit|job offer)\b/i.test(question)) {
    return { answer: ui('unknown'), target: null, unsupported: true };
  }

  const lexicalTarget = findIntent(question);
  if (!basicAssistant.engine) {
    return {
      answer: lexicalTarget ? composeHybridAnswer(question, lexicalTarget) : ui('unknown'),
      target: lexicalTarget,
      source: story.nodes[lexicalTarget]?.card.link,
      unhandled: !lexicalTarget
    };
  }

  const normalized = basicAssistant.engine.normalize?.(question) || String(question).toLowerCase();
  const isFollowUp = Boolean(
    basicAssistant.engine.isFollowUp?.(normalized)
    || /(講多啲|再講|多啲|詳細啲|多一點|更多|tell me more|more detail|más detalle)/iu.test(question)
  );
  const engineMessage = isFollowUp && basicAssistant.lastUserQuery
    ? `${basicAssistant.lastUserQuery}. ${question}`
    : question;
  const response = basicAssistant.engine.respond({
    message: engineMessage,
    lang: state.language,
    currentPage: 'jase.html',
    currentSectionId: state.nodeId,
    requestedMode: 'short'
  });
  const engineTarget = assistantEntriesTarget(response?.entries || []);
  const hasSpecificLexicalTarget = Boolean(lexicalTarget && lexicalTarget !== 'profile');
  const target = hasSpecificLexicalTarget ? lexicalTarget : (engineTarget || lexicalTarget);

  if (target && (state.language !== 'en' || hasSpecificLexicalTarget)) {
    return { answer: composeHybridAnswer(question, target), target, source: story.nodes[target].card.link };
  }
  if (response?.handled && response.text) {
    return { answer: cleanAssistantText(response.text), target, topic: response.topic, sources: response.actions, unhandled: response.unanswered };
  }
  return {
    answer: target ? composeHybridAnswer(question, target) : ui('unknown'),
    target,
    unhandled: !target
  };
};

const completeHybridRoute = async ({ target, score = 0 }) => {
  const lexicalTarget = findIntent(state.alive.question);
  const confidentTarget = lexicalTarget || (score >= 0.34 ? target : null);
  const answer = composeHybridAnswer(state.alive.question, confidentTarget);
  state.alive.response = '';
  elements.caption.textContent = answer;
  state.currentCaption = answer;
  orb.setSpeaking(false);
  setOrbState('listening');
  state.alive.history.push(
    { role: 'user', content: state.alive.question },
    { role: 'assistant', content: answer }
  );
  state.alive.history = state.alive.history.slice(-6);
  if (state.voice) speak(answer, 'human');
  saveSharedJaseExchange(state.alive.question, answer, { topic: basicAssistant.lastTopic });
  if (confidentTarget) {
    beginQuestion({ target: confidentTarget });
    await showAliveBranchEvidence(confidentTarget);
  }
  state.alive.pending = false;
  elements.interruptInput.disabled = false;
  setHidden(elements.returnButton, !state.branch);
  elements.interruptInput.focus();
};

const completeAliveResponse = async (rawText) => {
  const raw = String(rawText || '');
  const target = state.alive.baseTarget || findIntent(state.alive.question);
  const candidate = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<\/?think>/gi, '')
    .replace(/\[\[OPEN:[^\]]+\]\]/gi, '')
    .replace(/[*_`#]/g, '')
    .trim();
  const base = state.alive.baseAnswer || getBasicAssistantResponse(state.alive.question).answer;
  const baseNumbers = new Set(base.match(/\d+(?:[.,]\d+)?/g) || []);
  const candidateNumbers = candidate.match(/\d+(?:[.,]\d+)?/g) || [];
  const numbersSafe = candidateNumbers.every((number) => baseNumbers.has(number));
  const lengthSafe = candidate.length >= base.length * 0.65
    && candidate.length <= Math.max(base.length * 1.2, base.length + 42);
  const answer = numbersSafe && lengthSafe ? candidate : base;

  state.alive.response = '';
  elements.caption.textContent = answer;
  state.currentCaption = answer;
  orb.setSpeaking(false);
  setOrbState('listening');
  state.alive.history.push(
    { role: 'user', content: state.alive.question },
    { role: 'assistant', content: answer }
  );
  state.alive.history = state.alive.history.slice(-6);
  if (state.voice) speak(answer, 'human');
  if (target && story.nodes[target] && state.branchTarget !== target) await showAliveBranchEvidence(target);
  saveSharedJaseExchange(state.alive.question, answer, { topic: basicAssistant.lastTopic });
  state.alive.pending = false;
  state.alive.baseAnswer = '';
  state.alive.baseTarget = null;
  elements.interruptInput.disabled = false;
  setHidden(elements.returnButton, !state.branch);
  elements.interruptInput.focus();
};

const handleAliveInterrupt = (question) => {
  if (!state.alive.ready || state.alive.pending || (state.alive.mode !== 'light' && !state.alive.worker)) return;
  clearStoryTimer();
  cancelSpeech();
  state.nodeToken += 1;
  state.alive.pending = true;
  state.alive.question = question;
  state.alive.response = '';
  const basic = getBasicAssistantResponse(question);
  beginQuestion(basic);
  state.alive.baseAnswer = basic.answer;
  state.alive.baseTarget = basic.target;
  state.alive.requestId += 1;
  setHidden(elements.storyControls, true);
  setHidden(elements.returnButton, true);
  elements.interruptInput.disabled = true;
  elements.caption.textContent = basic.answer;
  state.currentCaption = basic.answer;
  setOrbState('thinking');
  orb.setSpeaking(false);
  renderMap();
  if (basic.target) void showAliveBranchEvidence(basic.target);
  if (basic.verified || basic.unhandled || basic.unsupported) {
    state.alive.pending = false;
    state.alive.baseAnswer = '';
    state.alive.baseTarget = null;
    elements.interruptInput.disabled = false;
    elements.caption.textContent = basic.answer;
    state.currentCaption = basic.answer;
    orb.setSpeaking(false);
    setOrbState('listening');
    if (state.voice) speak(basic.answer, 'human');
    setHidden(elements.returnButton, !state.branch);
    if (basic.verified) {
      basicAssistant.lastUserQuery = question;
      basicAssistant.lastTopic = basic.topic;
      saveSharedJaseExchange(question, basic.answer, basic);
    }
  } else {
    state.alive.worker.postMessage({
      type: 'generate',
      requestId: state.alive.requestId,
      messages: buildAliveMessages(question, basic.answer)
    });
  }
};

// Share the chat's local command parser. Drafts stay in the form until reviewed.
const commands = window.JasonDot && new window.JasonDot.Conversation();
const handleInterrupt = async (query) => {
  const normalized = query.trim();
  if (!normalized || state.alive.pending) return;
  const action = commands?.respond(normalized, state.language, {})?.effect;
  if (action?.type === 'contact') {
    for (const key of ['name','email','organisation','message']) {
      const field = elements.contactForm.elements.namedItem(key);
      if (field && !field.value && action.draft?.[key]) field.value = action.draft[key].slice(0, field.maxLength);
    }
    openContact();
    return;
  }
  if (action?.type === 'navigate' && window.JasonDot.validLink(action.href)) {
    if (action.href === 'jase.html') startGuide();
    else browsePortfolio(action.href);
    return;
  }
  const command = normalized.toLowerCase().replace(/^[¿¡]+|[.!?。！？]+$/gu, '').trim();
  if (/^(?:back|go back|previous(?: chapter)?|return to the story|上一章|上一個|上一页|上一个|返去原本故事|anterior|capítulo anterior|volver a la historia)$/u.test(command)) {
    if (state.branch) returnToStory();
    else previousChapter();
    return;
  }
  if (/^(?:continue(?: the story)?|next(?: chapter)?|繼續(?:故事)?|继续(?:故事)?|下一章|下一個|下一个|continuar(?: la historia)?|siguiente|capítulo siguiente)$/u.test(command)) {
    if (!state.route.length) {
      startGuide();
    } else if (state.branch) {
      state.resumeIndex = Math.min(state.index + 1, state.route.length - 1);
      returnToStory();
    }
    else nextChapter();
    return;
  }
  if (/^(?:pause(?: the story)?|stop|暫停(?:故事)?|暂停(?:故事)?|停|pausa|pausar|parar)$/u.test(command)) {
    if (!state.paused) pauseStory();
    return;
  }
  if (state.alive.ready && state.alive.mode !== 'light') {
    handleAliveInterrupt(normalized);
    return;
  }
  await handleRuleInterrupt(normalized);
};

const returnToStory = () => {
  if (!state.route.length) return;
  if (state.alive.pending) {
    state.alive.worker?.postMessage({ type: 'cancel', requestId: state.alive.requestId });
    state.alive.requestId += 1;
    state.alive.pending = false;
    state.alive.response = '';
    elements.interruptInput.disabled = false;
    orb.setSpeaking(false);
  }
  state.branch = false;
  state.branchTarget = null;
  state.questionLed = false;
  const targetIndex = Number.isInteger(state.resumeIndex) ? state.resumeIndex : state.index;
  state.index = clamp(targetIndex, 0, state.route.length - 1);
  state.resumeIndex = null;
  const focusChapter = document.activeElement === elements.returnButton;
  setHidden(elements.returnButton, true);
  setHidden(elements.storyControls, false);
  showNode(state.route[state.index], { focusChapter });
};

const applyContactDefaults = () => {
  const hiring = state.visitPurpose === 'hiring';
  elements.contactPurpose.value = hiring ? 'job' : 'discussion';
  elements.contactForm.elements.visitor_type.value = hiring ? 'recruiter' : '';
};

const restartGuide = () => {
  window.JPStore?.remove(storyProgressKey, tabStorage);
  clearStoryTimer();
  cancelSpeech();
  if (state.alive.pending) {
    state.alive.worker?.postMessage({ type: 'cancel', requestId: state.alive.requestId });
    state.alive.requestId += 1;
    state.alive.pending = false;
    elements.interruptInput.disabled = false;
  }
  state.nodeToken += 1;
  state.visitPurpose = '';
  applyContactDefaults();
  state.visitFocus = '';
  state.route = [];
  state.index = -1;
  state.nodeId = null;
  state.branch = false;
  state.branchTarget = null;
  state.resumeIndex = null;
  state.tailored = false;
  state.questionLed = false;
  state.visitedChapters.clear();
  basicAssistant.lastTopic = '';
  basicAssistant.lastUserQuery = '';
  setHidden(elements.questionEvidence, true);
  document.body.classList.remove('story-active');
  elements.evidenceCard.hidden = true;
  setHidden(elements.storyControls, true);
  setHidden(elements.returnButton, true);
  setHidden(elements.purposePanel, true);
  setHidden(elements.entryActions, false);
  elements.counterCurrent.textContent = '00';
  elements.counterTotal.textContent = '00';
  applyTone('welcome', { showLabel: false });
  updateLanguage();
  showVisitPrompt({ focus: true });
};

const updateAliveProgress = (progress = {}) => {
  const file = progress.file || progress.name || 'model';
  if (progress.status === 'progress') {
    state.alive.files.set(file, {
      loaded: Number(progress.loaded) || 0,
      total: Number(progress.total) || 0,
      progress: Number(progress.progress) || 0
    });
    const files = Array.from(state.alive.files.values());
    const total = files.reduce((sum, item) => sum + item.total, 0);
    const loaded = files.reduce((sum, item) => sum + Math.min(item.loaded, item.total || item.loaded), 0);
    const fallback = files.reduce((sum, item) => sum + item.progress, 0) / Math.max(1, files.length);
    const next = total > 0 ? (loaded / total) * 100 : fallback;
    state.alive.progress = Math.max(state.alive.progress, clamp(next, 0, 99));
    state.alive.phase = state.alive.progress >= 99 ? 'cache' : 'download';
    state.alive.loadedBytes = loaded;
    state.alive.totalBytes = total;
    const now = performance.now();
    if (state.alive.lastSampleAt > 0 && loaded > state.alive.lastSampleBytes) {
      const instantSpeed = (loaded - state.alive.lastSampleBytes) / ((now - state.alive.lastSampleAt) / 1000);
      state.alive.speed = state.alive.speed > 0 ? state.alive.speed * 0.72 + instantSpeed * 0.28 : instantSpeed;
      state.alive.eta = total > loaded && state.alive.speed > 0 ? (total - loaded) / state.alive.speed : null;
    }
    state.alive.lastSampleAt = now;
    state.alive.lastSampleBytes = loaded;
  } else if (progress.status === 'done') {
    state.alive.phase = 'cache';
  } else if (progress.status === 'ready') {
    state.alive.phase = 'prepare';
    state.alive.eta = null;
  }
  updateAliveUI();
};

const scheduleAliveTrackerDismiss = () => {
  window.clearTimeout(state.alive.trackerTimer);
  state.alive.trackerDismissed = false;
  state.alive.trackerTimer = window.setTimeout(() => {
    state.alive.trackerDismissed = true;
    state.alive.trackerTimer = null;
    updateAliveUI();
  }, 5500);
};

const resetAliveWorker = () => {
  window.clearTimeout(state.alive.loadTimer);
  window.clearTimeout(state.alive.trackerTimer);
  state.alive.loadTimer = null;
  state.alive.trackerTimer = null;
  state.alive.worker?.terminate();
  state.alive.worker = null;
  state.alive.ready = false;
  state.alive.loading = false;
  state.alive.pending = false;
  state.alive.response = '';
  state.alive.files.clear();
  state.alive.phase = 'download';
  state.alive.loadedBytes = 0;
  state.alive.totalBytes = 0;
  state.alive.speed = 0;
  state.alive.eta = null;
  state.alive.lastSampleAt = 0;
  state.alive.lastSampleBytes = 0;
  elements.interruptInput.disabled = false;
  updateAliveUI();
};

const handleAliveWorkerMessage = (event) => {
  const message = event.data || {};
  if (message.type === 'progress') {
    updateAliveProgress(message.progress);
    return;
  }
  if (message.type === 'phase') {
    state.alive.phase = message.phase || state.alive.phase;
    updateAliveUI();
    return;
  }
  if (message.type === 'ready') {
    window.clearTimeout(state.alive.loadTimer);
    state.alive.loadTimer = null;
    state.alive.loading = false;
    state.alive.ready = true;
    state.alive.progress = 100;
    state.alive.phase = 'ready';
    state.alive.eta = null;
    state.alive.error = '';
    savePrefs();
    updateAliveUI();
    scheduleAliveTrackerDismiss();
    state.currentCaption = aliveText('readyMessage');
    elements.caption.textContent = state.currentCaption;
    applyTone('contact');
    setOrbState('listening');
    return;
  }
  if (message.type === 'route') {
    if (message.requestId !== state.alive.requestId) return;
    completeHybridRoute(message);
    return;
  }
  if (message.type === 'token') {
    if (message.requestId !== state.alive.requestId) return;
    state.alive.response += message.token || '';
    setOrbState('thinking');
    return;
  }
  if (message.type === 'complete') {
    if (message.requestId !== state.alive.requestId) return;
    completeAliveResponse(message.text || state.alive.response);
    return;
  }
  if (message.type === 'disposed') {
    resetAliveWorker();
    return;
  }
  if (message.type === 'error') {
    if (message.detail) console.warn('JASE Alive diagnostic:', message.detail);
    state.alive.error = message.message || ui('unknown');
    if (['generate', 'route'].includes(message.stage) && state.alive.pending) {
      const base = state.alive.baseAnswer || getBasicAssistantResponse(state.alive.question).answer;
      state.alive.pending = false;
      state.alive.response = '';
      state.alive.baseAnswer = '';
      state.alive.baseTarget = null;
      elements.interruptInput.disabled = false;
      elements.caption.textContent = base;
      state.currentCaption = base;
      orb.setSpeaking(false);
      setOrbState('listening');
      setHidden(elements.returnButton, !state.branch);
    } else {
      resetAliveWorker();
      state.alive.error = message.message || aliveText('unsupported');
      updateAliveUI();
    }
  }
};

const createAliveWorker = () => {
  const worker = new Worker('assets/js/jarvis-alive-worker.js?v=20260717canonical8', { type: 'module', name: 'jase-alive' });
  worker.addEventListener('message', handleAliveWorkerMessage);
  worker.addEventListener('error', () => {
    const pendingQuestion = state.alive.pending ? state.alive.question : '';
    resetAliveWorker();
    state.alive.error = aliveText('unsupported');
    updateAliveUI();
    if (pendingQuestion) handleRuleInterrupt(pendingQuestion);
  });
  return worker;
};

const startAlive = async () => {
  if (!await checkAliveDevice()) return;
  if (state.alive.loading || state.alive.ready) return;
  state.alive.error = '';
  state.alive.loading = true;
  state.alive.progress = 0;
  state.alive.phase = 'download';
  state.alive.loadedBytes = 0;
  state.alive.totalBytes = 0;
  state.alive.speed = 0;
  state.alive.eta = null;
  state.alive.lastSampleAt = 0;
  state.alive.lastSampleBytes = 0;
  state.alive.trackerDismissed = false;
  state.alive.files.clear();
  if (state.alive.mode === 'light') {
    state.alive.loading = false;
    state.alive.ready = true;
    state.alive.progress = 100;
    state.alive.phase = 'ready';
    savePrefs();
    updateAliveUI();
    scheduleAliveTrackerDismiss();
    state.currentCaption = aliveText('readyMessage');
    elements.caption.textContent = state.currentCaption;
    return;
  }
  try { await navigator.storage?.persist?.(); } catch (_) { /* optional */ }
  state.alive.worker = createAliveWorker();
  state.alive.worker.postMessage({ type: 'load' });
  state.alive.loadTimer = window.setTimeout(() => {
    if (!state.alive.loading || state.alive.ready) return;
    state.alive.worker?.terminate();
    resetAliveWorker();
    state.alive.mode = 'light';
    state.alive.error = aliveText('timeout');
    savePrefs();
    updateAliveUI();
  }, 45000);
  updateAliveUI();
};

const stopAlive = () => {
  if (!state.alive.worker) {
    resetAliveWorker();
    return;
  }
  if (state.alive.loading) {
    resetAliveWorker();
  } else {
    state.alive.worker.postMessage({ type: 'dispose' });
    state.alive.ready = false;
    updateAliveUI();
  }
  state.currentCaption = aliveText('disabledMessage');
  elements.caption.textContent = state.currentCaption;
  savePrefs();
};

const removeAliveCache = async () => {
  stopAlive();
  await new Promise((resolve) => window.setTimeout(resolve, 120));
  try { await window.caches?.delete?.('transformers-cache'); } catch (_) { /* cache may be unavailable */ }
  state.alive.progress = 0;
  state.currentCaption = aliveText('cacheRemoved');
  elements.caption.textContent = state.currentCaption;
  updateAliveUI();
};

const modalOpeners = new WeakMap();
const modalPanels = [elements.storyMap, elements.alivePanel, elements.contactPanel];
const modalBackground = [elements.skipLink, elements.topbar, elements.stage, elements.aliveTracker].filter(Boolean);
const visibleModal = () => modalPanels.find((panel) => !panel.hidden) || null;
const focusableIn = (panel) => $$(
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  panel
).filter((element) => !element.hidden && element.getClientRects().length > 0);

const syncModalIsolation = () => {
  const openPanel = visibleModal();
  modalBackground.forEach((element) => { element.inert = Boolean(openPanel); });
};

const prepareModalOpen = (panel, fallbackOpener) => {
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  modalOpeners.set(panel, active && active !== document.body ? active : fallbackOpener);
  panel.hidden = false;
  syncModalIsolation();
};

const finishModalClose = (panel, fallbackOpener) => {
  panel.hidden = true;
  syncModalIsolation();
  const opener = modalOpeners.get(panel) || fallbackOpener;
  modalOpeners.delete(panel);
  if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
};

const trapModalFocus = (event, panel) => {
  const focusable = focusableIn(panel);
  if (!focusable.length) {
    event.preventDefault();
    panel.focus?.();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || !panel.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
    event.preventDefault();
    first.focus();
  }
};

const openAlive = async () => {
  prepareModalOpen(elements.alivePanel, elements.aliveButton);
  document.body.style.overflow = 'hidden';
  updateAliveUI();
  await checkAliveDevice();
  if (gsap && !reducedMotion) {
    gsap.fromTo($('.alive-panel__sheet', elements.alivePanel),
      { opacity: 0, y: 26, scale: 0.985 },
      { opacity: 1, y: 0, scale: 1, duration: 0.46, ease: 'power3.out' }
    );
  }
  window.setTimeout(() => elements.aliveEnableButton.focus(), 120);
};

const closeAlive = () => {
  const finish = () => {
    finishModalClose(elements.alivePanel, elements.aliveButton);
    if (elements.storyMap.hidden && elements.contactPanel.hidden) document.body.style.overflow = '';
    updateAliveUI();
  };
  if (gsap && !reducedMotion) {
    gsap.to($('.alive-panel__sheet', elements.alivePanel), { opacity: 0, y: 18, duration: 0.28, ease: 'power2.in', onComplete: finish });
  } else finish();
};

const handleAlivePrimary = () => {
  if (state.alive.loading || state.alive.ready) stopAlive();
  else startAlive();
};

const openMap = () => {
  clearStoryTimer();
  prepareModalOpen(elements.storyMap, elements.mapButton);
  renderMap();
  document.body.style.overflow = 'hidden';
  if (gsap && !reducedMotion) {
    gsap.fromTo($('.story-map__panel', elements.storyMap), { xPercent: 100 }, { xPercent: 0, duration: 0.5, ease: 'power3.out' });
  }
  $('.panel-close', elements.storyMap)?.focus();
};

const closeMap = (jumpIndex) => {
  const finish = () => {
    finishModalClose(elements.storyMap, elements.mapButton);
    if (elements.contactPanel.hidden && elements.alivePanel.hidden) document.body.style.overflow = '';
    if (Number.isInteger(jumpIndex)) {
      state.resumeIndex = jumpIndex;
      returnToStory();
    } else if (story.nodes[state.nodeId]) {
      scheduleNext(readingDwell(localized(story.nodes[state.nodeId].narration)));
    }
  };
  if (gsap && !reducedMotion) {
    gsap.to($('.story-map__panel', elements.storyMap), { xPercent: 100, duration: 0.34, ease: 'power2.in', onComplete: finish });
  } else finish();
};

const openContact = () => {
  prepareModalOpen(elements.contactPanel, elements.guideButton);
  elements.contactStatus.textContent = '';
  elements.contactStatus.dataset.state = '';
  elements.contactLanguage.value = state.language;
  elements.contactReturnUrl.value = window.location.href.split('#')[0];
  window.JasonSite.prepareContactChallenge(elements.contactForm).catch(() => {});
  document.body.style.overflow = 'hidden';
  if (gsap && !reducedMotion) {
    gsap.fromTo($('.contact-panel__sheet', elements.contactPanel),
      { opacity: 0, y: 28, scale: 0.98 },
      { opacity: 1, y: 0, scale: 1, duration: 0.48, ease: 'power3.out' }
    );
  }
  window.setTimeout(() => $('input[name="name"]', elements.contactForm)?.focus(), 120);
};

const closeContact = () => {
  const finish = () => {
    finishModalClose(elements.contactPanel, elements.guideButton);
    if (elements.storyMap.hidden && elements.alivePanel.hidden) document.body.style.overflow = '';
  };
  if (gsap && !reducedMotion) {
    gsap.to($('.contact-panel__sheet', elements.contactPanel), { opacity: 0, y: 20, duration: 0.28, ease: 'power2.in', onComplete: finish });
  } else finish();
};

const submitContact = async (event) => {
  event.preventDefault();
  const form = elements.contactForm;
  const submit = $('button[type="submit"]', form);
  const name = form.elements.name.value.trim();
  const email = form.elements.email.value.trim();
  const message = form.elements.message.value.trim();
  if (!name || !email || !message || !form.checkValidity()) {
    elements.contactStatus.textContent = ui('required');
    elements.contactStatus.dataset.state = 'error';
    form.reportValidity();
    return;
  }
  if (submit.disabled) return;
  submit.disabled = true;
  elements.contactStatus.textContent = ui('sending');
  elements.contactStatus.dataset.state = 'info';
  try {
    await window.JasonSite.submitContact(form);
    form.reset();
    applyContactDefaults();
    elements.contactLanguage.value = state.language;
    elements.contactReturnUrl.value = window.location.href.split('#')[0];
    elements.contactStatus.textContent = ui('sent');
    elements.contactStatus.dataset.state = 'success';
  } catch (error) {
    elements.contactStatus.textContent = window.JasonSite.contactStatus(error, state.language);
    elements.contactStatus.dataset.state = 'error';
  } finally {
    submit.disabled = false;
  }
};

const bindEvents = () => {
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((eventName) => {
    window.addEventListener(eventName, scheduleIdleNudge, { passive: true });
  });
  ['pointerdown', 'keydown', 'touchstart'].forEach((eventName) => {
    window.addEventListener(eventName, () => glitter.boost(1100), { passive: true });
  });
  const bindEnergyExit = (link) => {
    link?.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (link.target === '_blank' || link.hasAttribute('download')) return;
      event.preventDefault();
      browsePortfolio(link.href);
    });
  };
  elements.guideButton.addEventListener('click', () => startGuide());
  elements.entryActions.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.visitPurpose || button.hasAttribute('data-visit-back')) {
      state.visitPurpose = button.dataset.visitPurpose || '';
      applyContactDefaults();
      showVisitPrompt({ focus: true });
    } else if (button.dataset.visitFocus) {
      startGuide(button.dataset.visitFocus);
    }
  });
  bindEnergyExit(elements.backLink);
  bindEnergyExit(elements.cardLink);
  elements.purposeOptions.addEventListener('click', (event) => {
    const target = event.target.closest('button');
    if (!target) return;
    if (target.dataset.action === 'contact') openContact();
    if (target.dataset.action === 'restart') restartGuide();
  });
  elements.previousButton.addEventListener('click', previousChapter);
  elements.pauseButton.addEventListener('click', pauseStory);
  elements.nextButton.addEventListener('click', nextChapter);
  elements.returnButton.addEventListener('click', returnToStory);
  elements.interruptForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = elements.interruptInput.value;
    elements.interruptInput.value = '';
    handleInterrupt(value);
  });
  elements.mapButton.addEventListener('click', openMap);
  elements.aliveButton.addEventListener('click', openAlive);
  elements.aliveEnableButton.addEventListener('click', handleAlivePrimary);
  elements.aliveCacheButton.addEventListener('click', removeAliveCache);
  elements.aliveModelSelect.addEventListener('change', async () => {
    if (state.alive.loading || state.alive.ready) return;
    state.alive.mode = ['light', 'alive'].includes(elements.aliveModelSelect.value)
      ? elements.aliveModelSelect.value
      : 'light';
    state.alive.checked = false;
    state.alive.error = '';
    savePrefs();
    updateAliveUI();
    await checkAliveDevice({ force: true });
  });
  elements.aliveTrackerOpen.addEventListener('click', openAlive);
  elements.aliveTrackerCancel.addEventListener('click', () => {
    if (state.alive.loading) stopAlive();
    else {
      state.alive.trackerDismissed = true;
      updateAliveUI();
    }
  });
  $$('[data-close-map]', elements.storyMap).forEach((button) => button.addEventListener('click', closeMap));
  elements.mapRoute.addEventListener('click', (event) => {
    const button = event.target.closest('[data-chapter-index]');
    if (button) closeMap(Number(button.dataset.chapterIndex));
  });
  $$('[data-close-contact]', elements.contactPanel).forEach((button) => button.addEventListener('click', closeContact));
  $$('[data-close-alive]', elements.alivePanel).forEach((button) => button.addEventListener('click', closeAlive));
  elements.contactForm.addEventListener('submit', submitContact);
  elements.contactForm.querySelector('button[type="submit"]').disabled = false;
  elements.contactForm.addEventListener('input', () => {
    if (elements.contactStatus.dataset.state === 'error') {
      elements.contactStatus.textContent = '';
      elements.contactStatus.dataset.state = '';
    }
  });

  elements.voiceButton.addEventListener('click', () => {
    state.voice = !state.voice;
    savePrefs();
    updateVoiceButton();
    if (state.voice) speak(state.currentCaption, story.nodes[state.nodeId]?.tone || 'welcome');
    else cancelSpeech();
  });

  if ('speechSynthesis' in window) window.speechSynthesis.addEventListener?.('voiceschanged', updateVoiceButton);

  const markEvidenceManual = () => {
    state.evidenceManualUntil = performance.now() + 6000;
  };
  ['pointerdown', 'wheel', 'touchstart'].forEach((eventName) => {
    elements.evidenceCard.addEventListener(eventName, markEvidenceManual, { passive: true });
  });
  let swipeStart = null;
  elements.evidenceCard.addEventListener('touchstart', (event) => {
    const touch = event.touches[0];
    if (!touch) return;
    swipeStart = { x: touch.clientX, y: touch.clientY, at: performance.now() };
  }, { passive: true });
  elements.evidenceCard.addEventListener('touchend', (event) => {
    if (!swipeStart) return;
    const touch = event.changedTouches[0];
    const start = swipeStart;
    swipeStart = null;
    if (!touch || performance.now() - start.at > 900) return;
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;
    if (deltaX < 0) nextChapter();
    else previousChapter();
  }, { passive: true });
  let lastEvidenceScrollTop = elements.evidenceCard.scrollTop;
  elements.evidenceCard.addEventListener('scroll', () => {
    const delta = elements.evidenceCard.scrollTop - lastEvidenceScrollTop;
    lastEvidenceScrollTop = elements.evidenceCard.scrollTop;
    if (Math.abs(delta) > 1) {
      orb.rippleFromScroll(Math.sign(delta), clamp(Math.abs(delta) / 90, 0.12, 0.3));
      glitter.boost(1400);
    }
    updateEvidenceOverflow();
  }, { passive: true });
  window.addEventListener('resize', syncDockSafeArea, { passive: true });
  if ('ResizeObserver' in window) {
    const dockObserver = new ResizeObserver(syncDockSafeArea);
    dockObserver.observe(elements.conversationDock);
    const topbar = $('.lab-topbar');
    if (topbar) dockObserver.observe(topbar);
  }

  document.addEventListener('keydown', (event) => {
    const openPanel = visibleModal();
    if (event.key === 'Tab' && openPanel) {
      trapModalFocus(event, openPanel);
      return;
    }
    if (event.key === 'Escape') {
      if (!elements.alivePanel.hidden) closeAlive();
      else if (!elements.contactPanel.hidden) closeContact();
      else if (!elements.storyMap.hidden) closeMap();
      return;
    }
    if (!state.route.length || state.branch || event.target.closest("dialog") || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
    if (event.key === 'ArrowLeft') previousChapter();
    if (event.key === 'ArrowRight') nextChapter();
  });
  window.addEventListener('pagehide', () => {
    state.nodeToken += 1;
    if (state.alive.ready) state.alive.worker?.postMessage({ type: 'dispose' });
    else state.alive.worker?.terminate();
  });
};

const init = () => {
  applyTone('welcome', { showLabel: false });
  initBasicAssistant();
  updateLanguage();
  bindEvents();
  window.addEventListener('pageshow', event => {
    if (event.persisted) restoreChatContext();
  });
  window.addEventListener('site:localdataclear', () => {
    restoreChatContext();
    restartGuide();
  });
  elements.contactReturnUrl.value = window.location.href.split('#')[0];
  elements.caption.textContent = ui('welcome');
  state.currentCaption = ui('welcome');
  setHidden(elements.purposePanel, true);
  setHidden(elements.storyControls, true);
  setHidden(elements.returnButton, true);
  renderMap();
  updateAliveUI();
  syncDockSafeArea();

  elements.loading.classList.add('is-complete');
  const visit = new URLSearchParams(location.search);
  const purpose = visit.get('purpose');
  const focus = visit.get('focus');
  if (restoreStoryProgress()) return;
  if (['explore', 'hiring'].includes(purpose) && ['engineering', 'operations', 'startup'].includes(focus)) {
    state.visitPurpose = purpose;
    applyContactDefaults();
    document.body.dataset.jaseEntry = 'ready';
    glitter.setCaptureEnabled(true);
    startGuide(focus);
  } else {
    playEntryTransition();
    scheduleIdleNudge();
  }
};

init();
