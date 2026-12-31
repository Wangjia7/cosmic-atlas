// One clock, one copy of the recording. Tap the native player's output only
// after a user gesture. The compact envelope also works on file:// in WebViews.
const nocturne = (() => {
  'use strict';
  const track=document.getElementById('track');
  const {exp,log10,min,max,floor}=Math;
  const unit=x=>max(0,min(1,x));
  const fallback=atob(tidalEnvelope);
  const bands=new Float32Array(4),fronts=new Float32Array(4),peaks=new Float32Array(4);
  const state={bands,fronts,peaks,accent:0,mode:'idle'};
  let context,analyser,bins,previous,binHz,started=false;
  let prevTime=-1,lastFrame=-1,lastAttack=-1,prevEnvelope=-1,previousSource=-1;
  fronts.fill(2);
  // Connect the analyser as a side branch. The recording never passes
  // through a gain, filter or resynthesis stage.
  function start(){
    try {
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      if(!context)context=new Context();
      if(context.state!=='running')context.resume().catch(()=>{});
      function attach(){
        if(started||context.state!=='running')return;
        started=true;
        try {
          const tap=context.createAnalyser();
          tap.fftSize=2048;tap.smoothingTimeConstant=0;
          bins=new Float32Array(tap.frequencyBinCount);
          previous=new Float32Array(bins.length);
          binHz=context.sampleRate/tap.fftSize;
          const direct=context.createMediaElementSource(track);
          direct.connect(context.destination);
          direct.connect(tap);
          analyser=tap;
        }catch{/* Keep the native player and sample its local envelope. */}
      }
      context.onstatechange=attach;
      attach();
    }catch{/* The media element can play without Web Audio. */}
  }
  function reset(){
    if(previous)previous.fill(0);
    fronts.fill(2);peaks.fill(0);bands.fill(0);
    state.accent=0;prevTime=lastFrame=lastAttack=prevEnvelope=previousSource=-1;
  }
  track.addEventListener('seeking',reset);
  track.addEventListener('play',reset);
  document.addEventListener('visibilitychange',reset);
  const levels=new Float32Array(5);
  function sample(time){
    const index=max(0,min(floor(time*50),fallback.length/5-1));
    if(analyser&&context.state==='running'){
      analyser.getFloatFrequencyData(bins);
      let low=0,mid=0,high=0,mass=0,moment=0,peak=0,lead=0,flux=0,total=0;
      for(let k=Math.ceil(40/binHz);k*binHz<2500;k++){
        const mag=10**(bins[k]/20),freq=k*binHz;
        flux+=max(0,mag-previous[k]);previous[k]=mag;
        total+=mag;
        if(freq<210)low+=mag*mag;
        else if(freq<800)mid+=mag*mag;
        else high+=mag*mag;
        if(freq>=210&&freq<2200){
          mass+=mag;moment+=mag*freq;
          if(mag>peak){peak=mag;lead=freq}
        }
      }
      if(total>0){
        levels[0]=unit((10*log10(low+1e-12)+40)/14);
        levels[1]=unit((10*log10(mid+1e-12)+41)/19);
        levels[2]=unit((10*log10(high+1e-12)+65)/33);
        // Follow the strongest upper partial, anchored by the centroid
        // so chords don't jerk the whole projection between peaks.
        levels[3]=mass?.62*unit((moment/mass-350)/350)+.38*unit((lead-230)/570):0;
        levels[4]=low+mid+high>5e-5?flux/total:0;
        prevEnvelope=index;state.mode='live';return;
      }
    }
    // Only use the baked amplitudes for this recording. Scan the skipped
    // frames for attacks when a low-power renderer runs below 50 Hz.
    for(let i=0;i<4;i++)levels[i]=fallback.charCodeAt(index*5+i)/255;
    levels[4]=0;
    for(let i=max(index-5,prevEnvelope+1);i<=index;i++)
      levels[4]=max(levels[4],fallback.charCodeAt(i*5+4)/255);
    prevEnvelope=index;state.mode='envelope';
  }
  function read(){
    const now=performance.now(),time=track.currentTime;
    if(lastFrame>=0&&now-lastFrame<9)return state;
    if(prevTime>=0&&(time<prevTime-.02||time>prevTime+.40))reset();
    const dt=lastFrame<0?.024:min(.14,(now-lastFrame)*.001);
    lastFrame=now;
    const playing=!track.paused&&!track.ended&&!track.seeking&&track.readyState>=2;
    if(!playing&&state.mode==='idle')return state;
    if(playing)sample(time);
    else levels.fill(0);
    const audioStep=prevTime<0?0:max(0,time-prevTime);
    prevTime=time;
    state.accent*=exp(-dt*6.6);
    for(let i=0;i<4;i++){
      // Fast attack, gentler release. The fourth channel follows changes
      // in the upper voices, not a transcription of the notes.
      const rate=i===3?9:levels[i]>bands[i]?22:8;
      bands[i]+=(levels[i]-bands[i])*(1-exp(-dt*rate));
      fronts[i]+=audioStep*.98;
      if(!playing)peaks[i]*=exp(-dt*8);
    }
    const threshold=state.mode==='live'?.23+min(.14,max(0,audioStep-.015)*2):.235;
    if(playing&&time-lastAttack>.135&&levels[4]>threshold&&
       max(levels[0],levels[1],levels[2])>.10){
      // Four origins on the same filament graph, selected by register.
      let src=levels[0]>levels[1]+.13?0:levels[3]<.35?1:levels[3]<.66?2:3;
      if(previousSource===src&&fronts[src]<.46)src=(src+1)%4;
      previousSource=src;lastAttack=time;
      state.accent=unit(.53+(levels[4]-threshold)*1.48+.17*levels[1]);
      fronts[src]=0;peaks[src]=state.accent;
    }
    if(!playing&&max(...bands,...peaks,state.accent)<.002){
      state.mode='idle';reset();
    }
    return state;
  }
  return {start,read};
})();
