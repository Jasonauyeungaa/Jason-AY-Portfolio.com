// Move the original elements so reading, keyboard and visual order stay together.
(() => {
  const page = document.body.dataset.page;
  const priorities = {
    home: {
      engineering: ['projects','skills','experience'],
      operations: ['experience','projects','education'],
      startup: ['projects','awards','experience']
    },
    sf: {
      engineering: ['agents','workstreams','skills'],
      operations: ['workstreams','training','cohort'],
      startup: ['context','workstreams','agents']
    },
    coop: {
      engineering: ['highlights','timeline','coop-results'],
      operations: ['coop-results','timeline','highlights'],
      startup: ['learnings','highlights','gallery']
    },
    hackathon: {
      engineering: ['demo','solution','tech','features'],
      operations: ['challenge','hackathon-results','demo'],
      startup: ['demo','hackathon-results','team','development']
    }
  };
  if (!priorities[page]) return;
  const sections = [...document.querySelectorAll('main > section[id]')];
  const nav = [...document.querySelectorAll('header .site-header-links > li')];
  const caseLinks = [...document.querySelectorAll('.case-story ol > li')];
  const cards = [...document.querySelectorAll('main .projects-grid > .project-card')];
  const preferredProject = { engineering: 'inventory-project', operations: 'gpu-scheduling', startup: 'handsel-project' };
  // Keep the original nodes searchable and reveal deep links before measuring scroll.
  const picker = document.querySelector('main .project-switch');
  const groups = new Map();
  if (picker) {
    const buttons = [...picker.querySelectorAll('button[data-group]')];
    function select(group) {
      for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.group === group));
      for (const card of cards) card.hidden = groups.get(card.id) !== group;
      window.dispatchEvent(new Event('site:layoutchange'));
    }
    for (const button of buttons) {
      for (const id of button.getAttribute('aria-controls').split(' ')) groups.set(id, button.dataset.group);
      button.addEventListener('click', () => {
        select(button.dataset.group);
        const linked = groups.get(location.hash.slice(1));
        if (linked && linked !== button.dataset.group) history.replaceState(history.state, '', '#projects');
      });
    }
    const followHash = () => {
      const group = groups.get(location.hash.slice(1));
      if (group) select(group);
    };
    window.addEventListener('hashchange', followHash);
    picker.hidden = false;
    select(groups.get(location.hash.slice(1)) || 'public');
    document.addEventListener('site:revealproject', event => select(groups.get(event.target.id)));
  }
  let lastRoute;
  function order(elements, rank) {
    const sorted = [...elements].sort((a,b) => rank(a) - rank(b));
    for (const [i,element] of sorted.entries()) {
      const sibling = element.parentElement.children[i];
      if (sibling !== element) element.parentElement.insertBefore(element, sibling);
    }
  }
  function apply(visit) {
    const priority = priorities[page][visit?.focus];
    const guided = priority && ['explore','hiring'].includes(visit?.purpose);
    const key = guided ? visit.purpose + '/' + visit.focus : '';
    if (key === lastRoute) return;
    lastRoute = key;
    document.documentElement.dataset.visitFocus = guided ? visit.focus : '';
    document.documentElement.dataset.visitPurpose = guided ? visit.purpose : '';
    if (!sections.length) return;
    const ids = sections.map(el => el.id);
    let sequence = ids;
    if (guided) {
      const lead = [...priority];
      if (page === 'home' && visit.purpose === 'hiring') lead.unshift('experience');
      sequence = [...new Set([ids[0], ...lead, ...ids])];
    }
    order(sections, el => sequence.indexOf(el.id));
    const destination = li => {
      const hash = li.querySelector('a')?.hash;
      const section = hash && document.getElementById(hash.slice(1))?.closest('main > section');
      return section ? sequence.indexOf(section.id) : sequence.length;
    };
    order(nav, li => guided ? destination(li) : nav.indexOf(li));
    order(caseLinks, li => guided ? destination(li) : caseLinks.indexOf(li));
    order(cards, card => (groups.get(card.id) === 'university' ? cards.length : 0)
      + (guided && card.id === preferredProject[visit.focus] ? -1 : cards.indexOf(card)));
    window.dispatchEvent(new Event('site:layoutchange'));
  }
  function restore() {
    let visit;
    try { visit = JSON.parse(sessionStorage.getItem('jase:visit-v1')); } catch { /* Optional storage. */ }
    apply(visit);
  }
  restore();
  window.addEventListener('site:visitchange', event => apply(event.detail));
  window.addEventListener('site:localdataclear', () => apply(null));
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
})();
