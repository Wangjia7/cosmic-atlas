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
