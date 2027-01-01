// One illustrative network, with an organic embedding and a layered embedding.
// The positions and weights are designed for this projection, not fitted to data.
function createSynapses() {
  'use strict';
  const {PI,sin,cos,max,min,exp,hypot}=Math, tau=2*PI;
  let seed=73913;
  const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const normal=()=>Math.sqrt(-2*Math.log(1-random()))*cos(tau*random());
  const lerp=(a,b,t)=>a+(b-a)*t;
  const columns=[
    [[-.77,-.32],[-.94,.04],[-.82,.31],[-.65,.55],[-.48,.76]],
    [[-.54,-.55],[-.49,-.265],[-.61,.079],[-.355,.28],[-.20,.535],[-.105,.82]],
    [[-.295,-.73],[-.185,-.40],[-.078,-.017],[.04,.236],[.198,.437],[.30,.72]],
    [[.082,-.765],[.204,-.484],[.335,-.221],[.493,.04],[.57,.375]],
    [[.426,-.723],[.64,-.50],[.831,-.178],[.764,.235]]
  ];
  const nodes=[], edges=[];
  const layers=columns.map((column,l)=>column.map(([x,y],j)=>{
    const id=nodes.length, hero=id===13;
    const size=hero?1.67:[2,7,8,15,19,20,23].includes(id)?1.17:.53+.36*random();
    const z=hero?.24:.38*(random()-.5);
    const node={id,l,j,web:[x,y,z],layer:[(l-2)*.421,(j-(column.length-1)*.5)*.279,0],
      size,warm:l>2?.35+.65*random():j>=4?.45*random():.06*random(),links:[]};
    nodes.push(node);
    return node;
  }));
  // Fan-in may be shared. Every output has a path from the input layer.
  const wiring=[
    [[0,1,2],[0,2,3],[1,2,3,4],[2,3,4,5],[3,4,5]],
    [[0,1,2],[0,1,2,3],[0,1,2,4],[1,2,3,4],[2,3,4,5],[3,4,5]],
    [[0,1,2],[0,1,2,3],[0,1,2,3,4],[1,2,3,4],[2,3,4],[2,3,4]],
    [[0,1,2],[0,1,2,3],[0,1,2,3],[1,2,3],[2,3]]
  ];
  wiring.forEach((rows,l)=>rows.forEach((targets,j)=>targets.forEach(k=>{
    const a=layers[l][j],b=layers[l+1][k], d=hypot(a.web[0]-b.web[0],a.web[1]-b.web[1]);
    const strength=exp(-(((a.layer[1]-b.layer[1])*2.75)**2));
    const weight=.12+.24*random()+.77*strength;
    const bend=d*(.09+.23*random())*(random()<.5?-1:1);
    const edge={id:nodes.length+edges.length,a,b,weight,forwardWeight:max(.025,weight-.31*(1-strength)),bend,phase:random()*tau,twist:random()-.5,
      depth:(random()-.5)*.4,d,importance:(.29+.71*weight)*(.83+random()*.3)};
    a.links.push(edge);b.links.push(edge);edges.push(edge);
  })));
  const count=nodes.length+edges.length;
  const state=new Float32Array(count*4);
  const lamps=new Float32Array(count), levels=new Float32Array(nodes.length);
  const hops=new Int8Array(nodes.length), sourceLayer=layers[0];
  const displayNodes=nodes.map(()=>[0,0]);
  const other=(e,n)=>e.a===n?e.b:e.a;
  // Distribute more dust along the thickest fibres and around a few large somata.
  const pool=(arr,w)=>arr.flatMap(x=>Array(Math.max(1,Math.round(8*w(x)))).fill(x));
  const axons=pool(edges,e=>e.importance*e.d);
  const centres=pool(nodes,n=>n.size**1.8);
  const sample=arr=>arr[Math.floor(random()*arr.length)];
  const branches=nodes.flatMap(n=>Array.from({length:Math.round(n.size*9)},(_,j)=>{
    const a=.8*Math.atan2(n.web[1],n.web[0])+j*2.4+random()*.5;
    return {n,angle:a,len:(.047+.24*random()**2)*n.size,curve:random()-.5,phase:random()*tau};
  }));
  // For each grain store its position in both views, the ID of its conductor,
  // its distance along that path and its material. The spectrum is independent.
  function embed(v,o,attr,k,marker) {
    attr[k]=-1;
    if(marker<0&&random()<.20)return; // distant stellar envelope
    const r=random();
    if(marker<0 && r<.68) {
      const e=sample(axons),{a,b}=e,t=random(),s=sin(PI*t),strand=(random()*6|0)-2.5;
      const jitter=normal()*(.0013+.013*random()**4);
      const cross=s*(e.bend*(1+.59*cos(PI*t+e.phase))+.012*strand*sin(t*5+e.phase)+
        .003*cos(23*t+e.phase)) + jitter;
      v[o]=lerp(a.web[0],b.web[0],t)-cross*(b.web[1]-a.web[1])/e.d;
      v[o+1]=lerp(a.web[1],b.web[1],t)+cross*(b.web[0]-a.web[0])/e.d;
      v[o+2]=lerp(a.web[2],b.web[2],t)+e.depth*s+jitter;
      const f=t*t*(3-2*t);
      v[o+3]=lerp(a.layer[0],b.layer[0],t);
      v[o+4]=lerp(a.layer[1],b.layer[1],.53*t+.47*f)+jitter*.56+.0018*strand*s;
      v[o+5]=s*e.twist*.105;
      attr[k]=e.id;attr[k+1]=t;attr[k+2]=1;
      attr[k+3]=lerp(a.warm,b.warm,t)*.76;
      attr[k+4]=e.importance;
    } else {
      const twig=marker<0&&r<.83?sample(branches):null;
      const n=marker>=0?nodes[marker]:twig?twig.n:sample(centres);
      const origin=marker>=0;
      let a=tau*random(),u=random(),depth=normal()*.014;
      let rad=(.008+.054*random()**3)*n.size, kind=2;
      if(twig) {
        const fork=u>.44?(u-.44)*(random()*3|0)*.24:0;
        a=twig.angle+twig.curve*u+.102*sin(7*u+twig.phase)+fork;
        rad=u*twig.len+normal()*.0016;
        depth=twig.curve*rad+normal()*.002;
        kind=3;
      } else if(origin){rad=depth=0;kind=4}
      const radius=origin?0:twig?.034+u*.048:.027+normal()*.0015;
      v[o]=n.web[0]+rad*cos(a);v[o+1]=n.web[1]+rad*sin(a);v[o+2]=n.web[2]+depth;
      v[o+3]=n.layer[0]+radius*cos(a);v[o+4]=n.layer[1]+radius*sin(a);
      v[o+5]=origin?0:.01*normal();
      attr[k]=n.id;attr[k+1]=u;attr[k+2]=kind;attr[k+3]=n.warm;attr[k+4]=n.size;
    }
  }

  // A wave traverses the undirected web by hop count. In the ordered view
  // only forward edges conduct, computing a sparse rectified tanh network.
  let launch=0, duration=.46, next=0, selected=-1, turn=0, layered=false;
  function fire(source,t,forward,manual){
    layered=forward;
    launch=t; duration=manual?.405:.525;
    next=t+(manual?(forward?7:4.15):forward?4.08:3.28);
    selected=source.id;
    hops.fill(-1);levels.fill(0);
    levels[selected]=1;hops[selected]=0;
    let front=[source], step=0;
    while(front.length) {
      const following=[];
      for(const n of front)for(const e of n.links){
        if(forward&&n===e.b)continue;
        const v=other(e,n);
        if(hops[v.id]<0){hops[v.id]=step+1;following.push(v)}
        if(hops[v.id]===step+1)levels[v.id]+=levels[n.id]*(forward?e.forwardWeight:e.weight);
      }
      for(const n of following){
        const input=levels[n.id];
        levels[n.id]=Math.tanh(max(0,forward?1.18*input-.28:1.32*input-.05));
      }
      front=following;step++;
    }
  }
  function auto(t,forward){
    const id=forward?[2,0,4,1,3][turn%5]:[13,2,23,8,19,4,17][turn%7];
    fire(nodes[id],t,forward,false);turn++;
  }
  function closest(x,y,forward){
    let best=Infinity,nearest;
    for(const n of forward?sourceLayer:nodes){
      const p=displayNodes[n.id];
      const d=forward?Math.abs(y-p[1]):hypot(x-p[0],y-p[1]);
      if(d<best){best=d;nearest=n}
    }
    return [nearest,best];
  }
  function trigger(x,y,time,forward,key){
    if(key){
      const choices=forward?sourceLayer:nodes;
      fire(choices[(selected+1)%choices.length],time,forward,true);
      return;
    }
    fire(closest(x,y,forward)[0],time,forward,true);
  }
  // Timings are in synaptic hops. Light carried by an edge reaches its far
  // endpoint on the exact frame on which the receiving cell is activated.
  function update(t,dt,forward,active,x,y,project,still){
    for(const n of nodes)project(n,displayNodes[n.id]);
    if(selected<0)auto(t-.71,forward);
    else if(forward!==layered)auto(t+(still?(forward?-2.35:-.71):forward?1.15:.37),forward);
    else if(t>=next)auto(t,forward);
    const [pick,dist]=closest(x,y,forward);
    const hover=active&&dist<(forward?.16:.235)&&(!forward||Math.abs(x)<1.15)?pick.id:-1;
    const age=(t-launch)/duration;
    const fade=1-exp(-dt*11);
    for(const n of nodes){
      const i=n.id*4,delta=age-hops[n.id];
      const sustain=forward?(n.l===4?.93:n.l===0?.8:.41):0;
      const lit=levels[n.id]*(delta<0?0:sustain+(1-sustain)*exp(-1.72*delta));
      lamps[n.id]+=((hover===n.id?1:0)-lamps[n.id])*fade;
      state[i]=delta;
      state[i+1]=lit;
      state[i+2]=n.id===selected?1:0;
      state[i+3]=lamps[n.id];
    }
    for(const e of edges){
      const i=e.id*4,reverse=!forward&&hops[e.a.id]>hops[e.b.id];
      const n=reverse?e.b:e.a;
      state[i]=age-hops[n.id];
      state[i+1]=min(1,(forward?e.forwardWeight:e.weight)*levels[n.id]);
      state[i+2]=Number(reverse);
      state[i+3]=max(lamps[e.a.id],lamps[e.b.id]);
    }
  }
  return {positions:nodes.length,count,state,embed,update,trigger};
}

