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
