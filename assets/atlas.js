// Four independent studies beneath the profile. Only the spectrum in
// the player is a measurement. This frontispiece is an interactive index.
(() => {
  'use strict';
  const $=s=>document.querySelector(s),root=document.documentElement;
  const home=$('#home'),canvas=$('#starmap'),g=canvas.getContext('2d');
  const {PI,hypot,cos,sin,exp,min,sqrt}=Math,tau=2*PI;
  const links=[...home.querySelectorAll('.pillar')];
  const menu=[...document.querySelectorAll('#nav a')].map(a=>[a,$(a.hash)]);
  const anchors=[...links.map(a=>a.querySelector('.lens')),$('.spiral')];
  const tones=links.map(link=>getComputedStyle(link).getPropertyValue('--colour').trim());
  const icons=[],connections=[],positions=[];
  let w,h,dpr,seed,stars,inView=true,frame=0,prev=0,t=.6;
  let tx=0,ty=0,px=0,py=0,pressure=0,inside=false,age=9,cx=0,cy=0;
  const paused=()=>root.dataset.paused==='true';
  const rnd=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  const randn=()=>sqrt(-2*Math.log(1-rnd()))*cos(tau*rnd());
  function mark(){
    let current=0;
    const edge=$('.bar').offsetHeight+min(165,innerHeight*.25);
    menu.forEach(([,item],i)=>{if(item.getBoundingClientRect().top<=edge)current=i});
    menu.forEach(([a],i)=>{
      if(i===current){if(!a.hasAttribute('aria-current'))a.setAttribute('aria-current','location')}
      else a.removeAttribute('aria-current');
    });
  }
  document.addEventListener('scroll',mark,{passive:true});
  function dot(ctx,x,y,r,colour){
    ctx.fillStyle=colour;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
  }
  function glow(ctx,x,y,r,colour){
    const grad=ctx.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,colour);grad.addColorStop(.24,colour.slice(0,7)+'20');grad.addColorStop(1,colour.slice(0,7)+'00');
    ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function star(ctx,x,y,r,c){
    ctx.save();ctx.translate(x,y);ctx.fillStyle=c;
    ctx.beginPath();ctx.moveTo(0,-r);
    for(let j=0;j<4;j++){
      ctx.quadraticCurveTo(r*.087,-r*.07,r,0);ctx.rotate(PI/2);
    }
    ctx.fill();ctx.restore();
  }
  function line(ctx,a,b,c,d,colour,sw=1){
    ctx.lineWidth=sw;ctx.strokeStyle=colour;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();
  }
  function oval(c,x,y,a,b,rot,colour,sw=1,l=0,r=tau){
    c.strokeStyle=colour;c.lineWidth=sw;c.beginPath();c.ellipse(x,y,a,b,rot,l,r);c.stroke();
  }
  function layer(width,height){
    const out=document.createElement('canvas');
    out.width=width;out.height=height;return out;
  }
  function galaxy(){
    const out=layer(1000,530),c=out.getContext('2d');
    c.translate(500,268);c.rotate(-.26);c.scale(1,.49);
    seed=34865;
    c.globalCompositeOperation='lighter';
    glow(c,0,0,440,'#42506c45');
    for(let i=0;i<47000;i++){
      const band=i%5, v=rnd(),r=(.02+.92*v**1.38)*406;
      const u=r/400;
      const a=band*1.28+5.16*Math.log(.17+.82*u)+randn()*(.105+.52*rnd()**4+.25*(1-u)**7);
      const x=cos(a)*r+randn()*6,y=sin(a)*r+randn()*10;
      c.globalAlpha=(.085+.36*rnd())*(1-u**3);
      const size=.58+2.7*rnd()**4;
      c.fillStyle=(u<.23||i%9===0)?'#ffbb73':band===1||i%6===0?'#efafa6':i%4?'#529aef':'#eafcff';
      c.fillRect(x,y,size,size*1.9);
      if(i%109===0){c.globalAlpha=.44;glow(c,x,y,10,i%3?'#6fabffb8':'#fdbe6e99')}
    }
    c.globalAlpha=1;glow(c,0,0,127,'#fe9b47eb');glow(c,0,0,60,'#ffdc90ff');
    c.scale(1,2.04);
    for(let i=0;i<290;i++){
      const a=rnd()*tau,r=sqrt(rnd())*420,x=cos(a)*r,y=sin(a)*r*.46;
      dot(c,x,y,rnd()*1.9,'#fff2d2c5');
      if(i%18===0)star(c,x,y,4+10*rnd(),'#fbe0af');
    }
    star(c,0,0,43,'#ffdf99');
    return out;
  }
  function cosmos(c){
    // A globe of meridians threaded by curving streams. The same section
    // later demonstrates a density threshold and the loops it reveals.
    c.save();c.rotate(-.38);
    for(let i=-4;i<=4;i++){
      const d=i*.183;
      oval(c,0,73*d,72*sqrt(1-d*d),15*sqrt(1-d*d),0,'#80b5f464',.7);
      if(i>0)oval(c,0,0,72*sin(i*.36),73,0,'#87baff55',.8);
    }
    oval(c,0,0,73,73,0,'#a2cfffaf',1.05);
    c.restore();
    const points=[[-76,8],[-44,-16],[-40,37],[-3,4],[19,-41],[54,-26],[43,29],[11,61],[-25,-59],[76,4],[0,-75],[-61,-43],[-9,37],[13,-11],[-58,24],[24,10],[48,-57],[61,46],[-30,61]];
    const lines=[[0,1,3,4,5,9],[0,14,2,12,3],[3,12,7,6,9],[0,11,1,8,10,4,16,5],[2,1,8,4,13,15,5],[10,16,9,17,6,15,3],[18,2,7,12,6],[1,13,3],[14,1],[18,7]];
    c.globalCompositeOperation='lighter';
    for(const path of lines)for(let j=1;j<path.length;j++){
      const [x,y]=points[path[j-1]],[u,v]=points[path[j]],bend=randn()*.13;
      for(let i=0;i<295;i++){
        const s=rnd(),r=(rnd()**3*4.2+.16),wig=(bend+.025*sin(s*9+j))*sin(PI*s);
        c.globalAlpha=.18+rnd()*.66;
        dot(c,x+s*(u-x)+(v-y)*wig+randn()*r,y+s*(v-y)-(u-x)*wig+randn()*r,.14+rnd()*.49,i%5?'#5698ff':'#cef5ff');
      }
    }
    c.globalAlpha=1;
    points.forEach(([x,y],i)=>{
      const main=[1,3,4,6,12].includes(i);
      glow(c,x,y,main?14:8,main?'#81a8ffe0':'#6898ffb6');
      dot(c,x,y,main?1.9:1.05,main?'#ffcc7c':'#c5eaff');
      if(main)star(c,x,y,6,'#ffe5ab');
    });
    c.globalCompositeOperation='source-over';
    oval(c,0,0,106,28,-.43,'#a3ccffbf',1.2,-.24,2.96);
    star(c,66,-9,4,'#fff3ba');
  }
  const nodes=[[-65,-31,0,31],[-33,-49,-17,17,49],[0,-60,-30,0,30,60],[33,-49,-17,17,49],[65,-31,0,31]];
  function neural(c){
    connections.length=0;
    for(let i=1;i<nodes.length;i++){
      const [x,...a]=nodes[i-1],[u,...b]=nodes[i];
      for(const y of a)for(const v of b){
        if(Math.abs(y-v)>68)continue;
        const strong=Math.abs(y-v)<25;
        connections.push([x,y,u,v]);
        line(c,x,y,u,v,strong?'#dfc6ffbb':'#a684ed6e',strong?1.1:.77);
      }
    }
    for(const [x,...ys] of nodes)for(const y of ys){
      const col=x===65?'#ffd88b':x===-65?'#93d4ff':'#d5baff';
      glow(c,x,y,11,col+'9f');
      dot(c,x,y,5.1,'#15162d');oval(c,x,y,4.6,4.6,0,col,1.35);
      dot(c,x,y,2.2,col);
    }
  }
  function song(c){
    // The cross sections of an undulating wave form a fine engraved ribbon.
    c.save();c.rotate(-.24);
    for(let k=-25;k<=25;k++){
      c.beginPath();
      for(let j=0;j<=180;j++){
        const x=(j-90)/90,f=k/25,r=sqrt(1-x*x);
        const y=sin(x*5.4+f*1.92)*32*r+f*20*r+7*cos(x*8-f)*r;
        c.lineTo(x*87,y);
      }
      c.strokeStyle=k%5===0?'#ffd38dc9':k<0?'#f782638a':'#f6b46c80';
      c.lineWidth=k%5===0?1.25:.6;c.stroke();
    }
    c.restore();
    for(let i=0;i<710;i++){
      const x=rnd()*151-76, y=randn()*25+sin(x*.07)*18;
      if(hypot(x,y)>85)continue;
      dot(c,x,y,.2+rnd()**4*.9,i%4?'#ffc97ca6':'#ff8c64');
    }
    for(const [x,y,r] of [[-49,-43,4],[0,-61,3],[38,-40,8],[-39,30,6],[5,56,4],[46,41,5]])star(c,x,y,r,'#ffeab5');
  }
  function philosophy(c){
    // Opposing profiles, repeated as contours around the space of a question.
    c.lineJoin='round';
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      for(let i=17;i>=0;i--){
        const off=1.94*i;
        c.save();c.translate(off+1,.5*sin(i*.6)+i*.68);
        c.scale(1+off/182,1-.005*i);
        c.beginPath();c.moveTo(76,-48);c.bezierCurveTo(48,-80,14,-62,14,-31);
        c.bezierCurveTo(14,-25,18,-20,13,-13);c.lineTo(6,-3);
        c.bezierCurveTo(1,3,10,4,14,5);c.quadraticCurveTo(15,7,12,10);
        c.quadraticCurveTo(10,13,17,15);c.quadraticCurveTo(11,16,13,19);
        c.bezierCurveTo(21,22,12,32,22,35);c.bezierCurveTo(28,37,38,32,45,32);
        c.bezierCurveTo(47,44,35,59,24,67);
        c.strokeStyle=side<0?'#8ce6e1':'#a9ead1';c.lineWidth=i===0?1.85:.73;
        c.globalAlpha=i===0?1:.58-.025*i;c.stroke();c.restore();
      }
      c.beginPath();c.moveTo(18,-18);c.quadraticCurveTo(27,-24,36,-19);c.quadraticCurveTo(28,-15,18,-18);
      c.strokeStyle='#baeee0';c.lineWidth=1.1;c.stroke();c.restore();
    }
    glow(c,0,-31,14,'#e8b76abc');star(c,0,-31,6,'#ffe3ac');
    for(let i=0;i<25;i++)dot(c,randn()*6,47+randn()*14,rnd()*.86,'#91eee0');
  }
  function lens(i){
    const out=layer(640,640),c=out.getContext('2d');
    c.translate(320,320);c.scale(2.5,2.5);
    const col=tones[i];seed=74369+i*439;
    c.save();c.beginPath();c.arc(0,0,99,0,tau);c.clip();
    dot(c,0,0,100,'#050f1d');glow(c,0,0,107,col+'27');
    for(let j=0;j<370;j++){
      const a=rnd()*tau,r=sqrt(rnd())*99;
      dot(c,cos(a)*r,sin(a)*r,.15+.68*rnd()**3,j%3?col+'85':'#fff9df99');
    }
    [cosmos,neural,song,philosophy][i](c);c.restore();
    oval(c,0,0,99,99,0,col+'bb',1.2);
    oval(c,-.8,.7,96.9,98.8,.65,col+'78',.76,-.35,4.55);
    oval(c,0,0,104,104,i*.88,col+'a0',.86,.11,1.35);
    for(let j=0;j<60;j++){
      const a=j*tau/60+i*.88,l=j%5===0?5:2;
      if(j>12&&j<44)continue;
      line(c,cos(a)*99,sin(a)*99,cos(a)*(99+l),sin(a)*(99+l),col+'98',.68);
    }
    return out;
  }
  function measure(){
    const box=canvas.getBoundingClientRect();
    const ratio=min(devicePixelRatio||1,2,Math.sqrt(4400000/(box.width*box.height)));
    const changed=box.width!==w||box.height!==h||ratio!==dpr;
    w=box.width;h=box.height;dpr=ratio;
    anchors.forEach((el,i)=>{
      const r=el.getBoundingClientRect();
      const radius=i===4?r.height*.5:r.width*.5;
      positions[i]={x:r.left+r.width*.5-box.left,y:r.top+r.height*.5-box.top,r:radius,focus:positions[i]?.focus||0};
    });
    // Font loading can move the icons without changing the seeded star field.
    if(!changed){mark();paint(0);wake();return}
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    g.setTransform(dpr,0,0,dpr,0,0);
    stars=layer(canvas.width,canvas.height);
    const c=stars.getContext('2d');c.scale(dpr,dpr);
    seed=21989;
    for(let i=0;i<w*h*.0017;i++){
      const x=rnd()*w,y=rnd()*h,s=rnd();
      dot(c,x,y,.22+.94*s**6,i%4?'#c4cbdc4d':'#e2d2ba55');
      if(i%87===0)star(c,x,y,1+rnd()*1.6,'#d1dbea8a')
    }
    mark();paint(0);wake();
  }
  function paint(dt){
    const ease=1-exp(-8*dt),route=exp(-age*2.2)*min(1,age*10);
    px+=(tx-px)*ease;py+=(ty-py)*ease;pressure+=((inside?1:0)-pressure)*ease;
    g.clearRect(0,0,w,h);g.drawImage(stars,0,0,w,h);
    const pos=positions.map(({x,y,r},i)=>{
      const d=hypot(px-x,py-y),force=pressure*.065*exp(-d*d/(r*r*3.2));
      const rr=hypot(x-cx,y-cy),shock=route*exp(-((rr-age*420)**2)/38000);
      const v=paused()?0:1;
      return [x+v*((px-x)*force+1.2*sin(t*.53+i)+shock*(x-cx)*.2),
              y+v*((py-y)*force+1.2*cos(t*.7+i)+shock*(y-cy)*.2),r];
    });
    const o=pos[4];
    const selected=links.findIndex(el=>el.matches(':focus-visible,:hover'));
    for(let i=0;i<4;i++){
      const p=positions[i],goal=selected===i?1:0;
      p.focus+=paused()?goal-p.focus:(goal-p.focus)*ease;
    }
    const audio=!paused()&&!document.getElementById('track').paused?nocturne.read():null;
    for(let i=0;i<4;i++){
      const [x,y,radius]=pos[i],focus=positions[i].focus;
      const r=radius*(1+.046*focus+.006*sin(t*.8+i)+.04*(i===2&&audio?audio.accent:0));
      const tint=tones[i];
      g.save();g.translate(x,y);g.scale(r/100,r/100);
      g.globalAlpha=.88+.12*focus;
      g.drawImage(icons[i],-128,-128,256,256);
      const theta=t*(.075+.018*i)+i*1.79;
      oval(g,0,0,106,106,theta,tint+'aa',.98,-.37,.42);
      star(g,cos(theta)*106,sin(theta)*106,5.3,tint);
      if(i===1){
        const flow=(t*.45)%1;
        for(let n=0;n<connections.length;n++){
          const [x1,y1,x2,y2]=connections[n],s=flow*4-(x1+65)/32.5;
          if(s<0||s>1||n%2)continue;
          const x=x1+s*(x2-x1),y=y1+s*(y2-y1);
          glow(g,x,y,6,'#ffd886a1');dot(g,x,y,1.35,'#fff1b7');
        }
      }else if(i===2){
        for(let k=-28;k<=28;k++){
          const u=k/28,level=audio?audio.bands[k<-8?0:k>7?2:1]:.42;
          const span=(1-u*u)**1.8*(3+level*(25+18*cos(4.3*t+u*11)+7*sin(11*t+u*14)));
          line(g,k*2.63,-span,k*2.63,span,'#fff0ba95',1);
        }
      }else if(i===3){
        const d=13+5*cos(1.3*t);
        oval(g,0,-31,d,d,0,'#f1e5b94d',.8);star(g,0,-31,7+2*sin(t*1.3),'#fff2ce');
      }else{
        const a=t*.31;
        star(g,43*cos(a),40*sin(a),4.8,'#ffedcb');
      }
      g.restore();
    }
    const unit=o[2];
    g.save();g.translate(o[0],o[1]);g.rotate(.048*sin(.36*t));
    const far=unit*2.03;
    g.globalAlpha=.9;
    g.globalCompositeOperation='lighter';
    g.drawImage(icons[4],-far,-far*.53,far*2,far*1.06);
    star(g,0,0,8+2*sin(t*.8),'#ffe8af');
    g.restore();
  }
  function wake(){if(!frame&&!document.hidden&&inView&&!paused())frame=requestAnimationFrame(tick)}
  function tick(now){
    frame=0;
    if(paused()||!inView||document.hidden){prev=0;return}
    if(prev&&now-prev<27){wake();return}
    const dt=prev?min(.09,(now-prev)*.001):.03;
    prev=now;t+=dt;age+=dt;paint(dt);wake();
  }
  function pointer(e){
    if(paused())return;
    const rect=home.getBoundingClientRect();
    tx=e.clientX-rect.left;ty=e.clientY-rect.top;
    if(!inside){px=tx;py=ty}
    inside=true;
  }
  home.addEventListener('pointermove',pointer,{passive:true});
  home.addEventListener('pointerleave',()=>inside=false);
  home.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')inside=false});
  canvas.addEventListener('click',e=>{
    if(paused())return;
    pointer(e);cx=tx;cy=ty;age=0;
    if(e.pointerType==='touch')inside=false;
  });
  document.addEventListener('motionchange',()=>{prev=0;paint(0);wake()});
  document.addEventListener('visibilitychange',()=>{prev=0;wake()});
  new IntersectionObserver(([e])=>{inView=e.isIntersecting;prev=0;wake()}).observe(home);
  for(let i=0;i<4;i++)icons.push(lens(i));
  icons.push(galaxy());
  const watcher=new ResizeObserver(measure);
  for(const el of [canvas,...anchors,$('.identity'),$('.pillars'),$('.profile')])watcher.observe(el);
  document.fonts.ready.then(measure);
  document.addEventListener('languagechange',measure);
  measure();
})();
