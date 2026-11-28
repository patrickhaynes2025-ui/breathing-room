/* Breathing Room: the breath nebula.
   A true 3D volume of luminous gas, ray-marched every frame. A soft light lives at its core.
   Inhale: the gas draws in toward the core and the core brightens. Exhale: it loosens and drifts out.
   Drag to orbit around it; tap to place a brief light inside the gas.
   Every finished session leaves its own coloured cloud in the volume, so the nebula grows with you. */
export const Nebula = (() => {
'use strict';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
let gl,cv,ok=false,running=false,last=null;
let PV,PB,PF,PA,vao,noiseT,vol,acc=[null,null],ai=0,frameN=0,bl1,bl2,W=0,H=0,quality=1;
let t=0,breath=0,breathT=0,calm=0,calmT=0,fade=0,hbP=0,bpm=62;
const cam={yaw:.6,pitch:.18,vy:0,vp:0,held:false,last:-1e9};
const TAPS=[0,1,2].map(()=>({p:[0,0,0],s:0,c:[1,.85,.6]}));let tapI=0;
let MEM=[];const ft=[];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse=matchMedia('(pointer:coarse)').matches;

/* ---------- a tileable 3D noise volume, baked once (two independent fBm fields in R and G) ---------- */
function bakeNoise(N){const out=new Uint8Array(N*N*N*4);
  const field=(seed)=>{const res=new Float32Array(N*N*N);let amp=.5,tot=0;
    for(const L of [4,8,16,32]){const g=new Float32Array(L*L*L);let s=seed*9301+L*49297;for(let i=0;i<g.length;i++){s=(s*1103515245+12345)&0x7fffffff;g[i]=s/0x7fffffff;}
      const sc=L/N;for(let z=0;z<N;z++){const fz=z*sc,z0=Math.floor(fz),tz=fz-z0,uz=tz*tz*(3-2*tz),z1=(z0+1)%L;
        for(let y=0;y<N;y++){const fy=y*sc,y0=Math.floor(fy),ty=fy-y0,uy=ty*ty*(3-2*ty),y1=(y0+1)%L;
          for(let x=0;x<N;x++){const fx=x*sc,x0=Math.floor(fx),tx=fx-x0,ux=tx*tx*(3-2*tx),x1=(x0+1)%L;
            const G=(a,b,c)=>g[(c*L+b)*L+a];
            const v=((G(x0,y0,z0)*(1-ux)+G(x1,y0,z0)*ux)*(1-uy)+(G(x0,y1,z0)*(1-ux)+G(x1,y1,z0)*ux)*uy)*(1-uz)+((G(x0,y0,z1)*(1-ux)+G(x1,y0,z1)*ux)*(1-uy)+(G(x0,y1,z1)*(1-ux)+G(x1,y1,z1)*ux)*uy)*uz;
            res[(z*N+y)*N+x]+=v*amp;}}}tot+=amp;amp*=.5;}
    for(let i=0;i<res.length;i++)res[i]/=tot;return res;};
  const a=field(1),b=field(7);
  /* stretch contrast so the full 0..1 range is used */
  const norm=f=>{let lo=1,hi=0;for(const v of f){if(v<lo)lo=v;if(v>hi)hi=v;}return v=>(v-lo)/(hi-lo);};
  const na=norm(a),nb=norm(b);
  for(let i=0;i<a.length;i++){out[i*4]=na(a[i])*255;out[i*4+1]=nb(b[i])*255;out[i*4+2]=0;out[i*4+3]=255;}
  return out;}

const FSQ=`#version 300 es
out vec2 v;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));v=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;

/* the palette: ink, deep sea, teal, jade, sea glass, pearl, champagne */
const PAL=`
const vec3 INK=vec3(.006,.014,.022),DEEP=vec3(.020,.070,.095),TEAL=vec3(.050,.300,.310),JADE=vec3(.170,.540,.440),GLASS=vec3(.600,.840,.770),PEARL=vec3(.960,.940,.900),CHAMP=vec3(.950,.780,.520),ORCH=vec3(.880,.360,.660),ROSE=vec3(.980,.620,.720),LILAC=vec3(.700,.560,.940);`;

const VOL=`#version 300 es
precision highp float;precision highp sampler3D;in vec2 v;out vec4 o;
uniform sampler3D uN;uniform vec2 uRes;uniform float uT,uB,uCore,uSteps,uAsp,uFrame;uniform vec3 uEye;uniform mat3 uCam;
uniform vec4 uMem[16];uniform vec3 uMemC[16];uniform int uMemN;
uniform vec4 uTap[3];uniform vec3 uTapC[3];uniform float uHB;
${PAL}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hash(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
/* density of the gas at p, with its own tint; lite=true is a cheaper version used for shadows */
float dens(vec3 p,bool lite,out vec3 tint,out float fo){
  float R=1.-.10*uB;                                   /* inhale gathers the gas in */
  /* the form: a tilted ring of gas around the light, two soft lobes through it, a faint halo */
  vec3 pp=p/R;pp.yz=rot(.55)*pp.yz;pp.xy=rot(.22)*pp.xy;
  float rl=length(pp.xz*vec2(1.,1.12));
  float ring=exp(-((rl-.9)*(rl-.9)+pp.y*pp.y*1.1)/.04);
  vec3 l1=pp*vec3(1.5,.85,1.5)-vec3(0.,.62,0.),l2=pp*vec3(1.5,.85,1.5)+vec3(0.,.62,0.);
  float lobe=exp(-dot(l1,l1)/.16)+exp(-dot(l2,l2)/.16);
  float halo=exp(-dot(pp,pp)/.55);
  float shape=ring*1.3+lobe*.3+halo*.06;
  /* the gas itself: slowly swirling, folded by its own noise */
  vec3 q=p;
  float sw=uT*.03+.8/(1.+2.4*dot(p,p));q.xz=rot(sw)*q.xz;
  vec3 drift=vec3(0.,uT*.006,uT*.004);
  vec3 w=vec3(texture(uN,q*.18+drift).r,texture(uN,q*.18+vec3(.37,.11,.63)-drift).g,texture(uN,q*.18+vec3(.71,.29,.17)+drift.zyx).r)-.5;
  q+=w*(2.4+.3*uB);
  float f=texture(uN,q*.33).r*.65+texture(uN,q*.8+.31).g*.35;
  float d=clamp(shape*1.15-(1.-f)*1.1,0.,1.);
  if(!lite){
    /* erode the edges with fine detail so wisps stay sharp */
    float det=texture(uN,q*2.3+.11).g*.6+texture(uN,q*3.6+.47).r*.4;
    d=clamp(d-(1.-det)*.6*(1.-d*.6),0.,1.);
    float rid=1.-abs(texture(uN,q*.95+.5).g*2.-1.);d+=pow(rid,14.)*shape*1.1;}
  /* a faint outer veil of filaments that fills the space around the ring */
  d+=smoothstep(.66,.86,f)*exp(-dot(pp,pp)/1.6)*.55;
  d=smoothstep(.04,.42,d);
  /* a hollow around the core, so the light falls on the inner walls of the gas */
  d*=smoothstep(.14,.55,length(p)/R);
  tint=vec3(0.);
  for(int i=0;i<16;i++){if(i>=uMemN)break;vec3 dd=pp-uMem[i].xyz;float g=exp(-dot(dd,dd)/uMem[i].w);
    float m=g*smoothstep(.35,.7,f+.1);d+=m*.9;tint+=uMemC[i]*m;}
  fo=f;return d;}
void main(){
  vec2 uv=(v-.5)*vec2(uAsp,1.)*2.;
  vec3 rd=normalize(uCam*vec3(uv*.78,1.));vec3 ro=uEye;
  /* background: deep ink with a few very faint distant stars, fixed to the world so they show the orbit */
  vec3 bg=mix(INK*.5,DEEP*.22,smoothstep(-.6,.9,rd.y));
  vec3 sd=rd*180.;vec3 cell=floor(sd);float hs=hash(cell.xy+cell.z*.137);
  if(hs>.9965){vec3 f=fract(sd)-.5;bg+=PEARL*smoothstep(.22,0.,length(f))*(hs-.9965)*180.*.35;}
  /* march through a sphere of radius 1.9 */
  float b=dot(ro,rd),c=dot(ro,ro)-4.41,h=b*b-c;
  vec3 col=vec3(0.);float T=1.;
  if(h>0.){h=sqrt(h);float t0=max(0.,-b-h),t1=-b+h;float N=uSteps;float dt=(t1-t0)/N;
    vec2 gq=gl_FragCoord.xy+5.588238*uFrame;float ign=fract(52.9829189*fract(dot(gq,vec2(.06711056,.00583715))));
    float tt=t0+dt*ign;
    for(int i=0;i<96;i++){if(float(i)>=N||T<.02)break;
      vec3 p=ro+rd*tt;vec3 tint;float fo;float d=dens(p,false,tint,fo);
      float r2=dot(p,p);
      /* the core: a soft light that gathers on the inhale */
      col+=T*mix(CHAMP,PEARL,.35)*uCore*.10/(r2*420.+.0018)*dt;
      /* the living heart: orchid plasma inside the hollow, flowing slowly and beating like a pulse */
      {float rr=sqrt(r2);if(rr<.62){
        vec3 q=p*2.1;q.xz=mat2(cos(uT*.07),-sin(uT*.07),sin(uT*.07),cos(uT*.07))*q.xz;
        float fl=texture(uN,q*.5+vec3(uT*.012,-uT*.018,uT*.009)).r;float fl2=texture(uN,q*1.3-vec3(uT*.02,0.,uT*.015)).g;
        float strands=pow(1.-abs(fl*2.-1.),7.)*1.1+fl2*fl2*.3;
        float shell=smoothstep(.62,.32,rr)*smoothstep(.04,.16,rr);
        vec3 hue=mix(mix(ORCH,LILAC,.5+.5*sin(uT*.21+fl*4.)),ROSE,.5+.5*sin(uT*.13+fl2*5.+1.7));
        col+=T*hue*strands*shell*(.55+.9*uHB)*(.7+.6*uB)*dt*4.;}}
      if(d>.003){
        vec3 L=normalize(-p);vec3 t2;float f2;float dl=dens(p+L*.16,true,t2,f2);
        float sh=exp(-dl*2.2);                          /* light reaching here through the gas toward the core */
        float att=uCore*2.4/(1.+r2*5.);
        float ph=1.+2.2*pow(max(dot(rd,normalize(p)),0.),6.);   /* gas glows brightest when it sits between you and the light */
        vec3 alb=mix(mix(DEEP,TEAL,smoothstep(.3,.75,fo)),JADE,smoothstep(.62,.9,fo));
        alb=mix(alb,GLASS,smoothstep(.7,.1,sqrt(r2))*.55)*1.6;
        alb+=tint*1.4;
        /* the gas glows by itself (an emission nebula), brighter and paler toward the light */
        float rn=sqrt(r2);
        vec3 emis=mix(mix(DEEP*1.6,TEAL,smoothstep(.25,.6,fo)),mix(JADE,GLASS,smoothstep(.75,.95,fo)),smoothstep(.55,.85,fo));
        emis=mix(emis,vec3(dot(emis,vec3(.3,.5,.2))),.35);          /* quieter, less saturated */
        emis*=(.25+.75*smoothstep(1.6,.35,rn))*(.25+1.3*fo*fo);
        emis+=tint*1.3;
        vec3 lit=emis*.32+alb*att*sh*ph*mix(CHAMP,PEARL,.25)*1.15;
        lit+=CHAMP*pow(sh,3.)*att*.35*smoothstep(.75,.15,sqrt(r2)); /* silver lining nearest the light */
        for(int k=0;k<3;k++){vec3 dp=p-uTap[k].xyz;lit+=uTapC[k]*uTap[k].w*alb*2.2/(1.+dot(dp,dp)*26.);}
        float a=1.-exp(-d*dt*4.5);
        /* dark dust lanes: absorb without glowing */
        float dust=smoothstep(.58,.8,texture(uN,p*.42+vec3(.2,.6,.1)).g)*smoothstep(1.8,.4,rn)*.9;
        lit*=1.-dust*.85;
        col+=T*lit*a*1.6;T*=1.-a;}
      tt+=dt;}}
  o=vec4(col+bg*T,1.);}`;
/* blend each new frame into the last: the ray-march noise averages away, the gas stays crisp */
const ACC=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uNew,uOld;uniform float uK;
void main(){o=vec4(mix(texture(uOld,v).rgb,texture(uNew,v).rgb,uK),1.);}`;
const BLUR=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uSrc;uniform vec2 uDir;uniform float uTh;
void main(){vec3 c=vec3(0.);float w[5]=float[](.227,.194,.121,.054,.016);
  for(int i=-4;i<=4;i++){vec3 s=texture(uSrc,v+uDir*float(i)).rgb;c+=max(s-uTh,0.)*w[abs(i)];}o=vec4(c,1.);}`;
const FINAL=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uBase,uBloom;uniform float uExp,uFade,uT;uniform vec2 uRes,uTx;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 e=uTx*.6;vec3 c=(texture(uBase,v+vec2(e.x,e.y)).rgb+texture(uBase,v+vec2(-e.x,e.y)).rgb+texture(uBase,v+vec2(e.x,-e.y)).rgb+texture(uBase,v-e).rgb)*.25+texture(uBloom,v).rgb*.85;
  vec2 d=v-.5;c*=1.-dot(d,d)*.6;
  c=aces(c*uExp);c=pow(c,vec3(1./2.2));
  c+=(h(v*uRes)-.5)/255.;
  o=vec4(c*uFade,1.);}`;

function sh(ty,s){const o=gl.createShader(ty);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;}
function prog(vs,fs){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace(/\[0\]$/,'')]=gl.getUniformLocation(p,a.name);}return {p,u};}
function target(w,h){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);
  for(const [k,x] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,x);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t,f,w,h};}