;
whenNear(document.getElementById('ai'), () => {
  'use strict';
  const sky = document.getElementById('sky');
  const hero = document.getElementById('ai');
  const backdrop = document.createElement('canvas');
  backdrop.id = 'firmament';
  backdrop.setAttribute('aria-hidden','true');
  sky.before(backdrop);
  const bg = backdrop.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const { PI, cos, sin, sqrt, pow } = Math, tau = 2*PI;
  let seed = 971234;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const norm = () => sqrt(-2 * Math.log(1-rand())) * cos(tau*rand());
  const cap = n => Math.min(1,Math.max(0,n));
  let width, height, centerX, centerY, scale, dpr, narrow;
  const gl = sky.getContext('webgl', {alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
  const N = gl ? 208000 : 49000;
  // Three embeddings of the same grains. Each filament narrows at common knots.
  const vector = new Float32Array(N*13);
  const net=createSynapses();
  const path=new Float32Array(N*5);
  const ribbons = Array.from({length:148}, (_,j) => ({
    angle:rand()*tau, phase:rand()*tau, depth:rand(), orbit:rand()*2-1,
    thick:.002+pow(rand(),3)*.021, freq:1+Math.floor(4*rand()), warmth:rand(),
    radius:.2+.85*rand(), group:j%7, bend:rand()-.5
  }));
  function construct() {
    for (let j=0, o=0; j<N; ++j) {
      const r = ribbons[j%ribbons.length], u=rand(), t=tau*u, k=r.angle;
      const dust=j%9===0, orbit=j%39===0, star=j%317===0, spark=j%3599===0;
      const spread = dust ? .045 + rand()**3*.16 : r.thick*(.7+rand());
      const sx=norm()*spread, sy=norm()*spread, sz=norm()*spread;
      const clump=.092*sin(3*t+.9)+.041*sin(5*t+.38);
      const shell=(.245+.118*cos(3*t+1.3)+.055*sin(5*t-.6))*r.radius;
      const a=k+2*t+.33*sin(3*t+k)+.16*sin(r.freq*t+r.phase);
      const ray = .855 + clump + shell*(cos(a)+.14*cos(3*a+.7*tau)) + r.orbit*.028;
      let x=ray*cos(t) + .081*cos(2*t+1.8)+.086*sin(3*t+.3),
          y=(.73*ray+.085*sin(t+1.2))*sin(t)+.15*cos(2*t-.5)+.045*sin(4*t+k*.05),
          z=shell*sin(a)+.25*sin(2*t+.3)+.11*cos(t);
      // Long strands braid across the central void at different depths.
      if (r.group===0 || r.group===1) {
        const v=(r.group===0?1:-1), p= .072*r.orbit+.114*cos(2*t+k);
        x=.97*cos(t)+.063*cos(3*t+.85)+p*cos(t);
        y=.45*sin(t)+v*.29*sin(2*t-.5)+.19*cos(t+1.15)+p*sin(2*t);
        z=.36*cos(2*t-.8)+.07*sin(a);
      }
      if (orbit) {
        const i=Math.floor(j/39)%3;
        x=(1.18+.14*i)*cos(t);
        y=(.40+.04*i)*sin(t)+(.29-.3*i)*cos(t);
        z=.36*sin(t);
      }
      if (j%13===4 && !orbit) {
        const v=j%6, d=rand(), start=-.92+.07*v, e=(.006+.006*v)*norm();
        x=start+d*(.93-start);
        y=.25-.097*v+.075*sin(d*5.3+v*.7)+.15*cos(4.35*d+v*.33)+e;
        z=.08+.18*sin(v*1.2+5*d)+e;
      }
      const wobble = .006*sin(31*t+k)*sin(14*t-k);
      const rot=-.51, q=orbit?.02:1;
      vector[o++] = x*cos(rot) - y*sin(rot) + (sx+wobble)*q;
      vector[o++] = x*sin(rot) + y*cos(rot) + sy*q;
      vector[o++] = z + sz*q;
      // Reserve the second position for each grain's layered projection.
      o+=3;
      // A bank of travelling waves, ordered in depth.
      const s=2*u-1, env=.9-.4*s*s, f=r.orbit;
      vector[o++]=1.38*s+.1*f+sx;
      vector[o++]=(-.17*s+.34*sin(5.45*s+f*3.12)+.21*cos(9*s+f*2.8)+.08*cos(s*14-r.depth*3))*env+.24*f+sy;
      vector[o++]=f*.53+.22*sin(6*s+r.angle)+sz;
      const c= .62*cos(t-1.34)+.37*r.warmth+.055*norm()+.13;
      vector[o++]=orbit?.82:cap((c-.55)*2.2);
      vector[o++]=spark?5.6+rand()*4.9:star?1.8+rand()*2.2:dust?.54+rand()*.99:.55+rand()**3*1.15;
      vector[o++]=star?1:orbit?.54:dust?.23+.37*rand():.19+rand()**2*.75;
      vector[o++]=rand()*tau;
      net.embed(vector,o-13,path,j*5, j<net.positions ? j : -1);
    }
  }
  construct();
  function firmament(){
    seed=713192;
    bg.setTransform(dpr,0,0,dpr,0,0);
    bg.clearRect(0,0,width,height);
    const veil = (x,y,w,h,color)=>{
      bg.save();
      bg.translate(x,y); bg.rotate(-.43); bg.scale(w,h);
      const g=bg.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,color); g.addColorStop(1,'rgba(0,0,0,0)');
      bg.fillStyle=g; bg.fillRect(-1,-1,2,2); bg.restore();
    };
    veil(centerX,centerY,scale*1.56,scale*1.08,'rgba(22,50,100,.46)');
    veil(centerX+scale*.31,centerY+scale*.29,scale*.76,scale*.35,'rgba(133,66,43,.19)');
    for(let i=0; i<Math.min(5800,width*height*.0034); i++){
      const x=rand()*width,y=rand()*height;
      const size=.14+rand()**6*.81, bright=i%223===0;
      const a=(.19+rand()*.53)*(narrow&&y<centerY-scale||!narrow&&x<width*.39?.56:1);
      const hue=rand()<.18?'245,200,149':'186,212,252';
      if(bright) {
        const glow=bg.createRadialGradient(x,y,0,x,y,8);
        glow.addColorStop(0,'rgba('+hue+',.25)');glow.addColorStop(.32,'rgba('+hue+',.045)');glow.addColorStop(1,'rgba('+hue+',0)');
        bg.fillStyle=glow;bg.fillRect(x-10,y-10,20,20);
      }
      bg.fillStyle='rgba('+hue+','+a+')';
      bg.beginPath();bg.arc(x,y,bright?1.1:size,0,tau);bg.fill();
    }
  }
  const vertex = `
    precision highp float;
    attribute vec3 web, layer, wave;
    attribute vec4 fibre;
    attribute float weight;
    uniform vec4 signal[${net.count}];
    attribute vec4 grain;
    uniform vec2 viewport, origin, pointer, impact, tilt;
    uniform vec3 blend;
    uniform vec4 harmony;
    uniform float zoom, pixel, t, intensity, age, level, cursor;
    varying vec3 color;
    varying float gain, sparkle,core;
    void main(){
      float kind=fibre.z;
      float neural=1.-blend.z;
      vec3 p = web*blend.x + layer*blend.y + wave*blend.z;
      if(fibre.x<0.)p=web*neural+wave*blend.z;
      float drift=1.-.94*blend.y;
      float rx=(.1*sin(t*.2)+tilt.y)*drift;
      float ry=(.13*sin(t*.19)+tilt.x)*drift;
      p.yz = mat2(cos(rx),sin(rx),-sin(rx),cos(rx))*p.yz;
      p.xz = mat2(cos(ry),sin(ry),-sin(ry),cos(ry))*p.xz;
      float spin=.06*sin(t*.27)*drift;
      p.xy=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p.xy;
      p.xy+=.026*drift*vec2(sin(p.y*5.+p.z*4.+t*.41),cos(p.x*4.+p.z*6.-t*.35));
      // The hero shares the chapter's analyser. Preserve the wavelength
      // sweep while the entire packet responds to bass and upper voices.
      p.xy*=1.+blend.z*.105*harmony.x;
      p.y+=blend.z*((.19+.115*harmony.y)*sin(p.x*6.+t*1.64+p.z*7.)
         +.086*harmony.y*cos(p.x*10.+harmony.w*4.+p.z*4.));
      float sweep=level*blend.z*exp(-pow(abs(p.x-cursor)*6.,2.));
      p.y+=sweep*.095*sin(p.x*9.-t*4.+p.z*7.);
      float lens=3.9/(3.9-p.z);
      vec2 screen=p.xy*lens;
      vec2 v=pointer-screen;
      float warp=intensity*exp(-dot(v,v)*5.)*(1.-.84*blend.y);
      screen+=warp*(v*.69+vec2(-v.y,v.x)*.32);
      vec2 dist=screen-impact;
      float d=length(dist);
      float burst=exp(-age*2.3)*(1.-exp(-age*15.))*(1.-.79*blend.y);
      float dispersion=mix(1.,.13,neural*step(.5,kind));
      screen+=dist/(.03+d)*burst*(.27+dispersion*(.09+.31*sin(grain.w))) * exp(-d*d*1.13);
      screen+=vec2(cos(grain.w),sin(grain.w))*burst*.1*dispersion;
      vec2 xy=origin+screen*zoom;
      gl_Position=vec4((xy/viewport*2.-1.)*vec2(1.,-1.),0.,1.);
      float lum=grain.z*(.86+.13*sin(t*1.4+grain.w))*(1.+warp*.27);
      lum*=1.+blend.z*(.36*harmony.y+.44*harmony.z);
      float point=grain.y*pixel*clamp(zoom/335.,.80,1.32)*lens;
      sparkle=step(4.5,grain.y);
      gl_PointSize=max(1.,point*(1.52+sparkle*2.9));
      vec3 blue=mix(vec3(.105,.28,.73),vec3(.66,.88,1.),smoothstep(-.32,.54,p.z+.17*sin(6.*web.x)));
      vec3 gold=mix(vec3(.88,.32,.079),vec3(1.,.68,.32),smoothstep(-.5,.5,p.z));
      vec3 rgb=mix(blue,gold,grain.x);
      rgb=mix(rgb, vec3(1.,.97,.9),smoothstep(1.48,3.6,grain.y)*.72);
      gain=lum*(1.+sweep*1.8)*(.67+.36*grain.y)*mix(.86,1.,smoothstep(-.5,.5,p.z));
      core=0.;
      if(fibre.x<0.){
        gain*=1.-.19*blend.x-.82*blend.y;
      }else if(neural>.001){
        vec4 info=signal[int(fibre.x)];
        float delay=info.x, strength=info.y, focus=info.w;
        float heat=fibre.w*(1.-.93*blend.y);
        float energy=strength;
        float size=clamp(zoom/330.,.66,1.4);
        // A packet of light with a pinpoint head and a decaying tail.
        if(kind<1.5){
          float delta=delay-mix(fibre.y,1.-fibre.y,info.z);
          float wavefront=exp(-220.*delta*delta);
          float hold=.37*blend.y;
          float trail=(hold+(1.-hold)*exp(-max(0.,delta)*2.8))*smoothstep(-.035,.05,delta);
          energy=strength*(wavefront*.86+.71*trail);
          heat=mix(heat,1.,clamp(energy*(2.4+3.2*blend.y),0.,1.));
          float edge=sin(fibre.y*3.14159);
          float bright=.22+.39*weight+energy*(.77+edge*.86+blend.y*1.27)+focus*.48;
          bright*=1.-.51*blend.y;
          gain=mix(gain,bright*(.47+.62*grain.z),neural);
          gl_PointSize=mix(gl_PointSize,(1.05+min(1.4,grain.y)*.77+energy*(.67+edge*.57+.65*blend.y)+focus*.41)*pixel*size,neural);
        }else if(kind<3.5){
          float dendrite=step(2.5,kind);
          float fade=1.-dendrite*fibre.y*.88;
          float bright=mix(.205,.16,dendrite)+.16*energy+focus*.13;
          bright*=mix(1.,mix(.083,.27,dendrite),blend.y);
          gain=mix(gain,bright*(.48+grain.z)*fade,neural);
          gl_PointSize=mix(gl_PointSize,pixel*size*(1.24+grain.y*.49+energy*.75),neural);
          heat=mix(heat,1.,min(1.,energy+focus*.55));
        }else{
          core=neural;
          float source=info.z*blend.y;
          float diameter=mix(67.*weight,39.,blend.y);
          energy+=.25*source;
          gl_PointSize=mix(gl_PointSize,diameter*pixel*size*(1.+energy*(.51+.48*blend.y)+focus*.31),neural);
          gain=mix(gain,1.12-.14*blend.y+energy*1.58+focus*.77,neural);
          heat=mix(heat,1.,min(1.,energy*(1.45+blend.y)+focus));
        }
        sparkle*=1.-neural;
        vec3 cold=mix(vec3(.085,.26,.89),vec3(.39,.86,1.),clamp(.64+p.z*1.5+.19*sin(grain.w),0.,1.));
        vec3 fire=mix(vec3(.94,.33,.082),vec3(1.,.67,.255),min(1.,.62+energy));
        vec3 light=mix(cold,fire,heat);
        rgb=mix(rgb,mix(light,vec3(1.,.967,.84),min(.45,energy*.32)),neural);
      }
      color=rgb;
    }`;
  const fragment=`
    precision mediump float;
    varying vec3 color;
    varying float gain,sparkle,core;
    void main(){
      vec2 p=abs((gl_PointCoord-.5)*2.);
      float d=length(p);
      float light=exp(-d*d*4.9)*.91;
      if(sparkle>.5) {
        light=.092*exp(-d*d*4.)+exp(-d*d*155.);
        light+=max(0.,1.-d)*.24*exp(-min(p.x,p.y)*72.);
      }
      vec3 rgb=light*color*gain;
      if(core>.001){
        float body=exp(-d*d*310.);
        float halo=.165*exp(-d*d*5.)+.44*exp(-d*d*38.);
        float flare=exp(-min(p.x,p.y)*110.)*max(0.,1.-d)*.57;
        rgb=mix(rgb,gain*(color*(halo+flare)+vec3(1.,.96,.9)*body),core);
      }
      gl_FragColor=vec4(rgb,1.);
    }`;
  let uniforms={},fallback;
  function setup(){
    const program=gl.createProgram();
    for(const [kind,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,code);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    for(const key of 'viewport origin pointer impact tilt blend zoom pixel t intensity age level cursor harmony'.split(' ')) uniforms[key]=gl.getUniformLocation(program,key);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vector,gl.STATIC_DRAW);
    for(const [i,name] of ['web','layer','wave','grain'].entries()){
      const attribute=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(attribute);
      gl.vertexAttribPointer(attribute,i===3?4:3,gl.FLOAT,false,52,i*12);
    }
    uniforms.signal=gl.getUniformLocation(program,'signal[0]');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,path,gl.STATIC_DRAW);
    for(const [i,name] of ['fibre','weight'].entries()){
      const loc=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,i?1:4,gl.FLOAT,false,20,i*16);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.clearColor(0,0,0,1);
  }
  if (gl){
    sky.style.mixBlendMode='screen';
    setup();
    sky.addEventListener('webglcontextlost',e=>{ e.preventDefault(); stop(); });
    sky.addEventListener('webglcontextrestored',()=>{setup();resize();sync()});
  }else fallback=sky.getContext('2d');
  let time=0, last=0, frame=0, inView=true, mode=Number(hero.dataset.projection||0);
  hero.dataset.layers=String(mode===1);
  let px=0,py=0,tx=0,ty=0,cx=0,cy=0,age=20,tiltX=0,tiltY=0,intensity=0,active=false;
  let mix=[0,1,2].map(i=>Number(i===mode)),start=mix.slice(),transition=1;
  const track=document.getElementById('track');
  const silence=new Float32Array(4);
  let harmony=silence;
  const stopped=()=>document.documentElement.dataset.paused==='true'||reduce.matches;
  // Hit testing and the Canvas fallback follow the same camera as the shader.
  let rx,ry,spin,drift,burst;
  function camera(){
    drift=1-.94*mix[1];
    rx=(.1*sin(time*.2)+tiltY)*drift;
    ry=(.13*sin(time*.19)+tiltX)*drift;
    spin=.06*sin(time*.27)*drift;
    burst=Math.exp(-age*2.3)*(1-Math.exp(-age*15))*(1-.79*mix[1]);
  }
  function project(x,y,z,out,dispersion=0,w=0){
    [y,z]=[y*cos(rx)-z*sin(rx),y*sin(rx)+z*cos(rx)];
    [x,z]=[x*cos(ry)-z*sin(ry),x*sin(ry)+z*cos(ry)];
    [x,y]=[x*cos(spin)-y*sin(spin),x*sin(spin)+y*cos(spin)];
    const lens=3.9/(3.9-z);
    const off=.026*drift*cos(x*4+z*6-time*.35);
    x+=.026*drift*sin(y*5+z*4+time*.41);
    y+=off;
    const swell=1+mix[2]*.105*harmony[0];
    x*=swell;y*=swell;
    y+=mix[2]*((.19+.115*harmony[1])*sin(x*6+time*1.64+z*7)+.086*harmony[1]*cos(x*10+harmony[3]*4+z*4));
    x*=lens;y*=lens;
    const dx=px-x,dy=py-y,warp=intensity*Math.exp(-(dx*dx+dy*dy)*5)*(1-.84*mix[1]);
    x+=warp*(dx*.69-dy*.32);y+=warp*(dy*.69+dx*.32);
    const d=sqrt((x-cx)**2+(y-cy)**2);
    const force=burst*(.27+dispersion*(.09+.31*sin(w)))*Math.exp(-d*d*1.13)/(.03+d);
    out[0]=x+(x-cx)*force+cos(w)*burst*.1*dispersion;
    out[1]=y+(y-cy)*force+sin(w)*burst*.1*dispersion;
  }
  function locateNode(n,out){
    const f=mix[1];
    project(n.web[0]*(1-f)+n.layer[0]*f,n.web[1]*(1-f)+n.layer[1]*f,n.web[2]*(1-f),out);
  }
  function paint2D(){
    const c=fallback,p=[0,0],q=mix[2],s=Math.max(.63,Math.min(1.4,scale/330));
    c.setTransform(dpr,0,0,dpr,0,0);
    c.clearRect(0,0,width,height);
    c.globalCompositeOperation='lighter';
    for(let j=N-1;j>=0;--j){
      const o=j*13,k=j*5,id=path[k],kind=path[k+2],f=id<0?0:mix[1];
      const g=1-f-q;
      project(vector[o]*g+vector[o+3]*f+vector[o+6]*q,
        vector[o+1]*g+vector[o+4]*f+vector[o+7]*q,
        vector[o+2]*g+vector[o+5]*f+vector[o+8]*q,p,id<0?1:.13+.87*q,vector[o+12]);
      let x=centerX+p[0]*scale,y=centerY+p[1]*scale;
      if(x<0||x>width||y<0||y>height)continue;
      let size=vector[o+10],brightness=vector[o+11]*.92,warm=vector[o+9];
      if(id<0){
        brightness*=1-.82*mix[1];
        size=Math.min(size,1.85);
      }
      else if(q<.999){
        const i=id*4,st=net.state;
        const d=st[i]-(st[i+2]?1-path[k+1]:path[k+1]);
        const energy=st[i+1]*(kind===1?Math.exp(-180*d*d)+(d>0?.3*f+.6*Math.exp(-3*d):0):1);
        const focus=st[i+3];
        warm=q*warm+(1-q)*(path[k+3]*(1-.93*f)+energy*(1+f*2.3)+.6*focus);
        if(kind===4){
          const radius=s*(1+energy*(.55+f*.47)+focus*.32)*(32*path[k+4]*(1-f)+f*21);
          const g=c.createRadialGradient(x,y,0,x,y,radius);
          const hue=warm>.52?'255,173,74':'78,176,255';
          g.addColorStop(0,'#fff');g.addColorStop(.065,'#fff4ef');
          g.addColorStop(.14,'rgba('+hue+',.7)');g.addColorStop(.35,'rgba('+hue+',.18)');g.addColorStop(1,'rgba('+hue+',0)');
          c.globalAlpha=1-q;c.fillStyle=g;c.fillRect(x-radius,y-radius,radius*2,radius*2);
        }
        const light=kind===1?.23+.33*path[k+4]+energy*1.1+focus*.4:.21+energy*.43+focus*.27;
        brightness=q*brightness+(1-q)*light*(1-f*(kind===1?.38:.87));
        size=q*size+(1-q)*s*((kind===1?1.28:1.06)+1.15*energy);
      }
      c.fillStyle=warm>.55?'#ffb666':warm>.27?'#c6daff':'#559afa';
      c.globalAlpha=cap(brightness*(1+q*(.36*harmony[1]+.44*harmony[2])));
      c.fillRect(x-size/2,y-size/2,size,size);
    }
  }
  function paint(dt=0){
    harmony=mix[2]>.001&&!stopped()?nocturne.read().bands:silence;
    camera();
    if(mix[2]<1)net.update(time,dt,mode===1,active,tx,ty,locateNode,stopped());
    if(!gl){paint2D();return}
    const a=uniforms;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(a.viewport,width,height);gl.uniform2f(a.origin,centerX,centerY);
    gl.uniform2f(a.pointer,px,py);gl.uniform2f(a.impact,cx,cy);
    gl.uniform2f(a.tilt,tiltX,tiltY);gl.uniform3fv(a.blend,mix);
    gl.uniform1f(a.zoom,scale);gl.uniform1f(a.pixel,dpr);
    gl.uniform1f(a.age,age);gl.uniform1f(a.intensity,intensity);
    gl.uniform1f(a.t,time);const progress=track.currentTime/20;
    const flux=spectrum.flux[Math.round(progress*(spectrum.flux.length-1))];
    const energy=cap(Math.log1p(Math.max(0,flux)/9)/2.7);
    gl.uniform1f(a.cursor,2.76*progress-1.38);
    gl.uniform1f(a.level,track.paused||stopped()?0:.28+energy*1.45);
    gl.uniform4fv(a.harmony,harmony);
    gl.uniform4fv(a.signal,net.state);
    gl.drawArrays(gl.POINTS,0,N);
  }
  function resize(){
    const rect=sky.getBoundingClientRect();
    width=rect.width;height=rect.height;dpr=Math.min(devicePixelRatio||1,2);narrow=width<=700;
    const y0=document.querySelector('.intro').getBoundingClientRect().bottom-rect.top;
    const y1=document.querySelector('.controls').getBoundingClientRect().bottom-rect.top-83;
    centerX=width*(narrow?.507:width<=800?.762:.732);
    centerY=narrow?(y0+y1)*.5:height*.485;
    scale=narrow?Math.min(width*.452,(y1-y0)*.49):Math.min(width*(width<=800?.222:.256),height*.428);
    const annotations=document.getElementById('layer-labels');
    annotations.style.left=centerX+'px';
    annotations.style.top=(centerY+scale*.804)+'px';
    annotations.style.width=scale*1.684+'px';
    for(const el of [sky,backdrop]){
      el.width=Math.round(width*dpr);
      el.height=Math.round(height*dpr);
    }
    if(gl)gl.viewport(0,0,sky.width,sky.height);
    firmament();paint();
  }
  function tick(now){
    frame=0;
    if(!last||now-last>=(gl?22:32)){
      const dt=last?Math.min(.08,(now-last)/1000):.025;last=now;
      age+=dt;time+=dt;
      const move=1-Math.exp(-dt*7);
      px+=(tx-px)*move;py+=(ty-py)*move;
      intensity+=((active?1:0)-intensity)*move;
      tiltX+=((active?-.19*Math.tanh(tx):0)-tiltX)*dt*3;
      tiltY+=((active?.22*Math.tanh(ty):0)-tiltY)*dt*3;
      if(transition<1){
        transition=Math.min(1,transition+dt/1.28);
        const f=transition**2*(3-2*transition);
        mix=start.map((v,i)=>v*(1-f)+(i===mode?f:0));
      }
      paint(dt);
    }
    frame=requestAnimationFrame(tick);
  }
  function stop(){cancelAnimationFrame(frame);frame=last=0}
  function sync(){
    stop();
    if(stopped()){
      active=false;
      if(transition<1){transition=1;mix=[0,1,2].map(i=>Number(i===mode));paint()}
    }else if(!document.hidden&&inView)frame=requestAnimationFrame(tick);
  }
  function position(e){
    const rect=sky.getBoundingClientRect();
    tx=(e.clientX-rect.left-centerX)/scale;ty=(e.clientY-rect.top-centerY)/scale;
  }
  function scatter(e){
    if(stopped())return;
    if(e){position(e);cx=tx;cy=ty}else{cx=cy=0}
    if(mode<2)net.trigger(cx,cy,time,mode===1,!e);
    age=0;active=false;
  }
  hero.addEventListener('pointermove',e=>{
    if(stopped())return;
    position(e);active=!e.target.closest('button,a');
  },{passive:true});
  for(const key of ['pointerleave','pointercancel','pointerup'])hero.addEventListener(key,()=>{active=false});
  sky.addEventListener('click',e=>scatter(e));
  sky.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)scatter()}
  });
  document.addEventListener('projection',e=>{
    if(e.detail===mode)return;
    mode=e.detail;start=mix.slice();transition=0;
    age=20;active=false;
    hero.dataset.layers=String(mode===1);
    if(stopped()){transition=1;mix=[0,1,2].map(i=>Number(i===mode));paint()}
  });
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('motionchange',sync);
  reduce.addEventListener('change',sync);
  if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{inView=e.isIntersecting;sync()}).observe(sky);
  const watcher=new ResizeObserver(resize);
  watcher.observe(hero);watcher.observe(document.querySelector('.intro'));
  document.fonts.ready.then(resize);
  resize();sync();
});

;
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

;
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

