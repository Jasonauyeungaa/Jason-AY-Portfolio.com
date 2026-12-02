(() => {
  // Portfolio-first: visitors choose JASE from the home page instead of being
  // sent into a guided experience before they can scan Jason's work.
  const entry = document.getElementById('portfolio-entry');
  if (!entry) return;
  const destination = new URL(entry.href);
  destination.search = window.location.search;
  destination.hash = window.location.hash;
  window.location.replace(destination);
})();
