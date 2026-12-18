(() => {
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const palette = ['#89ddff','#ffa4e3','#ffbb81','#d0c5ff','#fff6db'];
  const small = document.createElement('canvas');
  small.width = small.height = 128;

  // Fibonacci distribution on a rotating shell, with a second, denser core.
  function paint(canvas, progress, angle, active) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width, half = size / 2;
    ctx.clearRect(0,0,size,size);
    ctx.save();
    ctx.translate(half,half);
    ctx.scale(half,half);
    const light = ctx.createRadialGradient(0,0,0,0,0,1);
    light.addColorStop(0,'#86cfffaa');
    light.addColorStop(.44,'#8461db70');
    light.addColorStop(1,'#7345bc00');
    ctx.fillStyle = light;
    ctx.fillRect(-1,-1,2,2);
    ctx.globalCompositeOperation = 'lighter';
    const n = size > 128 ? 860 : 154;
    for (let i=0;i<n;i++) {
      const y = 1-2*(i+.5)/n, r = Math.sqrt(1-y*y);
      const seed = i*2.39996, phase = seed+angle*(i%3 ? 1 : -.6);
      const z = Math.sin(phase)*r;
      const gather = Math.max(0,1-progress*(1.55+.5*Math.sin(i)));
      const radius = (i%3 ? .69 : .39) + .05*Math.sin(5*y+phase*3) + gather*.9;
      const x = radius*r*Math.cos(phase), v = radius*y;
      const dot = (size>128 ? .012 : .024)*(1.2+z*.55)*(active?1.24:1);
      ctx.fillStyle = palette[i%5];
      ctx.globalAlpha = (.66+.32*z)*(1-gather);
      ctx.fillRect(x-dot,v-dot,dot*2,dot*2);
      ctx.globalAlpha *= .13;
      ctx.fillRect(x-dot*2,v-dot*2,dot*4,dot*4);
    }
    ctx.restore();
  }
  paint(small,1,0,false);
  // The dock reserves its space while the same light travels to a section.
  function guide(mark, surface) {
    const bar = mark.closest('#chatQuickBar');
    const input = bar.querySelector('input');
    const header = document.querySelector('.site-header-nav');
    const light = document.createElement('button');
    light.type = 'button';
    light.className = 'jase-guide-light';
    light.hidden = true;
    light.setAttribute('aria-label',input.placeholder || 'Ask JASE');
    const cloud = document.createElement('canvas');
    cloud.width = cloud.height = 320;
    light.append(cloud);
    const ctx = cloud.getContext('2d');
    const history = [];
    let burst = -2000, charge = 0, lastPaint = 0;
    let releaseAt = -1000, direction = 0;
    window.addEventListener('jase:emit',({detail})=>{
      if (!detail || light.hidden) return;
      releaseAt=performance.now();
      direction=Math.atan2(detail.y-position.y,detail.x-position.x);
    });
    function render(now) {
      const elapsed = now - burst;
      const spread = elapsed < 740 ? Math.sin(Math.PI*Math.sqrt(elapsed/740)) : 0;
      const prev = history[0] || position;
      charge = Math.min(1,charge*.92 + Math.hypot(position.x-prev.x,position.y-prev.y)/66);
      history.unshift({...position});
      if (history.length>16) history.pop();
      ctx.clearRect(0,0,320,320);
      ctx.save();
      ctx.translate(160,160);
      ctx.scale(2,2);
      const release = Math.max(0,1-(now-releaseAt)/960);
      // Opposing streams pass through the moving core, leaving a wake.
      for (let i=0;i<196;i++) {
        const u=(i*.618034+now*(.00047+.00012*(i%4)))%1;
        const outbound=i%3===0;
        const t=outbound?u:1-u;
        const seed=i*2.39996;
        const jet=outbound && release>0 && i%2===0;
        const a=jet ? direction+.24*Math.sin(seed) : seed+now*.0008+(outbound?-1:1)*t*1.7;
        const r=2+Math.pow(t,2.4)*(jet?74:17+9*Math.sin(seed*4)+charge*12)+spread*(13+i%39);
        const point=history[Math.floor(t*(history.length-1))];
        const dx=point.x-position.x, dy=point.y-position.y;
        const k=jet?0:Math.min(.96,54/(Math.hypot(dx,dy)||1));
        const x=dx*k+r*Math.cos(a),y=dy*k+r*Math.sin(a);
        const size=.65+(i%7)*.16;
        ctx.globalAlpha=Math.min(1,(1-t*.84)*(.52+charge*.35+spread*.4)*(jet?1+release:1-release*.48));
        ctx.fillStyle=palette[i%5];
        ctx.fillRect(x,y,size,size);
      }
      ctx.restore();
      lastPaint=now;
    }
    light.addEventListener('click',()=>{
      burst=performance.now();
      charge=1;
      clearTimeout(returnTimer);
      returnTimer=setTimeout(()=>input.focus({preventScroll:true}),760);
    });
    document.body.append(light);
    const position = { x: 0, y: 0 };
    let frame = 0;
    let target;
    let lastTime = 0;
    let returnTimer;
    let heading;
    const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
    const surfaces = [bar, header, document.querySelector('.m3-bottom-nav')].filter(Boolean);
    let bounds = [];
    // Docked particles use the same two streams as the travelling guide.
    const dockCtx = surface.getContext('2d');
    let dockTimer, onScreen = false;
    function dockPulse() {
      clearTimeout(dockTimer);
      if (!onScreen || !light.hidden || document.hidden || !bar.isConnected) return;
      if (reduced.matches || navigator.connection?.saveData) {
        dockCtx.clearRect(0,0,128,128);
        dockCtx.drawImage(small,0,0);
        return;
      }
      render(performance.now());
      dockCtx.clearRect(0,0,128,128);
      dockCtx.drawImage(cloud,113,113,94,94,0,0,128,128);
      dockTimer=setTimeout(dockPulse,input.matches(':focus')?45:72);
    }
    new IntersectionObserver(([entry])=>{
      onScreen=entry.isIntersecting;
      dockPulse();
    }).observe(mark);
    function reflect() {
      surfaces.forEach((surface, index) => {
        const box = bounds[index];
        if (!box.width) return;
        const offset = Math.min(1, Math.max(0, (position.x - box.left) / box.width));
        const distance = Math.abs(position.y - box.top - box.height / 2);
        surface.style.setProperty('--jase-x', (offset * 100).toFixed(1) + '%');
        surface.style.setProperty('--jase-glint', (.08 + .28 / (1 + distance / 185)).toFixed(2));
      });
    }
    function animate(now) {
      frame = 0;
      const speed = target.dock ? 67 : 118;
      const fraction = 1 - Math.exp(-Math.min(48, now - lastTime) / speed);
      lastTime = now;
      position.x += (target.x - position.x) * fraction;
      position.y += (target.y - position.y) * fraction;
      const arrived = Math.hypot(target.x-position.x, target.y-position.y) < .7;
      light.style.transform = 'translate3d(' + (position.x-19) + 'px,' + (position.y-19) + 'px,0)';
      if (!arrived || now-lastPaint>40 || now-burst<740) render(now);
      if (!arrived || target.dock) reflect();
      if (arrived && target.dock) settle();
      else frame = requestAnimationFrame(animate);
    }
    function settle() {
      cancelAnimationFrame(frame);
      frame = 0;
      history.length = 0;
      light.hidden = true;
      surface.style.visibility = '';
      window.JasonDotPresence.position = null;
      dockPulse();
    }
    function move(point) {
      bounds = surfaces.map(el => el.getBoundingClientRect());
      const box = mark.getBoundingClientRect();
      if (!box.width || reduced.matches || navigator.connection?.saveData || document.hidden || document.querySelector('.jase-arrival[open],dialog[open]')) {
        settle();
        return;
      }
      const dock = {x: box.left + box.width/2, y: box.top + box.height/2, dock: true};
      target = point || dock;
      if (light.hidden) {
        Object.assign(position, dock);
        reflect();
        if (!point) return dockPulse();
        surface.style.visibility = 'hidden';
        light.hidden = false;
        window.JasonDotPresence.position = position;
      }
      if (!frame) {
        lastTime = performance.now();
        frame = requestAnimationFrame(animate);
      }
    }
    function dock() {
      clearTimeout(returnTimer);
      heading = null;
      move(null);
    }
    const facts = document.querySelector('main :is(.sf-hero,.hackathon-hero) .case-story');
    if (facts) {
      // Mounting the dock moves the bar without changing its dimensions.
      const layout = new ResizeObserver(follow);
      layout.observe(facts);
      layout.observe(facts.closest('.case-heading'));
      document.fonts.ready.then(follow);
    }
    function follow() {
      if (facts) {
        // Reserve the final dock position even during its entrance transition.
        const limit = Math.min(bar.getBoundingClientRect().top, innerHeight - 96 - bar.offsetHeight);
        const crowded = innerWidth <= 768 && facts.getBoundingClientRect().bottom + 6 > limit;
        bar.classList.toggle('case-crowded', crowded && !input.value);
      }
      if (bar.matches(':focus-within') || (matchMedia('(hover:hover)').matches && bar.matches(':hover')) || input.value || document.querySelector('.chat-open,.side-menu-open,.search-open')) return dock();
      const edge = (innerWidth-1136)/2;
      const bottom = bar.getBoundingClientRect().top-32;
      if (edge >= 56 && bottom>140) {
        const y = heading?.getBoundingClientRect().top;
        move({x:edge-28,y:Math.max(108,Math.min(bottom,y>90 && y<bottom ? y : innerHeight*.48))});
      } else if (heading) {
        const box=heading.getBoundingClientRect();
        if (box.top<112 || box.top>bottom) return dock();
        move({x:26,y:box.top-24});
      } else dock();
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) heading=entry.target;
        else if (heading===entry.target) heading=null;
      }
      follow();
    }, {rootMargin:'-80px 0px -100px 0px'});
    document.querySelectorAll('main section h2').forEach(el=>observer.observe(el));
    bar.addEventListener('focusout',()=>requestAnimationFrame(follow));
    bar.addEventListener('pointerleave',follow);
    window.addEventListener('portfolio:welcome-enter',follow);
    window.addEventListener('pageshow',follow);
    let scrollFrame = 0;
    window.addEventListener('scroll', () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        follow();
      });
    }, {passive:true});
    for (const name of ['pointerenter','pointerdown','focusin','input']) bar.addEventListener(name,dock);
    reduced.addEventListener('change',follow);
    document.addEventListener('close',follow,true);
    window.addEventListener('resize',follow);
    window.addEventListener('pagehide',settle);
    document.addEventListener('visibilitychange',follow);
    new ResizeObserver(follow).observe(bar);
    dock();
  }

  function mount(mark) {
    if (!mark || mark.querySelector('.dot-singularity')) return;
    const hero = mark.closest('#jbDotActor');
    const surface = document.createElement('canvas');
    surface.width = surface.height = hero ? 320 : 128;
    surface.className = 'dot-singularity';
    surface.setAttribute('aria-hidden','true');
    mark.append(surface);
    mark.classList.add('has-singularity');
    if (!hero) {
      surface.getContext('2d')?.drawImage(small,0,0);
      if (mark.closest('#chatQuickBar')) guide(mark,surface);
      return;
    }
    const main = hero.closest('.jb-main');
    let frame, start, last, angle=0, visible=true;
    function draw(now) {
      if (!visible || document.hidden || quiet.matches) return;
      frame=requestAnimationFrame(draw);
      const active = ['draft','listening','thinking','writing'].includes(main?.dataset.dotPhase);
      if (now-last < (active?40:65)) return;
      angle += Math.min(100,now-last)*(active ? .0018 : .00046);
      last=now;
      paint(surface,Math.min(1,(now-start)/950),angle,active);
    }
    function assemble() {
      cancelAnimationFrame(frame);
      start=last=performance.now();
      paint(surface,quiet.matches ? 1 : 0,angle,false);
      if (visible && !document.hidden && !quiet.matches) frame=requestAnimationFrame(draw);
    }
    hero.addEventListener('pointerdown',assemble);
    document.addEventListener('visibilitychange',assemble);
    quiet.addEventListener('change',assemble);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;assemble();}).observe(hero);
    assemble();
  }
  window.JasonDotPresence = { mount, position: null };
  document.querySelectorAll('[data-dot-face],.jb-loader-mark').forEach(mount);
})();