/* the volume renders at a fraction of the screen; the gas is soft, so this costs nothing visible */
const VSCALE=()=>(coarse?.5:.72)*quality;
function resize(){if(!ok)return;const dpr=Math.min(2,devicePixelRatio||1);W=Math.max(2,Math.round(innerWidth*dpr));H=Math.max(2,Math.round(innerHeight*dpr));cv.width=W;cv.height=H;
  for(const o of [vol,bl1,bl2,acc[0],acc[1]])if(o){gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f);}
  const vw=Math.max(2,Math.round(innerWidth*VSCALE()*Math.min(dpr,1.5))),vh=Math.max(2,Math.round(innerHeight*VSCALE()*Math.min(dpr,1.5)));
  vol=target(vw,vh);acc=[target(vw,vh),target(vw,vh)];frameN=0;bl1=target(Math.max(1,vw>>1),Math.max(1,vh>>1));bl2=target(Math.max(1,vw>>1),Math.max(1,vh>>1));}

function camera(){const d=(innerWidth<innerHeight?3.0:2.35)-.14*breath*calm;
  const cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
  const eye=[d*sy*cp,d*sp,d*cy*cp];const f=[-eye[0]/d,-eye[1]/d,-eye[2]/d];
  let r=[f[2],0,-f[0]];const rl=Math.hypot(r[0],r[2])||1;r=[r[0]/rl,0,r[2]/rl];
  const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
  /* columns: right, up, forward */
  return {eye,m:new Float32Array([-r[0],-r[1],-r[2],u[0],u[1],u[2],f[0],f[1],f[2]])};}

