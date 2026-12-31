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
