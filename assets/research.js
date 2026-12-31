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