function step(dt){t+=dt;
  breath+=(breathT-breath)*(1-Math.exp(-dt*4));calm+=(calmT-calm)*(1-Math.exp(-dt*.9));
  /* the orbit: a slow drift of its own, your drag on top, easing back after you let go */
  if(!cam.held){cam.yaw+=cam.vy*dt;cam.pitch+=cam.vp*dt;const k=Math.exp(-dt*2.2);cam.vy*=k;cam.vp*=k;
    if(performance.now()-cam.last>2500){cam.yaw+=dt*(reduce?.01:.028);cam.pitch+=(.18-cam.pitch)*(1-Math.exp(-dt*.3));}}
  cam.pitch=clamp(cam.pitch,-1.05,1.05);
  for(const s of TAPS)s.s*=Math.exp(-dt*.75);
  const C=camera();const b=breath*calm;
  gl.useProgram(PV.p);gl.bindFramebuffer(gl.FRAMEBUFFER,vol.f);gl.viewport(0,0,vol.w,vol.h);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,noiseT);gl.uniform1i(PV.u.uN,0);
  gl.uniform2f(PV.u.uRes,vol.w,vol.h);gl.uniform1f(PV.u.uAsp,innerWidth/innerHeight);gl.uniform1f(PV.u.uT,t);gl.uniform1f(PV.u.uFrame,frameN%64);gl.uniform1f(PV.u.uB,b);
  hbP=(hbP+dt*bpm/60)%1;{const lub=Math.exp(-Math.pow(hbP*9,2))+Math.exp(-Math.pow((1-hbP)*9,2)),dub=.55*Math.exp(-Math.pow((hbP-.2)*10,2));gl.uniform1f(PV.u.uHB,reduce?.35:Math.min(1,lub+dub));}
  gl.uniform1f(PV.u.uCore,(.6+.4*calm)*(1.1+.5*b));gl.uniform1f(PV.u.uSteps,Math.round((coarse?44:60)*Math.max(.7,quality)));
  gl.uniform3fv(PV.u.uEye,C.eye);gl.uniformMatrix3fv(PV.u.uCam,false,C.m);
  const mp=new Float32Array(64),mc=new Float32Array(48);MEM.slice(-16).forEach((m,i)=>{mp.set([m.p[0],m.p[1],m.p[2],m.r],i*4);mc.set(m.c,i*3);});
  gl.uniform4fv(PV.u.uMem,mp);gl.uniform3fv(PV.u.uMemC,mc);gl.uniform1i(PV.u.uMemN,Math.min(16,MEM.length));
  const tp=new Float32Array(12),tc=new Float32Array(9);TAPS.forEach((s,i)=>{tp.set([s.p[0],s.p[1],s.p[2],s.s],i*4);tc.set(s.c,i*3);});
  gl.uniform4fv(PV.u.uTap,tp);gl.uniform3fv(PV.u.uTapC,tc);
  gl.drawArrays(gl.TRIANGLES,0,3);
  const A=acc[ai],Bk=acc[1-ai];ai=1-ai;
  gl.useProgram(PA.p);gl.bindFramebuffer(gl.FRAMEBUFFER,A.f);gl.viewport(0,0,A.w,A.h);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,vol.t);gl.uniform1i(PA.u.uNew,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,Bk.t);gl.uniform1i(PA.u.uOld,1);
  gl.uniform1f(PA.u.uK,frameN===0?1:(cam.held?.4:.12));gl.drawArrays(gl.TRIANGLES,0,3);frameN++;
  gl.useProgram(PB.p);gl.bindFramebuffer(gl.FRAMEBUFFER,bl1.f);gl.viewport(0,0,bl1.w,bl1.h);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,A.t);gl.uniform1i(PB.u.uSrc,0);
  gl.uniform2f(PB.u.uDir,2/vol.w,0);gl.uniform1f(PB.u.uTh,.35);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,bl2.f);gl.bindTexture(gl.TEXTURE_2D,bl1.t);gl.uniform2f(PB.u.uDir,0,2/vol.h);gl.uniform1f(PB.u.uTh,0);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.useProgram(PF.p);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,A.t);gl.uniform1i(PF.u.uBase,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,bl2.t);gl.uniform1i(PF.u.uBloom,1);
  fade=Math.min(1,fade+dt/2.5);
  gl.uniform1f(PF.u.uExp,(1.05+.35*calm)*(1+.08*b));gl.uniform1f(PF.u.uFade,fade*fade*(3-2*fade)*(.62+.38*calm));gl.uniform1f(PF.u.uT,t);gl.uniform2f(PF.u.uRes,W,H);gl.uniform2f(PF.u.uTx,1/vol.w,1/vol.h);
  gl.drawArrays(gl.TRIANGLES,0,3);}
