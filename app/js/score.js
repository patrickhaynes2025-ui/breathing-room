/* A generative score in D that follows the breath.
   Low strings hold D and A beneath everything. Felt piano rises through D major pentatonic on each
   inhale and settles back down on each exhale. Cello harmonics float in at the top of the breath.
   A singing bowl marks every second breath. Everything except the drone bed is placed around the
   listener with HRTF panning (8D), so it is best on headphones.
   Optional binaural layer: D3 in the left ear, 7.83 Hz higher in the right. */
const D2=73.42,A2=110,D3=146.83;
/* D major pentatonic over three octaves */
const SCALE=[146.83,164.81,185.00,220.00,246.94,293.66,329.63,369.99,440.00,493.88,587.33];
/* half a second of silence: playing it through a media element moves iPhone audio to the
   media channel, so the score is heard even with the ring/silent switch on */
const SILENT='data:audio/wav;base64,UklGRsQPAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAPAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
export class Score{
  constructor(){this.c=null;this.on=true;this.binOn=false;this.n=0;}
  ensure(){if(this.c)return this.c;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
    try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(e){}
    const c=this.c=new AC({latencyHint:'playback'});
    this.out=new GainNode(c,{gain:0});
    this.lim=new DynamicsCompressorNode(c,{threshold:-14,knee:8,ratio:3,attack:.02,release:.5});
    this.tone=new BiquadFilterNode(c,{type:'lowpass',frequency:2400,Q:.3});
    this.tone.connect(this.lim).connect(this.out).connect(c.destination);
    const L=c.listener;if(L.forwardX){L.forwardX.value=0;L.forwardY.value=0;L.forwardZ.value=-1;L.upX.value=0;L.upY.value=1;L.upZ.value=0;}
    /* a long soft room */
    this.verb=new ConvolverNode(c,{buffer:this.room(4.5)});this.verbG=new GainNode(c,{gain:.42});this.verbG.connect(this.verb).connect(this.tone);
    /* low strings: detuned saws, closed filter, breathing very slightly */
    this.strF=new BiquadFilterNode(c,{type:'lowpass',frequency:320,Q:.5});this.strG=new GainNode(c,{gain:0});
    this.strF.connect(this.strG);this.strG.connect(this.tone);this.strG.connect(this.verbG);
    for(const [f,d] of [[D2,-6],[D2,5],[A2,-4],[A2,7],[D3,0]]){const o=new OscillatorNode(c,{type:'sawtooth',frequency:f,detune:d});const g=new GainNode(c,{gain:f===D3?.05:.11});
      const lfo=new OscillatorNode(c,{frequency:.05+Math.random()*.08});const lg=new GainNode(c,{gain:3});lfo.connect(lg).connect(o.detune);lfo.start();o.connect(g).connect(this.strF);o.start();}
    /* a soft mid voice an octave and more above the strings, so small phone speakers (which drop
       everything under about 200 Hz) still carry the harmony; louder on touch devices */
    const touch=matchMedia('(pointer:coarse)').matches;
    this.midG=new GainNode(c,{gain:0});this.midF=new BiquadFilterNode(c,{type:'lowpass',frequency:1400,Q:.4});this.midF.connect(this.midG);this.midG.connect(this.tone);this.midG.connect(this.verbG);
    this.midLevel=touch?.5:.18;
    for(const [f,d,g] of [[293.66,-4,.05],[293.66,5,.05],[440,-3,.035],[369.99,2,.025],[587.33,0,.015]]){const o=new OscillatorNode(c,{type:'triangle',frequency:f,detune:d});const og=new GainNode(c,{gain:g});
      const lfo=new OscillatorNode(c,{frequency:.07+Math.random()*.1});const lg=new GainNode(c,{gain:.02});const tg=new GainNode(c,{gain:1});lfo.connect(lg).connect(tg.gain);lfo.start();o.connect(og).connect(tg).connect(this.midF);o.start();}
    /* binaural, off unless chosen */
    const mg=new ChannelMergerNode(c,{numberOfInputs:2});this.bL=new OscillatorNode(c,{frequency:D3});this.bR=new OscillatorNode(c,{frequency:D3+7.83});
    this.bG=new GainNode(c,{gain:0});this.bL.connect(mg,0,0);this.bR.connect(mg,0,1);mg.connect(this.bG).connect(this.lim);this.bL.start();this.bR.start();
    return c;}
  room(sec){const c=this.c,n=Math.floor(c.sampleRate*sec),b=c.createBuffer(2,n,c.sampleRate);
    for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let lp=0;for(let i=0;i<n;i++){lp=lp*.7+(Math.random()*2-1)*.3;d[i]=lp*Math.pow(1-i/n,3.2);}}return b;}
  pan(az,el){const c=this.c,p=new PannerNode(c,{panningModel:'HRTF',distanceModel:'inverse',refDistance:1,rolloffFactor:.2});
    const d=1.6,x=Math.sin(az)*Math.cos(el)*d,y=Math.sin(el)*d,z=-Math.cos(az)*Math.cos(el)*d;
    if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z;}else p.setPosition(x,y,z);
    p.connect(this.tone);p.connect(this.verbG);return p;}
  /* call straight from a tap or key press, with nothing awaited first */
  unlock(){const c=this.ensure();if(!c)return;
    if(c.state!=='running'){try{c.resume();}catch(e){}}
    try{const b=c.createBuffer(1,1,22050),s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(0);}catch(e){}
    try{if(!this.el){const a=this.el=new Audio(SILENT);a.loop=true;a.setAttribute('playsinline','');a.setAttribute('x-webkit-airplay','deny');}
      if(this.on&&this.el.paused){const pr=this.el.play();if(pr)pr.catch(()=>{});}}catch(e){}}
  get running(){return !!(this.c&&this.c.state==='running');}
  async resume(){const c=this.ensure();if(!c)return false;if(c.state!=='running'){try{await c.resume();}catch(e){}}return true;}
  start(){if(!this.ensure())return;this.thin=0;const t=this.c.currentTime;this.out.gain.cancelScheduledValues(t);this.out.gain.setTargetAtTime(this.on?.9:0,t,1.5);this.strG.gain.setTargetAtTime(.9,t,4);this.midG.gain.setTargetAtTime(this.midLevel,t,4);
    this.bG.gain.setTargetAtTime(this.binOn?.012:0,t,2);}
  /* quiet the score without stopping it, for the reading screens */
  rest(){if(!this.c)return;const t=this.c.currentTime;this.strG.gain.setTargetAtTime(.25,t,3);this.midG.gain.setTargetAtTime(this.midLevel*.3,t,3);this.bG.gain.setTargetAtTime(0,t,1);}
  /* Dusk: thin the score toward silence. 0 is the full score, 1 is a bare drone. */
  setThin(v){this.thin=Math.max(0,Math.min(1,v));if(!this.c)return;const t=this.c.currentTime,k=1-this.thin;
    this.strG.gain.setTargetAtTime(.9*(.22+.78*k),t,4);this.midG.gain.setTargetAtTime(this.midLevel*k*k,t,4);}
  /* the drone itself lets go, so the last breaths are in silence */
  hush(){if(!this.c)return;const t=this.c.currentTime;this.thin=1;this.strG.gain.setTargetAtTime(0,t,5);this.midG.gain.setTargetAtTime(0,t,3);this.bG.gain.setTargetAtTime(0,t,2);}
  /* one low bowl, so closed eyes know the session is over */
  endBowl(){if(!this.c||!this.on)return;this.bowl(D3,this.c.currentTime+.05,0);}
  stop(){if(!this.c)return;const t=this.c.currentTime;this.out.gain.setTargetAtTime(0,t,1.2);}
  setOn(v){this.on=v;if(!v&&this.el){try{this.el.pause();}catch(e){}}if(this.c)this.out.gain.setTargetAtTime(v?.9:0,this.c.currentTime,.4);}
  setBinaural(v){this.binOn=v;if(this.c)this.bG.gain.setTargetAtTime(v?.012:0,this.c.currentTime,1.5);}
  /* felt piano: a soft hammer, quick decay, a closed filter like felt over the strings */
  piano(f,t,az,vel){const c=this.c,p=this.pan(az,.05);const g=new GainNode(c,{gain:0});const lp=new BiquadFilterNode(c,{type:'lowpass',frequency:900+vel*900,Q:.2});
    g.connect(lp).connect(p);
    for(const [r,a,ty] of [[1,.12,'triangle'],[2,.035,'sine'],[3,.012,'sine'],[1.003,.05,'sine']]){const o=new OscillatorNode(c,{type:ty,frequency:f*r});o.connect(g);o.start(t);o.stop(t+7);}
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel,t+.012);g.gain.setTargetAtTime(vel*.35,t+.02,.25);g.gain.setTargetAtTime(0,t+.4,1.6);}
  /* cello harmonic: a pure, slow-bowed tone with a little vibrato */
  harmonic(f,t,dur,az){const c=this.c,p=this.pan(az,.25);const o=new OscillatorNode(c,{type:'sine',frequency:f});const o2=new OscillatorNode(c,{type:'sine',frequency:f*2});
    const v=new OscillatorNode(c,{frequency:5.2});const vg=new GainNode(c,{gain:f*.004});v.connect(vg);vg.connect(o.frequency);
    const g=new GainNode(c,{gain:0}),g2=new GainNode(c,{gain:.18});o.connect(g);o2.connect(g2).connect(g);g.connect(p);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035,t+dur*.45);g.gain.linearRampToValueAtTime(0,t+dur);
    for(const x of [o,o2,v]){x.start(t);x.stop(t+dur+.1);}}
  bowl(f,t,az){const c=this.c,p=this.pan(az||0,.1);
    for(const [r,a,d] of [[1,.06,9],[2.76,.02,5],[5.4,.008,3]]){const o=new OscillatorNode(c,{frequency:f*r});const b=new OscillatorNode(c,{frequency:f*r+.7});const og=new GainNode(c,{gain:0});
      og.gain.setValueAtTime(0,t);og.gain.linearRampToValueAtTime(a,t+.03);og.gain.setTargetAtTime(0,t+.04,d/3);o.connect(og);b.connect(og);og.connect(p);o.start(t);b.start(t);o.stop(t+d+1);b.stop(t+d+1);}}
  /* called by the pacer at the start of each phase */
  phase(kind,dur){const c=this.c;if(!c||!this.on)return;const t=c.currentTime+.03;this.n++;
    /* inhale opens the sound and the strings, exhale closes them */
    const th=this.thin||0;
    this.tone.frequency.cancelScheduledValues(t);this.tone.frequency.setTargetAtTime(kind==='in'?4200-2700*th:1900-900*th,t,dur/3);
    this.strF.frequency.setTargetAtTime(kind==='in'?520-200*th:300-60*th,t,dur/3);
    const notes=kind==='in'?[0,2,3,5,7]:[8,6,5,3,0];const off=(this.n>>1)%3===2?1:0;
    const count=Math.max(0,Math.round((kind==='in'?4:5)*(1-th*1.2)));const az0=kind==='in'?-1.2:1.2;
    for(let i=0;i<count;i++){const k=Math.min(SCALE.length-1,notes[i]+off);const tt=t+(i/count)*dur*.85+Math.random()*.05;
      this.piano(SCALE[k],tt,az0+(kind==='in'?1:-1)*i*.6,(kind==='in'?.5+.12*i:.7-.1*i)*.55*(1-.5*th));}
    if(th>=1)return;
    if(kind==='in'&&this.n%4===1&&th<.5)this.harmonic(this.n%8===1?587.33:440,t+dur*.4,dur*1.6,(this.n%3-1)*1.4);
    if(kind==='out'&&this.n%4===2)this.bowl(D3,t+.1,Math.PI*(this.n%8===2?.7:-.7));}
  /* interaction sound: a soft tone in the key */
  tick(hi){if(!this.c||!this.on)return;const c=this.c,t=c.currentTime;const o=new OscillatorNode(c,{type:'sine',frequency:hi?880:587.33});const g=new GainNode(c,{gain:0});
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.03,t+.01);g.gain.setTargetAtTime(0,t+.02,.18);o.connect(g).connect(this.lim);o.start(t);o.stop(t+1.2);}
  /* a touch in the nebula: a soft bowl in D, placed where you touched */
  touch(x){if(!this.ensure()||!this.on)return;const t=this.c.currentTime;if(this.out.gain.value<.05)this.out.gain.setTargetAtTime(.6,t,.05);
    const f=[293.66,329.63,369.99,440,493.88,587.33][Math.floor(Math.random()*6)];this.bowl(f,t,(x-.5)*2.4);}
  chime(){if(!this.c||!this.on)return;const t=this.c.currentTime;this.bowl(D3*2,t,0);this.piano(587.33,t+.15,.4,.35);this.piano(880,t+.5,-.4,.28);}
}
