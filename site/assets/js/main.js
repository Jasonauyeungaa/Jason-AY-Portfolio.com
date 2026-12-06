(() => {
  const site = window.JasonSite || {};
  const runtimePrefs = window.JasonRuntimePrefs || (window.JasonRuntimePrefs = {});
  const root = document.documentElement;
  const body = document.body;
  const themeToggle = document.getElementById('themeToggle');
  const header = document.querySelector('.site-header');
  const nav = document.querySelector('.glass-nav');
  const langSwitcher = document.querySelector('.lang-switcher');
  const savedTheme = runtimePrefs.theme || root.getAttribute('data-theme') || 'dark';
  const prefersReducedMotion = Boolean(site.prefersReducedMotion);
  const currentPage = body?.dataset.page || 'home';
  const sideMenuState = {
    toggle: null,
    shell: null,
    panel: null,
    closeButton: null,
    lastActiveElement: null,
    isOpen: false
  };

  const basePageLinks = [
    {
      id: 'home',
      href: 'index.html',
      localHref: '#home',
      labelKey: 'menu.page.home',
      labelFallback: 'Home',
      metaKey: 'menu.page.home.meta',
      metaFallback: 'Portfolio overview'
    },
    {
      id: 'coop',
      href: 'coop.html',
      localHref: '#overview',
      labelKey: 'menu.page.coop',
      labelFallback: 'Co-op',
      metaKey: 'menu.page.coop.meta',
      metaFallback: 'HAECO experience'
    },
    {
      id: 'hackathon',
      href: 'hackathon.html',
      localHref: '#award',
      labelKey: 'menu.page.hackathon',
      labelFallback: 'Hackathon',
      metaKey: 'menu.page.hackathon.meta',
      metaFallback: 'AWS AI project'
    },
    {
      id: 'sf',
      href: 'sf-supply-chain.html',
      localHref: '__top__',
      labelKey: 'nav.sf',
      labelFallback: 'SF Supply Chain',
      metaKey: 'menu.page.sf.meta',
      metaFallback: 'Digital Intelligence internship'
    },
    {
      id: 'jase',
      href: 'jase.html',
      localHref: '__top__',
      labelKey: 'menu.page.jase',
      labelFallback: 'JASE',
      metaKey: 'menu.page.jase.meta',
      metaFallback: 'Guided portfolio story'
    },
    {
      id: 'jasonbot',
      href: 'jason-dot.html',
      localHref: '__top__',
      labelKey: 'nav.bot',
      labelFallback: 'Jason Dot',
      metaKey: 'menu.page.bot.meta',
      metaFallback: 'Portfolio Q&A assistant'
    },
    {
      id: 'policy',
      href: 'policy.html',
      localHref: '__top__',
      labelKey: 'footer.policy',
      labelFallback: 'Policy',
      metaKey: 'menu.page.policy.meta',
      metaFallback: 'Statement and notice'
    }
  ];

  const isCurrentPageLink = (pageId) => currentPage === pageId || (pageId === 'home' && currentPage === 'index');

  const getCurrentPageTitle = () => {
    const title = document.querySelector('.portfolio-brand-label')?.textContent?.trim();
    if (title) return title;
    return document.title.split('|')[0]?.trim() || 'Navigation';
  };

  const menuPageMarks = {
    home: 'assets/images/logos/web-logo/icon-transparent.png',
    coop: 'assets/images/logos/haeco-logo.png',
    hackathon: 'assets/images/logos/aws-logo.png',
    sf: 'assets/images/logos/sf-dhl-logo.png',
    'jarvis-lab': 'assets/images/logos/web-logo/icon-transparent.png',
    jasonbot: 'assets/images/logos/web-logo/icon-transparent.png',
    policy: 'assets/images/logos/web-logo/icon-transparent.png'
  };

  const getMenuPageLinks = () => {
    return basePageLinks.map((item) => ({
      ...item,
      label: window.JasonI18n?.translate?.(item.labelKey) || item.labelFallback,
      meta: window.JasonI18n?.translate?.(item.metaKey) || item.metaFallback
    }));
  };

  const getMenuSectionLinks = () => {
    const sectionLinks = [];
    const seen = new Set();

    const addLink = (href, label) => {
      const normalizedHref = typeof href === 'string' ? href.trim() : '';
      const normalizedLabel = typeof label === 'string' ? label.trim() : '';

      if (!normalizedHref.startsWith('#') || !normalizedLabel || seen.has(normalizedHref)) return;
      sectionLinks.push({ href: normalizedHref, label: normalizedLabel });
      seen.add(normalizedHref);
    };

    const sourceAnchors = currentPage === 'home'
      ? document.querySelectorAll('.site-header-links a[href^="#"]')
      : document.querySelectorAll('.site-header-shortcut-list a[href^="#"]');

    sourceAnchors.forEach((anchor) => addLink(anchor.getAttribute('href'), anchor.textContent));

    if (!sectionLinks.length && currentPage === 'policy') {
      document.querySelectorAll('main article[id]').forEach((article) => {
        addLink(`#${article.id}`, article.querySelector('h2')?.textContent || '');
      });
    }

    return sectionLinks;
  };

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth'
    });
  };

  const updateThemeButton = (theme) => {
    if (!themeToggle) return;
    const isDark = theme === 'dark';
    const icon = window.JasonIcons?.get(isDark ? 'sun' : 'moon');
    if (icon) {
      themeToggle.innerHTML = icon;
    } else {
      themeToggle.textContent = isDark ? '☀️' : '🌙';
    }
    themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  };

  const persistPrefs = (nextPrefs = {}) => {
    const storedPrefs = window.JPStore ? window.JPStore.get('prefs', {}) : {};
    window.JPStore?.set('prefs', { ...storedPrefs, ...nextPrefs });
  };

  root.setAttribute('data-theme', savedTheme);
  updateThemeButton(savedTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const currentTheme = root.getAttribute('data-theme');
      const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', nextTheme);
      runtimePrefs.theme = nextTheme;
      persistPrefs({ theme: nextTheme });
      updateThemeButton(nextTheme);
    });
  }

  const resolveScrollTarget = (target) => {
    if (!target) return target;
    if (target.id === 'home') return target;

    const headingTarget = target.matches('.section-title, h1, h2, h3, h4, h5, h6')
      ? target
      : target.querySelector('.section-title, h1, h2, h3, h4, h5, h6');

    return headingTarget || target;
  };

  const navigateToTarget = (target, options = {}) => {
    if (!target) return;

    const anchor = options.anchor || null;
    const isHeaderLink = Boolean(anchor?.closest('.site-header'));
    const shouldLockHeader = options.lockHeader ?? isHeaderLink;
    const extraOffset = options.extraOffset ?? 16;

    if (shouldLockHeader && typeof site.lockHeaderVisibility === 'function') {
      site.lockHeaderVisibility('.site-header');
    }

    if (typeof site.scrollToElement === 'function') {
      site.scrollToElement(resolveScrollTarget(target), { extraOffset });
      return;
    }

    target.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start'
    });
  };

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    if (anchor.hasAttribute('data-resume-open')) return;
    anchor.addEventListener('click', (event) => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (!target) return;

      event.preventDefault();
      navigateToTarget(target, { anchor });
    });
  });

  const revealTargets = document.querySelectorAll(
    '.section-title, .glass-card, .rail-card, .timeline-item, .project-card, .award-card, .education-card, .skill-category, .contact-card'
  );

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add('is-visible');
        entry.target.style.transitionDelay = `${Math.min(Number(entry.target.dataset.revealIndex || 0) * 60, 240)}ms`;
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -8% 0px' });

    revealTargets.forEach((target, index) => {
      target.dataset.revealIndex = String(index % 5);
      if (prefersReducedMotion) {
        target.classList.add('is-visible');
        return;
      }
      revealObserver.observe(target);
    });
  } else {
    revealTargets.forEach((target) => target.classList.add('is-visible'));
  }

  const sections = Array.from(document.querySelectorAll('main section[id]'));
  const homeHero = document.querySelector('.section-about');
  const homeHeroStageImage = document.querySelector('.home-browser-stage .browser-stage-image');
  const resumeModal = document.getElementById('resumeExperience');
  const resumeTrigger = document.getElementById('resumeCardTrigger');

  const getSideMenuFocusable = () => {
    if (!sideMenuState.shell) return [];

    return Array.from(
      sideMenuState.shell.querySelectorAll(
        'button:not([disabled]):not([tabindex="-1"]), a[href], [tabindex]:not([tabindex="-1"])'
      )
    ).filter((element) => !element.hasAttribute('hidden'));
  };

  const syncSideMenuToggleState = () => {
    if (!sideMenuState.toggle) return;

    sideMenuState.toggle.classList.toggle('is-open', sideMenuState.isOpen);
    sideMenuState.toggle.setAttribute('aria-expanded', String(sideMenuState.isOpen));

    const label = sideMenuState.isOpen
      ? window.JasonI18n?.translate?.('menu.closeAria') || 'Close navigation menu'
      : window.JasonI18n?.translate?.('menu.openAria') || 'Open navigation menu';
    sideMenuState.toggle.setAttribute('aria-label', label);
    sideMenuState.toggle.querySelector('.side-menu-toggle-label').textContent =
      window.JasonI18n?.translate?.('menu.open') || 'Menu';
  };

  const closeLanguageDropdown = () => {
    const dropdown = document.querySelector('.lang-dropdown.show');
    dropdown?.classList.remove('show');
    langSwitcher?.classList.remove('is-open');
  };

  const syncResponsiveHeaderLabels = () => {
    const useCompactLabels = window.matchMedia('(max-width: 768px)').matches;

    document.querySelectorAll('[data-mobile-label]').forEach((element) => {
      const compactLabel = element.dataset.mobileLabel?.trim();
      const currentText = element.textContent?.trim();

      if (!compactLabel || !currentText) return;

      if (currentText !== compactLabel) {
        element.dataset.fullLabel = currentText;
      }

      const fullLabel = element.dataset.fullLabel || currentText;
      const nextLabel = useCompactLabels ? compactLabel : fullLabel;

      if (currentText !== nextLabel) {
        element.textContent = nextLabel;
      }
    });
  };

  const closeSideMenu = ({ restoreFocus = true } = {}) => {
    if (!sideMenuState.shell || !sideMenuState.isOpen) return;

    sideMenuState.isOpen = false;
    body.classList.remove('side-menu-open');
    sideMenuState.shell.classList.remove('is-open');
    sideMenuState.shell.setAttribute('aria-hidden', 'true');
    sideMenuState.shell.setAttribute('inert', '');
    syncSideMenuToggleState();
    window.dispatchEvent(new Event('site:menustate'));

    if (restoreFocus && sideMenuState.lastActiveElement instanceof HTMLElement) {
      sideMenuState.lastActiveElement.focus();
    }
  };

  const openSideMenu = (trigger) => {
    if (!sideMenuState.shell || sideMenuState.isOpen) return;

    sideMenuState.lastActiveElement = trigger || document.activeElement;
    sideMenuState.isOpen = true;
    closeLanguageDropdown();
    body.classList.add('side-menu-open');
    sideMenuState.shell.classList.add('is-open');
    sideMenuState.shell.setAttribute('aria-hidden', 'false');
    sideMenuState.shell.removeAttribute('inert');
    syncSideMenuToggleState();
    window.dispatchEvent(new Event('site:menustate'));

    const focusTarget = sideMenuState.closeButton || getSideMenuFocusable()[0];
    focusTarget?.focus({ preventScroll: true });
  };

  const handleSideMenuKeydown = (event) => {
    if (!sideMenuState.isOpen) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeSideMenu();
      return;
    }

    if (event.key !== 'Tab') return;

    const focusable = getSideMenuFocusable();
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const renderSideMenu = () => {
    if (!body) return;

    body.classList.add('has-side-menu');

    const headerBar = document.querySelector('.site-header-bar');
    const brand = headerBar?.querySelector('.portfolio-brand[data-i18n-aria]');
    if (brand) {
      brand.setAttribute('aria-label', window.JasonI18n?.translate?.(brand.dataset.i18nAria) || 'Back to portfolio');
    }
    let leading = headerBar?.querySelector('.site-header-leading');

    if (headerBar && !leading) {
      leading = document.createElement('div');
      leading.className = 'site-header-leading';
      headerBar.insertBefore(leading, headerBar.firstChild);
    }

    const backButton = headerBar?.querySelector('.site-header-back');
    if (leading && backButton && backButton.parentElement !== leading) {
      leading.appendChild(backButton);
    }

    if (leading && !sideMenuState.toggle) {
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'control-btn side-menu-toggle';
      toggle.setAttribute('aria-controls', 'siteSideMenu');
      toggle.innerHTML = `
        <span class="side-menu-toggle-icon" aria-hidden="true">
          <span class="side-menu-toggle-line"></span>
          <span class="side-menu-toggle-line"></span>
          <span class="side-menu-toggle-line"></span>
        </span>
        <span class="side-menu-toggle-label" aria-hidden="true"></span>
      `;
      toggle.addEventListener('click', () => {
        if (sideMenuState.isOpen) {
          closeSideMenu({ restoreFocus: false });
        } else {
          openSideMenu(toggle);
        }
      });
      leading.insertBefore(toggle, leading.firstChild);
      sideMenuState.toggle = toggle;
      syncSideMenuToggleState();
    }

    if (!sideMenuState.shell) {
      const shell = document.createElement('div');
      shell.className = 'side-menu-shell';
      shell.id = 'siteSideMenu';
      shell.setAttribute('aria-hidden', 'true');
      shell.setAttribute('inert', '');
      shell.innerHTML = `
        <button class="side-menu-backdrop" type="button" tabindex="-1" aria-label="Close navigation menu"></button>
        <aside class="side-menu-panel" role="dialog" aria-modal="true">
          <div class="side-menu-panel-inner"></div>
        </aside>
      `;
      document.body.appendChild(shell);
      sideMenuState.shell = shell;
      sideMenuState.panel = shell.querySelector('.side-menu-panel');
      shell.querySelector('.side-menu-backdrop')?.addEventListener('click', () => closeSideMenu());
      document.addEventListener('keydown', handleSideMenuKeydown);
    }

    const pageLinks = getMenuPageLinks();
    const sectionLinks = getMenuSectionLinks();
    const homeLink = pageLinks.find((item) => item.id === 'home') || basePageLinks[0];
    const currentItem = pageLinks.find((item) => isCurrentPageLink(item.id)) || homeLink;
    const currentMark = menuPageMarks[currentPage] || menuPageMarks[currentItem.id] || menuPageMarks.home;
    const homeBrandHref = isCurrentPageLink('home')
      ? (homeLink.localHref === '__top__' ? '#' : homeLink.localHref)
      : homeLink.href;
    const panelInner = sideMenuState.shell.querySelector('.side-menu-panel-inner');
    sideMenuState.panel.setAttribute('aria-label', window.JasonI18n?.translate?.('menu.open') || 'Menu');
    const sections = sectionLinks.length ? `
      <div class="side-menu-group">
        <p class="side-menu-group-label">${window.JasonI18n?.translate?.('menu.onThisPage') || 'On this page'}</p>
        <div class="side-menu-sections">
          ${sectionLinks.map(({ href, label }) => `
            <a class="side-menu-section-link" href="${href}" data-side-menu-section="true">${label}</a>
          `).join('')}
        </div>
      </div>
    ` : '';

    panelInner.innerHTML = `
      <div class="side-menu-layout">
        <div class="side-menu-rail side-menu-rail-dark">
          <p class="side-menu-kicker">${window.JasonI18n?.translate?.('menu.kicker') || 'Browse'}</p>
          <div class="side-menu-current">
            <span class="side-menu-current-mark"><img src="${currentMark}" alt=""></span>
            <h2 class="side-menu-current-title">${currentItem.label}</h2>
            <span class="side-menu-current-meta">${currentItem.meta}</span>
          </div>
        </div>
        <div class="side-menu-rail side-menu-rail-accent" aria-hidden="true"></div>
        <div class="side-menu-content">
          <div class="side-menu-panel-head">
            <a
              class="side-menu-brand"
              href="${homeBrandHref}"
              ${isCurrentPageLink('home') ? 'data-side-menu-local="true"' : ''}
              ${homeLink.localHref === '__top__' ? 'data-side-menu-top="true"' : ''}
              aria-label="Jason AY home"
            >
              <img class="side-menu-brand-mark" src="assets/images/logos/web-logo/icon-transparent.png" alt="Jason AY logo">
              <span class="side-menu-brand-copy">
                <span class="side-menu-brand-title">Jason AY</span>
              </span>
            </a>
            <button class="side-menu-close" type="button" aria-label="${window.JasonI18n?.translate?.('menu.closeAria') || 'Close navigation menu'}">${window.JasonI18n?.translate?.('menu.close') || 'Close'}</button>
          </div>
          <div class="side-menu-scroll">
            ${currentPage === 'home' ? sections : ''}
            <div class="side-menu-group">
              <p class="side-menu-group-label">${window.JasonI18n?.translate?.('menu.pages') || 'Pages'}</p>
              <ul class="side-menu-primary-list">
                ${pageLinks.map((item) => {
                  const isCurrent = isCurrentPageLink(item.id);
                  const href = isCurrent
                    ? (item.localHref === '__top__' ? '#' : item.localHref)
                    : item.href;

                  return `
                    <li class="side-menu-primary-item">
                      <a
                        class="side-menu-primary-link${isCurrent ? ' is-current' : ''}"
                        href="${href}"
                        ${isCurrent ? 'data-side-menu-local="true"' : ''}
                        ${item.localHref === '__top__' ? 'data-side-menu-top="true"' : ''}
                        ${isCurrent ? 'aria-current="page"' : ''}
                      >
                        <span class="side-menu-primary-copy">
                          <span class="side-menu-primary-label">${item.label}</span>
                          <span class="side-menu-primary-meta">${item.meta}</span>
                        </span>
                      </a>
                    </li>
                  `;
                }).join('')}
              </ul>
            </div>
            ${currentPage === 'home' ? '' : sections}
          </div>
        </div>
      </div>
    `;
    syncSideMenuToggleState();
    sideMenuState.closeButton = sideMenuState.shell.querySelector('.side-menu-close');
    sideMenuState.closeButton?.addEventListener('click', () => closeSideMenu());

    sideMenuState.shell.querySelector('.side-menu-brand')?.addEventListener('click', (event) => {
      const link = event.currentTarget;
      if (!(link instanceof HTMLAnchorElement)) return;

      if (link.dataset.sideMenuLocal !== 'true') {
        closeSideMenu({ restoreFocus: false });
        return;
      }

      event.preventDefault();
      closeSideMenu({ restoreFocus: false });

      if (link.dataset.sideMenuTop === 'true') {
        window.requestAnimationFrame(scrollToTop);
        return;
      }

      const target = document.querySelector(link.getAttribute('href'));
      if (!target) {
        window.requestAnimationFrame(scrollToTop);
        return;
      }

      window.requestAnimationFrame(() => {
        navigateToTarget(target, {
          anchor: link,
          lockHeader: true
        });
      });
    });

    sideMenuState.shell.querySelectorAll('.side-menu-primary-link').forEach((link) => {
      link.addEventListener('click', (event) => {
        if (link.dataset.sideMenuLocal !== 'true') {
          closeSideMenu({ restoreFocus: false });
          return;
        }

        event.preventDefault();
        closeSideMenu({ restoreFocus: false });

        if (link.dataset.sideMenuTop === 'true') {
          window.requestAnimationFrame(scrollToTop);
          return;
        }

        const target = document.querySelector(link.getAttribute('href'));
        if (!target) return;

        window.requestAnimationFrame(() => {
          navigateToTarget(target, {
            anchor: link,
            lockHeader: true
          });
        });
      });
    });

    sideMenuState.shell.querySelectorAll('.side-menu-section-link').forEach((link) => {
      link.addEventListener('click', (event) => {
        const target = document.querySelector(link.getAttribute('href'));
        if (!target) return;

        event.preventDefault();
        closeSideMenu({ restoreFocus: false });
        window.requestAnimationFrame(() => {
          navigateToTarget(target, {
            anchor: link,
            lockHeader: true
          });
        });
      });
    });

    site.applyNoBreakPhrases?.(sideMenuState.shell);
  };

  const progressBar = document.querySelector('.scroll-progress-bar');
  const progressArtwork = document.querySelector('.home-browser-stage');
  let scrollable = 1;
  const measureScrollRange = () => {
    scrollable = Math.max(document.scrollingElement.scrollHeight - window.innerHeight, 1);
  };
  const updateScrollProgress = () => {
    const progress = Math.max(0, Math.min(1, window.scrollY / scrollable)).toFixed(3);
    if (progressBar) progressBar.style.transform = `scaleX(${progress})`;
    progressArtwork?.style.setProperty('--scroll-progress', progress);
  };

  let scrollProgressTicking = false;
  const requestScrollProgressUpdate = () => {
    if (scrollProgressTicking) return;
    scrollProgressTicking = true;
    window.requestAnimationFrame(() => {
      scrollProgressTicking = false;
      updateScrollProgress();
    });
  };

  const bindHomeHeroImagePan = () => {
    const site = window.JasonSite || {};

    site.bindHeroImagePanEngine?.(homeHero, homeHeroStageImage, ({ stage, stageRect, pan, isWide }) => {
      const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 0;
      const sectionTop = homeHero.offsetTop || 0;
      const sectionScrollRange = Math.max(homeHero.offsetHeight * 0.8, 1);

      const progress = Math.min(Math.max((window.scrollY - sectionTop) / sectionScrollRange, 0), 1);
      const desktopViewport = Math.min(Math.max((viewportWidth - 980) / 620, 0), 1);
      const tabletViewport = Math.min(Math.max((viewportWidth - 768) / 212, 0), 1);
      const focusWidth =
        viewportWidth > 980
          ? Math.min(Math.max(stageRect.width * (0.45 + ((1 - desktopViewport) * 0.04)), 560), 790)
          : viewportWidth > 768
            ? Math.min(Math.max(stageRect.width * (0.63 - (tabletViewport * 0.05)), 430), 650)
            : Math.min(Math.max(stageRect.width * 0.9, 340), 520);
      const portraitZoom =
        viewportWidth > 980
          ? 1.035 + ((1 - desktopViewport) * 0.03)
          : viewportWidth > 768
            ? 1.08 + ((1 - tabletViewport) * 0.03)
            : 1.115;
      const focusLeft = viewportWidth > 980 ? 49.2 : viewportWidth > 768 ? 51 : 52;
      const portraitPositionX = viewportWidth > 980 ? 48.6 : viewportWidth > 768 ? 46.5 : 45.4;
      const baseImageScale = viewportWidth > 980 ? 1.04 + ((1 - desktopViewport) * 0.03) : viewportWidth > 768 ? 1.06 : 1.085;
      const baseImageShiftX = viewportWidth > 980 ? 20 + ((1 - desktopViewport) * 8) : viewportWidth > 768 ? 15 : 10;
      const baseBlur = viewportWidth > 980 ? 8.2 + ((1 - desktopViewport) * 1.4) : viewportWidth > 768 ? 9.1 : 9.9;

      stage.style.setProperty('--home-focus-width', `${focusWidth.toFixed(1)}px`);
      stage.style.setProperty('--home-focus-left', `${focusLeft.toFixed(1)}%`);
      stage.style.setProperty('--home-portrait-zoom', portraitZoom.toFixed(3));
      stage.style.setProperty('--home-portrait-position-x', `${portraitPositionX.toFixed(1)}%`);

      if (prefersReducedMotion) {
        stage.style.setProperty('--home-image-scale', baseImageScale.toFixed(3));
        stage.style.setProperty('--home-image-shift-x', `${baseImageShiftX.toFixed(1)}px`);
        stage.style.setProperty('--home-image-shift', '0px');
        stage.style.setProperty('--home-overlay-opacity', '0.72');
        stage.style.setProperty('--home-image-brightness', '0.86');
        stage.style.setProperty('--home-image-saturate', '1.02');
        stage.style.setProperty('--home-image-blur', `${baseBlur.toFixed(2)}px`);
        stage.style.setProperty('--home-focus-shift', '0px');
        stage.style.setProperty('--home-focus-scale', '1');
        stage.style.setProperty('--home-portrait-image-shift', '0px');
        homeHeroStageImage.style.objectPosition = isWide ? `${pan.x}% 50%` : `${pan.x}% ${pan.start}%`;
        return;
      }

      const imageScale = baseImageScale + (progress * 0.06);
      const imageShiftX = baseImageShiftX + (progress * 8);
      const imageShift = progress * -58;
      const overlayOpacity = 0.72 - (progress * 0.05);
      const brightness = 0.86 + (progress * 0.06);
      const saturate = 1.02 + (progress * 0.05);
      const blur = Math.max(baseBlur - (progress * 1.1), 5.1);
      const focusShift = progress * -72;
      const focusScale = 1 + (progress * 0.03);
      const portraitImageShift = progress * -58;

      stage.style.setProperty('--home-image-scale', imageScale.toFixed(3));
      stage.style.setProperty('--home-image-shift-x', `${imageShiftX.toFixed(1)}px`);
      stage.style.setProperty('--home-image-shift', `${imageShift.toFixed(1)}px`);
      stage.style.setProperty('--home-overlay-opacity', overlayOpacity.toFixed(3));
      stage.style.setProperty('--home-image-brightness', brightness.toFixed(3));
      stage.style.setProperty('--home-image-saturate', saturate.toFixed(3));
      stage.style.setProperty('--home-image-blur', `${blur.toFixed(2)}px`);
      stage.style.setProperty('--home-focus-shift', `${focusShift.toFixed(1)}px`);
      stage.style.setProperty('--home-focus-scale', focusScale.toFixed(3));
      stage.style.setProperty('--home-portrait-image-shift', `${portraitImageShift.toFixed(1)}px`);

      site.applyPanObjectPosition(homeHeroStageImage, pan, isWide, progress);
    }, { start: 14, end: 62, xStart: 42, xEnd: 54 });
  };

  const bindResumeModal = () => {
    if (!resumeModal || !resumeTrigger) return;

    const closeButton = resumeModal.querySelector('[data-resume-close]');
    let hideTimer = null;
    let focusTimer = null;
    let lastActiveElement = null;
    const title = resumeModal.querySelector('#resumeModalTitle');
    const resumeBackgroundInertState = new Map();

    const setResumeBackgroundInert = (active) => {
      if (active) {
        Array.from(document.body.children).forEach((element) => {
          if (element === resumeModal || element.tagName === 'SCRIPT') return;
          if (!resumeBackgroundInertState.has(element)) resumeBackgroundInertState.set(element, element.hasAttribute('inert'));
          element.inert = true;
        });
        return;
      }
      resumeBackgroundInertState.forEach((wasInert, element) => { element.inert = wasInert; });
      resumeBackgroundInertState.clear();
    };

    const clearResumeTimers = () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(focusTimer);
    };

    const openResumeModal = () => {
      if (resumeModal.getAttribute('aria-hidden') === 'false') return;
      clearResumeTimers();
      lastActiveElement = document.activeElement;
      resumeModal.hidden = false;
      resumeModal.inert = false;
      resumeModal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('lightbox-open');
      setResumeBackgroundInert(true);

      window.requestAnimationFrame(() => {
        if (resumeModal.getAttribute('aria-hidden') !== 'false') return;
        resumeModal.classList.add('is-open');
        focusTimer = window.setTimeout(() => {
          title?.focus({ preventScroll: true });
        }, prefersReducedMotion ? 0 : 80);
      });
    };

    const closeResumeModal = ({ restoreFocus = true } = {}) => {
      clearResumeTimers();
      resumeModal.classList.remove('is-open');
      resumeModal.inert = true;
      resumeModal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('lightbox-open');
      setResumeBackgroundInert(false);
      if (window.location.hash === '#resume') {
        window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
      }

      hideTimer = window.setTimeout(() => {
        resumeModal.hidden = true;
      }, prefersReducedMotion ? 0 : 420);

      if (restoreFocus) {
        const returnTarget = lastActiveElement instanceof HTMLElement && lastActiveElement !== document.body
          ? lastActiveElement
          : resumeTrigger;
        returnTarget.focus();
      }
    };

    resumeTrigger.addEventListener('click', openResumeModal);
    document.querySelectorAll('[data-resume-open]').forEach((opener) => {
      opener.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openResumeModal();
      });
    });
    closeButton?.addEventListener('click', closeResumeModal);
    const syncResumeHash = () => {
      if (window.location.hash === '#resume') openResumeModal();
    };
    window.addEventListener('hashchange', syncResumeHash);
    syncResumeHash();

    const syncCloseLabel = () => {
      closeButton?.setAttribute('aria-label', window.JasonI18n?.translate('resume.close') || 'Close CV');
    };
    window.addEventListener('site:languagechange', syncCloseLabel);
    syncCloseLabel();

    resumeModal.addEventListener('click', (event) => {
      if (event.target === resumeModal) {
        closeResumeModal();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Tab' && resumeModal.classList.contains('is-open')) {
        const focusable = Array.from(resumeModal.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'))
          .filter((element) => element.getClientRects().length > 0);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        const leaving = event.shiftKey ? active === first : active === last;
        if (first && last && (leaving || !focusable.includes(active))) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
        return;
      }
      if (event.key === 'Escape' && resumeModal.classList.contains('is-open')) {
        closeResumeModal();
      }
    });
  };

  const bindAssetProtection = () => {
    document.querySelectorAll('img').forEach((image) => {
      image.setAttribute('draggable', 'false');
      image.setAttribute('data-protected-media', 'true');
    });

    document.addEventListener('dragstart', (event) => {
      const media = event.target instanceof Element ? event.target.closest('img') : null;
      if (!media) return;
      event.preventDefault();
    });

    document.addEventListener('contextmenu', (event) => {
      const media = event.target instanceof Element ? event.target.closest('img') : null;
      if (!media) return;
      event.preventDefault();
    });
  };

  const setActiveLink = (id) => {
    document.querySelectorAll('.nav-links a[href^="#"], .side-menu-section-link[href^="#"]').forEach((link) => {
      const isActive = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('is-active', isActive);
    });
  };

  if ('IntersectionObserver' in window && sections.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (!visible) return;

      const activeId = visible.target.id;
      setActiveLink(activeId);
      root.style.setProperty('--active-section-progress', String(visible.intersectionRatio.toFixed(2)));
    }, { threshold: [0.2, 0.45, 0.7], rootMargin: '-20% 0px -35% 0px' });

    sections.forEach((section) => sectionObserver.observe(section));
  } else if (sections[0]) {
    setActiveLink(sections[0].id);
  }

  renderSideMenu();
  measureScrollRange();
  updateScrollProgress();
  const refreshScrollRange = () => {
    measureScrollRange();
    requestScrollProgressUpdate();
  };
  if ('ResizeObserver' in window) new ResizeObserver(refreshScrollRange).observe(body);
  window.addEventListener('resize', refreshScrollRange, { passive: true });
  bindHomeHeroImagePan();
  bindResumeModal();
  bindAssetProtection();
  window.addEventListener('scroll', requestScrollProgressUpdate, { passive: true });

  if ((header || nav) && typeof site.bindHeaderVisibility === 'function') {
    site.bindHeaderVisibility(header || nav, {
      hideDistance: 22,
      showDistance: 4,
      freezeWhen: () => body.classList.contains('side-menu-open') || Boolean(document.querySelector('.lang-switcher.is-open, .lang-dropdown.show, .lightbox.active, .resume-modal.is-open, .chat-window.active, .chat-backdrop.active, .site-search-modal.is-open, .site-search-backdrop.active'))
    });
  }

  const contactForm = document.getElementById('contactForm');
  const contactFormStatus = document.getElementById('contactFormStatus');

  if (contactForm && contactFormStatus) {
    const contactFormPage = document.getElementById('contactFormPage');
    const contactFormLanguage = document.getElementById('contactFormLanguage');
    const contactFormReturnUrl = document.getElementById('contactFormReturnUrl');
    const contactSubmitButton = contactForm.querySelector('button[type="submit"]');
    const getContactText = (key, fallback) => (key && window.JasonI18n?.translate?.(key)) || fallback;
    contactForm.addEventListener('focusin', () => {
      site.prepareContactChallenge(contactForm).catch(() => { /* Report again if the visitor tries to send. */ });
    });
    if (contactSubmitButton) contactSubmitButton.disabled = false;

    const setContactStatus = (key, fallback, state) => {
      contactFormStatus.textContent = getContactText(key, fallback);
      if (state) {
        contactFormStatus.dataset.state = state;
      } else {
        delete contactFormStatus.dataset.state;
      }
    };

    const resetContactFormStatus = () => {
      setContactStatus('', '');
    };

    const syncContactFormMetadata = () => {
      const pathname = window.location.pathname || '/';
      const pageFragment = pathname.split('/').pop() || 'index.html';
      const canonicalReturnUrl = `${window.location.origin}${pathname}#contact`;

      if (contactFormPage) {
        contactFormPage.value = `${pageFragment}#contact`;
      }

      if (contactFormLanguage) {
        contactFormLanguage.value = document.documentElement.lang || runtimePrefs.lang || 'en';
      }

      if (contactFormReturnUrl) {
        contactFormReturnUrl.value = canonicalReturnUrl;
      }
    };

    const applyContactResultFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const result = params.get('contact');
      const rawMessage = params.get('message');
      const clearContactQueryParams = () => {
        if (!result && !rawMessage) return;
        const nextUrl = `${window.location.pathname}#contact`;
        window.history.replaceState({}, '', nextUrl);
      };

      if (result === 'success') {
        setContactStatus(
          'contact.form.status.success',
          'Your message was received.',
          'success'
        );
        contactForm.reset();
        syncContactFormMetadata();
        clearContactQueryParams();
        return;
      }

      if (result === 'error' || rawMessage) {
        contactFormStatus.textContent = rawMessage || getContactText('contact.form.status.error', 'Submission failed. Please try again.');
        contactFormStatus.dataset.state = 'error';
        clearContactQueryParams();
        return;
      }

      resetContactFormStatus();
    };

    syncContactFormMetadata();
    applyContactResultFromUrl();

    // ---- Per-field inline validation ----
    const nameField = document.getElementById('contactName');
    const emailField = document.getElementById('contactEmail');
    const visitorTypeField = document.getElementById('contactVisitorType');
    const organisationField = document.getElementById('contactOrganisation');
    const purposeField = document.getElementById('contactPurpose');
    const purposeOtherField = document.getElementById('contactPurposeOther');
    const purposeOtherWrap = document.getElementById('contactPurposeOtherField');
    const messageField = document.getElementById('contactMessage');
    const nameErr = document.getElementById('contactNameErr');
    const emailErr = document.getElementById('contactEmailErr');
    const purposeErr = document.getElementById('contactPurposeErr');
    const purposeOtherErr = document.getElementById('contactPurposeOtherErr');
    const messageErr = document.getElementById('contactMessageErr');

    const syncPurposeOther = () => {
      const isOther = purposeField?.value === 'other';
      if (purposeOtherWrap) purposeOtherWrap.hidden = !isOther;
      if (purposeOtherField) {
        purposeOtherField.required = isOther;
        if (!isOther) {
          purposeOtherField.value = '';
          if (purposeOtherErr) clearFieldError(purposeOtherField, purposeOtherErr);
        }
      }
    };

    const clearFieldError = (field, errEl) => {
      field.removeAttribute('aria-invalid');
      errEl.hidden = true;
      errEl.textContent = '';
    };

    const setFieldError = (field, errEl, message) => {
      field.setAttribute('aria-invalid', 'true');
      errEl.hidden = false;
      errEl.textContent = message;
    };

    const validateContactForm = () => {
      let valid = true;
      const t = (k, fb) => getContactText(k, fb);

      if (!nameField.value.trim()) {
        setFieldError(nameField, nameErr, t('contact.form.err.name', 'Please enter your name.'));
        valid = false;
      } else {
        clearFieldError(nameField, nameErr);
      }

      if (!emailField.value.trim()) {
        setFieldError(emailField, emailErr, t('contact.form.err.email', 'Please enter your email address.'));
        valid = false;
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailField.value.trim())) {
        setFieldError(emailField, emailErr, t('contact.form.err.emailInvalid', 'Please enter a valid email address.'));
        valid = false;
      } else {
        clearFieldError(emailField, emailErr);
      }

      if (!purposeField?.value) {
        setFieldError(purposeField, purposeErr, t('contact.form.err.purpose', 'Please choose what you would like to discuss.'));
        valid = false;
      } else {
        clearFieldError(purposeField, purposeErr);
      }

      if (purposeField?.value === 'other' && !purposeOtherField?.value.trim()) {
        setFieldError(purposeOtherField, purposeOtherErr, t('contact.form.err.purposeOther', 'Please add a short description.'));
        valid = false;
      } else if (purposeOtherField && purposeOtherErr) {
        clearFieldError(purposeOtherField, purposeOtherErr);
      }

      if (!messageField.value.trim()) {
        setFieldError(messageField, messageErr, t('contact.form.err.message', 'Please write a message.'));
        valid = false;
      } else {
        clearFieldError(messageField, messageErr);
      }

      return valid;
    };

    // Clear individual field errors on input
    [nameField, emailField, visitorTypeField, organisationField, purposeField, purposeOtherField, messageField].forEach((field) => {
      if (!field) return;
      field.addEventListener('input', () => {
        const errEl = document.getElementById(field.id + 'Err');
        if (errEl && field.getAttribute('aria-invalid') === 'true') {
          clearFieldError(field, errEl);
        }
      });
    });

    purposeField?.addEventListener('change', syncPurposeOther);
    syncPurposeOther();

    const applyContactDraft = () => {
      const draft = window.JPStore?.get('contact-draft', null, { storage: 'session' });
      if (!draft || typeof draft !== 'object') return false;
      if (nameField && draft.name) nameField.value = String(draft.name).slice(0, 100);
      if (emailField && draft.email) emailField.value = String(draft.email).slice(0, 254);
      if (purposeField && draft.purpose) purposeField.value = String(draft.purpose);
      syncPurposeOther();
      if (purposeOtherField && draft.purposeOther) {
        purposeOtherField.value = String(draft.purposeOther).slice(0, 240);
      }
      if (messageField && draft.message) messageField.value = String(draft.message).slice(0, 5000);
      window.JPStore?.remove('contact-draft', { storage: 'session' });
      setContactStatus(
        'contact.form.status.draft',
        'Your JASE draft is ready. Review it, complete the anti-spam check, then send.',
        'ready'
      );
      return true;
    };

    applyContactDraft();
    window.addEventListener('site:contactdraft', applyContactDraft);

    // Clear form status on any input
    contactForm.addEventListener('input', () => {
      if (contactFormStatus.dataset.state) {
        resetContactFormStatus();
      }
    });

    window.addEventListener('site:languagechange', () => {
      syncContactFormMetadata();
      applyContactResultFromUrl();
    });

    contactForm.addEventListener('submit', (event) => {
      if (!validateContactForm()) {
        event.preventDefault();
        setContactStatus(
          'contact.form.status.invalid',
          'Please complete all fields before sending.',
          'error'
        );
        return;
      }

      // Prevent double-submit while CSRF fetch is in flight
      if (contactSubmitButton?.disabled) {
        event.preventDefault();
        return;
      }

      syncContactFormMetadata();

      // Submit inline via fetch — no page redirect
      event.preventDefault();
      setContactStatus('contact.form.status.sending', 'Sending your message...', 'info');
      if (contactSubmitButton) contactSubmitButton.disabled = true;

      site.submitContact(contactForm)
        .then(() => {
          setContactStatus('contact.form.status.success', 'Your message was received.', 'success');
          contactForm.reset();
          syncPurposeOther();
          syncContactFormMetadata();
        })
        .catch(error => setContactStatus(null, site.contactStatus(error), 'error'))
        .finally(() => {
          if (contactSubmitButton) contactSubmitButton.disabled = false;
        });
    });
  }

  if (langSwitcher) {
    const dropdown = langSwitcher.querySelector('.lang-dropdown');
    const toggle = langSwitcher.querySelector('.lang-toggle');
    const buttons = langSwitcher.querySelectorAll('.lang-btn');

    const syncLanguageMenuState = () => {
      const open = Boolean(dropdown?.classList.contains('show'));
      langSwitcher.classList.toggle('is-open', open);
      toggle?.setAttribute('aria-expanded', String(open));
      buttons.forEach((button) => {
        button.setAttribute('aria-checked', String(button.classList.contains('active')));
      });
    };

    if (dropdown) {
      dropdown.id ||= 'siteLanguageMenu';
      dropdown.setAttribute('role', 'menu');
      buttons.forEach((button) => button.setAttribute('role', 'menuitemradio'));
      const observer = new MutationObserver(() => {
        syncLanguageMenuState();
      });
      observer.observe(dropdown, { attributes: true, attributeFilter: ['class'] });
      dropdown.addEventListener('keydown', (event) => {
        const items = Array.from(buttons);
        const current = items.indexOf(document.activeElement);
        if (event.key === 'Escape') {
          event.preventDefault();
          closeLanguageDropdown();
          toggle?.focus();
          return;
        }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        let next = current;
        if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = items.length - 1;
        else next = (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items[next]?.focus();
      });
    }

    if (toggle) {
      toggle.setAttribute('aria-haspopup', 'menu');
      toggle.setAttribute('aria-controls', dropdown?.id || 'siteLanguageMenu');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (typeof window.toggleLangDropdown === 'function') {
          window.toggleLangDropdown();
          syncLanguageMenuState();
          if (dropdown?.classList.contains('show')) {
            window.requestAnimationFrame(() => dropdown.querySelector('.lang-btn.active')?.focus());
          }
        }
      });
    }

    buttons.forEach((button) => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (typeof window.setLanguage === 'function') {
          window.setLanguage(button.dataset.lang);
          syncLanguageMenuState();
          toggle?.focus();
        }
      });
    });

    syncLanguageMenuState();
  }

  window.addEventListener('site:languagechange', () => {
    syncResponsiveHeaderLabels();
    renderSideMenu();

    const activeHash = document.querySelector('.nav-links a.is-active[href^="#"]')?.getAttribute('href')?.slice(1);
    if (activeHash) {
      setActiveLink(activeHash);
    }

    if (sideMenuState.isOpen) {
      window.requestAnimationFrame(() => sideMenuState.closeButton?.focus());
    }
  });

  if (!prefersReducedMotion) {
    const magneticButtons = document.querySelectorAll('.magnetic-btn');
    const spotlightTargets = document.querySelectorAll('.hero-content, .rail-card, .project-card');

    let pointerFrame = null;
    let pointerEventX = 0.5;
    let pointerEventY = 0.5;
    window.addEventListener('pointermove', (event) => {
      pointerEventX = event.clientX / window.innerWidth;
      pointerEventY = event.clientY / window.innerHeight;
      if (pointerFrame) return;
      pointerFrame = window.requestAnimationFrame(() => {
        pointerFrame = null;
        root.style.setProperty('--pointer-x', pointerEventX.toFixed(3));
        root.style.setProperty('--pointer-y', pointerEventY.toFixed(3));
      });
    }, { passive: true });

    magneticButtons.forEach((button) => {
      button.addEventListener('pointermove', (event) => {
        const rect = button.getBoundingClientRect();
        const x = event.clientX - rect.left - rect.width / 2;
        const y = event.clientY - rect.top - rect.height / 2;
        button.style.transform = `translate(${x * 0.12}px, ${y * 0.12}px)`;
      });

      button.addEventListener('pointerleave', () => {
        button.style.transform = '';
      });
    });

    let lastSpotlight = null;
    spotlightTargets.forEach((target) => {
      target.addEventListener('mouseenter', () => {
        if (lastSpotlight && lastSpotlight !== target) {
          lastSpotlight.classList.remove('scroll-spotlight');
        }
        target.classList.add('scroll-spotlight');
        lastSpotlight = target;
      });

      target.addEventListener('mouseleave', () => {
        target.classList.remove('scroll-spotlight');
      });
    });
  }

  syncResponsiveHeaderLabels();
  window.addEventListener('resize', syncResponsiveHeaderLabels, { passive: true });

  // Images and translated copy can shift the target after the initial hash scroll.
  const initialHash = window.location.hash;
  const navigation = performance.getEntriesByType('navigation')[0];
  const navigationType = navigation?.type || 'navigate';
  const isHomepage = currentPage === 'home' || currentPage === 'index';
  const freshHomepage = isHomepage && navigation?.type === 'navigate' && !initialHash;
  const restoresHomepage = isHomepage && (navigationType === 'reload' || navigationType === 'back_forward');
  let savedScroll = restoresHomepage || navigationType === 'reload'
    ? window.history.state?.portfolioScrollY
    : null;
  const homeReloadKey = 'portfolio-home-reload-position';
  const previousScrollBehavior = root.style.scrollBehavior;

  // Let native history restoration finish without the page's smooth scrolling.
  if (restoresHomepage) root.style.scrollBehavior = 'auto';

  if (isHomepage) {
    // Reload can capture history.state before pagehide saves the current position.
    try {
      const snapshot = navigationType === 'reload' ? window.sessionStorage.getItem(homeReloadKey) : null;
      window.sessionStorage.removeItem(homeReloadKey);
      if (snapshot) {
        const { path, top } = JSON.parse(snapshot);
        if (path === window.location.pathname && Number.isFinite(top)) savedScroll = top;
      }
    } catch (_) { /* History can still restore the position. */ }
  }

  // Keep the position on this history entry. A fresh visit gets a new entry.
  window.addEventListener('pagehide', () => {
    const top = window.scrollY;
    try {
      window.history.replaceState({ ...window.history.state, portfolioScrollY: top }, '');
    } catch (_) { /* Leave restoration to the browser when history is unavailable. */ }

    if (!isHomepage) return;
    try {
      window.sessionStorage.setItem(homeReloadKey, JSON.stringify({ path: window.location.pathname, top }));
    } catch (_) { /* History can still restore the position. */ }
  });
  const realignHashTarget = () => {
    if (initialHash.length < 2 || window.location.hash !== initialHash) return;
    let targetId;
    try { targetId = decodeURIComponent(initialHash.slice(1)); }
    catch (_) { return; }
    const target = document.getElementById(targetId);
    if (!target) return;
    target.scrollIntoView({ behavior: 'instant', block: 'start' });
  };

  const landingTitle = document.querySelector('[data-title-arrival]');
  if (landingTitle && !prefersReducedMotion && (!window.location.hash || window.location.hash === '#home')) {
    let alreadyPlayed = false;
    try {
      alreadyPlayed = window.sessionStorage.getItem('portfolio-title-seen') === '1';
      if (!alreadyPlayed) window.sessionStorage.setItem('portfolio-title-seen', '1');
    } catch (_) { /* The heading still renders when storage is unavailable. */ }
    if (!alreadyPlayed) landingTitle.classList.add('is-arriving');
  }

  // ---- Clear local data ----
  const clearDataBtn = document.getElementById('clearDataBtn');
  if (clearDataBtn) {
    clearDataBtn.addEventListener('click', () => {
      if (!window.confirm(window.JasonI18n?.translate('footer.clearDataConfirm') || 'Clear all locally stored data?')) return;
      window.JPStore?.clearAll();
      window.dispatchEvent(new CustomEvent('site:localdataclear'));
      // Re-apply current prefs so theme/lang aren't lost
      window.JasonRuntimePrefs?.language && document.documentElement.setAttribute('lang', window.JasonRuntimePrefs.language);
      window.JasonRuntimePrefs?.theme && document.documentElement.setAttribute('data-theme', window.JasonRuntimePrefs.theme);
      clearDataBtn.textContent = window.JasonI18n?.translate('footer.clearDataDone') || 'Cleared';
      clearDataBtn.disabled = true;
      setTimeout(() => {
        clearDataBtn.textContent = window.JasonI18n?.translate('footer.clearData') || 'Clear My Data';
        clearDataBtn.disabled = false;
      }, 2000);
    });
  }

  const alignInitialHash = navigationType === 'navigate' && initialHash;
  if (restoresHomepage || Number.isFinite(savedScroll) || freshHomepage || alignInitialHash) {
    const startupInput = new AbortController();
    if (freshHomepage) {
      const cancelLanding = () => startupInput.abort();
      const options = { passive: true, signal: startupInput.signal };
      ['wheel', 'touchmove', 'pointerdown', 'keydown'].forEach(event => {
        window.addEventListener(event, cancelLanding, options);
      });
    }

    window.addEventListener('load', () => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          const landingCancelled = startupInput.signal.aborted;
          startupInput.abort();
          if (restoresHomepage) root.style.scrollBehavior = previousScrollBehavior;
          if (landingCancelled || window.location.hash !== initialHash) return;

          if (Number.isFinite(savedScroll)) window.scrollTo({ top: savedScroll, behavior: 'instant' });
          else if (freshHomepage && window.scrollY !== 0) window.scrollTo({ top: 0, behavior: 'instant' });
          else if (alignInitialHash) realignHashTarget();
        });
      });
    }, { once: true });
  }
})();