function frame(ms){if(!running){last=null;return;}const now=ms/1000,dt=last==null?1/60:Math.min(.05,now-last);last=now;step(dt);
  ft.push(dt);if(ft.length>90){const a=ft.reduce((x,y)=>x+y)/ft.length;ft.length=0;if(a>.024&&quality>.55&&!new URLSearchParams(location.search).get('q')){quality-=.12;resize();}}
  requestAnimationFrame(frame);}

async function init(canvas){cv=canvas;
  gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:'high-performance'});
  if(!gl||!gl.getExtension('EXT_color_buffer_float'))return false;gl.getExtension('OES_texture_float_linear');
  try{PV=prog(FSQ,VOL);PB=prog(FSQ,BLUR);PF=prog(FSQ,FINAL);PA=prog(FSQ,ACC);}catch(e){console.error(e);return false;}
  vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const N=64;const data=bakeNoise(N);noiseT=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,noiseT);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,N,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  for(const [k,x] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT],[gl.TEXTURE_WRAP_R,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_3D,k,x);
  ok=true;resize();addEventListener('resize',resize);
  if(new URLSearchParams(location.search).has('still')){calm=calmT=1;fade=1;}
  if(reduce)quality=.8;
  const qp=+(new URLSearchParams(location.search).get('q'));if(qp)quality=qp;
  bindInput();start();return true;}
