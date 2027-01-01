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
