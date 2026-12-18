(() => {
  const runtimePrefs = window.JasonRuntimePrefs || (window.JasonRuntimePrefs = {});
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const escapeHtml = (value) => String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

  const resolveLocalizedValue = (value, fallback = '') => {
    if (value == null) return fallback;
    if (typeof value === 'string') return value;
    if (typeof value !== 'object') return String(value);

    const currentLang = runtimePrefs.language || document.documentElement.lang || 'en';
    return value[currentLang] || value.en || Object.values(value)[0] || fallback;
  };

  const fallbackCaptionFromSrc = (src) => String(src || '')
    .split('/')
    .pop()
    .replace(/\.[^.]+$/, '')
    .replace(/_/g, ' ');

  const normalizeNoBreakText = (value) => {
    if (value == null) return value;

    return String(value)
      .replace(/\bAu-Yeung\b/g, 'Au\u2011Yeung')
      .replace(/\bCo-op\b/g, 'Co\u2011op')
      .replace(/\bHong Kong\b/g, 'Hong\u00A0Kong');
  };

  const applyNoBreakPhrases = (root = document.body) => {
    if (!root || typeof document.createTreeWalker !== 'function') return;

    const textWalker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => {
        const parentTag = node.parentElement?.tagName;
        return ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA'].includes(parentTag)
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT;
      }
    });

    let textNode = textWalker.nextNode();
    while (textNode) {
      const normalized = normalizeNoBreakText(textNode.nodeValue);
      if (normalized !== textNode.nodeValue) {
        textNode.nodeValue = normalized;
      }
      textNode = textWalker.nextNode();
    }

    const scope = root.querySelectorAll
      ? [root, ...root.querySelectorAll('[title], [aria-label], [placeholder], img[alt]')]
      : [root];

    scope.forEach((element) => {
      if (!(element instanceof Element)) return;

      ['title', 'aria-label', 'placeholder', 'alt'].forEach((attribute) => {
        const currentValue = element.getAttribute(attribute);
        if (!currentValue) return;

        const normalized = normalizeNoBreakText(currentValue);
        if (normalized !== currentValue) {
          element.setAttribute(attribute, normalized);
        }
      });
    });

    document.title = normalizeNoBreakText(document.title);
  };

  const getNavHeight = ({
    stateTargetSelector = '.site-header',
    stateClass
  } = {}) => {
    const nav = document.querySelector('.glass-nav');
    if (!nav) return 0;

    if (!stateClass) {
      return nav.offsetHeight || 0;
    }

    const stateTarget = document.querySelector(stateTargetSelector);
    if (!stateTarget || stateTarget.classList.contains(stateClass)) {
      return nav.offsetHeight || 0;
    }

    stateTarget.classList.add(stateClass);
    const measuredHeight = nav.offsetHeight || 0;
    stateTarget.classList.remove(stateClass);

    return measuredHeight;
  };

  const scrollToElement = (target, options = {}) => {
    if (!target) return;

    target.closest?.('.projects-grid > .project-card[hidden]')?.dispatchEvent(
      new Event('site:revealproject', { bubbles: true })
    );
    const requestedNavHeight = Number(options.navHeight);
    const navHeight = Number.isFinite(requestedNavHeight)
      ? requestedNavHeight
      : Math.max(
        getNavHeight(),
        getNavHeight({
          stateTargetSelector: options.stateTargetSelector,
          stateClass: options.stateClass
        })
      );
    const extraOffset = Number(options.extraOffset ?? 0);
    const top = window.scrollY + target.getBoundingClientRect().top - navHeight - extraOffset;

    window.scrollTo({
      top: Math.max(top, 0),
      behavior: options.behavior || (prefersReducedMotion ? 'auto' : 'smooth')
    });
  };

  const bindHeaderVisibility = (nav, options = {}) => {
    if (!nav) return () => {};

    const topLimit = Number(options.topLimit ?? 24);
    const hideDistance = Number(options.hideDistance ?? Math.max(nav.offsetHeight * 0.4, 20));
    const showDistance = Number(options.showDistance ?? Math.max(nav.offsetHeight * 0.24, 12));
    const freezeWhen = typeof options.freezeWhen === 'function' ? options.freezeWhen : () => false;

    let lastScrollY = window.scrollY;
    let direction = 'up';
    let travel = 0;
    let hidden = false;
    let ticking = false;

    const unlockVisibility = () => {
      if (!nav.classList.contains('header-visibility-locked')) return;
      nav.classList.remove('header-visibility-locked');
      travel = 0;
      lastScrollY = window.scrollY;
      apply(false);
    };

    const isVisibilityLocked = () => nav.classList.contains('header-visibility-locked');

    const apply = (shouldHide) => {
      if (window.matchMedia('(min-width: 900px)').matches) shouldHide = false;
      if (hidden === shouldHide) return;
      hidden = shouldHide;
      nav.classList.toggle('nav-hidden', shouldHide);
    };

    const update = () => {
      ticking = false;

      const currentScrollY = window.scrollY;
      const delta = currentScrollY - lastScrollY;

      if (Math.abs(delta) < 1) return;

      const nextDirection = delta > 0 ? 'down' : 'up';
      if (nextDirection !== direction) {
        direction = nextDirection;
        travel = delta;
      } else {
        travel += delta;
      }

      lastScrollY = currentScrollY;

      if (isVisibilityLocked() || freezeWhen()) {
        travel = 0;
        apply(false);
        return;
      }

      if (currentScrollY <= topLimit) {
        travel = 0;
        apply(false);
        return;
      }

      if (direction === 'down' && travel >= hideDistance) {
        apply(true);
      } else if (direction === 'up' && travel <= -showDistance) {
        apply(false);
      }
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    const onKeyDown = (event) => {
      if (!['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) return;
      unlockVisibility();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener('wheel', unlockVisibility, { passive: true });
    window.addEventListener('touchmove', unlockVisibility, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    update();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('wheel', unlockVisibility);
      window.removeEventListener('touchmove', unlockVisibility);
      window.removeEventListener('keydown', onKeyDown);
    };
  };

  const bindTitleReveal = ({
    titleSelector,
    heroSelector,
    offset = 100,
    scrollThreshold = 0,
    stateTargetSelector = '.site-header',
    stateClass = 'header-title-visible'
  }) => {
    const title = document.querySelector(titleSelector);
    const hero = document.querySelector(heroSelector);
    if (!title || !hero) return () => {};
    const stateTarget = document.querySelector(stateTargetSelector);

    let ticking = false;
    title.setAttribute('tabindex', '-1');
    title.setAttribute('role', 'button');

    const update = () => {
      ticking = false;
      const heroBottom = hero.getBoundingClientRect().bottom;
      const triggerPoint = getNavHeight() + Number(offset);
      const threshold = Number(scrollThreshold);
      const visible = threshold > 0
        ? window.scrollY >= threshold
        : heroBottom <= triggerPoint;

      title.classList.toggle('visible', visible);
      title.setAttribute('tabindex', visible ? '0' : '-1');
      title.setAttribute('aria-hidden', String(!visible));
      stateTarget?.classList.toggle(stateClass, visible);
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    title.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
    title.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      stateTarget?.classList.remove(stateClass);
    };
  };

  const openLightbox = (media) => {
    if (!media?.src) return null;

    const existing = document.querySelector('.lightbox.active');
    if (existing) {
      existing.querySelector('.lightbox-close')?.click();
    }

    const lightbox = document.createElement('div');
    const returnFocus = document.activeElement;
    lightbox.className = 'lightbox active';
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    const captionText = resolveLocalizedValue(media.caption, '');
    const mediaLabel = resolveLocalizedValue(media.label, '');
    const accessibleLabel = captionText || mediaLabel || 'Media preview';

    lightbox.setAttribute('aria-label', accessibleLabel);

    const preview = media.type === 'video'
      ? `<video src="${escapeHtml(media.src)}" controls autoplay playsinline></video>`
      : /\.(jpg|jpeg|png)$/i.test(media.src)
        ? `<picture><source srcset="${escapeHtml(media.src.replace(/\.(jpg|jpeg|png)$/i, '.webp'))}" type="image/webp"><img src="${escapeHtml(media.src)}" alt="${escapeHtml(accessibleLabel)}"></picture>`
        : `<img src="${escapeHtml(media.src)}" alt="${escapeHtml(accessibleLabel)}">`;
    const caption = captionText
      ? `<p class="lightbox-caption">${escapeHtml(captionText)}</p>`
      : '';

    lightbox.innerHTML = `
      <div class="lightbox-shell">
        <button class="lightbox-close" type="button" aria-label="${escapeHtml(media.closeLabel || 'Close preview')}">×</button>
        <div class="lightbox-content">
          ${preview}
        </div>
        ${caption}
      </div>
    `;

    const closeButton = lightbox.querySelector('.lightbox-close');
    const close = () => {
      document.body.classList.remove('lightbox-open');
      lightbox.remove();
      document.removeEventListener('keydown', onKeyDown);
      returnFocus?.focus?.({ preventScroll: true });
    };

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        close();
      } else if (event.key === 'Tab' && media.type !== 'video') {
        event.preventDefault();
        closeButton.focus({ preventScroll: true });
      }
    };

    closeButton.addEventListener('click', close);
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) {
        close();
      }
    });

    document.body.classList.add('lightbox-open');
    document.body.appendChild(lightbox);
    document.addEventListener('keydown', onKeyDown);
    closeButton.focus({ preventScroll: true });

    return lightbox;
  };

  // Shared plumbing for scroll-linked hero image pans: guards, dataset pan
  // params, rAF throttling and load/scroll/resize wiring. Page-specific math
  // lives in the computeFrame callback.
  const bindHeroImagePanEngine = (section, image, computeFrame, panDefaults = {}) => {
    if (!section || !image) return;

    const updatePosition = () => {
      const stage = image.parentElement;
      const stageRect = stage?.getBoundingClientRect();
      const naturalWidth = image.naturalWidth || 0;
      const naturalHeight = image.naturalHeight || 0;

      if (!stage || !stageRect || !naturalWidth || !naturalHeight) return;

      const pan = {
        x: Number(image.dataset.panX || panDefaults.x || 50),
        start: Number(image.dataset.panStart || panDefaults.start || 8),
        end: Number(image.dataset.panEnd || panDefaults.end || 92),
        xStart: Number(image.dataset.panXStart || panDefaults.xStart || 8),
        xEnd: Number(image.dataset.panXEnd || panDefaults.xEnd || 92)
      };
      const imageRatio = naturalWidth / naturalHeight;
      const stageRatio = stageRect.width / Math.max(stageRect.height, 1);

      computeFrame({ stage, stageRect, pan, isWide: imageRatio > stageRatio });
    };

    let ticking = false;
    const requestUpdate = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        updatePosition();
      });
    };

    if (image.complete) {
      updatePosition();
    } else {
      image.addEventListener('load', updatePosition, { once: true });
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
  };

  const applyPanObjectPosition = (image, pan, isWide, progress) => {
    if (isWide) {
      const x = pan.xStart + ((pan.xEnd - pan.xStart) * progress);
      image.style.objectPosition = `${x}% 50%`;
      return;
    }
    const y = pan.start + ((pan.end - pan.start) * progress);
    image.style.objectPosition = `${pan.x}% ${y}%`;
  };

  // Shared media-gallery renderer used by the coop and hackathon pages.
  const renderMediaGalleryItems = (container, items = [], { chipFallback } = {}) => {
    if (!container) return;

    container.innerHTML = items.map((item, index) => {
      const caption = resolveLocalizedValue(item.caption, fallbackCaptionFromSrc(item.src));
      const chip = resolveLocalizedValue(item.label, chipFallback?.(item) ?? item.category ?? '');
      const intrinsicSize = Number(item.width) > 0 && Number(item.height) > 0
        ? ` width="${Number(item.width)}" height="${Number(item.height)}"`
        : '';
      return `
      <article class="media-item glass-card is-visible" data-media-index="${index}" data-category="${item.category || ''}" role="button" tabindex="0" aria-label="${caption}">
        <div class="media-frame">
          ${item.type === 'video'
            ? `<video src="${item.src}" muted loop playsinline></video>`
            : /\.(jpg|jpeg|png)$/i.test(item.src)
              ? `<picture><source srcset="${item.src.replace(/\.(jpg|jpeg|png)$/i, '.webp')}" type="image/webp"><img src="${item.src}" alt="${caption}"${intrinsicSize} loading="${index === 0 ? 'eager' : 'lazy'}" decoding="async"></picture>`
              : `<img src="${item.src}" alt="${caption}"${intrinsicSize} loading="${index === 0 ? 'eager' : 'lazy'}" decoding="async">`
          }
        </div>
        <div class="media-meta">
          <span class="media-chip">${chip}</span>
          <p class="media-caption">${caption}</p>
        </div>
      </article>
    `;
    }).join('');

    bindMediaGallery(container, items);
    applyNoBreakPhrases(container);

    const cf = container.closest('.coverflow-gallery');
    if (cf?.__coverflow) cf.__coverflow.refresh();
  };

  const bindMediaGallery = (container, mediaItems = []) => {
    if (!container || !Array.isArray(mediaItems) || !mediaItems.length) return;

    container.querySelectorAll('.media-item').forEach((item) => {
      const openFromIndex = () => {
        const media = mediaItems[Number(item.dataset.mediaIndex)];
        if (!media) return;
        openLightbox(media);
      };

      item.addEventListener('click', openFromIndex);
      item.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openFromIndex();
        }
      });

      const video = item.querySelector('video');
      if (!video) return;

      item.addEventListener('mouseenter', () => video.play());
      item.addEventListener('mouseleave', () => {
        video.pause();
        video.currentTime = 0;
      });
    });
  };

  // ============================================================
  // Error logging — fire-and-forget to GAS ErrorLog sheet
  // ============================================================
  // Single source of truth for the Apps Script /exec URL. Contact, analytics,
  // browser error logging, the assistant, and the policy map all use this value.
  const GAS_URL = 'https://script.google.com/macros/s/AKfycbwZt-UOjOYpOa2hzcxBI-rYsVwOzFqYylUy4MIPwvhnd7yJpebKxPdSsg95bBK0afVs/exec';
  // The matching private key lives in Apps Script Properties.
  const TURNSTILE_SITE_KEY = '0x4AAAAAAGcLRHhghxeM_9yZ';
  const TURNSTILE_ORIGIN = 'https://jasonauyeungaa.github.io';
  const contactChallenges = new WeakMap();
  let challengeLoader;

  const contactError = (code) => Object.assign(new Error(code), { code });

  function loadContactChallenge() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (!challengeLoader) {
      challengeLoader = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        const timeout = setTimeout(failed, 8000);
        function failed() {
          clearTimeout(timeout);
          script.remove();
          reject(contactError('CHALLENGE_UNAVAILABLE'));
        }
        script.addEventListener('load', () => {
          if (!window.turnstile) return failed();
          clearTimeout(timeout);
          resolve(window.turnstile);
        }, { once: true });
        script.addEventListener('error', failed, { once: true });
        document.head.appendChild(script);
      }).catch(error => {
        challengeLoader = null;
        throw error;
      });
    }
    return challengeLoader;
  }

  function prepareContactChallenge(form) {
    const container = form.querySelector('.contact-turnstile');
    const sitekey = container?.dataset.sitekey?.trim() ||
      (window.location.origin === TURNSTILE_ORIGIN ? TURNSTILE_SITE_KEY : '');
    if (!sitekey) return Promise.resolve(null);
    if (!container) return Promise.reject(contactError('CHALLENGE_UNAVAILABLE'));
    let ready = contactChallenges.get(form);
    if (!ready) {
      ready = loadContactChallenge().then(service => {
        const parent = container.parentElement;
        const style = getComputedStyle(parent);
        // Cloudflare's flexible widget has a minimum width of 300px.
        const width = parent.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        const size = width < 300 ? 'compact' : 'flexible';
        return {
          service,
          widget: service.render(container, { sitekey, action: 'portfolio_contact', theme: 'auto', size })
        };
      }).catch(error => {
        contactChallenges.delete(form);
        throw error;
      });
      contactChallenges.set(form, ready);
    }
    return ready;
  }

  async function contactJson(url, options, errorCode) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 18000);
    try {
      const response = await fetch(url, { ...options, credentials: 'omit', signal: controller.signal });
      if (!response.ok) throw contactError(errorCode);
      return await response.json();
    } catch (_) {
      throw contactError(errorCode);
    } finally {
      clearTimeout(timeout);
    }
  }

  async function submitContact(form) {
    // Capture the exact fields reviewed when Send was pressed, before awaiting remote checks.
    const payload = new URLSearchParams(new FormData(form));
    payload.delete('user_agent');
    payload.delete('cf-turnstile-response');
    const editable = [...form.elements].filter(field =>
      !field.disabled && field.matches('input:not([type="hidden"]), select, textarea') && field.name);
    editable.forEach(field => { field.disabled = true; });
    let challenge;
    let responseToken;
    try {
      challenge = await prepareContactChallenge(form);
      responseToken = challenge?.service.getResponse(challenge.widget);
      if (challenge && !responseToken) throw contactError('CHALLENGE_REQUIRED');
      const csrf = await contactJson(GAS_URL + '?action=csrf', { cache: 'no-store' }, 'CONTACT_UNAVAILABLE');
      if (!csrf?.ok || !csrf.token) throw contactError('CONTACT_UNAVAILABLE');
      payload.set('csrf_token', csrf.token);
      if (responseToken) payload.set('cf-turnstile-response', responseToken);
      const result = await contactJson(GAS_URL, { method: 'POST', body: payload }, 'DELIVERY_UNCONFIRMED');
      if (!result?.ok) throw contactError(result?.error || 'REQUEST_FAILED');
      return result;
    } finally {
      editable.forEach(field => { field.disabled = false; });
      if (challenge && responseToken) {
        try { challenge.service.reset(challenge.widget); }
        catch (_) { contactChallenges.delete(form); }
      }
    }
  }

  function contactStatus(error, lang = document.documentElement.lang) {
    const copy = {
      en: {
        challenge: "Complete the anti-spam check, then send your message.",
        challengeUnavailable: "The anti-spam check could not load. Try again or contact Jason by email.",
        unconfirmed: "Delivery could not be confirmed. Check before sending your message again.",
        rateLimited: "Too many messages were sent recently. Wait a little before trying again.",
        error: "Your message could not be sent. Your draft is still here."
      },
      'zh-TW': {
        challenge: "完成防垃圾訊息驗證之後再傳送。",
        challengeUnavailable: "暫時載入唔到防垃圾訊息驗證。請再試，或者電郵畀 Jason。",
        unconfirmed: "暫時未能確認有冇送達。請先確認，再決定係咪重送。",
        rateLimited: "最近傳送嘅訊息太多，請稍後再試。",
        error: "訊息暫時送唔出。你填好嘅資料仍然喺度。"
      },
      'zh-CN': {
        challenge: "请完成防垃圾验证后再发送。",
        challengeUnavailable: "暂时无法加载防垃圾验证。请重试，或通过邮件联系 Jason。",
        unconfirmed: "暂时无法确认是否送达。请先确认，再决定是否重发。",
        rateLimited: "近期发送的消息太多，请稍后再试。",
        error: "暂时无法发送消息。你填写的内容仍保留在表单中。"
      },
      es: {
        challenge: "Completa la verificación antispam antes de enviar.",
        challengeUnavailable: "No se pudo cargar la verificación antispam. Inténtalo de nuevo o escribe a Jason por correo.",
        unconfirmed: "No se pudo confirmar la entrega. Comprueba el estado antes de volver a enviar.",
        rateLimited: "Se han enviado demasiados mensajes. Espera antes de volver a intentarlo.",
        error: "No se pudo enviar el mensaje. Tu borrador sigue en el formulario."
      }
    };
    const key = {
      CHALLENGE_REQUIRED: 'challenge',
      CHALLENGE_UNAVAILABLE: 'challengeUnavailable',
      ANTI_SPAM: 'challenge',
      DELIVERY_UNCONFIRMED: 'unconfirmed',
      RATE_LIMITED: 'rateLimited'
    }[error?.code] || 'error';
    return (copy[lang] || copy.en)[key];
  }

  const portfolioTelemetry = window.location.protocol === 'https:' &&
    window.location.hostname === 'jasonauyeungaa.github.io' &&
    window.location.pathname.startsWith('/Jason-AY-Portfolio.com/');

  window.addEventListener('error', (event) => {
    if (!portfolioTelemetry || !event.message) return;
    const payload = {
      page: (window.location.pathname || '/').split('/').pop() || 'index.html',
      message: (event.error?.name || 'BrowserError').slice(0, 50)
    };
    try {
      navigator.sendBeacon(
        GAS_URL + '?endpoint=error',
        JSON.stringify(payload)
      );
    } catch (_) { /* silence — never break the page */ }
  });

  // ============================================================
  // Self-hosted analytics — anonymous page-view beacon (privacy-safe)
  // Sends: page, referrer domain, screen category, country, city, duration
  // No cookies, no IP storage, data auto-deleted after 30 days
  // ============================================================
  (() => {
    if (!portfolioTelemetry) return;
    const filename = (window.location.pathname || '/').split('/').pop() || 'index.html';
    // The deployed collector also recognises Dot's original page identifier.
    const page = filename === 'jason-dot.html' ? 'jasonbot.html' : filename;
    const ref = (() => {
      if (!document.referrer) return '';
      try { return new URL(document.referrer).hostname; } catch (_) { return ''; }
    })();
    const width = window.innerWidth || 0;
    const screen = width < 600 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';
    const visitId = (() => {
      try {
        if (window.crypto?.randomUUID) return window.crypto.randomUUID();
        const bytes = new Uint8Array(16);
        window.crypto.getRandomValues(bytes);
        return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
      } catch (_) {
        return Date.now().toString(36) + Math.random().toString(36).slice(2);
      }
    })();
    let visibleSince = null;
    let visibleTime = 0;
    let lastReportedDuration = -1;
    let geoData;
    let geoController;

    // GET + no-cors is intentional: writes do not need a readable response and
    // therefore do not depend on cross-origin response headers.
    const sendPageView = (duration, closing = false) => {
      const params = new URLSearchParams();
      params.set('endpoint', 'analytics');
      params.set('action', lastReportedDuration < 0 ? 'start' : 'end');
      params.set('visit_id', visitId);
      params.set('page', page);
      params.set('ref', ref.slice(0, 500));
      params.set('screen', screen);
      params.set('duration', String(duration));
      if (geoData) {
        params.set('country', geoData.country || '');
        params.set('city', geoData.city || '');
        params.set('lat', String(geoData.lat ?? ''));
        params.set('lng', String(geoData.lng ?? ''));
      }
      const url = GAS_URL + '?' + params.toString();
      lastReportedDuration = duration;
      if (closing) {
        try {
          if (navigator.sendBeacon?.(url, '')) return;
        } catch (_) { /* Try a keepalive request if the browser cannot queue the beacon. */ }
      }
      try {
        void fetch(url, {
          method: closing ? 'POST' : 'GET',
          keepalive: true,
          mode: 'no-cors',
          credentials: 'omit'
        }).catch(() => { /* analytics is best-effort */ });
      } catch (_) { /* silence */ }
    };

    async function lookupLocation() {
      geoController = new AbortController();
      const timeout = setTimeout(() => geoController.abort(), 3000);
      try {
        const response = await fetch('https://ipwho.is/', { signal: geoController.signal, credentials: 'omit' });
        const data = response.ok ? await response.json() : null;
        if (data && data.success !== false) {
          geoData = { country: data.country, city: data.city, lat: data.latitude, lng: data.longitude };
        }
      } catch (_) { /* A visit can still be recorded without a location. */ }
      finally {
        clearTimeout(timeout);
        if (lastReportedDuration < 0) sendPageView(0);
      }
    }

    function resumeVisit() {
      if (document.visibilityState !== 'visible' || visibleSince !== null) return;
      visibleSince = performance.now();
      if (!geoController) void lookupLocation();
    }

    function flushVisit() {
      if (visibleSince === null) return;
      visibleTime += performance.now() - visibleSince;
      visibleSince = null;
      const duration = Math.min(86400, Math.round(visibleTime / 1000));
      if (duration > lastReportedDuration) sendPageView(duration, true);
    }

    // Mobile browsers may suspend a page without firing pagehide.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushVisit();
      else resumeVisit();
    });
    window.addEventListener('pagehide', () => {
      flushVisit();
      geoController?.abort();
    });
    window.addEventListener('pageshow', resumeVisit);
    resumeVisit();
  })();

  window.JasonSite = {
    prefersReducedMotion,
    applyNoBreakPhrases,
    fallbackCaptionFromSrc,
    resolveLocalizedValue,
    scrollToElement,
    bindHeaderVisibility,
    bindTitleReveal,
    openLightbox,
    bindMediaGallery,
    bindHeroImagePanEngine,
    applyPanObjectPosition,
    renderMediaGalleryItems,
    GAS_URL,
    prepareContactChallenge,
    submitContact,
    contactStatus,
    lockHeaderVisibility: (selector = '.site-header') => {
      document.querySelector(selector)?.classList.add('header-visibility-locked');
    }
  };
})();