function start(){if(!ok||running)return;running=true;requestAnimationFrame(frame);}
function stop(){running=false;}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else start();});

/* ---------- touch: drag to orbit, tap to light the gas from inside ---------- */
function rayAt(x,y){const C=camera();const asp=innerWidth/innerHeight;const ux=(x/innerWidth-.5)*asp*2*.78,uy=(.5-y/innerHeight)*2*.78;const m=C.m;
  let d=[m[0]*ux+m[3]*uy+m[6],m[1]*ux+m[4]*uy+m[7],m[2]*ux+m[5]*uy+m[8]];const l=Math.hypot(...d);d=d.map(v=>v/l);return {o:C.eye,d};}
let onTap=null;
function light(x,y){const r=rayAt(x,y);const b=-(r.o[0]*r.d[0]+r.o[1]*r.d[1]+r.o[2]*r.d[2]);const k=Math.max(1.2,b-.15);
  const s=TAPS[tapI];tapI=(tapI+1)%3;s.p=[r.o[0]+r.d[0]*k,r.o[1]+r.d[1]*k,r.o[2]+r.d[2]*k];s.s=1;s.c=[[.95,.80,.55],[.62,.86,.78],[.95,.93,.88]][tapI];
  onTap&&onTap(x/innerWidth);}
function bindInput(){let drag=null;
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t0:performance.now(),tl:performance.now(),m:0};cam.held=true;cam.vy=cam.vp=0;});
  cv.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.hypot(dx,dy);
    const s=3.2/Math.max(innerWidth,innerHeight);cam.yaw-=dx*s;cam.pitch+=dy*s;const now=performance.now(),el=Math.max(1/240,(now-drag.tl)/1000);drag.tl=now;
    cam.vy=cam.vy*.6+(-dx*s/el)*.4;cam.vp=cam.vp*.6+(dy*s/el)*.4;cam.last=now;});
  const up=e=>{if(!drag)return;cam.held=false;cam.last=performance.now();if(performance.now()-drag.tl>90){cam.vy=cam.vp=0;}
    if(drag.m<6&&performance.now()-drag.t0<450)light(drag.x0,drag.y0);drag=null;};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  addEventListener('keydown',e=>{if(e.target&&e.target.matches&&e.target.matches('input,textarea'))return;
    if(e.key==='ArrowLeft'){cam.vy-=.6;cam.last=performance.now();}if(e.key==='ArrowRight'){cam.vy+=.6;cam.last=performance.now();}});}

