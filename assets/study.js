function startStudy(){
  'use strict';
  const canvas = document.querySelector('#study');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const W = 560, H = 320, tau = Math.PI * 2;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let mode = document.querySelector('[data-study][aria-pressed="true"]')?.dataset.study || 'web';
  let seed = 638491, time = 0, frame = 0, last = 0, pointer = null, visible = false;
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const noise = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(tau * random());

  // The three views share this illustrative slice, including each curved loop edge.
  const points = [
    [23,101], [80,60], [164,82], [205,32], [270,65], [343,47], [395,92], [469,53], [532,77],
    [46,181], [117,157], [187,173], [235,132], [303,157], [337,116], [437,146], [503,126],
    [11,226], [99,245], [154,213], [216,243], [288,208], [361,221], [404,183], [477,237], [554,211],
    [62,303], [176,300], [258,288], [336,271], [416,296], [509,271],
    [-18,48], [102,-6], [292,-15], [412,3], [585,138], [475,330], [305,342], [124,336],
    [159,33], [51,131], [302,93], [360,172], [457,187], [232,187], [197,262], [384,252]
  ];
  const loops = [
    [1,2,12,11,10,41], [2,3,4,42,12], [12,42,14,13,21,45,11],
    [14,6,15,23,43,13], [11,45,21,20,19], [23,44,24,47,22]
  ];
  const branches = [
    [32,0,1,33], [1,40,3], [0,41,9,10,19,18,9,17], [4,34], [4,5,14], [5,6,35],
    [6,7,8,16,15,44], [7,15], [16,36], [17,18,26], [18,46,27,39], [46,20,28,21,22,23],
    [22,43], [20,27], [28,29,22], [28,38], [29,47,30,37], [30,31,24,25], [44,16]
  ];
  const nodes = points.map(([x,y],i) => ({
    x,y, x0:x, y0:y, vx:0, vy:0, ax:0, ay:0,
    mass: [2,10,12,13,15,21,22,24].includes(i) ? 1.05 + random()*.45 : .25 + random()*.52
  }));
  const edges = new Map();
  const key = (i,j) => Math.min(i,j)*nodes.length + Math.max(i,j);
  function connect(i,j) {
    if (edges.has(key(i,j))) return;
    const a = nodes[i], b = nodes[j];
    const bend = noise()*.09, ripple = noise()*.04;
    const curve = t => Math.sin(Math.PI*t) * (bend + ripple*Math.cos(Math.PI*t) + .014*Math.sin(tau*2*t));
    const spine = Array.from({length:25}, (_,k) => curve(k/24));
    const density = (a.mass+b.mass)*.5;
    const count = Math.round(Math.hypot(b.x-a.x,b.y-a.y)*density*4.5);
    const grains = Array.from({length:count}, () => {
      const t = random();
      const side = random() < .62 ? 0 : (random()<.5 ? 1 : -1)*.09*Math.sin(t*Math.PI);
      const width = 1.4 + random()**3 * 12;
      return {t, u:curve(t)+side, x:noise()*width, y:noise()*width, r:.37 + random()**4*.92};
    });
    edges.set(key(i,j), {a,b,spine,grains,density});
  }
  for (const path of [...branches, ...loops.map(l => [...l,l[0]])]) {
    for (let k=1;k<path.length;k++) connect(path[k-1],path[k]);
  }
  for (const n of nodes) {
    n.halo = Array.from({length:Math.round(180*n.mass)}, () => {
      const spread = (1.4 + random()**2*19)*n.mass;
      return {x:noise()*spread,y:noise()*spread*.75,r:.38+random()**3*1.15};
    });
  }

  function advance(dt) {
    time += dt;
    const step = dt*30;
    nodes.forEach((n,i) => {
      n.ax = (n.x0 + 7*Math.sin(time*.36 + i*1.3) - n.x)*.029;
      n.ay = (n.y0 + 6*Math.cos(time*.29 + i*1.8) - n.y)*.029;
      if (pointer) {
        const x = pointer.x - n.x, y = pointer.y - n.y;
        const pull = .052*Math.max(0,1-Math.hypot(x,y)/133);
        n.ax += x*pull;
        n.ay += y*pull;
      }
    });
    for (const {a,b} of edges.values()) {
      const dx = ((b.x-b.x0)-(a.x-a.x0))*.0038;
      const dy = ((b.y-b.y0)-(a.y-a.y0))*.0038;
      a.ax += dx; b.ax -= dx; a.ay += dy; b.ay -= dy;
    }
    const damping = .865**step;
    for (const n of nodes) {
      n.vx = (n.vx+n.ax*step)*damping;
      n.vy = (n.vy+n.ay*step)*damping;
      n.x += n.vx*step; n.y += n.vy*step;
    }
  }

  function trace({a,b,spine}, start = a) {
    const dx = b.x-a.x, dy = b.y-a.y;
    for (let k=1; k<=24; k++) {
      const s = a === start ? k : 24-k;
      ctx.lineTo(a.x+dx*s/24-dy*spine[s],a.y+dy*s/24+dx*spine[s]);
    }
  }
  function dot(n,r,fill) {
    ctx.beginPath(); ctx.arc(n.x,n.y,r,0,tau);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    else ctx.stroke();
  }
  function render() {
    ctx.clearRect(0,0,W,H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = mode === 'web' ? 1 : .45;
    ctx.lineWidth = .55;
    for (const edge of edges.values()) {
      const {a,b,grains,density} = edge;
      const dx = b.x-a.x, dy = b.y-a.y;
      ctx.fillStyle = density > .75 ? '#9bcff497' : '#80afd277';
      for (const p of grains) {
        ctx.fillRect(a.x+dx*p.t-dy*p.u+p.x,a.y+dy*p.t+dx*p.u+p.y,p.r,p.r);
      }
      ctx.beginPath(); ctx.moveTo(a.x,a.y);
      trace(edge);
      ctx.strokeStyle = '#74b6e840'; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (mode === 'loops') {
      ctx.strokeStyle = '#efbc8bcc'; ctx.fillStyle = '#efbc8b0b'; ctx.lineWidth = 1.2;
      for (const path of loops) {
        ctx.beginPath();
        const start = nodes[path[0]];
        ctx.moveTo(start.x,start.y);
        path.forEach((i,k) => trace(edges.get(key(i,path[(k+1)%path.length])),nodes[i]));
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
    for (const n of nodes) {
      const r = 32*n.mass;
      const light = ctx.createRadialGradient(n.x,n.y,0,n.x,n.y,r);
      light.addColorStop(0,'#d2edffcb'); light.addColorStop(.16,'#559edb43');
      light.addColorStop(.44,'#2965b31a'); light.addColorStop(1,'#194c9300');
      dot(n,r,light);
      ctx.fillStyle = mode === 'loops' ? '#96bcdc55' : '#a0cfed8a';
      for (const p of n.halo) ctx.fillRect(n.x+p.x,n.y+p.y,p.r,p.r);
      dot(n,n.mass*1.75,'#ecfaff');
      if (mode === 'nodes') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = '#efbc8bd6'; ctx.lineWidth = 1;
        dot(n,4+n.mass*9); dot(n,n.mass*2.7,'#efbc8b');
        ctx.globalCompositeOperation = 'lighter';
      }
    }
    ctx.globalCompositeOperation = 'destination-in';
    for (const fade of fades) { ctx.fillStyle = fade; ctx.fillRect(0,0,W,H); }
    ctx.globalCompositeOperation = 'source-over';
  }
  const fades = [[W,0],[0,H]].map(([x,y]) => {
    const g = ctx.createLinearGradient(0,0,x,y);
    g.addColorStop(0,'transparent'); g.addColorStop(.12,'black');
    g.addColorStop(.88,'black'); g.addColorStop(1,'transparent');
    return g;
  });
  function resize() {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(2,devicePixelRatio || 1);
    if (!box.width || !box.height) return;
    canvas.width = Math.round(box.width*dpr);
    canvas.height = Math.round(box.height*dpr);
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    render();
  }
  const paused = () => document.hidden || motion.matches || document.documentElement.dataset.paused === 'true';
  function tick(now) {
    if (!last || now-last>=31) {
      advance(last ? Math.min(.05,(now-last)/1000) : 1/30);
      last = now; render();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0; pointer = null;
    if (visible && !paused()) frame = requestAnimationFrame(tick);
  }
  function location(event) {
    const box = canvas.getBoundingClientRect();
    return {x:(event.clientX-box.left)*W/box.width,y:(event.clientY-box.top)*H/box.height};
  }
  function scatter({x,y}) {
    if (paused()) return;
    pointer = null;
    for (const n of nodes) {
      const dx = n.x-x, dy = n.y-y, d = Math.hypot(dx,dy) || 1;
      const speed = 14*Math.max(0,1-d/292);
      n.vx += dx/d*speed; n.vy += dy/d*speed;
    }
  }
  canvas.addEventListener('pointermove', e => { if (!paused()) pointer = location(e); },{passive:true});
  for (const type of ['pointerleave','pointercancel','pointerup']) {
    canvas.addEventListener(type, () => { pointer = null; });
  }
  canvas.addEventListener('click', e => scatter(e.detail ? location(e) : {x:W/2,y:H/2}));
  canvas.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (!e.repeat) scatter({x:W/2,y:H/2});
  });
  document.querySelectorAll('[data-study]').forEach(button => button.addEventListener('click', () => {
    mode = button.dataset.study; render();
  }));
  document.addEventListener('motionchange',sync);
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',sync);
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize',resize);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas);
  } else { visible = true; sync(); }
}

(() => {
  const guide=document.querySelector('.web-guide');
  function show(){
    if(!guide.open)return;
    guide.removeEventListener('toggle',show);
    startStudy();
  }
  guide.addEventListener('toggle',show);
  show();
})();
