// Public city totals from Apps Script, over a same-origin Natural Earth basemap.
(() => {
  const container = document.getElementById('visitorMap');
  if (!container) return;

  const copy = {
    en: ['Visitor totals are temporarily unavailable.', 'No mapped visits yet.', 'Mapped visits', 'Cities', 'World view', 'City', 'Visits'],
    'zh-TW': ['訪客數據暫時未能載入。', '暫時未有可顯示於地圖嘅瀏覽紀錄。', '已定位瀏覽次數', '城市', '返回世界地圖', '城市', '瀏覽次數'],
    'zh-CN': ['访客数据暂时无法加载。', '暂无可在地图上显示的浏览记录。', '已定位浏览次数', '城市', '返回世界地图', '城市', '浏览次数'],
    es: ['Los datos de visitas no están disponibles temporalmente.', 'Aún no hay visitas localizadas.', 'Visitas localizadas', 'Ciudades', 'Vista mundial', 'Ciudad', 'Visitas']
  };
  const width = 1000, height = 450;
  let cities = [];
  let status = 'loading';
  let selected = null;
  let formatter;
  const world = '0 0 1000 450';
  function svg(tag, props) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(props)) el.setAttribute(name, value);
    return el;
  }
  function render() {
    const lang = document.documentElement.lang;
    const [error, empty, mapped, cityCount, resetLabel, cityLabel, countLabel] = copy[lang] || copy.en;
    formatter = new Intl.NumberFormat(lang || 'en');
    const map = svg('svg', { viewBox: world, class: 'policy-world', 'aria-hidden': 'true' });
    map.append(svg('image', { href: 'assets/images/interface/visitor-land.svg', width, height }));
    const markers = cities.map(city => {
      const dot = svg('circle', { cx: city.x, cy: city.y,
        r: 3 + 11 * Math.sqrt(city.count / cities[0].count), class: 'policy-world-dot' });
      map.append(dot);
      return dot;
    });
    const summary = document.createElement('p');
    summary.className = 'policy-map-summary';
    summary.setAttribute('role', 'status');
    const loading = window.JasonI18n?.translate?.('policy.map.loading') || 'Loading visitor data…';
    summary.textContent = status === 'loading' ? loading : status === 'error' ? error :
      cities.length ? `${mapped} · ${formatter.format(cities.reduce((sum, city) => sum + city.count, 0))}   /   ${cityCount} · ${formatter.format(cities.length)}` : empty;

    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'policy-map-reset';
    reset.textContent = resetLabel;
    reset.disabled = selected === null;
    const list = document.createElement('ul');
    list.className = 'policy-map-cities';
    list.setAttribute('aria-label', cityLabel + ' · ' + countLabel);
    const buttons = cities.map((city, index) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = city.name + ' · ' + formatter.format(city.count);
      button.addEventListener('click', () => {
        selected = selected === index ? null : index;
        updateSelection();
      });
      item.append(button);
      list.append(item);
      return button;
    });
    function updateSelection() {
      const city = cities[selected];
      const clamp = (value, max) => Math.max(0, Math.min(value, max));
      map.setAttribute('viewBox', city ? `${clamp(city.x-175,650)} ${clamp(city.y-78.75,292.5)} 350 157.5` : world);
      reset.disabled = !city;
      buttons.forEach((button, index) => {
        button.setAttribute('aria-pressed', String(index === selected));
        markers[index].classList.toggle('is-selected', index === selected);
      });
    }
    reset.addEventListener('click', () => {
      buttons[selected]?.focus();
      selected = null;
      updateSelection();
    });
    container.replaceChildren(map, summary);
    if (cities.length) container.append(list, reset);
    updateSelection();
  }

  async function initMap() {
    render();
    window.addEventListener('site:languagechange', render);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const endpoint = window.JasonSite?.GAS_URL;
      if (!endpoint) throw new Error('Missing visitor endpoint');
      const response = await fetch(endpoint + '?endpoint=analyticsData', { signal: controller.signal, credentials: 'omit' });
      if (!response.ok) throw new Error('Could not load visitor totals');
      const data = await response.json();
      if (!data.ok || !Array.isArray(data.visitors)) throw new Error('Invalid visitor totals');
      cities = data.visitors.filter(v =>
        Number.isFinite(v?.lat) && Math.abs(v.lat) <= 90 && Number.isFinite(v.lng) &&
        Math.abs(v.lng) <= 180 && Number.isSafeInteger(v.count) && v.count > 0 && (v.city || v.country)
      ).map(v => ({ name: String(v.city || v.country), count: v.count,
        x: (v.lng + 180) * width / 360, y: (90 - v.lat) * height / 180
      })).sort((a, b) => b.count - a.count);
      status = 'ready';
    } catch {
      status = 'error';
    } finally {
      clearTimeout(timeout);
      render();
    }
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      void initMap();
    }, { rootMargin: '350px 0px' });
    observer.observe(container);
  } else {
    void initMap();
  }
})();