;
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const tr = (en,zh) => document.documentElement.lang.startsWith('zh') ? zh : en;
  const number = (v,n=3) => v.toFixed(n);
  const pressed = (key,value) => $$('[data-'+key+']').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset[key]===value)));
  // MNRAS 549, stag937 (2026) Tables 2 and 3. Absolute offsets, not endpoints.
  // [field, k, strips/statistic, CMB, table, Omega_m, h, sigma_8, Mnu].
  // Each parameter is [median, lower offset, upper offset]. Source order preserved.
  const neutrino = {
    k0: ['T','0','all',1,2,[0.229,0.039,0.029],[0.657,0.036,0.063],[0.607,0.032,0.069],[0.145,0.092,0.174]],
    k1: ['T','1','all',1,2,[0.220,0.033,0.037],[0.671,0.046,0.054],[0.618,0.036,0.058],[0.195,0.105,0.141]],
    k2: ['T','2','all',1,2,[0.221,0.026,0.033],[0.670,0.041,0.042],[0.615,0.035,0.058],[0.238,0.061,0.057]],
    k0mid: ['T','0','middle',1,2,[0.229,0.041,0.031],[0.658,0.038,0.065],[0.607,0.034,0.095],[0.146,0.100,0.177]],
    k1mid: ['T','1','middle',1,2,[0.212,0.025,0.038],[0.683,0.050,0.044],[0.625,0.039,0.070],[0.183,0.093,0.131]],
    k2mid: ['T','2','middle',1,2,[0.218,0.031,0.039],[0.675,0.048,0.052],[0.613,0.041,0.106],[0.228,0.097,0.100]],
    mid: ['T','012','middle',1,2,[0.226,0.038,0.033],[0.663,0.041,0.060],[0.612,0.029,0.053],[0.234,0.072,0.059]],
    T: ['T','012','all',1,2,[0.216,0.027,0.036],[0.678,0.045,0.044],[0.620,0.032,0.035],[0.233,0.050,0.049]],
    midNo: ['T','012','middle',0,2,[0.227,0.037,0.046],[0.682,0.068,0.080],[0.616,0.037,0.042],[0.252,0.063,0.072]],
    no: ['T','012','all',0,2,[0.230,0.033,0.045],[0.684,0.073,0.072],[0.617,0.039,0.035],[0.254,0.046,0.057]],
    Fmid: ['F','012','middle',1,3,[0.214,0.028,0.042],[0.680,0.053,0.047],[0.619,0.040,0.045],[0.236,0.072,0.062]],
    F: ['F','012','all',1,3,[0.216,0.029,0.042],[0.677,0.054,0.048],[0.618,0.037,0.035],[0.237,0.050,0.051]],
    Dmid: ['D','012','middle',1,3,[0.224,0.034,0.030],[0.664,0.036,0.056],[0.616,0.029,0.051],[0.152,0.094,0.176]],
    D: ['D','012','all',1,3,[0.220,0.029,0.031],[0.671,0.039,0.048],[0.619,0.031,0.037],[0.228,0.137,0.132]],
    raw: ['T','012','unbinned',1,3,[0.212,0.024,0.029],[0.681,0.036,0.041],[0.621,0.030,0.046],[0.254,0.094,0.077]],
    pdf: ['T','none','one_point_pdf',1,3,[0.244,0.055,0.025],[0.640,0.032,0.080],[0.580,0.046,0.151],[0.215,0.133,0.137]],
    joint: ['T+D','012','pdf_T_and_all_D',1,3,[0.251,0.059,0.016],[0.632,0.022,0.085],[0.590,0.015,0.063],[0.238,0.084,0.073]]
  };
  // ApJ 936, 161 (2022) Table 1, sample 20. Each tuple is [estimate, minus, plus].
  const centring = [
    ['BCG',[.54,.12,.17],[14.13,.03,.03]],
    ['LWC',[.07,.04,.05],[14.17,.02,.02]],
    ['NWC',[.14,.05,.06],[14.20,.03,.03]]
  ];
  // Table 2. Rows ordered by increasing redshift. Values [log mass, -err, +err, density].
  const massFns = [
    [[13.28,.03,.03,31],[13.44,.05,.05,17.7],[13.70,.04,.04,9.89],[13.86,.05,.05,5.29],[14.14,.04,.04,2.71],[14.30,.05,.06,1.02],[14.76,.05,.04,.160]],
    [[13.15,.04,.04,39],[13.37,.03,.03,23.3],[13.49,.04,.04,13.5],[13.73,.04,.04,7.29],[13.91,.03,.03,3.66],[14.22,.03,.03,1.32],[14.63,.04,.04,.192]],
    [[13.14,.04,.04,33.1],[13.37,.04,.04,19.5],[13.52,.04,.03,11.1],[13.71,.04,.04,5.76],[13.85,.05,.05,2.72],[14.15,.03,.03,.922],[14.65,.04,.04,.118]],
    [[13.07,.04,.04,32.8],[13.26,.05,.05,19.1],[13.44,.05,.05,10.7],[13.62,.05,.04,5.41],[13.78,.04,.05,2.49],[14.16,.03,.03,.845],[14.52,.04,.05,.0994]],
    [[12.93,.06,.06,27.9],[13.18,.06,.07,15.6],[13.41,.06,.06,8.43],[13.60,.06,.06,4.27],[13.67,.06,.06,1.95],[14.17,.04,.04,.617],[14.65,.09,.09,.0637]]
  ];
  const parameters = [
    ['Omega_m',.233,.16,.32,'Ωₘ'], ['h',.655,.52,.84,'h'],
    ['sigma8',.607,.48,.80,'σ₈'], ['Mnu_eV',.236,0,.4,'Σmν']
  ];
  const param=$('#parameter');
  let comparison='statistic', lens='centre', activeBin=5;
  function intervals(target,rows,lo,hi,places,truth=null) {
    const scale = x=>100*(x-lo)/(hi-lo);
    const tick=Array.from({length:5},(_,i)=>'<span>'+number(lo+i*(hi-lo)/4,hi===.4?1:2)+'</span>');
    const lines=rows.map(([name,[v,m,p],strong])=>{
      const title=number(v,places)+'  [ '+number(v-m,places)+' – '+number(v+p,places)+' ]';
      return '<div class="estimate'+(strong?' principal':'')+'"><div class="estimate-label"><span>'+name+'</span><span>'+title+'</span></div>'+
        '<div class="rule"><i style="left:'+scale(v-m)+'%;width:'+(scale(v+p)-scale(v-m))+'%"></i><b style="left:'+scale(v)+'%"></b></div></div>';
    });
    const ref=truth===null?'':'<div class="input-line" aria-hidden="true" style="left:'+scale(truth)+'%"></div>';
    target.innerHTML='<div class="interval-body">'+ref+lines.join('')+'</div><div class="ticks" aria-hidden="true">'+tick.join('')+'</div>';
  }
  function plotNu(){
    pressed('nu',comparison);
    let rows, described;
    if(comparison==='field'){
      rows=[['T',tr('Total matter','总物质场')],['F',tr('Uniform neutrinos','均匀中微子场')],['D',tr('Cold dark matter','冷暗物质场')]];
      described=tr('Replacing the neutrino density with its mean leaves the interval almost unchanged. Dropping its mass weighting widens it from 0.101 to 0.269 eV.','将中微子密度替换为空间平均值，区间几乎不变。再去掉中微子的质量权重，区间宽度从 0.101 增至 0.269 eV。');
    }else if(comparison==='dimension'){
      rows=[['k0',tr('β₀ · Components','β₀ · 连通分支')],['k1',tr('β₁ · Tunnels','β₁ · 隧道')],['k2',tr('β₂ · Voids','β₂ · 空洞')],['T',tr('All dimensions','全部维度')]];
      described=tr('Void shells give the tightest single-dimension interval (0.118 eV wide). Combining all three dimensions reduces the width to 0.099 eV.','空洞外壳给出的单维区间最窄，宽度为 0.118 eV。合并三个维度后，宽度缩至 0.099 eV。');
    }else if(comparison==='statistic'){
      rows=[['raw',tr('Betti curves','未分带曲线')],['mid',tr('Middle 3 strips','中间三带')],['T',tr('All 5 strips','全部五带')]];
      described=tr('For this test cosmology, binning by persistence narrows the 68% interval from 0.171 to 0.099 eV. Removing the two outer strips gives 0.131 eV.','在这个测试宇宙学中，按持续性分带使 68% 区间宽度从 0.171 缩至 0.099 eV。去掉两端的分带，宽度为 0.131 eV。');
    }else if(comparison==='probes'){
      rows=[['pdf',tr('P(δ) of T','T 的 P(δ)')],['D',tr('Topology of D','D 的拓扑')],['joint',tr('P(δ) + D topology','P(δ) + D 的拓扑')],['T',tr('Topology of T','T 的拓扑')]];
      described=tr('The one-point distribution of total matter (T) and cold dark matter topology (D) give similarly broad intervals on their own. Combining them narrows the width to 0.157 eV. Total matter topology alone gives 0.099 eV.','总物质场 T 的单点分布与冷暗物质场 D 的拓扑单独给出的区间都较宽。联合两者后，区间宽度降至 0.157 eV。单用总物质场拓扑，宽度为 0.099 eV。');
    }else{
      rows=[['no',tr('5 strips','五带')],['T',tr('5 strips + CMB','五带 + CMB')],['midNo',tr('3 strips','三带')],['mid',tr('3 strips + CMB','三带 + CMB')]];
      described=tr('The five-strip width changes little when we add compressed CMB priors (0.103 to 0.099 eV). The prior is centred on the simulation input.','五带结果加入压缩 CMB 先验后，区间宽度只从 0.103 变为 0.099 eV。先验中心取模拟输入值。');
    }
    const settings={probes:tr('One-point PDF and topology · CMB prior','单点概率分布与拓扑 · CMB 先验'),field:tr('All dimensions · 5 strips · CMB prior','全部维度 · 五带 · CMB 先验'),dimension:tr('Total matter · 5 strips · CMB prior','总物质场 · 五带 · CMB 先验'),statistic:tr('Total matter · All dimensions · CMB prior','总物质场 · 全部维度 · CMB 先验'),prior:tr('Total matter · All dimensions','总物质场 · 全部维度')};
    const k=Number(param.value), [,input,lo,hi,symbol]=parameters[k];
    const data=rows.map(([id,name])=>[comparison==='field'?id+' · '+name:name,neutrino[id][5+k],id==='T']);
    intervals($('#nu-plot'),data,lo,hi,3,input);
    $('#nu-truth').textContent=tr('Input ','模拟输入 ')+number(input)+(k===3?' eV':'');
    if(k!==3){
      const [name,[,m,p]]=data.find(row=>row[2]);
      const width=number(m+p);
      described=tr('The highlighted 68% interval for '+symbol+' is '+width+' wide. Each row shows one marginal distribution. Correlations between parameters require the joint posterior.',
        '“'+name+'”给出的 '+symbol+' 的 68% 可信区间宽度为 '+width+'。每行只展示一个参数的边缘分布。参数间的相关性需查看联合后验。');
    }
    $('#nu-message').textContent=described;
    $('#nu-config').textContent=settings[comparison];
  }
  function plotWL(){
    pressed('lens',lens);
    const abundance=lens==='abundance', mass=lens==='mass';
    $('#wl-plot').hidden=$('#wl-header').hidden=abundance;
    $('#hmf').hidden=!abundance;
    $('#wl-heading').textContent=abundance?tr('Cumulative abundance','累积丰度'):tr('Changing the centre','更换星系群中心');
    $('#wl-source').href='https://arxiv.org/pdf/2207.12771#page='+(abundance?14:10);
    $('#wl-source').textContent=tr('Wang et al. · Table ','Wang 等 · 表 ')+(abundance?2:1);
    if(abundance) {
      $('#wl-message').textContent=tr('Select a point for the corrected mass threshold and comoving number density. Horizontal bars show the mass errors.','选择一个观测点，查看校正后的质量阈值和共动数密度。横向误差棒表示质量误差。');
      $('#wl-selection').textContent=tr('The published table reports no vertical errors. Each redshift bin has its own mass thresholds.','论文表中未列出纵向误差。不同红移区间的质量阈值并不相同。');
      drawMass();return;
    }
    $('#wl-header').innerHTML='<span>'+(mass?'log₁₀ [M₁₈₀ₘ / (h⁻¹ M☉)]':'f<sub>cen</sub>')+'</span><span>'+tr('Fit and 1σ range','拟合值及 1σ 范围')+'</span>';
    const centreNames=[tr('Brightest central','最亮中心星系'),tr('Luminosity weight','光度加权'),tr('Number weight','数目加权')];
    intervals($('#wl-plot'),centring.map((row,i)=>[row[0]+' · '+centreNames[i],row[mass?2:1],i===0]),mass?14.04:0,mass?14.28:1,2);
    $('#wl-message').textContent=mass?tr('These are correlated fits to the same groups. The three estimates span 0.07 dex before correcting for mass-proxy scatter.','三个拟合使用同一批星系群，彼此相关。校正质量代理的散布之前，对数质量的跨度为 0.07 dex。'):tr('The brightest central galaxy has the highest fitted centred fraction. This is a population parameter inferred from the stacked profile.','最亮中心星系对应的拟合居中比例最高。这里的比例是从叠加轮廓推断的样本参数。');
    $('#wl-selection').innerHTML=tr('Sample 20 · 0.30 ≤ z &lt; 0.40 · 14.00 ≤ log₁₀ [M<sub>G</sub> / (h⁻¹ M☉)] &lt; 14.40','样本 20 · 0.30 ≤ z &lt; 0.40 · 14.00 ≤ log₁₀ [M<sub>G</sub> / (h⁻¹ M☉)] &lt; 14.40');
  }
  const line=(x,y,a,b,cl='gridline')=>'<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+'" class="'+cl+'"/>';
  const label=(x,y,t,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+t+'</text>';
  function canvasSvg(w,h,inside,desc){
    return '<svg role="img" aria-label="'+desc+'" class="sci-svg" viewBox="0 0 '+w+' '+h+'">'+inside+'</svg>';
  }
  const abundanceData=()=>massFns[$('#z-range').selectedIndex];
  function showMass(index){
    activeBin=index;
    document.dispatchEvent(new CustomEvent('halochange',{detail:{bin:index,z:$('#z-range').selectedIndex}}));
    const [v,m,p,d]=abundanceData()[index];
    $$('#mass-plot button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    $('#mass-value').innerHTML='<span>log₁₀ M<sub>hc</sub> = '+number(v,2)+' (−'+number(m,2)+', +'+number(p,2)+')</span><span>n = '+d+' × 10⁻⁵ h³ Mpc⁻³</span>';
  }
  function drawMass(){
    const box=$('#mass-plot'), w=box.clientWidth;
    if(w<1)return;
    const rows=abundanceData(),h=270,x=v=>34+(v-12.8)/2.1*(w-53),y=v=>30+(1.78-Math.log10(v))/3.15*(h-90);
    let s=label(3,14,'n(>M)   [10⁻⁵ h³ Mpc⁻³]','start');
    for(const n of [.1,1,10])s+=line(34,y(n),w-19,y(n))+label(25,y(n)+4,n,'end');
    for(const n of [13,13.5,14,14.5])s+=line(x(n),30,x(n),h-57)+label(x(n),h-36,n);
    s+=label((w+15)/2,h-6,'log₁₀ [Mhc / (h⁻¹ M☉)]');
    let buttons='';
    rows.forEach(([v,m,p,d],i)=>{
      const a=x(v-m),b=x(v+p),cy=y(d);
      s+=line(a,cy,b,cy,'barline')+line(a,cy-4,a,cy+4,'barline')+line(b,cy-4,b,cy+4,'barline');
      buttons+='<button aria-label="log M '+v+', n '+d+'" style="left:'+x(v)+'px;top:'+cy+'px" type="button"></button>';
    });
    box.innerHTML=canvasSvg(w,h,s,tr('Cumulative halo mass function on a log scale','累积暗晕质量函数，对数坐标'))+buttons;
    $$('#mass-plot button').forEach((b,i)=>{b.onclick=()=>showMass(i);b.onfocus=()=>showMass(i);b.onpointerenter=()=>showMass(i)});
    showMass(activeBin);
  }
  param.onchange=plotNu;
  $('#z-range').onchange=drawMass;
  $$('[data-nu]').forEach(b=>b.onclick=()=>{comparison=b.dataset.nu;plotNu()});
  $$('[data-lens]').forEach(b=>b.onclick=()=>{lens=b.dataset.lens;plotWL()});
  function csv(name,rows) {
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([rows.map(r=>r.join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}));
    a.download='Wang-'+name+'.csv';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }
  $('[data-export="nu"]').onclick=()=>csv('2026-MNRAS-tables2-3',[
    ['field','dimensions','statistic','CMB_prior','table',...parameters.flatMap(([key])=>['median_','minus68_','plus68_','input_'].map(p=>p+key)),'doi'],
    ...Object.values(neutrino).map(a=>[a[0],a[1]==='012'?'0+1+2':a[1],...a.slice(2,5),...parameters.flatMap(([,truth],i)=>[...a[5+i],truth]),'10.1093/mnras/stag937'])
  ]);
  $('[data-export="lens"]').onclick=()=>lens==='abundance'?csv('2022-ApJ-table2',[
    ['z_min','z_max','log10_Mhc_h-1_Msun','minus_dex','plus_dex','n_1e-5_h3_Mpc-3','doi'],
    ...massFns.flatMap((rows,i)=>rows.map(a=>[(i+1)/10,(i+2)/10,...a,'10.3847/1538-4357/ac8986']))
  ]):csv('2022-ApJ-table1-sample20',[
    ['sample','centre','f_cen','minus_1sigma','plus_1sigma','log10_M180m_h-1_Msun','minus_1sigma_dex','plus_1sigma_dex','doi'],
    ...centring.map(([id,f,m])=>[20,id,...f,...m,'10.3847/1538-4357/ac8986'])
  ]);

  // Synthetic field. Each plotted interval and every highlighted cell refer to the same pair.
  const F=Filtration, slider=$('#theta'), fieldCanvas=$('#density');
  fieldCanvas.width=F.w;fieldCanvas.height=F.h;
  const context=fieldCanvas.getContext('2d'), bitmap=context.createImageData(F.w,F.h);
  const plotMax=Math.max(1,Math.ceil(2*Math.max(...F.pairs.map(p=>p.birth)))/2);
  slider.max=Math.round(plotMax*100);
  slider.value=75;
  let band='all';
  const cuts=[.6,1];
  const range=()=>({all:[0,Infinity],short:[0,cuts[0]],mid:cuts,long:[cuts[1],Infinity]})[band];
  function densityMap(theta,selected){
    const pixels=bitmap.data, mask=F.mask(theta);
    for(let i=0,j=0;i<F.field.length;i++,j+=4){
      const tag=mask[i], d=Math.max(0,F.field[i]), value=Math.min(1,d/3.3);
      let r=6+value*10,g=11+value*16,b=21+value*30;
      if(tag===-2){
        const light=Math.sqrt(Math.min(1,Math.max(0,d-theta)/2.45));
        r=31+light*195;g=70+light*171;b=117+light*138;
      }else if(tag>=0&&selected[tag]){
        const u=Math.min(1,d/theta);
        r=53+u*48;g=40+u*31;b=38+u*12;
        if(mask[i+1]===-2||mask[i-1]===-2||mask[i-F.w]===-2||mask[i+F.w]===-2){
          r=238;g=187;b=128;
        }
      }
      pixels[j]=r;pixels[j+1]=g;pixels[j+2]=b;pixels[j+3]=255;
    }
    context.putImageData(bitmap,0,0);
    document.dispatchEvent(new CustomEvent('densitychange',{detail:{theta,mask,selected}}));
  }
  function plotDiagram(theta,selected,alive,low,high){
    const target=$('#diagram'),w=target.clientWidth,h=target.clientHeight;
    const margin=27, right=w-13,top=30,bottom=h-37;
    const x=d=>margin+d/plotMax*(right-margin), y=b=>bottom-b/plotMax*(bottom-top);
    let s=label(1,13,tr('Birth b','出生 b'),'start')+label((margin+right)/2,h-2,tr('Death d','消亡 d'));
    const c=Math.min(high,plotMax);
    s+='<polygon points="'+[[0,low],[plotMax-low,plotMax],[plotMax-c,plotMax],[0,c]].map(([u,v])=>x(u)+','+y(v)).join(' ')+'" fill="#19304b" opacity=".54"/>';
    for(let v=0;v<=plotMax;v+=.5){
      s+=line(x(v),top,x(v),bottom)+line(margin,y(v),right,y(v));
      if(w>235||v%1===0||v===plotMax)s+=label(x(v),bottom+17,v)+label(margin-7,y(v)+4,v,'end');
    }
    s+=line(margin,bottom,right,top,'ref');
    s+=line(x(theta),top,x(theta),bottom,'current')+line(margin,y(theta),right,y(theta),'current');
    const front=[];
    F.pairs.forEach(({birth,death},i)=>{
      const visible=alive[i]&&selected[i];
      const point='<circle cx="'+x(death)+'" cy="'+y(birth)+'" r="'+(visible?3:2.1)+'" fill="'+(visible?'#efc396':selected[i]?'#9acdf7':'#43526a')+'" opacity="'+(visible?1:.62)+'"/>';
      if(visible)front.push(point);else s+=point;
    });
    target.innerHTML=canvasSvg(w,h,s+front.join(''),tr('Loop pairs by death and birth density. Gold marks active pairs in the selected band.','横轴为消亡密度，纵轴为出生密度。金色为所选分带中仍存活的环路。'));
  }
  function plotBetti(theta,selected,count) {
    const target=$('#betti'),w=target.clientWidth,h=target.clientHeight;
    const events=[];
    F.pairs.forEach(({birth,death},i)=>{
      events.push([birth,1,+selected[i]],[death,-1,-selected[i]]);
    });
    events.sort((a,b)=>b[0]-a[0]);
    let total=0,value=0,peak=0;
    const curve=[];
    for (let j=0;j<events.length;j++) {
      const [level,t,v]=events[j];
      total+=t;value+=v;
      if(events[j+1]?.[0]===level)continue;
      peak=Math.max(peak,total);
      curve.push([level,total,value]);
    }
    const ymax=Math.ceil(peak/20)*20,margin=35,right=w-12,top=30,bottom=h-37;
    const x=d=>margin+d/plotMax*(right-margin),y=b=>bottom-b/ymax*(bottom-top);
    let s=label(0,13,tr('Loops β₁','环路 β₁'),'start')+label((margin+right)/2,h-2,tr('Threshold θ','阈值 θ'));
    for(let v=0;v<=ymax;v+=ymax/4)s+=line(margin,y(v),right,y(v))+label(margin-7,y(v)+4,v,'end');
    for(let v=0;v<=plotMax;v+=.5)if(w>235||v%1===0||v===plotMax)s+=label(x(v),bottom+17,v)+line(x(v),top,x(v),bottom);
    const path=key=>'M'+right+' '+bottom+curve.map(p=>'H'+x(p[0]).toFixed(2)+'V'+y(p[key]).toFixed(2)).join('')+'H'+margin;
    if(band!=='all')s+='<path d="'+path(1)+'" stroke="#789aba" stroke-width="1.2"/>';
    const trace=path(2);
    s+='<path d="'+trace+'Z" fill="#efc396" opacity=".105"/><path d="'+trace+'" stroke="#efc396" stroke-width="1.8"/>';
    s+=line(x(theta),top,x(theta),bottom,'current')+'<circle cx="'+x(theta)+'" cy="'+y(count)+'" r="5" fill="#efc396" stroke="#070b12" stroke-width="1.5"/>';
    target.innerHTML=canvasSvg(w,h,s,tr('Betti count by density threshold. Selected count ','不同密度阈值下的贝蒂数。所选计数为 ')+count);
  }
  function redraw(){
    const theta=Number(slider.value)/100, [low,high]=range();
    const alive=F.pairs.map(({birth,death})=>death<theta&&theta<=birth);
    const selected=F.pairs.map(({birth,death})=>birth-death>=low&&birth-death<high);
    const n=alive.filter(Boolean).length;
    const count=alive.filter((v,i)=>v&&selected[i]).length;
    const display=number(theta,2);
    $('#theta-label').textContent='θ = '+display;
    slider.setAttribute('aria-valuetext',display);
    $('#scan-count').textContent=band==='all'?'β₁ = '+count:'β₁,I = '+count;
    const interval=low===0?'π < '+high:high===Infinity?'π ≥ '+low:low+' ≤ π < '+high;
    $('#readout').textContent=band==='all'
      ?tr('At θ = '+display+', '+n+' loops are present. Gold outlines mark their interiors.','θ = '+display+' 时共有 '+n+' 条环路，金色轮廓标出了其内部区域。')
      :tr(interval+' · '+count+' of '+n+' loops fall in this strip. The blue curve shows all loops.',interval+' · 此分带内有 '+count+' 条环路，全部分带共有 '+n+' 条。蓝色曲线表示完整计数。');
    densityMap(theta,selected);
    plotDiagram(theta,selected,alive,low,high);
    plotBetti(theta,selected,count);
  }
  function resizeLab(){
    $('#filtration').style.setProperty('--panel-h',Math.round(fieldCanvas.clientWidth*.8)+'px');
    redraw();
  }
  slider.oninput=redraw;
  $$('[data-band]').forEach(b=>b.onclick=()=>{band=b.dataset.band;pressed('band',band);redraw()});
  const update=()=>{plotNu();plotWL();resizeLab()};
  document.addEventListener('languagechange',update);
  document.fonts.ready.then(update);
  new ResizeObserver(()=>{resizeLab();if(lens==='abundance')drawMass()}).observe($('.lab-plots'));
  new ResizeObserver(()=>{if(lens==='abundance')drawMass()}).observe($('#mass-plot'));
  const sections=$$('.research-nav a').map(a=>[a,$(a.hash)]);
  function markCurrent(){
    const top=$('.research-nav').offsetHeight+$('.bar').offsetHeight+42;
    const current=sections.filter(([,node])=>node.getBoundingClientRect().top<=top).pop()||sections[0];
    if(!current[0].hasAttribute('aria-current')){
      const active=current[0],menu=active.parentElement;
      const x=active.getBoundingClientRect().left-menu.getBoundingClientRect().left;
      if(x<0||x+active.offsetWidth>menu.clientWidth-20)menu.scrollLeft+=x-(menu.clientWidth-active.offsetWidth)/2;
    }
    sections.forEach(([a])=>{if(a===current[0])a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
  }
  document.addEventListener('scroll',markCurrent,{passive:true});
  document.addEventListener('languagechange',()=>{sections.forEach(([a])=>a.removeAttribute('aria-current'));markCurrent()});
  update();markCurrent();
})();

;
// Three original particle studies for the questions in Philosophy.
// Coordinates share the same pitch, origin and particle index across studies.
function createIdeaFields(count){
  'use strict';
  const {PI,sin,cos,sqrt,abs,max,min,floor}=Math, tau=2*PI;
  const poses=[];
  let seed;
  const random=()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296;
  const gauss=()=>sqrt(-2*Math.log(1-random()))*cos(tau*random());
  const pick=a=>a[floor(random()*a.length)];
  const clamp=x=>min(1,max(0,x));
  const smooth=x=>(x=clamp(x),x*x*(3-2*x));
  function curve(points,u){
    const f=clamp(u)*(points.length-1),i=floor(f),t=f-i;
    const a=points[max(0,i-1)],b=points[i],c=points[min(points.length-1,i+1)],d=points[min(points.length-1,i+2)];
    const val=k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*b[k]-a[k]-3*c[k]+d[k])));
    return [val(0),val(1)];
  }
  // Mirrored profiles. Anatomical landmarks anchor the receding contour lines.
  const outline=[
    [.69,-.177],[.561,-.304],[.405,-.368],[.28,-.361],[.186,-.314],
    [.132,-.254],[.106,-.177],[.098,-.119],[.087,-.089],[.087,-.074],
    [.096,-.054],[.093,-.035],[.075,.004],[.043,.049],[.04,.061],
    [.048,.07],[.083,.076],[.091,.087],[.089,.099],[.077,.111],
    [.074,.119],[.08,.125],[.099,.128],[.087,.133],[.081,.142],
    [.087,.153],[.103,.162],[.105,.177],[.096,.198],[.105,.224],
    [.128,.238],[.17,.236],[.231,.215],[.28,.183],[.32,.138]
  ];
  const neck=[[.225,.217],[.246,.262],[.235,.328],[.171,.412],[.115,.482]];
  const upperLid=[[.12,-.045],[.151,-.064],[.181,-.071],[.216,-.068],[.245,-.054]];
  const lowerLid=[[.127,-.043],[.16,-.036],[.196,-.036],[.239,-.054]];
  const brow=[[.103,-.081],[.146,-.106],[.206,-.118],[.271,-.102]];
  const nostril=[[.072,.072],[.1,.063],[.117,.065],[.128,.057]];
  const mouth=[[.087,.126],[.118,.123],[.137,.124],[.149,.121]];
  function dialogue(){
    const side=random()<.5?-1:1,u=random(),p=random();
    let x,y,z=0,band=0;
    if(p<.45){
      const nape=random()<.14;
      const along=floor(random()*43);
      const line=along/43;
      band=random()<.20?random()*.007:.008+.46*line**1.61;
      const phase=side*.6+line*7;
      const t=nape?u:random()<.46?u*.284:.23+u*.77;
      [x,y]=curve(nape?neck:outline,t);
      const blur=.00076+random()**5*.009+band*.027;
      x+=band*(1.05+.085*cos(t*15+phase))+gauss()*blur;
      y+=band*(.33*sin(6*t+phase)+.08*cos(t*17-phase))+gauss()*blur;
      z=.135*sin(phase)*band+gauss()*.004;
    }else if(p<.546){
      const feature=pick([upperLid,upperLid,lowerLid,brow,brow,nostril,mouth]);
      [x,y]=curve(feature,u);
      const j=.001+random()**2*(feature===brow?.012:.005);
      x+=gauss()*j*1.35;y+=gauss()*j;z=.012;
    }else if(p<.83){
      // Fine currents thread the contours behind the eyes and temples.
      const line=floor(random()*54),f=line/53,v=line*1.16+side;
      x=.148+u*.68+.073*sin(3*u+v)*sin(PI*u);
      y=-.051+(f-.5)*(.064+1.16*u)+.145*sin(5.7*u+v*.14)*sin(3.15*u)+.029*sin(11*u+v);
      const blur=.0008+.016*random()**4;
      x+=gauss()*blur;y+=gauss()*blur;
      z=.10*sin(v+3*u);band=u*.35;
    }else{
      const theta=tau*u,r=sqrt(random());
      x=.396+.249*r*cos(theta);y=-.063+.278*r*sin(theta);z=.12*gauss();
      band=r*.4;
    }
    if(side===1){x+=.007*cos(19*y)+.01*y;y=.966*y+.015}
    return [side*x,y,z,clamp((side===1?.94:.035)+.35*band*sin(14*x)+gauss()*.052)];
  }

  // Splitting streamlines form a tree. A tip is left open at each boundary.
  function branchField(){
    const pool=[],tips=[];
    function grow(x,y,angle,len,depth,z){
      const tipX=x+cos(angle)*len,tipY=y+sin(angle)*len;
      const curve=(random()-.5)*len*.58;
      const dz=(random()-.5)*len;
      const path={x,y,dx:tipX-x,dy:tipY-y,curve,z,dz,depth,angle,phase:random()*tau};
      for(let j=0;j<Math.ceil(len*(depth+2)*14);j++)pool.push(path);
      if(!depth){tips.push([tipX,tipY,z+dz]);return}
      const fork=.25+random()*.42;
      for(const sign of [-1,1]){
        const a=angle*.9-.16+sign*fork+(random()-.5)*.28;
        grow(tipX,tipY,a,len*(.61+.17*random()),depth-1,z+dz);
      }
    }
    grow(-.065,.453,-1.47,.235,6,0);
    const minX=min(...tips.map(p=>p[0])),maxX=max(...tips.map(p=>p[0]));
    const minY=min(...tips.map(p=>p[1]));
    return ()=>{
      const edge=pick(pool),u=random(),v=sin(PI*u);
      const w=edge.depth;
      let x,y,z;
      if(random()<.094){
        [x,y,z]=pick(tips);const r=.001+.014*random()**4;
        x+=r*gauss();y+=r*gauss();
      }else{
        const ribbon=pick([-1,-.55,-.21,0,.28,.62,1]);
        const r=.00062+random()**4*.0085;
        const curve=v*(edge.curve+ribbon*(.003+.0032*w)*sin(3*u+edge.phase));
        x=edge.x+u*edge.dx+sin(edge.angle)*curve+gauss()*r;
        y=edge.y+u*edge.dy-cos(edge.angle)*curve+gauss()*r;
        z=edge.z+u*edge.dz+ribbon*.02*v;
      }
      return [((x-minX)/(maxX-minX)-.5)*.965,((y-minY)/(.453-minY)-.5)*.865,z,
        clamp(.28-1.28*y+.16*sin(19*x)+gauss()*.098)];
    };
  }

  // Compare an ideal spherical graticule with a tangled web on its surface.
  function model(v,i){
    const a=tau*random(),h=2*random()-1;
    const sidereal=random()<.52;
    const lon=sidereal?Math.round(a*14/PI)*PI/14:a;
    const lat=sidereal?Math.asin(h):Math.round(h*10)*PI/21;
    let x=cos(lat)*sin(lon),y=sin(lat),z=cos(lat)*cos(lon);
    const d=.001+.006*random()**5;
    x+=d*gauss();y+=d*gauss();
    if(x>0){
      const phi=(v[i]-.51)*2.9,theta=(v[i+1]-.5)*3.04;
      x=abs(cos(theta)*sin(phi));
      y=sin(theta);z=cos(theta)*cos(phi)*(random()>.75?-1:1);
      const r=1+.071*v[i+2]+.045*sin(9*phi+theta)*sin(6*theta);
      x*=r;y*=r;z*=r;
    }
    const rot=-.28;
    return [.399*(x*cos(rot)-y*sin(rot)),.399*(x*sin(rot)+y*cos(rot)),.31*z,
      clamp(.1+smooth(x*5+.52)*(.55+.32*sin(5*y+4*z))+.11*gauss())];
  }
  return function field(id,web){
    if(poses[id])return poses[id];
    seed=20317+id;
    const form=id===0?dialogue:id===1?branchField():model;
    const target=poses[id]=new Float32Array(4*count);
    for(let i=0;i<count;i++){
      if(i%8===3){
        // The faint outer halo stretches under the column of questions.
        const x=2.6*random()-1.82,y=(random()-.5)*1.5;
        target.set([x,y,.16*gauss(),clamp(.34+.5*x+.17*gauss())],4*i);
      }else target.set(form(web,20*i),4*i);
    }
    return target;
  };
}

