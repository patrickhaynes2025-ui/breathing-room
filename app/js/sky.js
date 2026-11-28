/* Breathing Room: the Liquid Sky painting, adapted from Earth Breathing.
   Real NOAA GFS winds carry two sheets of liquid colour. Here the sky swells and settles on the
   visitor's breath instead of the CO2 record. Shaders are unchanged from liquid-sky/index.html. */
export const Sky = (() => {
'use strict';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),D2R=Math.PI/180;
let gl,cv,ANISO,ok=false;
const FSQ=`#version 300 es
out vec2 v;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));v=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const PAL=`
const float PI=3.14159265;
const vec3 INK=vec3(.010,.022,.052),DEEP=vec3(.022,.075,.120),ABY=vec3(.035,.150,.180),TEAL=vec3(.060,.320,.330),JADE=vec3(.170,.540,.440),GLASS=vec3(.600,.840,.770),PEARL=vec3(.960,.940,.900),CHAMP=vec3(.900,.760,.520);
/* the low air: cold polar ink, temperate teal, warm tropical jade with a little champagne light; it warms as carbon dioxide rises */
vec3 lowPal(float t,float k){t=clamp(t+k*.12,0.,1.);vec3 c=t<.35?mix(INK,DEEP,t/.35):t<.65?mix(DEEP,TEAL,(t-.35)/.3):t<.85?mix(TEAL,JADE,(t-.65)/.2):mix(JADE,mix(JADE,CHAMP,.55),(t-.85)/.15);return c;}
/* the high air: slow air is a deep translucent blue-green, the jet streams turn to sea glass, then pearl, with a champagne core */
vec3 hiPal(float s,float t,float k){vec3 c=s<.35?mix(DEEP*1.4,TEAL,s/.35):s<.7?mix(TEAL,GLASS,(s-.35)/.35):mix(GLASS,PEARL,(s-.7)/.3);c=mix(c,mix(c,CHAMP,.5),smoothstep(.75,1.,s)*(.35+.5*k));return c;}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.7);a*=.5;}return s;}
`;
const VEL=`
vec3 wind(vec2 w){float y=(uLayer*181.+clamp(w.y,0.,1.)*180.+.5)/543.;vec3 s=texture(uWind,vec2(fract(w.x-.5),y)).rgb;return vec3((s.xy*2.-1.)*100.,s.z);}
vec2 vel(vec2 w){vec3 a=wind(w);float lat=(.5-w.y)*PI;float c=max(cos(lat),.14);vec2 u=vec2(a.x*uK/c/(2.*PI),-a.y*uK/PI);
  for(int i=0;i<4;i++){vec4 s=uStir[i];if(s.z==0.)continue;vec2 d=w-s.xy;d.x-=floor(d.x+.5);d.x*=2.;float r2=dot(d,d)/(s.w*s.w);
    vec2 sw=vec2(-d.y,d.x)/max(length(d),1e-4);u+=vec2(sw.x*.5,sw.y)*s.z*exp(-r2)*(1.-exp(-r2*6.));}
  return u;}`;
const ADV1=`#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D uSrc,uWind;uniform float uLayer,uDt,uK;uniform vec4 uStir[4];
${PAL}${VEL}
void main(){vec2 p=v-vel(v)*uDt*.5;vec2 b=v-vel(p)*uDt;b.y=clamp(b.y,0.,1.);o=texture(uSrc,b);}`;
const ADV2=`#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D uSrc,uHat,uWind;uniform float uLayer,uDt,uK,uT,uRelax,uFreq,uSeed,uCO2,uHi,uFill;uniform vec2 uTx;
uniform vec4 uStir[4];uniform vec3 uStirC[4];
${PAL}${VEL}
void main(){
  /* MacCormack: correct the back-traced value by the error of tracing it forward again, then keep it within its neighbours */
  vec2 vv=vel(v);vec2 p=v-vv*uDt*.5;vec2 b=v-vel(p)*uDt;b.y=clamp(b.y,0.,1.);
  vec2 f=v+vv*uDt;f.y=clamp(f.y,0.,1.);
  vec4 h=texture(uHat,v),e=texture(uHat,f),s0=texture(uSrc,v);
  vec4 c=h+.5*(s0-e);
  vec4 a1=texture(uSrc,b+uTx*vec2(-.5,-.5)),a2=texture(uSrc,b+uTx*vec2(.5,-.5)),a3=texture(uSrc,b+uTx*vec2(-.5,.5)),a4=texture(uSrc,b+uTx*vec2(.5,.5));
  c=clamp(c,min(min(a1,a2),min(a3,a4)),max(max(a1,a2),max(a3,a4)));
  vec3 a=wind(v);float spd=length(a.xy);float sp=clamp(spd/(uHi>.5?72.:24.),0.,1.);
  /* fresh pigment: fine fibres of colour laid down everywhere; the wind stretches them into ribbons */
  vec2 q=vec2(v.x*uFreq*2.,v.y*uFreq)+uSeed;float n=vn(q+vec2(uT*.02,0.))*.6+vn(q*2.3-vec2(0.,uT*.015))*.4;
  float band=smoothstep(.42,.70,n);
  vec3 col=uHi>.5?hiPal(sp,a.z,uCO2):lowPal(uLayer>0.?a.z:(a.z-.25)/.75,uCO2);
  float dens=uHi>.5?band*(.03+.97*pow(sp,1.7)):(.30+.70*band);
  vec4 tgt=vec4(col*mix(.22,1.,band),dens);
  float r=1.-exp(-uDt*uRelax*(uHi>.5?mix(1.,.5,sp):1.));
  c=mix(c,tgt,max(r,uFill));
  for(int i=0;i<4;i++){vec4 s=uStir[i];if(s.z==0.)continue;vec2 d=v-s.xy;d.x-=floor(d.x+.5);d.x*=2.;float r2=dot(d,d)/(s.w*s.w);
    float g=exp(-r2*1.6)*abs(s.z)*uDt*6.;c.rgb=mix(c.rgb,uStirC[i],min(g*1.5,.25));c.a=min(1.,c.a+g*.5);}
  o=c;}`;
/* the picture: the low sheet seen through the high one, as if through moving glass */
const COMP=`#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D uLo,uHi,uRelief,uAux,uCV,uCov;uniform vec2 uC,uTx;uniform float uZ,uAsp,uBreath,uCO2,uT,uHasCV,uLand;uniform vec3 uSun;
${PAL}
void main(){
  vec2 s=vec2(v.x,1.-v.y);
  vec2 w=vec2(uC.x+(s.x-.5)*uZ*uAsp*.5,uC.y+(s.y-.5)*uZ);
  float inside=smoothstep(0.,.035,w.y)*smoothstep(1.,.965,w.y);w.y=clamp(w.y,0.,1.);
  /* the high sheet swells a little with each breath, so the two layers part and close */
  vec2 wh=w+vec2((s.x-.5)*uZ*uAsp*.5,(s.y-.5)*uZ)*uBreath*.012;
  vec4 hi=texture(uHi,wh);
  float e=1.6;float hx=texture(uHi,wh+vec2(uTx.x*e,0.)).a-texture(uHi,wh-vec2(uTx.x*e,0.)).a,hy=texture(uHi,wh+vec2(0.,uTx.y*e)).a-texture(uHi,wh-vec2(0.,uTx.y*e)).a;
  vec3 n=normalize(vec3(-hx*3.2,-hy*3.2,1.));
  vec4 lo=texture(uLo,w+n.xy*.006*uZ);
  float lx=texture(uLo,w+vec2(uTx.x*2.,0.)).a-texture(uLo,w-vec2(uTx.x*2.,0.)).a,ly=texture(uLo,w+vec2(0.,uTx.y*2.)).a-texture(uLo,w-vec2(0.,uTx.y*2.)).a;
  vec3 nl=normalize(vec3(-lx*1.6,-ly*1.6,1.));
  float ang=uT*.03;vec3 L=normalize(vec3(cos(ang)*.55-.3,.62+sin(ang)*.15,.62));vec3 H=normalize(L+vec3(0,0,1));
  /* the ground, faintly, as relief in the glass */
  vec4 rf=texture(uRelief,w,1.);float land=smoothstep(.485,.515,rf.b);vec2 g=rf.xy*2.-1.;
  vec3 col=lo.rgb*(.42+.30*lo.a)*(.78+.40*max(dot(nl,L),0.));
  col*=mix(1.,.84,land*uLand);col+=PEARL*.035*uLand*land*clamp(dot(g,L.xy)*2.2,-1.,1.);
  /* the high sheet: transmissive colour plus a glassy sheen where it is thick */
  col=col*(1.-hi.a*.55)+hi.rgb*hi.a*1.75;
  float spec=pow(max(dot(n,H),0.),70.)*hi.a;float fr=pow(1.-max(n.z,0.),2.);
  col+=PEARL*(spec*.75+fr*.18*hi.a);
  /* clouds, as frost on the glass: still from NOAA-20/21, moving where the geostationary satellites see */
  vec4 ax=texture(uAux,w,1.2);float cl=0.;
  if(uHasCV>0.){float la=90.-w.y*180.;vec2 cw=vec2(w.x,(75.-la)/150.);float cm=texture(uCov,cw).r*step(abs(la),74.5);cl=mix(cl,texture(uCV,cw).r,cm*uHasCV);}
  /* the real sun, now: day is lit, night falls to deep water with the cities glowing through */
  float lat=(.5-w.y)*PI,lon=(w.x-.5)*2.*PI;vec3 P=vec3(cos(lat)*cos(lon),sin(lat),-cos(lat)*sin(lon));float mu=dot(P,uSun);
  float day=smoothstep(-.32,.30,mu);
  col=mix(col,col*.72+PEARL*.30,cl*.30*(.3+.7*day));
  col*=mix(vec3(.55,.60,.74),vec3(1.),day);
  col+=vec3(1.,.80,.52)*pow(ax.r,1.6)*.40*(1.-day)*(1.-cl*.6)*uLand;
  col+=CHAMP*.035*exp(-mu*mu/.02);
  col=mix(INK*.6,col,inside);
  o=vec4(col,1.);}`;
const BLUR=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uSrc;uniform vec2 uDir;uniform float uTh;
void main(){vec3 c=vec3(0.);float w[5]=float[](.227,.194,.121,.054,.016);
  for(int i=-4;i<=4;i++){vec3 s=texture(uSrc,v+uDir*float(i)).rgb;c+=max(s-uTh,0.)*w[abs(i)];}o=vec4(c,1.);}`;
