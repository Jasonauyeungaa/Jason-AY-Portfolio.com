// Bake the distant dust once. Only the foreground particle engines run per frame.
(() => {
  window.mountJaseSky = (host, signal) => {
    if (!host || host.querySelector('.jase-sky')) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'jase-sky';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (host.classList.contains('arrival-drift')) {
      const frame = document.createElement('div');
      frame.className = 'sky-frame';
      frame.append(canvas);
      host.prepend(frame);
    } else host.prepend(canvas);
    const paint = () => {
      const low = document.documentElement.dataset.quality === 'low';
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      const density = Math.min(low ? 1 : 1.5, devicePixelRatio, 2048 / Math.max(w,h));
      canvas.width = Math.round(w * density);
      canvas.height = Math.round(h * density);
      ctx.scale(density,density);
      let seed = 7849;
      const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const spread = () => rand() + rand() + rand() - 1.5;
      const tones = host.classList.contains('jase-arrival')
        ? ['#ffdbac','#e6cfee','#a8efdc','#ffd1b8','#fffaf0']
        : ['#81dfff','#6aa5ff','#b499ff','#ffe0ca','#ffffff'];
      ctx.globalCompositeOperation = 'lighter';
      function glow(x,y,r,color,alpha) {
        const g = ctx.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color);
        g.addColorStop(1,'transparent');
        ctx.fillStyle = g;
        ctx.globalAlpha = alpha;
        ctx.fillRect(x-r,y-r,2*r,2*r);
      }
      const center = host.classList.contains('jase-arrival') ? .32 : .44;
      const height = Math.min(w * .31, h * .32);
      for (let i=0; i<(low ? 3500 : 14000); i++) {
        const u = rand(), x = u*w;
        const y = center*h + height * (.46*Math.sin(6*u+.5) + .1*Math.cos(11*u) + spread()*(.16+.35*u));
        const color = u < .4 ? tones[i%2] : tones[1+i%3];
        if (i<110) glow(x,y, height*(.08+rand()*.36),color,.012+rand()*.019);
        ctx.fillStyle = color;
        ctx.globalAlpha = .025 + rand()**5*.36;
        const size = .3 + rand()*.8;
        ctx.fillRect(x,y,size,size);
      }
      const count = Math.min(low ? 260 : 1050, w*h/1050);
      for (let i=0;i<count;i++) {
        const x=rand()*w, y=rand()*h, r=.28+rand()**6*1.1;
        const color=tones[i%5];
        if (r>1.13) glow(x,y,r*6,color,.23);
        ctx.fillStyle=color;
        ctx.globalAlpha=.18+rand()*.68;
        ctx.beginPath();
        ctx.arc(x,y,r,0,2*Math.PI);
        ctx.fill();
      }
    };
    const observer = new ResizeObserver(paint);
    observer.observe(host);
    signal?.addEventListener('abort', () => observer.disconnect(), {once:true});
  };
  window.mountJaseSky(document.querySelector('.lab-atmosphere, .jb-main'));
})();

// Sample solid primitives once, in aircraft-local coordinates (nose along +Y).
// Both the canvas projection and the WebGL scene consume the same point cloud.
window.jaseGrain = function(type, i) {
  const u=Math.random, s=()=>2*u()-1, a=u()*Math.PI*2;
  const disk=Math.sqrt(u()), dx=Math.cos(a)*disk, dz=Math.sin(a)*disk;
  const side=i%2?1:-1;
  const p=u();
  if(type==='flight'){
    const part=u();
    if(part<.43) {
      const y=s(), r=.185*Math.sqrt(1-Math.pow(y,6))*(.78+.23*y);
      return [dx*r,1.78*y,dz*r];
    }
    if(part<.8) {
      const span=.1+1.76*p;
      return [side*span,.28-.78*p+s()*(.32-.235*p),dz*(.094-.066*p)-.025];
    }
    if(part<.9) return [side*(.06+.61*p),-1.19-.34*p+s()*(.16-.102*p),dz*.04];
    if(part<.94) return [s()*.034,-1.32-.23*p+s()*.18,p*.48];
    return [side*.69+dx*.105,.19+.27*s(),dz*.105-.16];
  }
  if(type==='eclipse'){
    if(i%3===0) {
      const z=s(),r=Math.cbrt(u())*.82, v=r*Math.sqrt(1-z*z);
      return [v*Math.cos(a),v*Math.sin(a),r*z];
    }
    const r=1.52+.41*dx;
    return [r*Math.cos(a),.38*r*Math.sin(a)+.12*dz,r*Math.sin(a)];
  }
  if(type==='spiral'){
    const r=p*1.8,theta=p*6.8+(i%3)*2.094+dx*.28;
    return [r*Math.cos(theta),r*Math.sin(theta)*.72,dz*(.35-.24*p)+r*Math.sin(theta)*.46];
  }
  const x=Math.sin(a)+2*Math.sin(2*a),y=Math.cos(a)-2*Math.cos(2*a);
  return [.55*x+dx*.23,.53*y+dz*.23,.6*Math.sin(3*a)+s()*.14];
};