;
// An index of the names printed in this page's selected bibliography.
// A truncated author line contributes only the names that are actually shown.
(() => {
  'use strict';
  const block=document.querySelector('#network');
  if(!block)return;
  const $=q=>block.querySelector(q);
  const papers=[...document.querySelectorAll('#papers .paper')];
  const entries=new Map();
  for(const doc of papers){
    const line=doc.querySelector('.paper-authors').textContent.split(' · ')[0];
    const byline=line.replace(/\s+et al\..*$/i,'').split(/,\s*|\s+&\s+/);
    for(const name of new Set(byline.map(s=>s.trim()))){
      if(!name||name==='Jiaqi Wang')continue;
      if(!entries.has(name))entries.set(name,{name,docs:[]});
      entries.get(name).docs.push(doc);
    }
  }
  if(!entries.size)return;
  const tr=(en,cn)=>document.documentElement.lang.startsWith('zh')?cn:en;
  const key=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s.\-]/g,'');
  // Only the four relationships specified by Jiaqi are marked. A byline
  // establishes joint authorship, never a person's institutional affiliation.
  const supervisors=new Map([
    ['Xiaohu Yang',{site:'sjtu',wide:[324,467],narrow:[174,497]}],
    ['Carlos S. Frenk',{site:'durham',wide:[622,317],narrow:[736,354]}],
    ['Shaun Cole',{site:'durham',wide:[684,492],narrow:[829,497]}],
    ['Willem Elbers',{site:'durham',wide:[615,665],narrow:[736,607]}]
  ]);
  const role=site=>site==='sjtu'?tr('SJTU supervisor','上海交大导师'):
    site==='durham'?tr('Durham supervisor','杜伦大学导师'):tr('Other coauthors','其他合作者');
  const star='<svg class="cw-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5 15.2 8 22.4 9 17.2 14.1 18.4 21.2 12 17.85 5.6 21.2 6.8 14.1 1.6 9 8.8 8Z"/></svg>';
  const people=[...entries.values()];
  const ordinary=people.filter(p=>!supervisors.has(p.name));
  const mentorNames=people.filter(p=>supervisors.has(p.name));
  const ordinal=p=>p.docs.length+tr(p.docs.length===1?' paper':' papers',' 篇论文');
  const identity=p=>[p.name,p.site&&role(p.site),ordinal(p)].filter(Boolean).join(' · ');
  const me={name:'Jiaqi Wang',docs:papers};
  const all=[me,...people];
  block.innerHTML=`
    <div class="cw-head">
      <h2 id="cw-title"></h2>
      <div class="cw-tools">
        <div class="switches" role="group">
          <button id="cw-web" aria-pressed="true"></button>
          <button id="cw-index" aria-pressed="false">A–Z</button>
        </div>
        <label class="cw-find">
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.75"/><path d="m15 15 6 6"/></svg>
          <input type="search" autocomplete="off" spellcheck="false" maxlength="80">
        </label>
      </div>
    </div>
    <ul class="cw-legend">
      <li data-supervisor="sjtu">${star}<span></span></li>
      <li data-supervisor="durham">${star}<span></span></li>
      <li><i aria-hidden="true"></i><span></span></li>
    </ul>
    <p class="cw-note"></p>
    <div class="cw-field" role="group">
      <svg class="cw-edges" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"></svg>
    </div>
    <div class="cw-footer">
      <p role="status" aria-live="polite"></p>
      <button class="cw-reset" hidden></button>
    </div>
    <div class="cw-papers"></div>`;
  block.setAttribute('aria-labelledby','cw-title');
  const field=$('.cw-field'),edges=$('.cw-edges'),search=$('.cw-find input');
  const status=$('[role=status]'),reset=$('.cw-reset'),results=$('.cw-papers');
  const web=$('#cw-web'),index=$('#cw-index');
  const path=d=>{
    const el=document.createElementNS('http://www.w3.org/2000/svg','path');
    el.setAttribute('d',d);edges.append(el);return el;
  };
  // The outer field is laid out in byline order. These points are
  // compositional anchors, with no scientific or geographical coordinates.
  const outer=[
    [890,403],[792,235],[53,452],[680,53],[817,77],[134,69],[240,141],
    [110,219],[262,312],[413,55],[302,36],[418,230],[67,331],
    [588,54],[520,183],[936,146],[732,370],
    [206,649],[399,711],[119,567],[72,770],[379,588],[253,806],
    [132,915],[464,874],[310,918],[542,769],[934,549],[837,699],
    [733,811],[918,880],[654,944],[830,940],[529,950]
  ];
  // Seventeen nodes above and below a reserved central band on a phone.
  // The four full supervisor names have priority in that band.
  function outerPoint(i,narrow){
    if(!narrow&&outer[i])return outer[i];
    const n=i%17, bottom=Math.floor(i/17)%2;
    const row=n<4?0:n<9?1:n<13?2:3;
    const col=n-[0,4,9,13][row],cols=row===1?5:4;
    const x=(col+.5)*1000/cols+Math.sin(i*3.9)*38;
    const y=(bottom?738:22)+row*75+Math.cos(i*4.3)*9;
    return [x,y];
  }
  const alphabetical=people.slice().sort((a,b)=>a.name.localeCompare(b.name,'en'));
  let selected=null,isList=false,query='',lastWidth=0;
  for(const person of [me,...alphabetical]){
    const button=person.button=document.createElement('button');
    button.type='button';
    button.className='cw-person';
    button.setAttribute('aria-pressed','false');
    button.setAttribute('aria-controls','cw-results');
    button.innerHTML='<i aria-hidden="true"></i><span></span>';
    button.lastElementChild.textContent=person.name;
    field.append(button);
    if(person===me)button.classList.add('cw-centre');
    else{
      person.line=path('');
      person.line.dataset.count=person.docs.length;
      person.line.style.setProperty('--cw-weight',Math.min(3.2,.72+.32*person.docs.length));
      const supervisor=supervisors.get(person.name);
      if(supervisor){
        person.site=supervisor.site;
        button.dataset.supervisor=person.site;
        person.line.dataset.supervisor=person.site;
        button.querySelector('i').innerHTML=star;
        const affiliation=document.createElement('small');
        affiliation.className='cw-affiliation';
        button.append(affiliation);
      }else{
        button.style.setProperty('--cw-diameter',Math.min(17,10+1.7*(person.docs.length-1))+'px');
      }
    }
    button.addEventListener('click',()=>choose(person));
    button.addEventListener('pointerenter',()=>highlight(person));
    button.addEventListener('pointerleave',()=>highlight(null));
    button.addEventListener('focus',()=>highlight(person));
    button.addEventListener('blur',()=>highlight(null));
  }
  // Secondary strands are only drawn between coauthors who are printed
  // together on at least one of the selected papers.
  const shared=[];
  for(let i=0;i<people.length;i++)for(const b of people.slice(i+1)){
    const a=people[i];
    const count=a.docs.filter(p=>b.docs.includes(p)).length;
    if(!count)continue;
    const line=path('');
    line.setAttribute('class','cw-shared');
    line.dataset.count=count;
    line.style.setProperty('--cw-weight',Math.min(2,.56+count*.19));
    if(a.site&&a.site===b.site)line.dataset.supervisor=a.site;
    edges.prepend(line);
    shared.push({a,b,line});
  }
  results.id='cw-results';
  // Narrow displays use a taller fan with a minimum target area per star.
  function arrangement(){
    if(isList||!field.clientWidth)return;
    const w=field.clientWidth,h=field.clientHeight;
    const phone=w<580,narrow=w<775;
    const reserve=[];
    function box(x,y,width,height){
      return {l:x-width/2,r:x+width/2,t:y-height/2,b:y+height/2};
    }
    reserve.push(box(w/2,h/2,phone?85:103,phone?84:96));
    for(const person of people){
      const mentor=supervisors.get(person.name);
      const [x,y]=mentor?(narrow?mentor.narrow:mentor.wide):outerPoint(ordinary.indexOf(person),narrow);
      const dx=x-500,dy=y-500;
      const bend=Math.sign(dx)*Math.min(90,Math.abs(dx)*.27)*(.66+.38*Math.sin(x));
      person.line.setAttribute('d',`M500 500 Q${500+dx*.53} ${500+dy*.47+bend} ${x} ${y}`);
      person.button.style.left=x/10+'%';person.button.style.top=y/10+'%';
      person.x=x*w/1000;person.y=y*h/1000;
      const size=mentor?40:phone?28:24;
      reserve.push(box(person.x,person.y,size,size));
    }
    for(const {a,b,line} of shared){
      const x1=a.x*1000/w,y1=a.y*1000/h,x2=b.x*1000/w,y2=b.y*1000/h;
      const x=(x1+x2)*.5+.07*(y1-y2),y=(y1+y2)*.5+.13*(x2-x1);
      line.setAttribute('d',`M${x1} ${y1} Q${x} ${y} ${x2} ${y2}`);
    }
    // Reserve the star footprints first, then place full labels where they fit.
    // Every name remains available by focus, search and the A–Z index.
    const priority=ordinary.slice().sort((a,b)=>b.docs.length-a.docs.length);
    for(const person of [...mentorNames,...priority]){
      const el=person.button,span=el.querySelector('span');
      el.classList.remove('cw-quiet');
      const width=span.offsetWidth,height=span.offsetHeight;
      const x=Math.max(1+width/2,Math.min(w-1-width/2,person.x));
      el.style.setProperty('--cw-shift',x-person.x+'px');
      const offset=(person.site?20:11)+height/2;
      function place(dy){
        const rect=box(x,person.y+dy,width+6,height+4);
        if(!person.site&&(rect.t<0||rect.b>h||reserve.some(r=>
          r.l<rect.r&&r.r>rect.l&&r.t<rect.b&&r.b>rect.t&&
          !(r.l<person.x&&r.r>person.x&&r.t<person.y&&r.b>person.y))))return false;
        el.style.setProperty('--cw-offset',dy+'px');
        reserve.push(rect);return true;
      }
      if(!place(offset)&&!place(-offset)){
        el.style.setProperty('--cw-offset',(person.y>h-40?-offset:offset)+'px');
        el.classList.add('cw-quiet');
      }
    }
  }
  function highlight(person){
    if(isList)return;
    for(const p of people)p.line.classList.toggle('cw-hover',p===person);
    for(const {a,b,line} of shared)line.classList.toggle('cw-neighbour',a===person||b===person);
  }
  function choose(person){
    selected=person===selected?null:person;
    if(person===me){search.value='';query=''}
    draw();
    if(selected){
      const top=status.getBoundingClientRect().top;
      if(top>innerHeight-160||top<0){
        status.scrollIntoView({block:'center',behavior:document.documentElement.dataset.paused==='true'?'instant':'smooth'});
      }
    }
  }
  // Archive filters are owned by the main player/page module. Open the
  // existing entry in place and focus it for keyboard readers.
  function openPaper(doc){
    document.querySelector('#publications [data-filter="'+doc.dataset.role+'"]').click();
    doc.open=true;
    const summary=doc.querySelector('summary');
    summary.focus({preventScroll:true});
    doc.scrollIntoView({block:'center',behavior:document.documentElement.dataset.paused==='true'?'instant':'smooth'});
  }
  function draw(){
    const hits=people.filter(p=>key(p.name).includes(query));
    const active=selected||(query&&hits.length===1?hits[0]:null);
    field.classList.toggle('cw-list',isList);
    field.classList.toggle('cw-filtered',!!query||!!active&&active!==me);
    web.setAttribute('aria-pressed',String(!isList));
    index.setAttribute('aria-pressed',String(isList));
    for(const p of all){
      const relevant=!query||p===me||hits.includes(p);
      const lit=active&&active!==me?p===active||active.docs.some(doc=>p.docs.includes(doc)):relevant;
      p.button.hidden=isList&&(p===me||!relevant);
      p.button.disabled=!relevant;
      p.button.setAttribute('aria-pressed',String(p===active));
      p.button.classList.toggle('cw-lit',lit);
      p.button.classList.toggle('cw-found',!!query&&hits.length<=3&&hits.includes(p));
      p.line?.classList.toggle('cw-lit',lit);
      p.line?.classList.toggle('cw-active',active===p);
    }
    for(const {a,b,line} of shared)line.classList.toggle('cw-linked',a===active||b===active);
    status.dataset.site=active?.site||'';
    reset.hidden=!query&&!selected;
    results.replaceChildren();
    if(active){
      status.textContent=identity(active);
      for(const doc of active.docs){
        const row=document.createElement('button');
        row.innerHTML='<span></span><span></span><svg aria-hidden="true"><use href="#arr"/></svg>';
        row.children[0].textContent=doc.querySelector('.paper-year').textContent;
        row.children[1].textContent=doc.querySelector('.paper-title').textContent;
        row.addEventListener('click',()=>openPaper(doc));results.append(row);
      }
    }else if(query){
      status.textContent=hits.length?tr(hits.length+' matching names',hits.length+' 个匹配姓名'):tr('No match in these bylines. Try a surname.','当前署名中没有匹配项，可试试英文姓氏。');
    }else{
      status.textContent=tr('Select a name to see our papers.','选择姓名，查看我们共同署名的论文。');
    }
  }
  function localise(){
    $('#cw-title').textContent=tr('Collaboration web','合作网络');
    for(const item of block.querySelectorAll('.cw-legend li')){
      item.querySelector('span').textContent=role(item.dataset.supervisor);
    }
    $('.cw-note').textContent=tr(
      `These ${papers.length} selected papers list ${people.length} coauthors by name. Thicker lines indicate more shared papers. Some bylines are abbreviated. Positions are illustrative.`,
      `这 ${papers.length} 篇选文列出了 ${people.length} 位合作者。连线越粗，共同署名的选文越多。部分署名有省略，节点位置仅作示意。`);
    web.textContent=tr('Network','网络');
    $('.cw-tools .switches').setAttribute('aria-label',tr('View coauthors','查看合作者'));
    field.setAttribute('aria-label',tr('Coauthors by name','合作者姓名'));
    search.placeholder=tr('Find a coauthor','搜索英文姓名');
    search.setAttribute('aria-label',search.placeholder);
    reset.textContent=tr('Show all names','显示全部姓名');
    for(const p of all){
      p.button.setAttribute('aria-label',identity(p));
      if(p.site)p.button.querySelector('.cw-affiliation').textContent=role(p.site);
    }
    draw();arrangement();
  }
  search.addEventListener('input',()=>{query=key(search.value);selected=null;draw()});
  search.addEventListener('keydown',e=>{
    if(e.key!=='Enter'||e.isComposing||!query)return;
    const match=alphabetical.find(p=>key(p.name)===query)||alphabetical.find(p=>key(p.name).includes(query));
    if(match){
      selected=null;choose(match);
      results.querySelector('button')?.focus({preventScroll:true});
    }
  });
  reset.onclick=()=>{selected=null;query=search.value='';draw();search.focus()};
  web.onclick=()=>{isList=false;draw();arrangement()};
  index.onclick=()=>{isList=true;draw()};
  document.addEventListener('languagechange',localise);
  localise();
  document.fonts.ready.then(arrangement);
  new ResizeObserver(()=>{
    if(lastWidth!==field.clientWidth){lastWidth=field.clientWidth;arrangement()}
  }).observe(field);
})();