const FINAL=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uBase,uBloom;uniform float uExp,uFade,uT;uniform vec2 uRes;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 c=texture(uBase,v).rgb+texture(uBloom,v).rgb*.7;
  vec2 d=v-.5;c*=1.-dot(d,d)*.7;
  c=aces(c*uExp);c=pow(c,vec3(1./2.2));
  c+=(h(v*uRes+fract(uT*7.13))-.5)*.018;
  o=vec4(c*uFade,1.);}`;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;}
function prog(vs,fs){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace(/\[0\]$/,'')]=gl.getUniformLocation(p,a.name);}return {p,u};}
function tex(w,h,ifmt,fmt,type,filter,wrapS){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,ifmt,w,h,0,fmt,type,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrapS||gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;}
function fbo(t){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return f;}
function imgTex(im,mipmap){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,im);
  if(mipmap)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mipmap?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(mipmap&&ANISO)gl.texParameterf(gl.TEXTURE_2D,ANISO.TEXTURE_MAX_ANISOTROPY_EXT,8);return t;}
function img(u){return new Promise((res,rej)=>{const i=new Image();i.decoding='async';i.onload=()=>res(i);i.onerror=rej;i.src=u;});}

let PA,PA2,PC,PB,PF,vao,DW,DH,LO,HI,TMP,W=0,H=0,quality=1,scene,bl1,bl2,windT,reliefT,auxT,DATA=null;
let simT=0,seeded=false,last=null,running=false,fade=0,breath=0,breathT=0,calm=0,calmT=0,warmthK=.55;
const view={cx:.5,cy:.44,z:.62};
const STIR=[0,1,2,3].map(()=>({x:0,y:0,s:0,r:.03,c:[0,0,0]}));let stirI=1;const ft=[];

function resize(){if(!ok)return;const DPR=Math.min(2,window.devicePixelRatio||1)*quality;W=Math.max(2,Math.round(innerWidth*DPR));H=Math.max(2,Math.round(innerHeight*DPR));cv.width=W;cv.height=H;
  for(const o of [scene,bl1,bl2])if(o){gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f);}
  const mk=(w,h)=>{const t=tex(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR);return {t,f:fbo(t),w,h};};
  scene=mk(W,H);bl1=mk(Math.max(1,W>>2),Math.max(1,H>>2));bl2=mk(Math.max(1,W>>2),Math.max(1,H>>2));}

function sunNow(){const d=new Date(),doy=(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(d.getUTCFullYear(),0,0))/864e5;
  const dec=-23.44*Math.cos(2*Math.PI*(doy+10)/365)*D2R;const h=d.getUTCHours()+d.getUTCMinutes()/60;const lon=(12-h)*15*D2R;return {v:[Math.cos(dec)*Math.cos(lon),Math.sin(dec),-Math.cos(dec)*Math.sin(lon)],lon:lon/D2R};}
/* the view: the sunlit half of the world, drifting very slowly east with the jets; a narrow phone sees a closer crop */
function zFor(){const asp=innerWidth/innerHeight;return clamp(asp<1?.42:.62,0.2,.9);}
function toWorld(x,y){const asp=innerWidth/innerHeight;const wx=view.cx+(x/innerWidth-.5)*view.z*asp*.5,wy=view.cy+(y/innerHeight-.5)*view.z;return [wx-Math.floor(wx),clamp(wy,0,1)];}

function sheetStep(S,layer,hi,dt,b,k,fill){
  const st=new Float32Array(16),sc=new Float32Array(12);STIR.forEach((s,i)=>{st.set([s.x,s.y,hi?s.s:s.s*.6,s.r],i*4);sc.set(s.c.map(x=>x*(hi?1:.5)),i*3);});
  const K=4.2e-4*(1+b*.12);
  gl.viewport(0,0,DW,DH);
  gl.useProgram(PA.p);gl.bindFramebuffer(gl.FRAMEBUFFER,TMP.f);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,S.a[S.cur].t);gl.uniform1i(PA.u.uSrc,0);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,windT);gl.uniform1i(PA.u.uWind,1);
  gl.uniform1f(PA.u.uLayer,layer);gl.uniform1f(PA.u.uDt,dt);gl.uniform1f(PA.u.uK,K);gl.uniform4fv(PA.u.uStir,st);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.useProgram(PA2.p);gl.bindFramebuffer(gl.FRAMEBUFFER,S.a[1-S.cur].f);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,S.a[S.cur].t);gl.uniform1i(PA2.u.uSrc,0);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,windT);gl.uniform1i(PA2.u.uWind,1);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,TMP.t);gl.uniform1i(PA2.u.uHat,2);
  gl.uniform1f(PA2.u.uLayer,layer);gl.uniform1f(PA2.u.uHi,hi);gl.uniform1f(PA2.u.uDt,dt);gl.uniform1f(PA2.u.uK,K);gl.uniform1f(PA2.u.uT,simT);gl.uniform2f(PA2.u.uTx,1/DW,1/DH);
  gl.uniform1f(PA2.u.uRelax,hi?.035:.03);gl.uniform1f(PA2.u.uFreq,hi?190:70);gl.uniform1f(PA2.u.uSeed,hi?3.1:11.7);gl.uniform1f(PA2.u.uCO2,k);gl.uniform1f(PA2.u.uFill,fill);
  gl.uniform4fv(PA2.u.uStir,st);gl.uniform3fv(PA2.u.uStirC,sc);gl.drawArrays(gl.TRIANGLES,0,3);S.cur=1-S.cur;}
function warm(k){for(let i=0;i<240;i++){const f=i===0?1:0;sheetStep(LO,1,0,1/4,0,k,f);sheetStep(HI,2,1,1/4,0,k,f);}seeded=true;}

function step(dt){
  simT+=dt;
  breath+=(breathT-breath)*(1-Math.exp(-dt*5));calm+=(calmT-calm)*(1-Math.exp(-dt*.8));
  const b=breath*1.1;/* -1 exhaled .. +1 inhaled */
  const s=sunNow();const z=zFor();
  view.cx+=((((s.lon+180)/360+simT*.00025+1)%1)-view.cx)*(seeded&&simT>1?0:1);view.cx-=Math.floor(view.cx);
  view.z=z*(1-.035*b);view.cy=clamp(.44,view.z/2,1-view.z/2);
  for(const t of STIR){t.s*=Math.exp(-dt*(t===STIR[0]?3.5:.9));if(Math.abs(t.s)<1e-4)t.s=0;}
  if(!seeded)warm(warmthK);
  const sub=dt>1/40?2:1;for(let i=0;i<sub;i++){sheetStep(LO,1,0,dt/sub,b,warmthK,0);sheetStep(HI,2,1,dt/sub,b,warmthK,0);}
  gl.useProgram(PC.p);gl.bindFramebuffer(gl.FRAMEBUFFER,scene.f);gl.viewport(0,0,W,H);
  const bind=(u,t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(PC.u[u],i);};
  bind('uLo',LO.a[LO.cur].t,0);bind('uHi',HI.a[HI.cur].t,1);bind('uRelief',reliefT,2);bind('uAux',auxT,3);bind('uCV',auxT,4);bind('uCov',auxT,5);
  gl.uniform1f(PC.u.uHasCV,0);
  gl.uniform2f(PC.u.uC,view.cx,view.cy);gl.uniform2f(PC.u.uTx,1/DW,1/DH);gl.uniform1f(PC.u.uZ,view.z);gl.uniform1f(PC.u.uAsp,W/H);
  gl.uniform1f(PC.u.uBreath,b*2.2);gl.uniform1f(PC.u.uCO2,warmthK);gl.uniform1f(PC.u.uT,simT);gl.uniform1f(PC.u.uLand,.8);gl.uniform3fv(PC.u.uSun,s.v);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.useProgram(PB.p);gl.bindFramebuffer(gl.FRAMEBUFFER,bl1.f);gl.viewport(0,0,bl1.w,bl1.h);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,scene.t);gl.uniform1i(PB.u.uSrc,0);gl.uniform2f(PB.u.uDir,3/W,0);gl.uniform1f(PB.u.uTh,.42-.08*b);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,bl2.f);gl.bindTexture(gl.TEXTURE_2D,bl1.t);gl.uniform2f(PB.u.uDir,0,3/H);gl.uniform1f(PB.u.uTh,0);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.useProgram(PF.p);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,scene.t);gl.uniform1i(PF.u.uBase,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,bl2.t);gl.uniform1i(PF.u.uBloom,1);
  fade=Math.min(1,fade+dt/2.5);
  /* the home and reading screens sit on a quieter sky (calm 0); the breathing screen brings it fully up (calm 1) */
  gl.uniform1f(PF.u.uExp,(1.0+.4*calm)*(1+.09*b*calm));gl.uniform1f(PF.u.uFade,fade*fade*(3-2*fade)*(.55+.45*calm));gl.uniform1f(PF.u.uT,simT);gl.uniform2f(PF.u.uRes,W,H);
  gl.drawArrays(gl.TRIANGLES,0,3);}
function frame(ms){if(!running){last=null;return;}const now=ms/1000,dt=last==null?1/60:Math.min(.05,now-last);last=now;step(dt);
  ft.push(dt);if(ft.length>120){const a=ft.reduce((x,y)=>x+y)/ft.length;ft.length=0;if(a>.026&&quality>.6){quality-=.125;resize();}}
  requestAnimationFrame(frame);}

async function init(canvas,base){cv=canvas;
  gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,premultipliedAlpha:false,powerPreference:'high-performance'});
  if(!gl||!gl.getExtension('EXT_color_buffer_float'))return false;
  gl.getExtension('OES_texture_float_linear');ANISO=gl.getExtension('EXT_texture_filter_anisotropic');
  try{PA=prog(FSQ,ADV1);PA2=prog(FSQ,ADV2);PC=prog(FSQ,COMP);PB=prog(FSQ,BLUR);PF=prog(FSQ,FINAL);}catch(e){console.error(e);return false;}
  vao=gl.createVertexArray();gl.bindVertexArray(vao);
  DW=+(new URLSearchParams(location.search).get('dw'))||(matchMedia('(pointer:coarse)').matches?1024:1536);DH=DW/2;
  const sheet=()=>{const a=[0,1].map(()=>{const t=tex(DW,DH,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR,gl.REPEAT);return {t,f:fbo(t)};});return {a,cur:0};};
  LO=sheet();HI=sheet();TMP=(()=>{const t=tex(DW,DH,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR,gl.REPEAT);return {t,f:fbo(t)};})();
  ok=true;resize();addEventListener('resize',resize);
  const [d,wind,relief,aux]=await Promise.all([fetch(base+'data.json').then(r=>r.json()),img(base+'wind.png'),img(base+'relief_2k.webp'),img(base+'aux_2k.webp')]);DATA=d;
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  windT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,windT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,wind);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  reliefT=imgTex(relief,true);auxT=imgTex(aux,true);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)quality=.75;
  start();return true;}
function start(){if(!ok||running||!windT)return;running=true;requestAnimationFrame(frame);}
function stop(){running=false;}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else start();});
/* a touch stirs a slow vortex of light into the painting */
function stir(x,y,strong){if(!ok)return;const [wx,wy]=toWorld(x,y);const s=STIR[strong?stirI:0];if(strong)stirI=stirI%3+1;s.x=wx;s.y=wy;s.s=strong?.05:Math.min(.018,s.s+.004);s.r=.035*view.z/.5;s.c=[.62,.84,.76];}
return {init,start,stop,stir,
  setBreath:v=>{breathT=clamp(v,-1,1);},setCalm:v=>{calmT=clamp(v,0,1);},
  get windRun(){return DATA&&DATA.gfs?DATA.gfs.run:null;},get ok(){return ok;}};
})();
