(() => {
  // Enabled only after the Worker is deployed and its origin is in the site's CSP.
  const configuredEndpoint = '';
  const languages = ['en', 'zh-TW', 'zh-CN', 'es'];
  const pages = ['index', 'jasonbot', 'jase', 'coop', 'hackathon', 'sf-supply-chain', 'policy'];
  const copy = {
    en: { label: 'AI-assisted answer', notice: 'When the site has no answer, your question may be sent to Cloudflare AI. Avoid sharing personal details.' },
    'zh-TW': { label: 'AI 輔助回答', notice: '網站答唔到時，當次問題可能會傳送畀 Cloudflare AI。請避免輸入個人資料。' },
    'zh-CN': { label: 'AI 辅助回答', notice: '网站无法回答时，当前问题可能发送给 Cloudflare AI。请避免输入个人资料。' },
    es: { label: 'Respuesta con ayuda de IA', notice: 'Si el sitio no tiene una respuesta, tu pregunta puede enviarse a Cloudflare AI. Evita compartir datos personales.' }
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

  const endpoint = parseEndpoint(configuredEndpoint);
  let retryAfter = 0;

  function isPrivate(question) {
    return /[^\s@]+@[^\s@]+\.[^\s@]+|(?:\+?\d[\s().-]*){8,}|\b(?:password|private key|access token|secret key)\b|密碼|密码|私鑰|私钥/i.test(question);
  }

  async function answer(rawQuestion, { lang = 'en', page = 'index' } = {}) {
    const question = String(rawQuestion ?? '').trim().replace(/\s+/g, ' ');
    if (!endpoint || question.length < 3 || question.length > 500 || isPrivate(question) || Date.now() < retryAfter) return null;

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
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
      if (!response.ok) return null;
      const data = await response.json();
      const text = typeof data?.answer === 'string' ? data.answer.trim() : '';
      if (!text || text.length > 1200 || !Array.isArray(data.sources)) return null;
      const sources = data.sources.filter(source => source && typeof source.label === 'string'
        && source.label.trim().length > 0 && source.label.length <= 120
        && typeof source.href === 'string' && /^(?:index|coop|hackathon|sf-supply-chain|jase|jasonbot|policy)\.html(?:#[a-z0-9-]+)?$/i.test(source.href))
        .slice(0, 3);
      return sources.length ? { text, sources } : null;
    } catch (_) {
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  }

  function syncNotices(lang = document.documentElement.lang) {
    const locale = lang === 'zh-HK' ? 'zh-TW' : lang;
    document.querySelectorAll('[data-ai-fallback-notice]').forEach(note => {
      note.hidden = !endpoint;
      note.textContent = endpoint ? (copy[locale] || copy.en).notice : '';
    });
  }

  document.addEventListener('DOMContentLoaded', () => syncNotices(), { once: true });
  window.addEventListener('site:languagechange', event => syncNotices(event.detail?.lang));

  window.JasonAiFallback = {
    enabled: Boolean(endpoint),
    answer,
    syncNotices,
    text: lang => copy[lang] || copy.en
  };
})();