;
// Made with Natural Earth, 1:110m land polygons v4.1.0 (public domain).
// https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/
// https://www.naturalearthdata.com/about/terms-of-use/
// Plate carrée, 6 units per degree, left -45°, top 81°. No political boundaries.
(() => {
  'use strict';
  const outline=[
    'M1182 519l-13 0 1-3 1 0 0 3 6-2 3-2-1-4 4 0 1 1 0 3Z',
    'M1033 507l-2 2-4-1-1-3 6 0Z',
    'M1053 505l2 4-5-2-5-1-3 1-5-1 2-3 7 0Z',
    'M1189 513l-2 2-1-4-2-2-2-2-4-3-4-2 2-1 3 2 2 1 2 1 3 3 2 2Z',
    'M1075 493l2 10 6 3 5-6 7-4 5 0 5 2 5 2 6 2 10 4 12 3 4 3 3 3 1 4-48-1-12-5-5 0-9-6-2 3-2 1-1-3 0-2-5-3 6-2 5 0-1-2-9 0-2-3-5-1-3-3 8-2 3-2 10 3Z',
    'M1021 477l-4 6-5 2-6-2-10 1-5 1-1 4 6 5 3-2 11-2 0 2-3 0-3 3-5 2 6 8-1 2 5 7 0 4-6 0 3-5-6 2-1-2 1-2-5-3 1-6-4 2 0 7 1 8-7-1 2-5-1-6-3 0-1-4 2-4 1-5 3-9 1-2 5-5 5 2 8 1 6-1 6-4Z',
    'M1042 479l0 5-3 0-1 4 2 3-1 0-3-3-2-8 2-5 2-2 0 3 4 1Z',
    'M905 521l-7 0-5-5-7-5-3-3-5-5-3-5-4-8-5-5-2-5-2-5-6-4-3-5-4-3-7-7 0-3 4 0 9 2 5 5 5 4 3 3 6 6 6 0 5 5 3 5 5 2-2 5 3 2 2 1 1 4 2 3 5 1 3 3-2 8Z',
    'M977 475l7 6-7 0-2 4 0 6-6 4 0 6-2 9-1-2-7 3-2-4-4 0-3-2-8 2-2-3-4 0-5 0-1-8-3-2-2-5-1-5 0-6 4-4 4 2 5-1 1-5 3-1 7-2 4-4 3-4 3-2 5-4 4-4 3-5 3 0 3 3 0 3 4 2 5 2 0 2-4 0 1 3-5 2-3 6 4 5Z',
    'M1028 436l1 3 0 4-2 5-2-6-3 3 2 5-2 3-7-4-1-4 1-3-3-3-2 2-3 0-4 4-1-2 2-5 4-2 3-2 2 3 5-2 1-3 4 0-1-5 5 3 1 3Z',
    'M757 449l-5 1-3-5-1-8 3-10 4 3 3 5 3 6-1 6Z',
    'M1014 424l-2 2-2 4-2 2-4-4 2-2 1-2 1-3 3-1-1 4 4-5Z',
    'M981 430l-8 6 3-4 4-4 4-4 3-6 1 5-4 3Z',
    'M1001 415l4 2 4-1 0 3-3 3-4 1 0-2 0-3Z',
    'M1023 413l2 7-5-2 0 2 2 4-3 1 0-4-2 0-1-4 3 1 0-3-3-4 5 0Z',
    'M999 408l-1 5-3-3-3-5 5 0Z',
    'M998 375l4 2 1-2 1 2-1 2 2 4-1 5-4 2-1 5 1 5 4 1 2-1 8 3-1 4 2 1-1 3-4-3-2-3-2 2-4-4-5 1-3-1 0-3 2-1-2-2-1 3-3-4 0-2-1-6 3 2 0-10 2-5Z',
    'M932 374l-5 3-5-2 0-5 3-3 6-2 4 1 1 2-3 2Z',
    'M997 349l-3 5-3-5 0-4 3-6 5-5 3 2-1 4Z',
    'M1078 281l1 2-4 4-2-2-3 1-2 4-4-2 0-3 4-3 3 0 2-2Z',
    'M477 272l-4 3 1 1-6 3-3-1-1-3 2 0 1 0 1-1 4 0Z',
    'M412 272l3 2 5-1 5 1-1 1 4-1-1 2-9 0 0-1-7-1Z',
    'M363 257l-2 4 1 2-1 3-5-2-3-1-8-3 0-3 7 1 7-1Z',
    'M325 239l4 4-1 8-3 0-2 2-2-2-1-7-1-4 3 1Z',
    'M1116 263l-2 5 1 3-3 4-8 3-11 0-8 7-4-2-1-5-10 2-7 3-7 0 6 4-4 10-4 3-3-3 2-5-4-2-3-4 6-2 3-3 6-3 5-5 12-1 6 1 6-11 4 3 9-6 4-2 3-8-1-6 3-4 6-1 3 8 0 5-5 6Z',
    'M327 233l-2 5-2-2-2-4 1-2 4-2Z',
    'M1133 221l5 1 4-2 1 6-9 2-5 6-9-4-4 6-6 1-1-6 3-5 6 0 2-9 2-4 7 6Z',
    'M1132 182l6 10-9-2-4 9 6 6 0 4-5-3-3 4-2-5 1-6-1-6 2-5 0-8-3-6 0-8 6-3-3-2 3-1 1 4 3 6-1 5Z',
    'M229 172l-10 4-9-1 5-6-3-6 8-5 5-3 5 0 6 4-3 4 1 4Z',
    'M346 152l-3 5-7-3-1-3 9-2Z',
    'M252 134l-6 7 6-1 6 0-1 5-6 5 6 1 6 7 4 1 4 7 2 2 7 2-1 3-3 2 3 3-6 3-8 0-10 2-3-1-4 3-5-1-4 2-4-1 9-6 6-2-10-1-2-2 7-2-4-3 2-4 8 1 1-4-4-4-7-1-1-1 2-3-2-2-4 3 0-6-3-3 2-6 5-5 5 1Z',
    'M183 87l-1 4 6 4-7 5-18 4-5 1-8-1-17-2 6-2-13-3 11-2 0-1-13-2 4-4 9 0 10 4 9-4 7 2 10-3Z',
    'M-9 492l10 3 2 4 0 3 6-2 12 3 9 0 9 5 8 7 4 2Z',
    'M1132 47l-9 0-13-1-1 0 6-3 7 0 9 2Z',
    'M1174 35l-7 3-9-1-11-2 1-2 11 1Z',
    'M1141 33l-5 4-22 0-10 1-12-4 3-4 8-1 16 0Z',
    'M615 62l-3 0-20-1-2-2-10-2-1-3 6-1 0-4 12-5-6 0 14-6-1-2 13-4 20-4 20-1 10-2 12-1 4 3-4 2-21 3-18 2-19 6-9 6-9 6 1 5Z',
    'M912 24l1 3 6-1 17 0 14 3 5 2-2 3-6 2-16 3-5 2 8 1 9 1 5-1 3 4 3-2 9-1 20 1 1 3 25 1 1-4 12 1 10 0 10 3 2 4-3 2 7 5 10 2 6-6 9 3 10-2 12 2 4-2 10 1-4-5 8-3 54 4 5 3 16 5 24-1 12 1 5 2-1 5 8 1 8-1 10 0 12 1 11 0-9 58-3-2-6 3-8-1-2 4-7 6 0 2 7 1-1 9-5 0-3 5 3 3-11 3-2 7-9 1-2 6-8 6-2-4-3-9-3-13 2-9 6-3 0-3 9-1 11-8 10-6 11-5 5-8-7 0-4 5-15 7-5-8-16 2-15 10 5 4-13 2-9 0 0-4-9-1-8 3-18-1-20 2-19 11-23 15 9 0 3 4 6 1 4-3 6 1 9 6 0 6-4 6-1 7-3 9-9 9-2 4-8 7-8 7-4 4-8 3-4 0-3-3-8 5-1 2-3-1-2 2-2 2 0 5-3 1-1 1-2 2-4 1-3 1 0 3-1 1 3 1 3 2 5 7 2 4 0 7-2 4-6 1-5 2-5 1-1-4 1-4-2-6 4-1-4-5-3-2-1 1-1 1-1-1-1-1-2-1 2-2 1-1 0-1 1-3 0-1-4-1-2-2-9 2-4 3-7 2 4-3-2-3 5-4-3-3-5 2-7 5-4 3-6 1-3 3 3 4 5 1 0 2 5 2 7-4 5 2 4 0 1 3-8 2-3 3-6 3-3 5 6 3 3 6 3 5 4 5 0 4-3 2 1 3 4 2-1 5-2 5-3 0-5 7-4 8-6 7-8 5-9 5-6 1-4 3-2-2-4 3-8 3-6 1-2 6-4 0-1-4 1-2-8-2-3 1-8 5-5 5-1 5 5 6 5 8 6 4 3 4 3 11-1 11-5 4-7 4-5 5-7 5-2-3 1-5-4-3-5-1-2-3-3-6-6-3-5 0 1-4-5 0-1 6-3 9-2 5 0 5 4 0 3 5 1 5 3 4 4 1 3 3 1 0 4 4 2 4 1 4-1 3 1 2 0 3 2 2 2 5 0 2-4 1-6-5-7-5 0-3-4-4-1-5-2-3 1-4-1-3-3-2-1-3-3-3-3-3-1 3-1-3 1-4 1-6 0-4 2-5-2-3 0-7-2-3-2-7-1-8-3-5-4 3-7 5-3-1-4-1 2-8-1-5-5-7 1-2-4-1-4-5-2-3 0-3-1-3-2-4-6 0 1 3-2 3-3-1-1 1-1-1-3 0-1 2-4 0-7 1 0 5-3 3-9 4-6 7-5 4-6 4 0 3-3 1-5 2-3 1-2 4 1 8 1 5-3 6 0 10-3 0-3 5 2 2-5 1-2 4-3 2-5-5-3-9-3-6-2-3-3-5-1-8-1-4-6-8-2-12-2-7 0-8-1-5-9 3-4 0-8-8 3-2-2-2-7-5-4-2-2-4-5-5-11 2-10 0-8 1-11-2-7-2-7 0-2-8-3-1-5 1-6 3-7-2-6-4-6-2-4-6-4-8-4 1-3-2-3 2-3 0 1 3 0 1 1 5 3 5 3 1 1 2 4 3 0 2 0 2 0 2 2 2 1 2 1 1-1-4 2-3 2-1 2 2 0 4-2 3 1 3 2-1 0 2 4-1 5 0 4 0 4-4 5-4 3-3 2-2 1 0-1 3 0 1 0 4 3 5 3 2 5 1 3 1 3 3 2 2 2 1 0 1-2 4-1 1-3 2-2 4-3 0-1 2-1 3 1 4-1 0-3 0-3 3-1 2-1 2-4 0-2 1 0 3-3 1-4 0-4 2-2 0-5 2-1 2 0 2-6 3-10 3-5 4-3 0-1 0-4 2-4 2-5 0-1 0-2 2-1 0-1 2-3 0-2 0-4 0-2-3 1-4-1-1-2-5-1-2 1-1-1-2 1-1 0-3-1-3-2-1 0-3-3-2-4-5-1-5-5-4-2-1-4-6-1-4 0-3-3-7-3-2-3-2-2-3 0-2-1-3-2-1-3-4-3-5-3-4-3 0 1-4 0-2 1-2 0-1-2 2-1 5-2 3-1 1-2-2-3-3-4-8-1 0 2 7 4 6 5 9 2 3 2 4 5 6-1 1 0 4 7 6 1 1 2 6-1 1 1 6 2 7 2 2 3 2 4 7 2 5 3 3 8 6 3 3 4 4 2 2 2 2 2 2 0 2-4 2 3 1 2 1 1 3 3 2 3 0 5-1 7-1 5-2 3 0 2-1 4 0 2-1 2 0 4-1 2-2 3 0 0 2-1 3 0 3-1 2-2 7-3 7-3 7-5 9-6 7-7 8-6 5-9 6-5 4-7 8-1 3-1 1-5 2-1 3-2 0-1 5-2 2-1 4-3 2-3 7-159 0-2-5-4-6-7-6-4-5-3-6 0-2 1-2 2-5 1-4-1-1 2-7 1-4-3-4-2-1-2-3-1-1 0-2-6 3-3-1-2 2-5-1-3-3-2-5-4-4-5 0-5 0-5 1-5 1-9 4-3 2-6 2-5-2-3 0-4-1-4 0-7 1-4 2-6 2-1 0-2 0-6-3-5-5-6-3-4-4-1 0-5-3-3-3-1-2 0-4-3-4-2-2-2-1-1-1-1-3-1-1-2-1-3-3-3 0-1-2 0-1-2-1 0-1-1-5 1-3-3-4-3-2 3-2 3-4 1-3 0-3 1-3 1-6-1-6 0-3 0-3-1-2-3-3 0-3 0-2 2-2 2-3 0-2 2-4 3-4 2-1 2-4 0-3 2-4 4-2 4-6 3-2 6-1 5-4 3-2 5-5-2-7 2-5 1-3 4-4 6-3 5-3 4-6 1-4 5 0 3 3 6 0 6 1 3 0 6-3 6-1 4-3 6-2 10-1 10 0 3 1 6-3 6 0 2 2 5-1 6-2 4 1 0 3 5-3 1 2-3 3 0 2 2 2-1 5-4 3 1 3 3 0 2 3 2 1 7 2 2 0 6 1 7 2 3 6 6 1 8 2 7 3 2-1 3-3-1-5 2-2 4-3 4-1 8 1 2 3 3 0 2 1 6 1 1 2 8-1 6 2 6 2 2 1 5-2 3-2 5 0 4 0 2 3 1-2 5 2 5 0 3-1 1-2 0-1 2-2 1-5 1-1 0-1 2-4 3-5-1-4 2-3-2-3 2-2-4 1-5-2-4 4-9 0-5-3-6 0-2 2-4 1-6-3-6 0-4-6-4-3 3-5-4-3 7-6 9 0 2-4 12 0 7-3 7-2 10 0 10 4 9 2 7-1 5 1 7-3 1-3-1-4-4-2-3-1-2-2-8-5-7-2-5-3 4-1 5-5-3-3 9-2 0-2-6 1-4 1-4 2-6 0-5 2 0 4 3 2 6-1-1 2-7 1-8 4-3-1 1-3-6-2 1-1 6-2-2-1-10-2 0-2-6 1-2 3-4 4 0 2-3 1-2 0-2 7-3 2-2 5 2 3 1 2 5 2-1 2-7 0-3 2-5 3-2-3 0-1-3 0-3-1-8 2 4 3-3 1-3 0-3-3-1 1 1 4 3 3-2 1 3 3 3 2 0 3-5-2 1 4-3 0 2 5-4 1-5-3-2-5-1-4-3-3-3-3 0-2-1 0 0-1-4-3 0-2 0-4 1-2-1-1-1-1-2-2-2-1-6-2-3-2-6-2-5-4 1-1-2-2-1-2-3-1-2 2-2-2 0-2 2-1-5 0-5 2 0 3 0 1 2 3 5 3 3 5 7 5 5 0 1 2-2 1 6 2 4 2 5 3 1 1-1 2-4-3-5-1-2 4 4 2-1 4-2 0-3 5-3 1 0-2 1-4 2-1-3-3-2-3-2-1-2-3-4-1-2-2-5-1-4-2-6-4-4-4-2-6-3 0-5-2-2 1-4 2-2 1-6 3-12-1-8 2-1 3 0 4-5 4-8 1-1 2-3 3-3 5 3 4-4 2-1 4-5 1-4 5-7 0-6 0-4 2-2 2-3 0-2-2-2-4-6-1-2 2-3-1-3 1 1-5-1-4-3 0-1-2 0-4 3-3 0-2 1-4 0-2-1-2 0-2 0-5-2-2 8-4 7 1 9 0 6 1 5-1 10 0 3-3 1-12-6-6-5-3-9-3-1-4 8-1 10 1-2-7 6 3 14-5 2-5 5-1 5-1 3-2 5-9 8-2 5 0 2-1 5 0 1 1 4-3-2-2 0-4-2-3 0-6 1-2 1-2 6 0 2-2 4-1 0 3-1 2 0 1 3 1-1 3-2-1-4 4 2 3 0 2 6 2 0 2 6-1 3-2 7 3 3 1 4-1 9-3 8-2 6 1 0 1 6 0 1-2 9-2-2-5 1-5 2-3 6-3 5 5 5 0 1-5 1-3-3 0-3-2-1-3 8-2 7-1 7 1 6 0 7-3-7-3-10 0-11 3-10 1-3-3-6-2 1-6-3-6 3-3 6-4 13-6 4-2 0-2-9-3-10 2-6 4 1 4-9 4-12 6-4 8 4 4 6 4-6 6-6 2-2 10-4 5-7 0-3 5-7 0-2-6-5-7-5-8-4-4-12 7-8 2-8-4-2-6-2-14 5-4 16-5 12-6 11-8 15-12 10-4 16-8 13-3 10 1 9-5 11 0 11-1 19 4-8 2 7 4 6-2 10 3 16 2 23 6 4 3 1 4-7 3-10 2-26-5-5 1 10 5 1 9 7 1 5 2 1-3-4-3 4-2 15 4 5-2-4-4 14-6 5 0 6 3 3-5-5-3 3-4-4-3 17 1 3 4-8 1 0 3 5 2 9-1 2-4 12-3 21-5 5 0-6 4 7 0 5-2 11 0 9-2 7 3 6-4-6-3 3-2 18 2 8 2 22 6 4-3-6-3 0-1-7-1 2-3-4-4 0-2 11-6 4-5 5-1 16 1 1 4-6 5 4 1 2 5-2 8 7 4-3 4-11 8 7 1 2-2 7-2 1-3 5-3-3-3 3-4-7 0-1-4 4-6-7-5 10-4-1-4 3 0 3 3-2 6 6 1-3-4 10-3 13 0 11 3-5-4-1-7 11-1 14 0 13-1-5-3 7-4 7 0 12-3 15-1 2-1 16-1 5 2 14-4 11 0 1-2 6-3 14-2 10 2-8 1Z',
    'M565 238l3 5 3 0 1 1-5 1-1 5-1 2-2 1 0 3 2 5 6 1 4 3 9 1 9-2 1-1-2-4 1-7-4-2 1-4-4 0 1-5 6 1 5-2-4-3-2-4-4 2-1 4-2-4 0-1 1-3-1-2-7-2-3-5-3-2 0-2 6 1 0-4 5-1 5 0 1-5-1-4-6 0-5-1-7 2-5 2-3 3-6 1-6 6 6 6-1 4 7 7Z',
    'M418 19l-13 2-11-1 4-2-3-2 12-1 3 3Z',
    'M900 16l-33 2 11-7 5-1 4 0 15 4Z',
    'M380 8l19 4-15 3-3 4-5 1-3 5-8 0-12-3 5-2-9-2-12-5-4-5 16-2 3 2 9 0 2-2 9 0Z',
    'M423 4l11 2-8 3-18 1-18-1-1-2-8 0-7-3 19-2 8 2 7-2Z',
    'M577 3l-8 1-6 0 0 1-7 1-7-1 3-2-13-1 12-1 9 0 1 2 4-2 5-1 9 2Z',
    'M870 13l-13 0-17-1-10-3-5-4-8-1 16-4 13-2 11 4 14 5Z',
    'M79 -7l3 1 21-1 18 2 12-2 5 3-7 3 15-2 29-2 18 1 4 2-25 5-3 1-19 1 14 0-7 5-5 3 0 7 7 4-9 0-10 2 11 3 1 6-6 0 8 5-14 1 7 2-2 2-8 1-8 0 7 4 0 3-12-3-3 2 8 2 8 3 2 5-10 1-5-2-7-4 2 4-7 4 16 0 8 0-16 5-16 5-18 2-7 0-6 3-8 6-13 4-4 0-8 2-9 1-5 4 0 4-3 4-10 5 3 5-3 5-3 5-9 1-9-5-2-127 13 2-14-3Z',
  ].join('');
  const about=document.getElementById('about');
  if(!about)return;
  const places=[
    {title:['Durham','杜伦'],lon:-1.58,lat:54.78,
      role:['Visiting PhD student','博士联合培养'],
      university:['Durham University','杜伦大学'],
      institute:['Institute for Computational Cosmology','计算宇宙学研究所（ICC）']},
    {title:['Shanghai','上海'],lon:121.47,lat:31.23,
      role:['PhD student in astronomy','天文学博士研究生'],
      university:['Shanghai Jiao Tong University','上海交通大学'],
      institute:['Tsung-Dao Lee Institute','李政道研究所（TDLI）']}
  ];
  const point=(lon,lat)=>[6*(lon+45),6*(81-lat)];
  // Interpolate the shorter great-circle arc between the two city centres.
  const rad=Math.PI/180;
  const [a,b]=places.map(({lon,lat})=>[
    Math.cos(lat*rad)*Math.cos(lon*rad),
    Math.cos(lat*rad)*Math.sin(lon*rad),
    Math.sin(lat*rad)
  ]);
  const route=Array.from({length:73},(_,k)=>{
    const [x,y,z]=a.map((v,i)=>v*(72-k)+b[i]*k);
    const pos=point(Math.atan2(y,x)/rad,Math.atan2(z,Math.hypot(x,y))/rad);
    return (k===0?'M':'L')+pos.map(v=>v.toFixed(1)).join(' ');
  }).join('');
  const figure=document.createElement('figure');
  figure.className='places';
  figure.id='places';
  figure.innerHTML=`
    <div class="places-window" role="group">
      <svg class="places-atlas" aria-hidden="true" viewBox="0 0 1260 456">
        <defs>
          <path id="places-land" d="${outline}" vector-effect="non-scaling-stroke"/>
          <pattern id="places-hatch" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(44)">
            <path d="M0 0V13" stroke="#8ebbee" stroke-width="1.2" opacity=".44"/>
          </pattern>
        </defs>
        <use href="#places-land" fill="#142e4c" stroke="#89b4de" stroke-width="1.15"/>
        <use href="#places-land" fill="url(#places-hatch)" stroke="none"/>
        <path d="${route}" stroke="#060f1e" stroke-width="3.8" vector-effect="non-scaling-stroke" opacity=".7"/>
        <path d="${route}" stroke="#ffd199" stroke-width="1.5" stroke-dasharray="4 6" vector-effect="non-scaling-stroke"/>
      </svg>
      ${places.map(place=>{
        const [x,y]=point(place.lon,place.lat);
        return `<button type="button" class="places-city" aria-controls="places-info" style="left:${x/12.6}%;top:${y/4.56}%">
          <svg aria-hidden="true" viewBox="-18 -39 36 44">
            <path d="M0 0C-4-8-14-15-14-23A14 14 0 1 1 14-23C14-15 4-8 0 0Z"/>
            <circle cy="-23" r="4"/><circle r="2"/>
          </svg>
          <span></span>
        </button>`;
      }).join('')}
    </div>
    <figcaption id="places-info" aria-live="polite" aria-atomic="true">
      <span></span><strong></strong><span></span>
    </figcaption>`;
  about.append(figure);
  const map=figure.querySelector('.places-window'),buttons=[...map.querySelectorAll('button')];
  const info=figure.querySelector('figcaption');
  let active=0;
  function render(){
    const lang=Number(document.documentElement.lang.startsWith('zh'));
    const item=places[active];
    map.setAttribute('aria-label',lang?'选择城市，查看求学经历':'Select a city to see my academic role');
    buttons.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(active===i));
      button.querySelector('span').textContent=places[i].title[lang];
    });
    ['role','university','institute'].forEach((key,i)=>info.children[i].textContent=item[key][lang]);
  }
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{
    if(i!==active){active=i;render()}
  }));
  document.addEventListener('languagechange',render);
  render();
})();

