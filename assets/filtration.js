// Illustrative field only. Coordinates and densities are dimensionless.
const Filtration = (() => {
  'use strict';
  const w = 300, h = 240, n = w * h;
  const field = new Float64Array(n);
  const {floor, exp, sqrt, ceil, round, max:larger} = Math;
  let seed = 24783;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  // Interpolate independent displacements and filament widths on several scales.
  function noise(scale) {
    const nx = ceil(w / scale) + 1;
    const values = Float32Array.from({length: nx * (ceil(h / scale) + 1)}, () => 2*random()-1);
    return (x,y) => {
      const u = x / scale, v = y / scale;
      const i = floor(u) + nx * floor(v);
      const s = u - floor(u), t = v - floor(v);
      const a = s*s*(3-2*s), b = t*t*(3-2*t);
      return (1-b)*((1-a)*values[i] + a*values[i+1]) +
        b*((1-a)*values[i+nx] + a*values[i+nx+1]);
    };
  }
  const dx = noise(41), dy = noise(45), ex = noise(14), ey = noise(12);
  const strata = noise(53), strength = noise(24), width = noise(16), wisps = noise(6);
  const sites = [];
  while (sites.length < 85) {
    const x = random() * (w+36)-18, y = random() * (h+36)-18;
    if (sites.every(([a,b]) => (x-a)**2 + (y-b)**2 > 14**2)) sites.push([x,y]);
  }
  // Only sites that could be among the three nearest anywhere within a tile.
  const cells = new Map(), tile = 20;
  function neighbours(x,y) {
    const i=floor(x/tile), j=floor(y/tile), key=i+32*j;
    if (!cells.has(key)) {
      const distances=sites.map(([a,b])=>sqrt((a-(i+.5)*tile)**2+(b-(j+.5)*tile)**2));
      const radius=distances.slice().sort((a,b)=>a-b)[2]+sqrt(2)*tile;
      const near=sites.filter((s,k)=>distances[k]<=radius);
      cells.set(key,{X:near.map(s=>s[0]),Y:near.map(s=>s[1])});
    }
    return cells.get(key);
  }
  let sum = 0;
  for (let y=0, p=0; y<h; ++y) for (let x=0; x<w; ++x, ++p) {
    const u=x+9*dx(x,y)+2.5*ex(x,y), v=y+9*dy(x,y)+2.4*ey(x,y);
    const {X,Y}=neighbours(u,v);
    let d1=Infinity, d2=Infinity, d3=Infinity;
    for (let j=0; j<X.length; ++j) {
      const r=(u-X[j])**2 + (v-Y[j])**2;
      if (r<d1) { d3=d2; d2=d1; d1=r; }
      else if (r<d2) { d3=d2; d2=r; }
      else if (r<d3) d3=r;
    }
    const s = strata(x,y), a = strength(x,y), f = wisps(x,y);
    const gap = sqrt(d2)-sqrt(d1), junction = sqrt(d3)-sqrt(d1);
    const b = 3.7 + width(x,y) + .35*f;
    const ridge = exp(-gap*gap/(b*b));
    const halo = exp(-junction*junction/28);
    const contrast=larger(.08, 1+.69*s+.78*a+.12*f);
    const density = .32 + .20*s + .11*a + .02*f +
      (.20+.21*contrast)*exp(-gap*gap/100) + contrast*ridge + (.58+.22*a)*halo;
    field[p] = density;
    sum += density;
  }
  // Two separable binomial passes suppress pixel-scale pits along the ridges.
  const smoothed = new Float64Array(n);
  for (let k=0; k<2; k++) {
    for(let p=0;p<n;p++) smoothed[p]=(field[p]*2+field[p%w ? p-1 : p]+field[p%w===w-1 ? p : p+1])/4;
    for(let p=0;p<n;p++) field[p]=(smoothed[p]*2+smoothed[p<w ? p : p-w]+smoothed[p>=n-w ? p : p+w])/4;
  }
  let max = 0;
  // Grade the synthetic field in approximate 0.02 units, then renormalize.
  const levels = new Uint16Array(n);
  let total = 0;
  for (let p=0; p<n; ++p) {
    levels[p] = round(50*field[p]*n/sum);
    total += levels[p];
    if (levels[p] > max) max = levels[p];
  }
  const counts = new Uint32Array(max+1);
  for (let p=0; p<n; ++p) {
    ++counts[levels[p]];
    field[p] = levels[p] * n / total;
  }
  const thresholdMax = ceil(max * n / total * 10) / 10;

  // Alexander duality in the plane: holes of closed superlevel squares are
  // bounded 4-connected components of the strict sublevel complement.
  // Sweep the complement upwards, keeping the exterior older than any pixel.
  const pairs = [];
  const parent = new Int32Array(n+1).fill(-1);
  parent[n] = n;
  function find(p) {
    while (parent[p] !== p) {
      parent[p] = parent[parent[p]];
      p = parent[p];
    }
    return p;
  }
  function join(p, q, level) {
    if (parent[q] < 0) return;
    let a=find(p), b=find(q);
    if (a===b) return;
    // Keep the older minimum. Equal values use row-major order.
    if (b===n || (a!==n && (field[b]<field[a] || (field[b]===field[a] && b<a)))) {
      const t=a; a=b; b=t;
    }
    parent[b]=a;
    if (field[b]<level) pairs.push({birth:level, death:field[b], idx:b});
  }
  const order = new Uint32Array(n);
  for (let i=1; i<=max; ++i) counts[i] += counts[i-1];
  for (let p=n-1; p>=0; --p) order[--counts[levels[p]]]=p;
  for (const p of order) {
    parent[p]=p;
    const x=p%w, level=field[p];
    if (x===0 || x===w-1 || p<w || p>=n-w) join(p,n,level);
    if (x) join(p,p-1,level);
    if (x<w-1) join(p,p+1,level);
    if (p>=w) join(p,p-w,level);
    if (p<n-w) join(p,p+w,level);
  }
  pairs.sort((a,b)=>(b.birth-b.death)-(a.birth-a.death));

  // At equality, a square is in the foreground. Active intervals are (death,birth].
  const queue = new Uint32Array(n);
  function mask(theta) {
    const labels = new Int32Array(n);
    for (let i=0; i<n; ++i) labels[i] = field[i] >= theta ? -2 : -1;
    pairs.forEach(({birth,death,idx},id)=>{
      if (theta <= death || theta > birth) return;
      // Active holes cannot touch the boundary, so all four neighbours exist.
      let head=0, end=0;
      function push(p) {
        if (labels[p]===-1) { labels[p]=id; queue[end++]=p; }
      }
      push(idx);
      while (head<end) {
        const p=queue[head++];
        push(p-1); push(p+1); push(p-w); push(p+w);
      }
    });
    return labels;
  }
  return {w,h,field,pairs,thresholdMax,mask};
})();
