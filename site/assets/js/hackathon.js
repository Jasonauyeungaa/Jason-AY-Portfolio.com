(() => {
  const site = window.JasonSite || {};
  const videoContainer = document.querySelector('.video-container');
  const gallery = document.getElementById('hackathonGallery');
  const heroSection = document.querySelector('.hackathon-hero');
  const heroStageImage = document.querySelector('.hackathon-browser-stage .browser-stage-image');
  const spotlightCards = Array.from(document.querySelectorAll('.team-spotlight-card[data-team-member]'));
  const bioPanels = Array.from(document.querySelectorAll('.team-bio[data-team-member]'));
  const bioSummaries = Array.from(document.querySelectorAll('.team-bio-summary'));
  const videoPath = window.JasonMedia?.hackathonVideo?.src || 'assets/videos/demo.mp4';
  const mediaFiles = window.JasonMedia?.hackathonGallery || [];

  const loadDemoVideo = () => {
    if (!videoContainer) return;

    const video = document.createElement('video');
    video.src = videoPath;
    video.poster = videoContainer.dataset.demoPoster;
    video.controls = true;
    video.preload = 'metadata';
    video.playsInline = true;

    video.addEventListener('error', () => {
      videoContainer.innerHTML = '<p class="video-fallback">Demo video unavailable.</p>';
    });

    videoContainer.innerHTML = '';
    videoContainer.appendChild(video);
  };

  const bindHeroImagePan = () => {
    site.bindHeroImagePanEngine?.(heroSection, heroStageImage, ({ stage, pan, isWide }) => {
      const rect = heroSection.getBoundingClientRect();
      const scrollSpan = rect.height + window.innerHeight;
      const progress = Math.min(Math.max((window.innerHeight - rect.top) / scrollSpan, 0), 1);
      const isNarrowViewport = window.innerWidth <= 768;
      const scale = 1.055 + (progress * 0.055);
      const overlayOpacity = 0.78 - (progress * 0.14);
      const shiftY = isNarrowViewport ? (progress * -66) : (progress * -50);

      if (site.prefersReducedMotion) {
        stage.style.setProperty('--hackathon-image-scale', '1.05');
        stage.style.setProperty('--hackathon-overlay-opacity', '0.72');
        stage.style.setProperty('--hackathon-image-shift-y', '0px');
        heroStageImage.style.objectPosition = isWide ? `${pan.x}% 50%` : `${pan.x}% ${pan.start}%`;
        return;
      }

      stage.style.setProperty('--hackathon-image-scale', scale.toFixed(3));
      stage.style.setProperty('--hackathon-overlay-opacity', overlayOpacity.toFixed(3));
      stage.style.setProperty('--hackathon-image-shift-y', `${shiftY.toFixed(1)}px`);

      site.applyPanObjectPosition(heroStageImage, pan, isWide, progress);
    });
  };

  const renderGallery = (category = 'all') => {
    if (!gallery || !mediaFiles.length) return;
    const filtered = category === 'all' ? mediaFiles : mediaFiles.filter(item => item.category === category);

    site.renderMediaGalleryItems?.(gallery, filtered, {
      chipFallback: () => 'Highlight'
    });
  };

  const bindGalleryFilters = () => {
    const filterContainer = document.getElementById('hackathonGalleryFilters');
    if (!filterContainer) return;
    filterContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.category-btn');
      if (!btn) return;
      filterContainer.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderGallery(btn.dataset.category);
    });
  };

  const updateResponsiveTeamSummaries = () => {
    if (!bioSummaries.length) return;

    const isMobile = window.innerWidth <= 768;

    bioSummaries.forEach((summary) => {
      const memberId = summary.closest('.team-bio')?.dataset.teamMember;
      if (!memberId) return;

      const key = isMobile
        ? `hack.team.${memberId}.summaryShort`
        : `hack.team.${memberId}.summary`;
      const fallbackKey = `hack.team.${memberId}.summary`;
      const translated = window.JasonI18n?.translate(key) || window.JasonI18n?.translate(fallbackKey);

      if (translated) {
        summary.textContent = translated;
      }
    });
  };

  const bindTeamSpotlight = () => {
    if (!spotlightCards.length) return;

    const setActiveMember = (memberId, { revealCard = true } = {}) => {
      if (!memberId) return;

      spotlightCards.forEach((card) => {
        const active = card.dataset.teamMember === memberId;
        card.classList.toggle('is-active', active);
        card.setAttribute('aria-pressed', String(active));
        if (active && revealCard && window.innerWidth <= 768) {
          card.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      });

      bioPanels.forEach((bio) => {
        bio.classList.toggle('is-active', bio.dataset.teamMember === memberId);
      });
    };

    spotlightCards.forEach((card) => {
      const memberId = card.dataset.teamMember;
      if (!memberId) return;

      const activate = () => {
        setActiveMember(memberId);
        document.getElementById(`team-bio-${memberId}`)?.scrollIntoView({
          behavior: site.prefersReducedMotion ? 'auto' : 'smooth',
          block: 'center'
        });
      };

      card.addEventListener('click', activate);
      card.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        activate();
      });
    });

    // Activate first member by default
    const firstCard = spotlightCards[0];
    if (firstCard?.dataset.teamMember) {
      setActiveMember(firstCard.dataset.teamMember, { revealCard: false });
    }

    if ('IntersectionObserver' in window && bioPanels.length) {
      const visibility = new Map();
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => visibility.set(entry.target, entry.intersectionRatio));
        const mostVisible = bioPanels.reduce((best, panel) => (
          (visibility.get(panel) || 0) > (visibility.get(best) || 0) ? panel : best
        ), bioPanels[0]);
        if ((visibility.get(mostVisible) || 0) > 0.12) {
          setActiveMember(mostVisible.dataset.teamMember, { revealCard: true });
        }
      }, { rootMargin: '-20% 0px -38% 0px', threshold: [0.12, 0.3, 0.55, 0.75] });
      bioPanels.forEach((panel) => observer.observe(panel));
    }
  };

  loadDemoVideo();
  bindHeroImagePan();
  renderGallery();
  bindGalleryFilters();
  updateResponsiveTeamSummaries();
  bindTeamSpotlight();

  window.addEventListener('site:languagechange', () => {
    renderGallery();
    updateResponsiveTeamSummaries();
  });

  let summaryResizeTicking = false;
  window.addEventListener('resize', () => {
    if (summaryResizeTicking) return;
    summaryResizeTicking = true;
    window.requestAnimationFrame(() => {
      summaryResizeTicking = false;
      updateResponsiveTeamSummaries();
    });
  }, { passive: true });

  site.bindTitleReveal?.({
    titleSelector: '.site-header-title',
    heroSelector: '.hackathon-hero',
    scrollThreshold: 48
  });
})();
