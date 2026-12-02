// Policy page — visitor world map
// Loads anonymous analytics data from GAS and renders dots on a Leaflet map.
// Gracefully degrades if GAS is not yet deployed or Leaflet fails to load.
(() => {
  const container = document.getElementById('visitorMap');
  if (!container) return;

  const GAS_URL = window.JasonSite?.GAS_URL || '';

  function showMessage(msg) {
    container.replaceChildren();
    const message = document.createElement('p');
    message.className = 'policy-map-message';
    message.textContent = msg;
    container.appendChild(message);
  }

  // Wait for Leaflet to load (it's deferred)
  function initWhenReady(retries) {
    if (typeof L !== 'undefined') {
      initMap();
      return;
    }
    if (retries > 0) {
      setTimeout(() => initWhenReady(retries - 1), 300);
    } else {
      showMessage('Map unavailable. Visitor data is still being collected.');
    }
  }

  function initMap() {
    if (!GAS_URL) {
      showMessage('Visitor data is unavailable because the backend URL is not configured.');
      return;
    }

    // Fetch analytics data from GAS
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timeout = controller ? setTimeout(() => controller.abort(), 8000) : null;
    fetch(
      GAS_URL + '?endpoint=analyticsData',
      controller ? { signal: controller.signal, credentials: 'omit' } : { credentials: 'omit' }
    )
      .then(r => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(data => {
        if (timeout) clearTimeout(timeout);
        if (data?.ok === false) {
          throw new Error(data.error || 'Backend error');
        }
        if (!data || !data.visitors || !data.visitors.length) {
          showMessage('No visitor data yet. Check back soon!');
          return;
        }
        renderMap(data);
      })
      .catch(() => {
        if (timeout) clearTimeout(timeout);
        showMessage('Visitor data not available. The backend may need to be redeployed.');
      });
  }

  function renderMap(data) {
    // Clear loading text
    container.innerHTML = '';
    container.classList.add('has-map');

    const map = L.map(container, {
      center: [20, 0],
      zoom: 2,
      scrollWheelZoom: false,
      attributionControl: false
    });

    // Use CartoDB positron tiles (clean, light, works in both themes)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
      maxZoom: 19
    }).addTo(map);

    // Add circle markers for each city
    const maxCount = Math.max(1, Number(data.visitors[0]?.count) || 1);
    data.visitors.forEach(v => {
      const lat = Number(v.lat);
      const lng = Number(v.lng);
      const count = Math.max(0, Number(v.count) || 0);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || !count) return;
      const radius = Math.max(5, Math.min(22, (count / maxCount) * 22));
      const color = count > 3 ? '#2c5777' : '#d4a017';
      L.circleMarker([lat, lng], {
        radius: radius,
        fillColor: color,
        color: '#fff',
        weight: 1.5,
        fillOpacity: 0.75
      })
      .bindTooltip(
        '<strong>' + escH(v.city || v.country) + '</strong><br>' +
        count + ' visit' + (count !== 1 ? 's' : ''),
        { direction: 'top', offset: [0, -radius] }
      )
      .addTo(map);
    });

    // Total visits label
    const totalEl = document.createElement('div');
    totalEl.className = 'policy-map-total';
    totalEl.textContent = data.total + ' visits from ' + data.visitors.length + ' cities';
    container.appendChild(totalEl);

    // Invalidate size after container becomes visible
    setTimeout(() => map.invalidateSize(), 100);
  }

  function escH(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Start
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initWhenReady(10));
  } else {
    initWhenReady(10);
  }
})();
