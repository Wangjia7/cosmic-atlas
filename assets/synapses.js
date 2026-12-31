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