;
// The chapter background is an illustration. Only the density section samples the 2D teaching field.
(() => {
  'use strict';
  const $=q=>document.querySelector(q), root=document.documentElement;
  const sky=$('#universe'), shade=$('#penumbra'), system=$('#cosmos'), hero=$('#home');
  const tools=$('#field-tools'), viewer=$('#immersion'), audio=$('#track'), motion=$('#motion');
  const low=matchMedia('(prefers-reduced-motion: reduce)');
  const {sin,cos,PI,exp,sqrt,abs,floor,min,max}=Math, tau=2*PI;
  const clamp=v=>min(1,max(0,v)), smooth=v=>(v=clamp(v),v*v*(3-2*v));
  const tr=(a,b)=>root.lang.startsWith('zh')?b:a;
  const gl=sky.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  const ctx=gl?null:sky.getContext('2d');
  const F=Filtration, size=F.w*F.h;
  const small=matchMedia('(max-width:700px)').matches;
  const count=gl?(small?85000:151000):24500;
  const vertices=new Float32Array(20*count), lab=new Float32Array(count*2), samples=new Uint32Array(count);
  const pose=createIdeaFields(count);
  const questions=[...document.querySelectorAll('#ideas .questions details')];
  const controls=[...document.querySelectorAll('#idea-views button')];
  const ideaTitles=[
    ['Two points of view','两种眼光','How do we recognise a new idea?','我们如何辨认一个新想法？'],
    ['Open paths','未走完的路','What counts as progress on an unanswered question?','问题仍未解决，怎样才算有所进展？'],
    ['An idealised universe','理想化的宇宙','Where does a smooth model lose the cosmic web?','当模型抹平差异，宇宙网去了哪里？']
  ];
  let idea=0,priorPose,currentPose,turn=1,morph=1,fromBuffer,toBuffer;
  let ideaX=0,ideaY=0,ideaWidth=0,ideaHeight=0;
  let seed=459763;
  const random=()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296;
  const gauss=()=>sqrt(-2*Math.log(1-random()))*cos(tau*random());
  const choose=list=>list[floor(random()*list.length)];
  const origin=.477;
  // A sheet of filaments at several depths. Shared endpoints keep their substreams joined.
  const clusters=[
    [-.1,.15],[.044,.39],[.07,.06],[.19,-.04],[.25,.16],[.355,.08],[.456,.23],[.56,.09],[.70,-.04],[.84,.18],[.94,.06],[1.12,.25],
    [-.08,.73],[.09,.66],[.23,.49],[.35,.39],[.48,.55],[.57,.36],[.69,.55],[.78,.39],[.925,.57],[1.1,.47],
    [-.05,1.02],[.12,.91],[.21,.74],[.318,.95],[.395,.78],[.526,.825],[.61,.71],[.76,.875],[.875,.72],[.972,.938],[1.09,.71],
    [.02,1.19],[.247,1.13],[.46,1.11],[.62,1.13],[.822,1.07],[1.03,1.17],[.49,-.17],[.765,.267],[.035,.812]
  ].map(([x,y],i)=>({x,y,z:random()-.5,m:[1,5,6,10,13,16,18,23,27,29,31].includes(i)?1.5:.45+random()*.48}));
  function routes(){
    const arcs=[];
    function add(a,b,m){
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy*.62);
      const bend=(random()-.5)*.27,ripple=random()*.047,phase=random()*tau;
      const strands=Array.from({length:7},(_,i)=>[i===0?0:gauss()*.084,random()*tau,.7+random()*1.6]);
      const route={a,b,m,dx,dy,bend,len,ripple,phase,strands};
      for(let k=0;k<Math.ceil(len*m*38);k++)arcs.push(route);
    }
    for(const [m,...trail] of [
      [2.2,0,2,4,5,6,16,27,35],[1.75,39,7,6,17,19,40,9,10,11],
      [2,12,13,24,26,16,28,29,31,38],[1.45,3,2,1,13,41,23,25,26,27,29,30,20,21],
      [1.2,22,41,24,25,34,23,33],[.7,1,4,15,16,14,13,23],
      [.8,1,14,15,6],[.58,3,5,39],[.9,7,8,9,19,18,28,27],
      [1,40,17,18,20,10],[1.2,10,21,32,31,30,18,16],
      [.78,34,35,36,27,37,29],[1,36,37,31],[.52,2,5,15,26,14],
      [.7,22,23],[.65,5,7,17],[.55,19,20],[.64,3,4],[.83,0,1]
    ])for(let i=0;i+1<trail.length;i++)add(clusters[trail[i]],clusters[trail[i+1]],m);
    // Extend the original slice on every side so a wider field of view
    // still has connected filaments at its edges, including on rotation.
    const initial=clusters.length;
    for(let i=-3;i<=9;i++)for(let j=-3;j<=8;j++){
      const x=(i+(j%2?.48:0))*.17+(random()-.5)*.12;
      const y=j*.202+(random()-.5)*.14;
      if(x>-.10&&x<1.11&&y>-.10&&y<1.11)continue;
      if(clusters.some(q=>hypot2(q.x-x,q.y-y)<.007))continue;
      clusters.push({x,y,z:random()-.5,m:.38+random()*.72});
    }
    function hypot2(x,y){return x*x+.65*y*y}
    const linked=new Set();
    for(let i=initial;i<clusters.length;i++){
      const a=clusters[i];
      const near=clusters.map((b,k)=>({k,d:hypot2(a.x-b.x,a.y-b.y)}))
        .filter(o=>o.k!==i).sort((u,v)=>u.d-v.d);
      for(const {k} of near.slice(0,random()<.23?4:3)){
        const key=min(i,k)*clusters.length+max(i,k);
        if(linked.has(key))continue;
        linked.add(key);add(a,clusters[k],.72+.76*random());
      }
    }
    // Travel distances on the actual filament graph. For each grain,
    // light can arrive from either endpoint. This keeps the paths joined
    // even as the same graph bends in the music and pointer fields.
    const dist=clusters.map(a=>clusters.map(b=>a===b?0:Infinity));
    for(const edge of new Set(arcs)){
      const i=clusters.indexOf(edge.a),j=clusters.indexOf(edge.b);
      dist[i][j]=dist[j][i]=edge.len;
    }
    for(let k=0;k<dist.length;k++)for(const row of dist){
      const via=dist[k],hop=row[k];
      for(let j=0;j<row.length;j++)row[j]=min(row[j],hop+via[j]);
    }
    clusters.forEach((node,i)=>node.arrival=[16,14,18,6].map(id=>dist[id][i]));
    return arcs;
  }
  // Keep the original sampling order. Yield between batches so the index
  // can paint and accept input while its background is being prepared.
  async function build(){
    const onHome=()=>!document.hidden&&(!location.hash||location.hash==='#home')&&scrollY<innerHeight/2;
    let batchStart=performance.now();
    const arcs=routes();
    const strands=Array.from({length:66},()=>[random()*2-1,random()*tau,random()-.5,random()*.4]);
    for(let i=0,j=0;i<count;i++){
      if(i%4096===0&&performance.now()-batchStart>=9&&onHome()){
        if(window.scheduler?.yield)await window.scheduler.yield();
        else await new Promise(resolve=>setTimeout(resolve,0));
        batchStart=performance.now();
      }
      const route=choose(arcs),{a,b,dx,dy,bend,ripple,phase}=route;
      const u=random(),v=u*tau,sw=sin(PI*u);
      const knot=i%7===0,node=knot?(u>.5?b:a):null;
      const star=i%409===0, spark=i%2701===0, fog=i%61===0, dust=i%7===0;
      const [off,p,k]=random()<.42?route.strands[0]:choose(route.strands);
      const warp=sw*(bend+off+sin(v*k+p)*ripple*.58+.013*sin(v*2.1+phase)+.006*sin(5*v+p));
      const scatter=dust?.033:.0012+.009*random()**2.2;
      let x=a.x+dx*u-dy*.72*warp+scatter*gauss(),
          y=a.y+dy*u+dx*1.5*warp+scatter*gauss()*1.4,
          z=a.z+(b.z-a.z)*u+sw*.098*sin(phase+v)+gauss()*scatter*3;
      if(knot){
        const r=(.0036+.024*random()**2)*node.m;
        x=node.x+gauss()*r;y=node.y+gauss()*r*1.42;z=node.z+gauss()*r*2;
      }
      vertices[j++]=x;vertices[j++]=y;vertices[j++]=z;
      vertices[j++]=clamp(.19+.90*smooth((y-.46)*2.1)+.29*sin(7*x+3.1*y)+gauss()*.16);
      // Synthetic superlevel sheet. One pass through the whole map plus a second jittered sample.
      const ix=samples[i]=i*31337%size;
      vertices[j++]=(ix%F.w+random())/F.w;
      vertices[j++]=(floor(ix/F.w)+random())/F.h;
      vertices[j++]=F.field[ix];vertices[j++]=.03*gauss();
      // Broken, elliptical light arcs around a compact core.
      const [f,q,s]=choose(strands);
      const arc=i%13,atCore=arc<2;
      const phi=arc<6?v:((arc%2?3.99:.92)+gauss()*.57+.26*f);
      const radius=atCore?.046*random()**2:
        (.36+.11*f+.21*s+.022*cos(3*phi+q)+.012*sin(5*phi+q))*(.93+.1*sin(phi+.8));
      const crest=i%7===3||i%11===2;
      const lineRadius=.44+.047*cos(phi*2-.33)+.028*f+.011*sin(3*phi+.5);
      const r=crest?lineRadius+gauss()*.0028:radius+gauss()*(dust?.10:.0008+random()**5*.0135);
      vertices[j++]=r*cos(phi);vertices[j++]=r*sin(phi)*.82;
      vertices[j++]=crest?.12+.16*cos(phi):f*.32-.44*r*sin(phi)+.07*sin(q);
      vertices[j++]=crest?clamp(.25+.65*sin(phi+.9)):atCore?1:clamp(.68+.46*f+.32*cos(phi+q*.1));
      // Retain the seeded samples used by the other projections.
      gauss();gauss();gauss();
      for(let n=0;n<4;n++){
        vertices[j++]=knot?node.arrival[n]:
          min(a.arrival[n]+u*route.len,b.arrival[n]+(1-u)*route.len);
      }
      // Sparse grains are softly luminous, a few have diffraction spikes.
      vertices[j++]=random()*tau;
      vertices[j++]=spark?8.1:star?2.7+random():fog?-(14+random()*34):.58+1.13*random()**3;
      vertices[j++]=spark?.85:star?.8:fog?.052+random()*.04:dust?.14+random()*.19:(.21+random()**2*.64)*(knot?.94:.86);
      // Values above 1 tag distant stars. Other values spread secondary
      // strands into standing waves that taper to zero at every knot.
      vertices[j++]=i%17===0?2+u*1.28-.14:knot||i%3===0?0:sw*f;
    }
  }
  let theta=.75,labDirty=true;
  function updateField(e){
    const state=e?.detail;
    theta=state?state.theta:Number($('#theta').value)/100;
    const mask=state?state.mask:F.mask(theta), selected=state?.selected;
    for(let i=0;i<count;i++){
      const ix=samples[i], id=mask[ix];
      const loop=id>=0&&(!selected||selected[id]);
      const boundary=loop&&(mask[ix-1]===-2||mask[ix+1]===-2||mask[ix+F.w]===-2||mask[ix-F.w]===-2);
      lab[2*i]=boundary?1:loop?.26:0;
      lab[2*i+1]=id===-2?1:0;
    }
    labDirty=true;
    $('#immersion-theta').value=$('#theta').value;
    $('#immersion-theta').setAttribute('aria-valuetext',theta.toFixed(2));
    $('#immersion-count').textContent=$('#scan-count').textContent;
  }

  const vs=`
  precision highp float;
  attribute vec4 web, samplePt, halo, thoughtA, thoughtB, arrival, grain;
  attribute vec2 selection;
  uniform vec4 blend, mouse, shock, camera, trace, detail, study;
  uniform vec4 sound, fronts, peaks;
  uniform vec3 stage;
  uniform vec2 drift;
  uniform float time;
  varying vec3 tint;
  varying float kind;
  mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void main(){
    float t=time, seed=grain.x, aspect=stage.x;
    float music=max(0.,1.-dot(blend,vec4(1.)));
    vec2 metric=vec2(aspect,1.);
    float portrait=1.-smoothstep(.65,1.32,aspect);
    vec2 hub=mix(vec2(.477,.5),vec2(.50,.5),max(portrait,camera.z));
    vec2 fit=vec2(max(aspect,1.25),max(1.,aspect/1.25));
    vec2 st=web.xy-.5;
    vec2 cosmic=(st*.713)*metric;
    cosmic+=web.z*(.035+camera.y*.05)*vec2(cos(t*.16),sin(t*.23));
    cosmic*=camera.x;
    cosmic=spin(camera.y)*cosmic;
    vec2 slab=(samplePt.xy-.5)*fit*1.07;
    float zfield=.034*samplePt.z-.04+samplePt.w*.4;
    vec2 arc=spin(-.48+detail.x+.075*sin(.25*t))*halo.xy;
    arc*=min(1.25,aspect*1.05)*(1.10+detail.y*.26);
    arc+=vec2(.042*halo.z,.045*sin(t*.35)*halo.z);
    vec4 idea=mix(thoughtA,thoughtB,study.w);
    float dissolve=4.*study.w*(1.-study.w);
    vec2 strand=idea.xy;
    float distant=step(1.5,grain.w);
    float dim=blend.w*(1.-distant);
    float beat=.5+.5*cos(t*1.19+strand.y*8.-abs(strand.x)*4.);
    strand.x+=.009*sin(11.*strand.y+t*.43+idea.z*2.);
    strand.y+=.007*cos(11.*strand.x-t*.31+idea.z*2.);
    strand+=.082*dissolve*vec2(cos(seed+t),sin(seed+t));
    vec2 thought=study.xy+strand*study.z;
    // Sound deforms the volume before the shared lens and pointer.
    // trace holds the chapter framing, attack, page flash and music time.
    float ray=0.,voice=0.,tone=0.;
    vec2 chord=vec2(0.);
    if(music>.0001){
      vec4 gap=fronts-arrival;
      vec4 hit=exp(-gap*gap*1900.);
      vec4 trail=exp(-max(gap,vec4(0.))*14.)*smoothstep(vec4(-.012),vec4(.017),gap);
      ray=min(1.32,dot(peaks,(hit+.58*trail)*exp(-1.18*arrival)))*(1.-distant);
      float bass=sound.x, mid=sound.y, treble=sound.z, accent=trace.y;
      tone=sound.w;
      float phase=web.x*7.8+.8*web.z+.37*t;
      float flow=sin(phase+.86*sin(web.y*6.8+.24*t));
      float pitch=sin(phase*1.67-.74*trace.w+2.55*tone);
      float edge=sin(phase*2.7+web.y*9.1-.25*t);
      float span=grain.w*(1.-distant);
      float swell=.092*bass+.033*accent;
      float ridge=web.y-.545;
      float deltaY=web.y-(.83-.67*tone);
      voice=exp(-deltaY*deltaY*19.)*(.78*mid+.38*treble);
      chord=vec2(st.x*1.045*aspect,ridge*(.95+.2*abs(ridge)));
      chord+=vec2(.016*web.z+.017*sin(ridge*10.+t*.31),.025*web.z+.036*flow);
      chord*=.73*(1.+swell);
      chord.x+=min(1.,aspect)*(.033*mid*cos(phase+ridge*5.)+.023*ray*flow);
      chord.y+=trace.x+mid*(.048*pitch+.039*flow)+.032*bass*edge
        +.027*ray*cos(phase)+span*(.019+.027*treble+.024*ray)*edge;
      chord.y+=.026*(.5-tone)*mid;
    }
    vec2 pos=cosmic*blend.x+slab*blend.y+arc*blend.z+thought*blend.w+chord*music;
    float z=dot(vec4(web.z,zfield,halo.z,idea.z),blend)+web.z*music;
    float warm=dot(vec4(web.w,selection.x,halo.w,idea.w),blend)+music*web.w;
    // A fraction of the tracers stay in a more distant, wider slice.
    pos=mix(pos,(vec2(fract(seed*2.19),fract(seed*3.31+grain.w-2.))-.5)*1.22*metric,distant);
    z=mix(z,-.43,distant);
    float closer=1.+z*.147;
    pos*=mix(closer,1.+idea.z*.06,dim);
    float movement=1.-.87*dim;
    pos+=movement*(drift*z*.21+vec2(.0,camera.w*(.77+z*.46)*(1.-music)));
    pos+=movement*vec2(.016*sin(pos.y*8.+z*5.-t*.48)+.009*sin(pos.y*17.+t*.39),
              .019*cos(pos.x*5.+z*4.+.37*t)+.006*sin(14.*pos.x+t*.35));
    pos+=vec2(.0022*cos(seed+time*.8),.0023*sin(seed-time*.75));
    // A single spatial deformation acts on cores, connecting streams and diffuse particles.
    vec2 dv=mouse.xy-pos;
    float d2=dot(dv,dv), pull=mouse.z*exp(-d2*(10.+dim*24.))*(1.-.33*dim);
    pos+=pull*(dv*.76+vec2(-dv.y,dv.x)*(.39+.12*sin(t)));
    vec2 sep=pos-shock.xy;
    float dist=length(sep), age=shock.z;
    float wavefront=exp(-pow(abs(dist-age*.52)*11.,2.))*exp(-age*1.7);
    float pulse=exp(-age*1.85)*(1.-exp(-age*18.))*exp(-dist*dist*4.);
    pos+=sep/(dist+.017)*(pulse*(.244+sin(seed)*.117)+wavefront*.089);
    pos+=pulse*.071*vec2(cos(seed),sin(seed));
    pos+=camera.z*(.075*vec2(sin(seed),cos(seed))+.031*vec2(-pos.y,pos.x));
    vec2 xy=pos/metric+hub;
    gl_Position=vec4(2.*xy.x-1.,1.-2.*xy.y,0.,1.);
    float px=grain.y;
    kind=px<0.?-1.:step(4.5,px);
    float size=abs(px)*stage.y*closer*(px<0.?.92:px>4.5?2.45:1.96);
    size*=1.+blend.y*.38-.13*dim-.08*blend.x;
    float glint=sound.z*smoothstep(1.5,3.2,px);
    size*=1.+music*(.085*sound.x+.17*ray+.35*glint);
    gl_PointSize=max(1.,size*(1.+.17*pull));
    float glow=grain.z*(.90+.13*sin(seed+t*1.54))*(1.+pull*.8+wavefront*.72);
    float density=smoothstep(.30,2.94,samplePt.z);
    float visible=selection.y*(.22+1.58*density)+selection.x*(1.37+density);
    glow*=mix(1.,.015+visible*1.93,blend.y*(1.-distant));
    glow*=1.+trace.z*.6;
    glow*=mix(1.,.72+.34*sin(web.x*6.+t*.77),blend.x*detail.z);
    glow*=1.-.57*camera.z;
    float shimmer=pow(max(0.,.5+.5*sin(14.*web.x-6.*web.y-1.3*t)),6.);
    glow*=stage.z*(1.+.32*shimmer*blend.x);
    glow*=1.+.37*blend.z;
    glow*=1.+music*(.38+.23*sound.x+.34*trace.y+.88*voice+1.78*ray+glint);
    float pulseTrail=pow(clamp(beat,0.,1.),7.);
    glow*=mix(1.,(.92+.84*pulseTrail)*(.98-.52*dissolve),dim);
    glow*=mix(1.,.28,distant);
    vec3 blue=mix(vec3(.085,.31,.86),vec3(.47,.86,1.),smoothstep(-.28,.54,z+.16*sin(10.*web.y)));
    vec3 gold=mix(vec3(1.,.32,.10),vec3(1.,.78,.49),smoothstep(-.5,.5,z));
    vec3 rgb=mix(blue,gold,clamp(warm+.05*sin(seed),0.,1.));
    vec3 coolInk=mix(vec3(.10,.34,.97),vec3(.56,.93,1.),.5+.46*cos(strand.x*14.+strand.y*6.+seed*.36));
    vec3 warmInk=mix(vec3(.99,.26,.07),vec3(1.,.86,.58),.56+.44*sin(seed*.61+strand.y*9.));
    rgb=mix(rgb,mix(coolInk,warmInk,idea.w),dim);
    if(music>.0001){
      float hue=.48+.47*sin(6.*web.x+web.y*3.+web.z*2.6+.85*tone);
      vec3 ice=mix(vec3(.045,.18,.94),vec3(.28,.83,1.),.46+.4*web.z+.18*sin(seed));
      vec3 ember=mix(vec3(.95,.19,.06),vec3(1.,.71,.32),.49+.4*web.z+.16*sin(seed));
      vec3 colour=mix(ice,ember,smoothstep(.43,.94,hue));
      colour=mix(colour,vec3(.36,.80,1.),.48*voice);
      colour=mix(colour,vec3(1.,.63,.24),min(1.,ray*1.42));
      colour=mix(colour,vec3(1.,.94,.78),smoothstep(.64,1.3,ray));
      rgb=mix(rgb,colour,music);
    }
    rgb=mix(rgb,vec3(.19,.64,1.),.58*blend.y*selection.y);
    rgb=mix(rgb,vec3(1.,.99,.88),smoothstep(1.7,3.6,px)*.79);
    // A narrow range of dusty blue and amber keeps the background behind the text.
    float value=dot(rgb,vec3(.24,.62,.14));
    vec3 neutral=value*vec3(.86,.94,1.03);
    rgb=mix(neutral,rgb,.36-.17*blend.x+.07*music);
    tint=rgb*glow;
  }`;
  const fs=`
  precision mediump float;
  varying vec3 tint;
  varying float kind;
  void main(){
    vec2 a=abs(2.*gl_PointCoord-1.);
    float r=dot(a,a);
    float intensity=.91*exp(-r*4.4);
    if(kind<-.5) intensity=.68*exp(-r*5.);
    if(kind>.5) intensity=exp(-r*165.)+.077*exp(-r*6.)+.22*max(0.,1.-sqrt(r))*exp(-min(a.x,a.y)*63.);
    gl_FragColor=vec4(tint*intensity,1.);
  }`;
  const uniforms={};
  let labBuffer;
  function initGL(){
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    for(const key of 'blend mouse shock camera trace detail study sound fronts peaks stage drift time'.split(' '))uniforms[key]=gl.getUniformLocation(program,key);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    for(const [idx,key] of ['web','samplePt','halo','arrival','grain'].entries()){
      const loc=gl.getAttribLocation(program,key);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,4,gl.FLOAT,false,80,16*idx);
    }
    function studyBuffer(key,poseData){
      const buffer=gl.createBuffer(),loc=gl.getAttribLocation(program,key);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,poseData||count*16,gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,4,gl.FLOAT,false,0,0);
      return buffer;
    }
    fromBuffer=studyBuffer('thoughtA',priorPose);
    toBuffer=studyBuffer('thoughtB',currentPose);
    labBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,labBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,lab.byteLength,gl.DYNAMIC_DRAW);
    const loc=gl.getAttribLocation(program,'selection');
    gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    labDirty=true;
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE_MINUS_DST_COLOR,gl.ONE);gl.clearColor(.022,.038,.067,1);
  }
  const views=[
    ['Cosmic web','宇宙网','An illustration of filaments and voids','细丝与空洞的艺术示意'],
    ['Persistence','持续同调','Synthetic density field','二维合成密度场'],
    ['Light around a halo','暗晕周围的弧光','An interpretation of gravitational lensing','引力透镜的艺术演绎'],
    ideaTitles[0],
    ['Tidal Nocturne','潮汐夜曲','Galaxy 020 · A cosmic web in sound','星系 020 · 随声音起伏的宇宙网']
  ];
  const route=[['neutrinos',0],['filtration',1],['lensing',2],['publications',0],['network',0],['ai',0],['studio',4],['ideas',3],['about',0],['contact',0]];
  const chapters=route.map(([id,view])=>({node:$('#'+id),id,view}));
  let W=0,H=0,dpr=1,y=0,t=0,last=0,frame=0,prevScroll=-200,scrollOffset=0;
  let scene=-1,chapter=chapters[0],mix=[1,0,0,0,0],start=mix.slice(),transition=1;
  let px=0,py=0,tx=0,ty=0,yaw=0,tilt=0,pull=0,dragging=false,age=10,ix=0,iy=0;
  let zoom=1,angle=0,rz=0,lensPhase=0,redshift=2,bin=5,densityBias=0,flash=0;
  let started=false,layout=true,survey=true,render=true,visible=false,lost=false;
  let maskBoxes=[],heroHeight=0,barHeight=0,homeFraction=0,anchorY=0;
  const transport=$('#field-transport'), concert=$('#concert-view'), player=$('#studio .player');
  let bandY=0,bandOffset=0;
  const mask=shade.getContext('2d');
  const scratch=document.createElement('canvas'), layer=scratch.getContext('2d');
  const stopped=()=>low.matches||root.dataset.paused==='true';
  const open=()=>viewer.open;
  const label=(button,text)=>{button.setAttribute('aria-label',text);button.title=text};
  function labels(){
    const off=stopped(), info=scene===3?ideaTitles[idea]:views[max(scene,0)];
    transport.hidden=scene!==4;
    $('#idea-views').hidden=scene!==3;
    $('#immersion-threshold').hidden=scene!==1;
    $('#field-name').textContent=tr(info[0],info[1]);
    $('#field-caption').textContent=tr(info[2],info[3])+(scene===1?'  ·  θ = '+theta.toFixed(2):'');
    $('#field-hint').textContent=off?tr('Motion paused','动画已暂停'):
      matchMedia('(pointer:coarse)').matches?tr('Drag to warp · Tap to scatter','拖动牵引 · 轻触散开'):tr('Move to warp · Click to scatter · Esc to return','移动鼠标牵引 · 点击散开 · Esc 返回');
    label($('#expand-field'),tr('Explore background','只看背景'));
    label($('#close-field'),tr('Return to page','返回正文'));
    label($('#field-prev'),tr('Previous view','上一场景'));label($('#field-next'),tr('Next view','下一场景'));
    for(const b of [$('#field-motion'),$('#field-play')]){
      b.hidden=low.matches;
      label(b,off?tr('Resume motion','继续动画'):tr('Pause motion','暂停动画'));
      b.querySelector('use').setAttribute('href',off?'#play':'#pause');
    }
  }
  function syncStudies(){
    if(!gl||lost)return;
    gl.bindBuffer(gl.ARRAY_BUFFER,fromBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,priorPose);
    gl.bindBuffer(gl.ARRAY_BUFFER,toBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,currentPose);
    gl.bindBuffer(gl.ARRAY_BUFFER,labBuffer);
  }
  function prepareStudy(){
    if(currentPose||!started)return;
    priorPose=currentPose=pose(idea,vertices);
    syncStudies();
  }
  function displayStudy(id){
    if(id!==idea){
      if(currentPose){
        if(morph===1)priorPose=currentPose;
        else priorPose=priorPose.map((v,i)=>v*(1-morph)+currentPose[i]*morph);
        currentPose=pose(id,vertices);
        turn=morph=stopped()||scene!==3?1:0;
        syncStudies();
      }
      idea=id;
    }
    sky.dataset.idea=String(idea);
    controls.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===idea)));
    questions.forEach((q,i)=>q.toggleAttribute('data-active',i===idea&&q.open));
    labels();render=true;wake();
  }
  // The background follows the most recently opened argument. Readers can
  // still compare several answers side by side with the picture on desktop.
  let recent=questions.map((q,i)=>i).filter(i=>questions[i].open);
  let reading=recent[recent.length-1]||0,requested=-1;
  const compact=matchMedia('(max-width:880px)');
  questions.forEach((q,i)=>q.querySelector('summary').addEventListener('click',()=>{
    requested=q.open?-1:i;
  }));
  function keepCurrent(id){
    for(const [i,q] of questions.entries())if(i!==id)q.open=false;
  }
  compact.addEventListener('change',()=>{if(compact.matches)keepCurrent(reading)});
  function frameStudy(id){
    const field=$('.idea-space').getBoundingClientRect();
    const question=questions[id].getBoundingClientRect();
    const bottom=H-20;
    if(field.top>=72&&question.bottom<=bottom)return;
    const distance=Math.max(question.top-((H+field.height)*.5),field.top-74);
    const dy=question.bottom-field.top<H-74?field.top-74:Math.min(distance,question.top-76);
    if(Math.abs(dy)>4)window.scrollBy({top:dy,behavior:stopped()?'instant':'smooth'});
  }
  questions.forEach((q,id)=>q.addEventListener('toggle',()=>{
    recent=recent.filter(i=>i!==id);
    if(q.open){
      recent.push(id);
      if(compact.matches&&requested===id){
        keepCurrent(id);
        requestAnimationFrame(()=>{if(!open()&&q.open)frameStudy(id)});
      }
      if(requested===id)requested=-1;
    }
    reading=recent.length?recent[recent.length-1]:id;
    if(!open())displayStudy(reading);
  }));
  controls.forEach((b,i)=>b.onclick=()=>displayStudy(i));
  function setScene(index,immediate=false){
    if(scene===index&&!immediate)return;
    if(index===3)prepareStudy();
    const first=scene<0;
    scene=index;start=mix.slice();
    transition=first||immediate||stopped()?1:0;
    if(transition===1)mix=views.map((_,i)=>Number(i===scene));
    sky.dataset.scene=open()?'gallery-'+scene:chapter.id;
    render=true;labels();
  }
  function measure(){
    layout=false;survey=true;
    heroHeight=hero.getBoundingClientRect().bottom+scrollY;
    barHeight=$('.bar').offsetHeight;
    anchorY=$('#research').getBoundingClientRect().bottom+scrollY;
    for(const ch of chapters){
      const r=ch.node.getBoundingClientRect();ch.top=r.top+scrollY;ch.height=r.height;
    }
    const space=$('.idea-space').getBoundingClientRect();
    ideaX=space.left+space.width*.56;
    ideaY=space.top+scrollY+space.height*.5;
    ideaWidth=space.width;ideaHeight=space.height;
    const playerBounds=player.getBoundingClientRect();
    const credits=$('#studio .credits').getBoundingClientRect();
    const list=$('#studio .work-list').getBoundingClientRect();
    bandY=scrollY+(W<=880?credits.bottom+playerBounds.top:playerBounds.bottom+list.top)*.5;
    const boxes=[];
    // Quiet the paper only where the reader actually needs it. No full-section opaque panels.
    const add=(s,a,pad=7)=>{
      for(const el of document.querySelectorAll(s)){
        const r=el.getBoundingClientRect();
        if(r.height&&r.width)boxes.push([r.left-pad,r.top+scrollY-pad,r.width+2*pad,r.height+2*pad,a]);
      }
    };
    add('.intro',.84,0);
    add('#home .profile',.76,10);
    add('.pillar strong,.pillar .purpose',.65,6);
    add('#places-info',.75,5);
    add('.chapter h2,.lab-intro h3,.archive-head',.54,5);
    add('.chapter .prose p,.lab-intro p,.ideas-title p,.chapter h4,.method-body>div,.bio,.links,.questions p,#chinese-introduction p,.paper-details',.78,7);
    add('.cite-line,.credits,#readout,.lab-caption,.lab-tools,.slice .switches,.slice figcaption,.end,.paper summary,.work-list a,.questions summary,.methods summary,#chinese-introduction summary',.58,1);
    add('.evidence,.lab-plots figure,.player',.77,5);
    add('#studio .prose p,#studio .credits,.concert-caption,.sound-head',.63,6);
    add('#studio h2',.68,8);
    add('#studio .work-list a',.47,5);
    add('.intervals,#mass-plot,#spectrum,.lab-plot',.58,0);
    add('#study',.74,0);
    add('.questions,.ideas-title',.43,16);
    maskBoxes=boxes;
  }
  function shadow(){
    const w=shade.width,h=shade.height,d=w/W;
    layer.setTransform(1,0,0,1,0,0);layer.clearRect(0,0,w,h);
    layer.fillStyle='#060a13';
    for(const [x,top,width,height,a] of maskBoxes){
      if(top+height<y-56||top>y+H+56)continue;
      layer.globalAlpha=a;
      layer.fillRect(x*d,(top-y)*d,width*d,height*d);
    }
    mask.clearRect(0,0,w,h);
    mask.filter='blur('+max(2,Math.round(d*min(28,W*.021)))+'px)';
    mask.drawImage(scratch,0,0);
    mask.filter='none';
  }
  function readScroll(){
    survey=false;y=scrollY;
    const upper=heroHeight-y;
    homeFraction=open()?0:1-smooth((H-upper)/(H*.83));
    const opacity=.40-.02*homeFraction;
    system.style.opacity=open()?.72:opacity;
    visible=opacity>.0001||open();
    const onHome=upper>barHeight+1;
    tools.hidden=onHome||open();
    tools.classList.toggle('docked',W<=880&&!onHome&&y<anchorY-barHeight-55);
    if(!visible||open())return;
    const center=y+H*.5;
    let here=chapters[0];
    for(const c of chapters)if(c.top<=center)here=c;
    // The play button can already be visible before the centre line
    // crosses the chapter boundary, especially in a tall browser.
    if(!audio.paused&&here.id!=='studio'&&homeFraction===0){
      const r=player.getBoundingClientRect();
      if(r.top<H-35&&r.bottom>60)here=chapters.find(c=>c.id==='studio');
    }
    if(chapter!==here||scene===-1||sky.dataset.scene!==here.id){
      chapter=here;sky.dataset.scene=here.id;
      setScene(chapter.view,scene<0||abs(prevScroll-y)>H*1.6);
    }
    tools.classList.toggle('local-view',here.id==='ai'||here.id==='network');
    if(here.id==='network')system.style.opacity='.19';
    if(here.id==='ideas')system.style.opacity='.69';
    if(here.id==='studio')system.style.opacity=audio.paused?'.43':'.60';
    if(here.id==='ai')system.style.opacity='.21';
    if(here.id==='ideas'&&W<=880){
      const top=ideaY-y-ideaHeight*.5;
      tools.style.top=max(70,min(H-54,top+2))+'px';
    }else tools.style.removeProperty('top');
    prevScroll=y;
    scrollOffset=stopped()?0:max(-.5,min(.5,(here.top+here.height*.5-center)/H))*.25;
    shadow();render=true;
  }
  function resize(){
    W=innerWidth;H=innerHeight;
    dpr=min(devicePixelRatio||1,gl?1.65:1.25,sqrt(3570000/(W*H)));
    sky.width=Math.round(W*dpr);sky.height=Math.round(H*dpr);
    if(gl)gl.viewport(0,0,sky.width,sky.height);
    scratch.width=shade.width=Math.ceil(W/5);scratch.height=shade.height=Math.ceil(H/5);
    layout=survey=render=true;wake();
  }
  // The same projection scales to the reading space or fills the viewer.
  function placement(){
    const full=open(),stacked=W<=880;
    const x=full||stacked?W*.5:ideaX;
    const cy=full?H*.474:stacked?max(H*.16,min(H*.69,ideaY-y)):H*.49;
    const scale=full?min(W*.86,H*.755):stacked?min(ideaWidth*.97,ideaHeight*1.18):min(ideaWidth*1.14,H*.81);
    const aspect=W/H;
    const hub=gl?.477+.023*(1-smooth((aspect-.65)/.67)):origin;
    return [x/H-aspect*hub,cy/H-.5,scale/H];
  }
  const sprites=gl?null:['#8d9bad','#c0aa90','#dfd4ba'].map(hue=>{
    const sprite=document.createElement('canvas');
    sprite.width=sprite.height=64;
    const pen=sprite.getContext('2d'),gradient=pen.createRadialGradient(32,32,0,32,32,32);
    gradient.addColorStop(0,hue);gradient.addColorStop(.21,hue+'61');
    gradient.addColorStop(.55,hue+'1a');gradient.addColorStop(1,hue+'00');
    pen.fillStyle=gradient;pen.fillRect(0,0,64,64);
    return sprite;
  });
  function drawFallback(bloom,band,beat,fronts,peaks,clock){
    const [bass,mid,treble,tone]=band;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle='#050912';ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
    const impulse=exp(-age*1.88)*(1-exp(-age*17)),aspect=W/H,compression=min(1,aspect);
    const rz0=cos(angle),rz1=sin(angle);
    const [sx,sy,sz]=placement();
    for(let i=0,j=0;i<count;i++,j+=20){
      const v=vertices,seed=v[j+16],size=v[j+17],z=v[j+2],k=i*4;
      let fx=0,fy=0,hue=0;
      if(mix[3]){
        const u=priorPose[k]*(1-morph)+currentPose[k]*morph;
        const vv=priorPose[k+1]*(1-morph)+currentPose[k+1]*morph;
        const haze=4*morph*(1-morph);
        fx=sx+sz*(u+.008*sin(11*vv+t*.43)+.082*haze*cos(seed+t));
        fy=sy+sz*(vv+.006*cos(11*u-t*.31)+.082*haze*sin(seed+t));
        hue=priorPose[k+3]*(1-morph)+currentPose[k+3]*morph;
      }
      let a=(v[j]-.5)*aspect*.713*zoom,b=(v[j+1]-.5)*.713*zoom;
      let mx=0,my=0,ray=0,voice=0;
      if(mix[4]){
        for(let n=0;n<4;n++){
          const dist=v[j+12+n],delta=fronts[n]-dist;
          if(peaks[n]>.001&&delta>-.08&&delta<.45)
            ray+=peaks[n]*exp(-1.18*dist)*(exp(-1900*delta*delta)+(delta>0?.55*exp(-14*delta):0));
        }
        ray=min(1.32,ray);
        const ridge=v[j+1]-.545,phase=v[j]*7.8+.8*z+.37*t;
        const flow=sin(phase+.86*sin(v[j+1]*6.8+.24*t)),edge=sin(phase*2.7+v[j+1]*9.1-.25*t);
        const pitch=sin(phase*1.67-.74*clock+2.55*tone),swell=.73*(1+.092*bass+.033*beat);
        const span=v[j+19]>1.5?0:v[j+19];
        voice=exp(-19*(v[j+1]-.83+.67*tone)**2)*(.78*mid+.38*treble);
        mx=((v[j]-.5)*1.045*aspect+.016*z+.017*sin(ridge*10+t*.31))*swell
           +compression*(.033*mid*cos(phase+ridge*5)+.023*ray*flow);
        my=bandOffset+(ridge*(.95+.2*abs(ridge))+.025*z+.036*flow)*swell+
           mid*(.048*pitch+.039*flow)+.032*bass*edge+.027*ray*cos(phase)
           +span*(.019+.027*treble+.024*ray)*edge+.026*(.5-tone)*mid;
      }
      let x=(a*rz0-b*rz1)*mix[0]+(v[j+4]-.5)*max(1.25,aspect)*mix[1]+(v[j+8]*.88+v[j+9]*.48)*compression*mix[2]+fx*mix[3]+mx*mix[4];
      let yy=(a*rz1+b*rz0)*mix[0]+(v[j+5]-.5)*max(1,aspect/1.25)*mix[1]+(v[j+9]*.88-v[j+8]*.48)*compression*mix[2]+fy*mix[3]+my*mix[4];
      x+=(1-.92*mix[3])*(yaw*z*.2+.025*sin(yy*9+z*2+t*.41))+bloom*.04*cos(seed);
      yy+=(1-.92*mix[3])*(tilt*z*.2+.02*cos(x*7+z*2+t*.36)+rz*(1-mix[4]))+bloom*.05*sin(seed);
      const dx=px-x,dy=py-yy,warp=pull*exp(-(10+24*mix[3])*(dx*dx+dy*dy))*(1-.33*mix[3]);
      x+=warp*(.7*dx-.38*dy);yy+=warp*(.7*dy+.38*dx);
      const dist=sqrt((x-ix)**2+(yy-iy)**2);
      const push=impulse*(.23+.13*sin(seed))*exp(-4*dist*dist)/(.012+dist);
      x+=push*(x-ix);yy+=push*(yy-iy);
      const screenX=W*origin+x*H,screenY=H*(.5+yy);
      const warm=v[j+3]*mix[0]+lab[i*2]*mix[1]+v[j+11]*mix[2]+hue*mix[3] +(.48+.47*sin(6*v[j]+v[j+1]*3+z*2.6+.85*tone)+ray)*mix[4];
      const strength=1-mix[1]+mix[1]*(.06+lab[i*2]+lab[i*2+1]*.83);
      ctx.globalAlpha=clamp(v[j+18]*strength*(1-(small?.64:.23)*mix[3])*(1+.6*warp+mix[4]*(.12+.25*bass+.3*beat+.78*voice+1.8*ray)));
      ctx.fillStyle=ray*mix[4]>.73?'#ece0c8':warm>.56?'#b7ae9f':z>.16?'#afc0d1':'#798da8';
      if(mix[4]>.01&&(size<0||size>2.5)){
        const d=size<0?-size:4.8*size*(1+.3*treble);
        const stamp=sprites[ray>.73?2:warm>.56?1:0];
        ctx.drawImage(stamp,screenX-d/2,screenY-d/2,d,d);
        if(size>0)ctx.fillRect(screenX-1,screenY-1,2,2);
      }else if(size<0){ctx.beginPath();ctx.arc(screenX,screenY,-size*.32,0,tau);ctx.fill()}
      else {
        const pixel=min(size*1.2,10-8*mix[3])*(1+mix[4]*(.09*bass+.3*ray+(size>2?.39*treble:0)));
        ctx.fillRect(screenX,screenY,pixel,pixel);
      }
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  const quiet={bands:new Float32Array(4),accent:0,fronts:new Float32Array(4),peaks:new Float32Array(4)};
  function paint(){
    const {bands,accent,fronts,peaks}=mix[4]>.0001&&!stopped()?nocturne.read():quiet;
    const clock=audio.currentTime;
    const scatter=sin(transition*PI)**2;
    if(!gl){drawFallback(scatter,bands,accent,fronts,peaks,clock);return}
    if(labDirty&&mix[1]>.001){gl.bufferSubData(gl.ARRAY_BUFFER,0,lab);labDirty=false}
    gl.clear(gl.COLOR_BUFFER_BIT);
    const u=uniforms;
    gl.uniform4f(u.blend,mix[0],mix[1],mix[2],mix[3]);
    gl.uniform4f(u.study,...placement(),morph);
    gl.uniform4f(u.mouse,px,py,pull,0);
    gl.uniform4f(u.shock,ix,iy,age,0);
    gl.uniform4f(u.camera,zoom,angle,scatter,rz);
    gl.uniform4f(u.trace,bandOffset,accent,flash,clock);
    gl.uniform4fv(u.sound,bands);
    gl.uniform4fv(u.fronts,fronts);
    gl.uniform4fv(u.peaks,peaks);
    gl.uniform4f(u.detail,lensPhase,(redshift-2)*.28+(bin-5)*.065,densityBias,0);
    const bright=(small?.98:1.34)*min(1.22,max(.81,sqrt(W*H/1010000)));
    const exposure=(open()?1.12:W<=880?.80:.78)*(idea===1?.57:1);
    gl.uniform3f(u.stage,W/H,dpr,bright*(1.-mix[2]*.16-mix[3])+exposure*mix[3]);
    gl.uniform2f(u.drift,yaw,tilt);
    gl.uniform1f(u.time,t);
    gl.drawArrays(gl.POINTS,0,count);
  }
  function wake(){
    if(started&&!frame&&!document.hidden&&!lost)frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(document.hidden||lost)return;
    if(layout)measure();
    if(survey)readScroll();
    if(!visible){last=0;return}
    const frozen=stopped();
    const bandTarget=open()?-.025:max(-.22,min(.32,(bandY-y)/H-.5));
    if(frozen||!last)bandOffset=bandTarget;
    if(!frozen){
      const concertActive=mix[4]>.01&&!audio.paused;
      const interval=gl?(homeFraction>.98?30:concertActive?14:dragging||age<1.1||transition<1?19:30):40;
      if(!render&&last&&now-last<interval){wake();return}
      const dt=last?min(.1,(now-last)/1000):.025;
      last=now;t+=dt;age+=dt;
      const ease=1-exp(-dt*8), rate=1-exp(-dt*3.8);
      px+=(tx-px)*ease;py+=(ty-py)*ease;pull+=((dragging?1:0)-pull)*ease;
      yaw+=((dragging?tx*.42:0)-yaw)*rate;tilt+=((dragging?ty*.5:0)-tilt)*rate;
      rz+=((open()?0:scrollOffset)-rz)*ease;
      bandOffset+=(bandTarget-bandOffset)*ease;
      const mode=chapter.id;
      const target=mode==='publications'?.18:mode==='about'?-.24:mode==='contact'?-.31:0;
      angle+=((open()?0:target)+.025*sin(t*.25)-angle)*rate;
      zoom+=((open()?1:1+abs(target)*.18+abs(scrollOffset)*.08)-zoom)*rate;
      flash*=exp(-dt*2.6);
      if(turn<1){
        turn=min(1,turn+dt/.98);
        morph=smooth(turn);
      }
      if(transition<1){
        transition=min(1,transition+dt/1.17);
        const amount=smooth(transition);
        mix=start.map((v,j)=>v*(1-amount)+Number(j===scene)*amount);
      }
      render=true;
    }else last=0;
    if(render){paint();render=false}
    if(!frozen)wake();
  }
  function locate(e){
    const hub=gl?origin+.023*(1-smooth((W/H-.65)/.67)):origin;
    tx=(e.clientX-W*hub)/H;ty=e.clientY/H-.5;
  }
  function scatter(e){
    if(stopped()||!visible)return;
    if(e)locate(e);
    ix=tx;iy=ty;age=0;dragging=false;wake();
  }
  function move(e){
    if(stopped()||!visible)return;
    if(e.target.closest('.bar,#network,#field-tools,#immersion button,#idea-views,#immersion-threshold')){release();return}
    if(e.target.closest('.transport,.concert-caption')||scene===3&&e.target.closest('.questions,.ideas-title')){release();return}
    if(!dragging&&pull<.04){locate(e);px=tx;py=ty}
    locate(e);dragging=true;wake();
  }
  const release=()=>{dragging=false};
  document.addEventListener('pointermove',move,{passive:true});
  document.addEventListener('pointerdown',move,{passive:true});
  document.addEventListener('pointerup',release,{passive:true});
  document.addEventListener('pointercancel',release);
  document.addEventListener('pointerleave',release);
  window.addEventListener('blur',release);
  document.addEventListener('click',e=>{
    if(!visible||e.target.closest('#network,.bar,button,a,input,select,label,summary,#study,.evidence,.lab-plots'))return;
    if(!open()&&!getSelection()?.isCollapsed)return;
    scatter(e);
  });
  function activate(){
    flash=stopped()?0:1;render=true;wake();
  }
  let pendingField;
  document.addEventListener('densitychange',e=>{
    if(started)updateField(e);
    else pendingField=e;
    if(open())labels();
    render=true;wake();
  });
  document.addEventListener('halochange',e=>{
    if(redshift!==e.detail.z||bin!==e.detail.bin){
      redshift=e.detail.z;bin=e.detail.bin;activate();
    }
  });
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-nu],[data-study],[data-lens],[data-filter],[data-band]');
    if(!button)return;
    if(button.dataset.nu||button.dataset.study){
      const group=button.dataset.nu||button.dataset.study;
      densityBias=['statistic','dimension','field','probes','prior','web','nodes','loops'].indexOf(group)%5*.25;
    }
    if(button.dataset.lens)lensPhase=({centre:0,mass:.34,abundance:-.48})[button.dataset.lens];
    activate();
  });
  $('#parameter').addEventListener('change',activate);
  function changeMotion(){
    last=0;release();
    if(stopped()){
      pull=0;age=10;flash=0;yaw=tilt=0;turn=morph=1;
      if(scene>=0&&transition<1)setScene(scene,true);
    }
    labels();render=true;wake();
  }
  function invalidate(){layout=true;wake()}
  function scroll(){
    survey=true;wake();
  }
  for(const e of ['play','pause'])audio.addEventListener(e,()=>{if(!open())scroll()});
  function cycle(dir){setScene((scene+dir+views.length)%views.length);wake()}
  $('#immersion-theta').oninput=e=>{
    const range=$('#theta');
    range.value=e.target.value;
    range.dispatchEvent(new Event('input',{bubbles:true}));
  };
  $('#field-motion').onclick=$('#field-play').onclick=()=>motion.click();
  $('#field-prev').onclick=()=>cycle(-1);
  $('#field-next').onclick=()=>cycle(1);
  let opener;
  function expand(button){
    opener=button;
    if(button===concert)setScene(4,true);
    viewer.showModal();root.classList.add('immersed');
    tools.hidden=true;system.style.opacity='.72';labels();sky.dataset.scene='gallery-'+scene;
    release();render=true;wake();
  }
  $('#expand-field').onclick=e=>expand(e.currentTarget);
  concert.onclick=e=>expand(e.currentTarget);
  $('#close-field').onclick=()=>viewer.close();
  viewer.addEventListener('close',()=>{
    root.classList.remove('immersed');
    sky.dataset.scene=chapter.id;
    setScene(chapter.view);displayStudy(reading);release();tools.hidden=false;invalidate();
    opener?.focus({preventScroll:true});
  });
  viewer.addEventListener('keydown',e=>{
    if(e.target.matches('input'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();cycle(e.key==='ArrowLeft'?-1:1)}
    if(e.key===' '&&e.target===viewer){e.preventDefault();tx=ty=0;scatter()}
  });
  document.addEventListener('languagechange',()=>{labels();invalidate()});
  document.addEventListener('motionchange',changeMotion);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(frame);frame=0;release();last=0}
    else{render=true;wake()}
  });
  if(gl){
    sky.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(frame);frame=0});
    sky.addEventListener('webglcontextrestored',()=>{lost=false;initGL();resize()});
  }
  const observer=new ResizeObserver(invalidate);
  for(const item of [hero,...chapters.map(c=>c.node),...document.querySelectorAll('.evidence,.methods,.lab-tools,.prose,.lab-plots,.questions,.player,.research-nav')])observer.observe(item);
  window.addEventListener('scroll',scroll,{passive:true});
  window.addEventListener('resize',resize,{passive:true});
  document.addEventListener('toggle',invalidate,true);
  document.fonts.ready.then(invalidate);
  build().then(()=>{
    updateField(pendingField);pendingField=null;
    if(gl)initGL();
    started=true;resize();displayStudy(open()?idea:reading);
    if(scene===3)prepareStudy();
    // Opening full view still prepares the selected pose immediately in setScene.
    whenNear($('#ideas'),()=>{
      prepareStudy();
      if('requestIdleCallback' in window){
        requestIdleCallback(()=>{pose(1,vertices);requestIdleCallback(()=>pose(2,vertices))});
      }
    });
  });
})();