/* each session's cloud sits on a slow spiral through the volume, coloured by that day's intention */
const INTENT={Steady:[.10,.42,.42],Focused:[.55,.62,.62],Kind:[.20,.55,.40],Brave:[.62,.46,.26],Patient:[.12,.32,.40]};
/* positions live in the ring's own frame: around the ring, a little above or below it */
function memPos(i){const a=i*2.39996+.4,h=(((i*.618034)%1)-.5)*.32,rr=.9+(((i*.381966)%1)-.5)*.18;return [Math.cos(a)*rr,h,Math.sin(a)*rr/1.12];}
function ringToWorld(q){let [x,y,z]=q;const c1=Math.cos(.22),s1=Math.sin(.22);[x,y]=[c1*x-s1*y,s1*x+c1*y];const c2=Math.cos(.55),s2=Math.sin(.55);[y,z]=[c2*y-s2*z,s2*y+c2*z];return [x,y,z];}
function setMemories(list){MEM=list.map((s,i)=>({p:memPos(i),r:.03+.015*((i*.7)%1),c:(INTENT[s.intention]||[.3,.5,.48]).map(x=>x*.9)}));}
/* a new cloud arrives with a light inside it */
function welcome(i){const m=MEM[i];if(!m)return;const s=TAPS[tapI];tapI=(tapI+1)%3;s.p=ringToWorld(m.p);s.s=1.6;s.c=m.c.map(x=>Math.min(1,x*1.6+.2));}
return {init,start,stop,setMemories,welcome,
  setBreath:v=>{breathT=clamp(v,-1,1);},setPulse:v=>{if(v>35&&v<180)bpm=v;},setCalm:v=>{calmT=clamp(v,0,1);},
  set onTap(f){onTap=f;},get ok(){return ok;}};
})();
