(() => {
  const site = window.JasonSite || {};
  const videoContainer = document.querySelector('.video-container');
  const gallery = document.getElementById('hackathonGallery');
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
    video.preload = 'none';
    video.playsInline = true;

    video.addEventListener('error', () => {
      videoContainer.innerHTML = '<p class="video-fallback">Demo video unavailable.</p>';
    }, { once: true });

    videoContainer.innerHTML = '';
    videoContainer.appendChild(video);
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
