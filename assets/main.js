// Construct each off-screen illustration once, shortly before it enters view.
function whenNear(element,start){
  if(!('IntersectionObserver' in window)){start();return}
  const observer=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting))return;
    observer.disconnect();
    start();
  },{rootMargin:'500px 0px'});
  observer.observe(element);
}

(() => {
  'use strict';
  const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const lang=$('#lang'), track=$('#track'), seekers=[$('#seek'),$('#field-seek')], listen=$('#listen');
  const players=[$('#playback'),$('#field-audio')],clocks=[$('#clock'),$('#field-clock')];
  const scenes=[['Neural Web','星际神经网'],['Signal Flow','逐层传递'],['Light Waves','光之波']];
  const art=['A neural web of stars','A five-layer neural network','A score of light waves'];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mobile=matchMedia('(max-width: 700px)');
  const compact=matchMedia('(max-width: 880px)');
  let zh=false, scene=0, userPaused=false;
  const tr=(en,cn)=>zh?cn:en;
  const label=(button,name)=>{button.setAttribute('aria-label',name);button.title=name};
  const icon=(button,id)=>button.querySelector('use').setAttribute('href','#'+id);
  const words=all('[data-zh]').map(el=>[el,el.innerHTML]);
  const labels=all('[data-label]').map(el=>[el,el.getAttribute('aria-label')]);
  const setMenu=open=>{
    $('.bar').classList.toggle('open',open);
    $('#menu').setAttribute('aria-expanded',String(open));
    label($('#menu'),open?tr('Close menu','关闭菜单'):tr('Open menu','打开菜单'));
  };
  $('#menu').onclick=()=>{
    const open=!$('.bar').classList.contains('open');
    setMenu(open);
    if(open)$('#nav a').focus({preventScroll:true});
  };
  $('.bar').addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.bar'))setMenu(false)});
  document.addEventListener('focusin',e=>{if(!e.target.closest('.bar')&&$('.bar').classList.contains('open'))setMenu(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&$('.bar').classList.contains('open')){setMenu(false);$('#menu').focus()}
  });
  compact.addEventListener('change',()=>setMenu(false));
  function describe(){
    const off=reduced.matches||userPaused;
    document.documentElement.dataset.paused=String(off);
    const hints=mobile.matches
      ?[tr('Tap a neuron to send a pulse','轻触神经元，发出脉冲'),tr('Tap an input on the left','轻触左侧的输入节点'),tr('Tap the stars to scatter them','轻触星群，使它们散开')]
      :[tr('Move to bend · Click to fire a neuron','移动鼠标牵引 · 点击激活神经元'),tr('Click a leftmost node to change the input','点击最左侧节点切换输入'),tr('Move to warp · Click to scatter','移动鼠标牵引 · 点击散开')];
    $('#tip span').textContent=off?tr('Motion paused','动画已暂停'):hints[scene];
    $('#tip svg').style.display=off?'none':'';
    label($('#motion'),off?tr('Resume motion','继续动画'):tr('Pause motion','暂停动画'));
    $('#motion').hidden=reduced.matches;
    for(const c of [$('#sky'),$('#study')]){
      c.tabIndex=off?-1:0;
      c.setAttribute('role',off?'img':'button');
      c.style.cursor=off?'default':'crosshair';
    }
    icon($('#motion'),off?'play':'pause');
    const keyHint=[tr('. Press Enter to fire a neuron.','，按回车激活神经元。'),tr('. Press Enter to change the input.','，按回车切换输入节点。'),tr('. Press Enter to scatter.','，按回车散开。')];
    $('#sky').setAttribute('aria-label',tr(art[scene]+' illustration',scenes[scene][1]+'艺术示意图')+(off?'':keyHint[scene]));
    $('#study').setAttribute('aria-label',tr('Illustrative cosmic web', '宇宙网示意图')+(off?'':tr('. Press Enter to scatter.','，按回车散开。')));
    document.dispatchEvent(new Event('motionchange'));
  }
  $('#motion').onclick=()=>{userPaused=!userPaused;describe()};
  mobile.addEventListener('change',describe);
  reduced.addEventListener('change',describe);
  function changeScene(i){
    scene=(i+scenes.length)%scenes.length;
    $('#ai').dataset.projection=String(scene);
    $('#count').textContent='0'+(scene+1);
    $('#scene').textContent=scenes[scene][Number(zh)];
    document.dispatchEvent(new CustomEvent('projection',{detail:scene}));
    describe();
  }
  $('#prev').onclick=()=>changeScene(scene-1);
  $('#next').onclick=()=>changeScene(scene+1);
  function chooseStudy(mode){
    all('[data-study]').forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.study)));
    const notes={
      web:tr('Filaments connect the dense regions.','细丝连接着致密区域。'),
      nodes:tr('Nodes mark the knots where filaments meet.','节点标出多条细丝交汇的地方。'),
      loops:tr('Follow a closed path through the web.','沿着细丝走一圈，回到出发的节点。')
    };
    $('#study-info').textContent=tr('Illustration · ','概念示意 · ')+notes[mode];
  }
  all('[data-study]').forEach(b=>b.onclick=()=>chooseStudy(b.dataset.study));
  function filter(role){
    all('.paper').forEach(p=>p.hidden=p.dataset.role!==role);
    all('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===role)));
  }
  all('[data-filter]').forEach(b=>b.onclick=()=>filter(b.dataset.filter));
  filter(location.hash==='#collaborations'?'collab':'lead');
  function deepLink(){
    if(location.hash==='#collaborations'){
      filter('collab'); $('#publications').scrollIntoView();
    }
  }
  window.addEventListener('hashchange',deepLink);deepLink();
  function updatePlayer(){
    const playing=!track.paused&&!track.ended;
    document.body.classList.toggle('playing',playing);
    $('#listen-label').textContent=playing?tr('Pause playback','暂停试听'):track.currentTime>0&&!track.ended?tr('Resume listening','继续试听'):tr('Listen to a galaxy','听见星系');
    for(const button of players){
      icon(button,playing?'pause':'play');
      label(button,playing?tr('Pause Tidal Nocturne','暂停《潮汐夜曲》'):tr('Play Tidal Nocturne','播放《潮汐夜曲》'));
    }
    listen.setAttribute('aria-pressed',String(playing));
    updateProgress();
  }
  async function togglePlay(){
    $('#audio-status').textContent='';
    if(!track.paused){track.pause();return}
    try{
      if(track.ended||track.currentTime>=19.99)track.currentTime=0;
      // Assign the recording only on a play gesture, including in full view.
      if(!track.hasAttribute('src')){
        const offset=track.currentTime;
        track.src=track.dataset.src;
        if(offset)track.currentTime=offset;
      }
      nocturne.start();
      await track.play();
    }catch(e){
      if(e.name==='AbortError')return;
      $('#audio-status').textContent=tr('Audio unavailable. Open the file to listen.','浏览器无法播放，请打开音频文件试听。');
      const a=document.createElement('a');a.href=track.src;a.textContent=' MP3';$('#audio-status').append(a);
      if($('#immersion').open)$('#immersion').close();
      $('#studio').scrollIntoView();
    }
  }
  listen.onclick=()=>{if(track.paused)changeScene(2);togglePlay()};
  for(const button of players)button.onclick=togglePlay;
  for(const seek of seekers)seek.addEventListener('input',()=>{track.currentTime=Number(seek.value);updateProgress()});
  const plot=$('#spectrum'),g=plot.getContext('2d');
  const flat=document.createElement('canvas'),c=flat.getContext('2d');
  let w,h,dpr,raf;
  function drawChart(){
    dpr=Math.min(devicePixelRatio||1,2);
    w=plot.clientWidth;h=plot.clientHeight;
    if(!w||!h)return;
    plot.width=flat.width=Math.round(w*dpr);
    plot.height=flat.height=Math.round(h*dpr);
    for(const context of [g,c])context.setTransform(dpr,0,0,dpr,0,0);
    const x=wave=>8+((wave-spectrum.lo)/(spectrum.hi-spectrum.lo))*(w-16);
    const scale=Math.asinh(Math.max(...spectrum.flux)/10);
    const y=flux=>h-37-Math.asinh(Math.max(flux,-4)/10)/scale*(h-74);
    c.font='12px Sora,sans-serif';
    const tint=c.createLinearGradient(0,0,w,0);
    ['#9391ff','#7fc1fb','#95d6de','#ecda9e','#faa876','#ec8f81'].forEach((color,i)=>tint.addColorStop(i/5,color));
    c.lineWidth=1;
    for(const [v,l] of [[3960.14,'[O II]'],[5164.85,'Hβ'],[6972.49,'Hα'],[9075.33,'Ca II']]){
      c.strokeStyle='#7189ab80';c.setLineDash([2,5]);
      c.beginPath();c.moveTo(x(v),26);c.lineTo(x(v),h-29);c.stroke();
      c.fillStyle='#cdd9ed';c.textAlign='center';c.fillText(l,x(v),16);
    }
    c.setLineDash([]);c.strokeStyle=tint;c.beginPath();
    let start=true;
    spectrum.flux.forEach((v,i)=>{
      if(v===null){start=true;return}
      const wavelength=i===spectrum.flux.length-1?9823.2:spectrum.start+i*spectrum.step;
      if(start)c.moveTo(x(wavelength),y(v));else c.lineTo(x(wavelength),y(v));start=false;
    });
    c.stroke();c.fillStyle='#9daac1';c.textAlign='left';c.fillText('3600 Å',5,h-6);
    c.textAlign='right';c.fillText('9824 Å',w-5,h-6);updateProgress();
  }
  function updateProgress(){
    const v=track.currentTime||0;
    for(const seek of seekers){
      seek.value=v;
      seek.style.setProperty('--played',v*5+'%');
      seek.setAttribute('aria-valuetext',tr(v.toFixed(1)+' seconds',v.toFixed(1)+' 秒'));
    }
    const clock='0:'+String(Math.floor(v)).padStart(2,'0')+' / 0:20';
    for(const el of clocks)if(el.textContent!==clock)el.textContent=clock;
    if(w&&h){
      g.clearRect(0,0,w,h);g.drawImage(flat,0,0,w,h);
      const x=8+v/20*(w-16);
      g.strokeStyle='#fff8dd';g.lineWidth=1.5;
      g.beginPath();g.moveTo(x,26);g.lineTo(x,h-23);g.stroke();
    }
  }
  function sweep(){
    cancelAnimationFrame(raf);
    if(track.paused||document.hidden||reduced.matches||userPaused)return;
    updateProgress();raf=requestAnimationFrame(sweep);
  }
  for(const e of ['play','pause','ended','seeking'])track.addEventListener(e,()=>{updatePlayer();sweep()});
  track.addEventListener('timeupdate',updateProgress);
  document.addEventListener('visibilitychange',sweep);
  document.addEventListener('motionchange',sweep);
  whenNear(plot,()=>{
    new ResizeObserver(drawChart).observe(plot);
    if(document.fonts.status==='loading')document.fonts.ready.then(drawChart);
  });
  const savedName=$('#name').textContent;
  function setLanguage(value){
    zh=value;
    document.documentElement.lang=tr('en','zh-CN');
    document.title=tr('Jiaqi Wang 王佳琪 · Cosmology, AI, Science & Art, Philosophy','王佳琪 Jiaqi Wang · 宇宙学、AI、科学艺术与哲学');
    for(const [el,en] of words) {
      if(zh)el.textContent=el.dataset.zh;
      else if(el.innerHTML!==en)el.innerHTML=en;
    }
    for(const [el,en] of labels)el.setAttribute('aria-label',tr(en,el.dataset.label));
    $('#name').textContent=tr(savedName,'王佳琪');
    $('.profession [lang]').lang=tr('zh-CN','en');
    $('#lang span').textContent=tr('中文','EN');
    label(lang,tr('切换为中文','Switch to English'));
    label($('#next'),tr('Next scene','下一场景'));label($('#prev'),tr('Previous scene','上一场景'));
    setMenu(false);changeScene(scene);updatePlayer();
    chooseStudy($('[data-study][aria-pressed="true"]').dataset.study);
    document.dispatchEvent(new Event('languagechange'));
    try{localStorage.setItem('jw-gallery-language',zh?'zh':'en')}catch{}
  }
  // Switching language reflows the long paper archive. Keep the section in view.
  lang.onclick=()=>{
    const edge=$('.bar').offsetHeight+95;
    const blocks=all('main>section,.investigation,.archive,.archive .paper:not([hidden]),.places,#contact');
    const anchor=blocks.filter(el=>el.getBoundingClientRect().top<=edge).pop();
    const before=anchor?.getBoundingClientRect().top;
    setLanguage(!zh);
    if(anchor)window.scrollBy({top:anchor.getBoundingClientRect().top-before,behavior:'instant'});
  };
  let initial=false;
  try{initial=localStorage.getItem('jw-gallery-language')==='zh'}catch{}
  setLanguage(initial);
})();
