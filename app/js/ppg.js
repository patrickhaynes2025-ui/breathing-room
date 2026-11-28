/* Fingertip heart rate from the camera (photoplethysmography).
   The visitor rests a fingertip over the rear camera and flash. Each heartbeat changes how much light
   the fingertip absorbs, so the red brightness of the image pulses with the heart. We find those
   pulses, take the time between beats, and report heart rate and RMSSD (a common HRV measure).
   It is a camera estimate for personal interest, not a medical measurement. */
export const PPG={
  supported(){return !!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);},
  /* onTick({t, covered, progress, bpm}) is called while measuring; resolves to a result or null */
  async measure(seconds,onTick,signal){
    let stream;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:320},height:{ideal:240},frameRate:{ideal:30}},audio:false});}
    catch(e){return {error:e&&e.name==='NotAllowedError'?'denied':'unavailable'};}
    const track=stream.getVideoTracks()[0];let torch=false;
    try{const caps=track.getCapabilities?track.getCapabilities():{};if(caps.torch){await track.applyConstraints({advanced:[{torch:true}]});torch=true;}}catch(e){}
    const v=document.createElement('video');v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.srcObject=stream;try{await v.play();}catch(e){}
    const cv=document.createElement('canvas');cv.width=40;cv.height=30;const x=cv.getContext('2d',{willReadFrequently:true});
    const T=[],R=[],W=[];let coveredFor=0,t0=null,lastT=performance.now();
    const done=()=>{try{track.stop();}catch(e){}stream.getTracks().forEach(t=>t.stop());};
    return await new Promise(res=>{
      const loop=()=>{if(signal&&signal.aborted){done();return res(null);}
        const now=performance.now(),dt=(now-lastT)/1000;lastT=now;
        if(v.readyState>=2){x.drawImage(v,0,0,40,30);const d=x.getImageData(0,0,40,30).data;let r=0,g=0,b=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2];}const n=d.length/4;r/=n;g/=n;b/=n;
          /* a covered, lit fingertip fills the frame with bright, saturated red */
          const covered=r>(torch?120:45)&&r>g*1.5&&r>b*1.5;W.push(r);if(W.length>150)W.shift();
          if(covered){coveredFor+=dt;if(t0==null&&coveredFor>1.5){t0=now;}if(t0!=null){T.push((now-t0)/1000);R.push(r);}}
          else{coveredFor=0;}
          const el=t0==null?0:(now-t0)/1000;
          onTick&&onTick({covered,torch,wave:W,red:r,progress:Math.min(1,el/seconds),bpm:T.length>90?quick(T,R):null});
          if(el>=seconds){done();return res(analyse(T,R,torch));}}
        requestAnimationFrame(loop);};
      requestAnimationFrame(loop);});
  }
};
function resample(T,R,hz){const out=[];if(T.length<2)return out;let j=0;for(let t=T[0];t<=T[T.length-1];t+=1/hz){while(j<T.length-2&&T[j+1]<t)j++;const a=(t-T[j])/Math.max(1e-6,T[j+1]-T[j]);out.push(R[j]+(R[j+1]-R[j])*Math.min(1,Math.max(0,a)));}return out;}
function filt(s,hz){/* remove slow drift (1.2 s window), smooth fast noise (0.13 s), invert so beats are peaks */
  const ma=(a,w)=>{const o=new Array(a.length);let sum=0,q=[];for(let i=0;i<a.length;i++){q.push(a[i]);sum+=a[i];if(q.length>w)sum-=q.shift();o[i]=sum/q.length;}return o;};
  const slow=ma(s,Math.round(hz*1.2)),hp=s.map((v,i)=>v-slow[i]);const sm=ma(hp,Math.max(1,Math.round(hz*.13)));const sh=Math.round(hz*.065);return sm.map((v,i)=>-(sm[i+sh]??v));}
function peaks(f,hz){const P=[];const minGap=hz*.33;let thr=0;
  for(let i=2;i<f.length-2;i++){const w=f.slice(Math.max(0,i-hz),i+1);thr=w.reduce((a,b)=>a+Math.abs(b),0)/w.length*.6;
    if(f[i]>thr&&f[i]>=f[i-1]&&f[i]>=f[i+1]&&f[i]>=f[i-2]&&f[i]>=f[i+2]){if(P.length&&i-P[P.length-1]<minGap){if(f[i]>f[P[P.length-1]])P[P.length-1]=i;}else P.push(i);}}
  return P;}
const median=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:NaN;};
function quick(T,R){const hz=30,s=resample(T.slice(-240),R.slice(-240),hz);if(s.length<90)return null;const p=peaks(filt(s,hz),hz);if(p.length<4)return null;
  const ibi=[];for(let i=1;i<p.length;i++)ibi.push((p[i]-p[i-1])/hz);const m=median(ibi);return m>.33&&m<1.6?Math.round(60/m):null;}
function analyse(T,R,torch){const hz=30,s=resample(T,R,hz);if(s.length<hz*15)return {error:'short'};
  const p=peaks(filt(s,hz),hz);const ibi=[];for(let i=1;i<p.length;i++)ibi.push((p[i]-p[i-1])/hz*1000);
  if(ibi.length<8)return {error:'noisy'};const m=median(ibi);
  /* keep beats within 25 percent of the median; drop the rest as movement */
  const ok=ibi.filter(x=>Math.abs(x-m)/m<.25&&x>330&&x<1600);const quality=ok.length/ibi.length;
  if(quality<.6||ok.length<8)return {error:'noisy',quality};
  let ss=0,n=0;for(let i=1;i<ok.length;i++){const d=ok[i]-ok[i-1];if(Math.abs(d)<200){ss+=d*d;n++;}}
  return {hr:Math.round(60000/median(ok)),rmssd:n?Math.round(Math.sqrt(ss/n)):null,beats:ok.length,quality:+quality.toFixed(2),torch};}
