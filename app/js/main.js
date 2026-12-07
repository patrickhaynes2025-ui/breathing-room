import {CONFIG} from './config.js';
import {Store,dayKey} from './store.js';
import {Nebula as Sky} from './nebula.js';
import {Score} from './score.js';
import {PPG} from './ppg.js';
import {Guide} from './guide.js';
import {Guide2,goalKind,templateSteps,withHow} from './ai.js';
import {Learn} from './learn.js';
import {Remind} from './remind.js';
import {Sync} from './sync.js';
import {Events} from './events.js';
Learn.train(Store.sessions);
Events.init();

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const score=new Score();
let KNOW=null,session=null,ppgAbort=null;
const prefs=Object.assign({pace:CONFIG.PACE_DEFAULT,sound:true,binaural:false},(()=>{try{return JSON.parse(localStorage.getItem('br.prefs'))||{};}catch(e){return {};}})());
const savePrefs=()=>{try{localStorage.setItem('br.prefs',JSON.stringify(prefs));}catch(e){}};

/* ---------- first paint, then the painting ---------- */
try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.name==='first-contentful-paint')Store.track('fcp',{ms:Math.round(e.startTime)});}).observe({type:'paint',buffered:true});}catch(e){}
const syncMem=()=>Sky.setMemories(Store.sessions.filter(s=>s.action));
requestAnimationFrame(()=>{Sky.init($('#sky')).then(ok=>{if(!ok)document.body.classList.add('nosky');Sky.setCalm(0);syncMem();Sky.onTap=x=>{score.resume().then(()=>score.touch(x));};});});
fetch('content/know.json').then(r=>r.json()).then(k=>{KNOW=k;}).catch(()=>{});

/* ---------- screens ---------- */
const ORDER=['breathe','plan','do'];
function show(id){const cur=$('.screen.on');const n=$('#'+id);
  /* every other screen leaves, shown or half shown, so a redirect inside a screen can never leave two up */
  $$('.screen').forEach(s=>{if(s===n||(s.hidden&&!s.classList.contains('on')))return;s.classList.remove('on');setTimeout(()=>{if(!s.classList.contains('on'))s.hidden=true;},900);});
  n.hidden=false;requestAnimationFrame(()=>{if(document.body.dataset.screen===id)n.classList.add('on');});if(n.classList.contains('scroll'))n.scrollTop=0;
  document.body.dataset.screen=id;
  const st=id==='after'?'breathe':id==='setup'||id==='home'?'plan':id;$$('#steps li').forEach(li=>{const i=ORDER.indexOf(li.dataset.s),j=ORDER.indexOf(st);li.classList.toggle('on',i===j);li.classList.toggle('past',j>i);if(i===j)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');});
  Sky.setCalm(id==='breathe'||id==='dusk'?1:id==='open'?.85:id==='tour'?.55:id==='home'||id==='done'||id==='after'?.35:0);
  if(id!=='breathe')document.body.classList.remove('eve');
  if(id!=='breathe'&&id!=='dusk')Sky.setBreath(0);
  const h=n.querySelector('h1');if(h&&cur){h.setAttribute('tabindex','-1');setTimeout(()=>h.focus({preventScroll:true}),50);}
  Store.track('screen',{id});
  if(RENDER[id])RENDER[id]();}
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>{score.tick();show(b.dataset.go);}));
$('#homeBtn').onclick=()=>{if(document.body.dataset.screen==='dusk')return;if(['breathe'].includes(document.body.dataset.screen))stopBreath(false);show('open');};

/* ---------- first visit ---------- */
const PROFS=[['creator','Creators and online business'],['real-estate','Real estate'],['software','Software and product'],['marketing','Marketing and creative'],['any','Another field']];
const GOAL_EX=['Launch a digital product that earns while I sleep','Get promoted to team lead','Earn more from my work','Build a three month cash cushion','Move into a new role','Stay valuable as AI changes my field'];
const profLabel=v=>(PROFS.find(x=>x[0]===v)||[,'my field'])[1];
function chipGroup(box,opts,cur,onPick,radio=true){box.textContent='';for(const [v,l] of opts){const b=el('button','chip',l);b.type='button';
  if(radio){b.setAttribute('role','radio');b.setAttribute('aria-checked',String(v===cur));}
  b.onclick=()=>{if(radio){box.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-checked','false'));b.setAttribute('aria-checked','true');}score.tick();onPick(v);};box.append(b);}}
/* phones only allow sound after a tap, and only if it starts inside that tap */
/* the score as a soft bed under every screen, so the app always opens with the nebula and its music */
const bed=()=>{if(!prefs.sound)return;score.on=true;score.start();score.rest();};
let bedded=false;
const unlockAudio=()=>{score.unlock();if(!bedded){bedded=true;score.resume().then(()=>{if(!B.on&&!DK.on)bed();});}
  if(score.running)['pointerdown','touchend','keydown'].forEach(t=>removeEventListener(t,unlockAudio,true));};
['pointerdown','touchend','keydown'].forEach(t=>addEventListener(t,unlockAudio,true));
function showHow(box,x,title){box.textContent='';box.hidden=false;
  if(title)box.append(el('p','small mute',title));box.append(el('h2','h3',x.step));
  if(x.done){const d=el('p','body');d.append(el('b',null,'Done looks like: '),document.createTextNode(x.done));box.append(d);}
  if(x.how&&x.how.length){box.append(el('p','label','How to do it well'));const ol=el('ol','howlist');x.how.forEach(h=>ol.append(el('li',null,h)));box.append(ol);}
  if(x.tip){const t=el('p','tip');t.append(el('b',null,'Tip: '),document.createTextNode(x.tip));box.append(t);}}
function remindCard(box){const p=Store.profile||{};const r=prefs.reminder;box.hidden=false;
  const t=box.querySelector('.rTime'),g=box.querySelector('.rG'),i=box.querySelector('.rI'),d=box.querySelector('.rDone');
  if(r&&r.time)t.value=r.time;d.hidden=!r;i.hidden=!Remind.canIcs();
  const sync=()=>{g.href=Remind.googleUrl(t.value||'07:30',p.goal);if(Remind.canIcs())i.href=Remind.icsHref(t.value||'07:30',p.goal);};sync();t.oninput=sync;
  const mark=via=>{prefs.reminder={time:t.value||'07:30',via,at:new Date().toISOString()};savePrefs();Store.track('reminder_set',{via,time:prefs.reminder.time});d.hidden=false;score.chime();};
  g.onclick=()=>mark('google');i.onclick=()=>mark('ics');}
const RENDER={};
RENDER.setup=()=>{const p=Store.profile||{};let prof=p.profession||null;const g=$('#goal');g.value=p.goal||'';
  const upd=()=>{$('#setupSave').disabled=!(prof&&g.value.trim().length>3);};
  chipGroup($('#profChips'),PROFS,prof,v=>{prof=v;upd();});
  chipGroup($('#goalEx'),GOAL_EX.map(x=>[x,x]),null,v=>{g.value=v;g.focus();g.oninput();},false);
  g.oninput=()=>{if(!prof&&goalKind(g.value)==='product'){prof='creator';chipGroup($('#profChips'),PROFS,prof,v=>{prof=v;upd();});}upd();};upd();
  $('#setupSave').onclick=()=>{const goal=g.value.trim();const changed=goal!==p.goal;
    Store.setProfile({profession:prof,goal,sessionLength:10,...(changed?{plan:null,goalSetAt:new Date().toISOString()}:{})});Store.track('setup_done',{profession:prof});
    /* first time: the guide drafts the plan while you take one minute to settle, so it is waiting for you */
    if(changed&&firstRun()){planPending=timed('plan',Guide2.plan(goal,profLabel(prof))).then(r=>{if(r&&r.source==='claude'&&r.milestones&&r.milestones[0])stepsAhead(r.milestones[0]);return r;});startFlow(60);}else show('plan');};};

/* ---------- the plan, made with the guide ---------- */
let planDraft=null,planPending=null;
/* how long the guide took and whether it answered, for the usage counts */
const timed=(kind,pr)=>{const t=performance.now();return pr.then(r=>{Store.track('guide',{kind,ms:Math.round(performance.now()-t),source:(r&&r.source)||'none'});return r;});};
/* Today's steps are asked for ahead of time, while the person breathes, so they are waiting on the Do screen. */
let stepsPending=null;
function stepsCtx(){const p=Store.profile||{};const prof=(KNOW&&KNOW.professions[p.profession])?p.profession:'any';const P=KNOW?KNOW.professions[prof]:{items:[],actions:[],label:''};
  const pl=p.plan;const m=pl?(pl.milestones[pl.current]||pl.milestones[pl.milestones.length-1]):null;
  return {p,P,m,mi:pl?pl.current:0,history:Store.sessions.filter(x=>x.action&&x.day!==dayKey()).slice(-4)};}
const stepsKey=m=>(m&&m.title||'')+'|'+dayKey();
function askSteps(feedback,mile){const c=stepsCtx();const m=mile||c.m;if(!m||!c.p.goal)return Promise.resolve(null);
  return timed('steps',Guide2.steps(c.p.goal,c.P.label,m,c.P.items,c.history,feedback,Learn.brief(Store.sessions)+(Learn.returnOdds(Store.sessions)<.45?' They have missed a few days: keep every step to 10 minutes or less so coming back is easy.':'')));}
function stepsAhead(mile){const m=mile||stepsCtx().m;const td=Store.today();if(!m||(td&&td.action))return;const key=stepsKey(m);if(stepsPending&&stepsPending.key===key)return;stepsPending={key,p:askSteps(null,m)};}
function drawPlan(){const ol=$('#miles');ol.textContent='';
  planDraft.milestones.forEach((m,i)=>{const li=el('li');const t=el('input');t.className='mt';t.value=m.title;t.maxLength=90;t.setAttribute('aria-label','Milestone '+(i+1));t.oninput=()=>{m.title=t.value;};
    li.append(el('span','mn','Month '+(i+1)),t,el('p','small mute',m.why));ol.append(li);});
  $('#planOk').disabled=false;}
async function makePlan(feedback){const p=Store.profile;$('#planOk').disabled=true;$('#planRevise').disabled=true;
  $('#planStatus').textContent=feedback?'The guide is revising your plan…':'The guide is drafting your plan…';
  let r;if(!feedback&&planPending){r=await planPending;planPending=null;}
  else r=await timed('plan',Guide2.plan(p.goal,profLabel(p.profession),feedback,feedback?planDraft.milestones.map(({title,why})=>({title,why})):null));
  $('#planRevise').disabled=false;
  if(r.crisis){$('#planStatus').textContent='';crisis();return;}
  planDraft=r;drawPlan();
  $('#planStatus').textContent=r.source==='claude'?'Drafted by the guide. Edit any line, or ask for changes below.':'A starting plan. The guide could not be reached here, so edit the lines to fit you.';}
RENDER.plan=()=>{const p=Store.profile||{};$('#planGoal').textContent='Goal: '+p.goal;$('#planAsk').value='';
  if(p.plan){planDraft={source:'saved',milestones:p.plan.milestones.map(m=>({...m}))};drawPlan();$('#planStatus').textContent='Your current plan. Edit it or ask the guide for changes.';}
  else{$('#miles').textContent='';makePlan();}};
$('#planRevise').onclick=()=>{const f=$('#planAsk').value.trim();if(!f){$('#planAsk').focus();return;}score.tick();makePlan(f);$('#planAsk').value='';};
$('#planOk').onclick=()=>{const old=(Store.profile||{}).plan;const ms=planDraft.milestones.map((m,i)=>({title:(m.title||'').trim()||'Milestone '+(i+1),why:m.why,done:old&&old.milestones[i]?old.milestones[i].done:false}));
  Store.setProfile({planVer:2,plan:{milestones:ms,current:Math.max(0,ms.findIndex(m=>!m.done))}});Store.track('plan_set',{source:planDraft.source});score.chime();show(Store.sessions.some(s=>s.action)?'home':'do');};
function crisis(){const d=$('#planStatus');d.textContent='';const a=el('a',null,'find someone to talk to right now');a.href=CONFIG.HELPLINE_URL;a.target='_blank';a.rel='noopener';
  d.append(document.createTextNode('It sounds like things are heavy right now. Please '),a,document.createTextNode('. This can wait.'));}
const curMile=()=>{const pl=(Store.profile||{}).plan;if(!pl)return null;return pl.milestones[pl.current]||pl.milestones[pl.milestones.length-1];};

/* ---------- home ---------- */
RENDER.home=()=>{const p=Store.profile||{};if(!p.goal){show('setup');return;}if(!p.plan){show('plan');return;}
  if(!prefs.reminder&&Store.sessions.some(x=>x.action))remindCard($('#homeRemind'));else $('#homeRemind').hidden=true;
  const fu=Store.pendingFollowUp();
  $('#hello').textContent=Guide.greeting();
  const h=$('#homeH');h.textContent=p.goal;h.classList.toggle('hero',p.goal.length<48);
  /* the plan as a track: done, current, ahead */
  const tr=$('#track');tr.textContent='';p.plan.milestones.forEach((m,i)=>{const li=el('li',m.done?'done':i===p.plan.current?'now':'');
    li.append(el('span','dot'),el('span','t',m.title));if(i===p.plan.current&&!m.done){const steps=Store.sessions.filter(x=>x.action&&x.mile===i).length;
      li.append(el('span','n',steps?steps+(steps===1?' step so far':' steps so far'):'Up next'));
      if(steps>=3){const b=el('button','link','Mark reached');b.onclick=()=>{p.plan.milestones[i].done=true;p.plan.current=Math.min(i+1,p.plan.milestones.length-1);Store.setProfile({plan:p.plan});Store.track('milestone_done',{i});score.chime();RENDER.home();};li.append(b);}}
    tr.append(li);});
  $('#follow').hidden=!fu;$('#followThanks').hidden=true;
  if(fu){$('#followAct').textContent='“'+fu.action+'”';
    $$('#follow [data-out]').forEach(b=>b.onclick=()=>{Store.update(fu.id,{outcome:b.dataset.out,outcomeAt:new Date().toISOString()});Learn.train(Store.sessions);Store.track('action_outcome',{outcome:b.dataset.out});score.tick(true);
      $('#follow').hidden=true;const t=$('#followThanks');t.textContent=Guide.afterOutcome(b.dataset.out);t.hidden=false;});}
  const today=Store.today();const doneToday=today&&today.action;
  $('#beginBtn').textContent=doneToday?'Change today’s step':'Choose today’s step';
  /* in the evening, Dusk leads and the morning step steps back */
  {const hr=new Date().getHours(),eve=hr>=17||hr<4;const dl=eve&&doneToday;$('#duskBtn').className=dl?'primary':'pill';$('#beginBtn').className=dl?'pill':'primary';
    $('#duskBtn').textContent=today&&today.duskSec?'Dusk · wind down again':'Dusk · wind down tonight';}
  const st=stats();$('#how').open=st.total<2;
  $('#streak').textContent=st.streak>1?st.streak+' days in a row':'Best with headphones.';
  const n=Store.sessions.filter(x=>x.action).length;$('#windNote').textContent=n?'Your nebula holds a cloud for each of your '+n+(n===1?' step':' steps')+'. Drag to look around it.':'Drag to look around the nebula. Tap to light the gas.';};
$('#beginBtn').onclick=()=>{score.unlock();score.tick();session=Store.openToday();show('do');};

/* ---------- the opening and the tour ---------- */
const TOUR=[
  {k:'What this is',h:'A five minute ritual for people working toward one big goal.',b:'Most calm apps stop at calm. Most goal apps start with pressure. Breathing Room settles you first, then helps you take one real step.'},
  {k:'First, settle',h:'Slow breath, one point of light.',b:'Three minutes of paced breathing with a living nebula and a score that follows your breath. Slow breathing is linked with a calmer body, and a calmer body decides better.'},
  {k:'Then, one step',h:'One goal. One small step a day.',b:'Name a 90-day goal and the guide drafts three milestones. Each day you pick one step you can finish in under half an hour. Tomorrow it asks how it went.'}];
let tourI=0;
const openSndUI=()=>{$('#openSnd').textContent=prefs.sound?'Sound on':'Sound off';$('#openSnd').setAttribute('aria-pressed',prefs.sound);};
$('#openSnd').onclick=()=>{prefs.sound=!prefs.sound;savePrefs();score.setOn(prefs.sound);if(prefs.sound){score.unlock();bed();}openSndUI();};
const heartUI=()=>{$('#openHeart').textContent=prefs.heart?'Heart check on':'Heart check off';$('#openHeart').setAttribute('aria-pressed',!!prefs.heart);};
$('#openHeart').onclick=()=>{prefs.heart=!prefs.heart;savePrefs();score.tick();heartUI();};
/* someone with no goal yet starts with the goal; everyone else starts with the breath */
const hasGoal=()=>!!(Store.profile&&Store.profile.goal);
const firstRun=()=>!Store.sessions.some(s=>s.breathSec);
async function startFlow(len){score.unlock();await score.resume();B.len=len||CONFIG.BREATHE_SECONDS;session=Store.openToday();Store.track('session_start',{returning:Store.sessions.length>1});stepsAhead();startBreathe();}
RENDER.open=()=>{const first=!prefs.tour,p=Store.profile||{},hr=new Date().getHours(),eve=hr>=17||hr<4;
  $('#opHello').textContent=Guide.greeting();openSndUI();
  const td=Store.today(),doneT=td&&td.action;
  if(doneT)$('#opHello').textContent=td.outcome==='done'?'Done today: “'+td.action+'”':'Today’s step is set: “'+td.action+'”';
  heartUI();$('#openHeart').hidden=first||!PPG.supported();
  /* a first visit leads straight to the goal; the tour is there for anyone who wants it first */
  $('#opSub').hidden=!first;
  $('#openGo').textContent=first?(p.goal?'Begin':'Start with your goal'):doneT?'Breathe again':'Begin today';$('#openSkip').hidden=!first;$('#openTour').hidden=first;$('#openPlan').hidden=!p.goal;
  /* the same day: one tap to say today's step is done */
  $('#openDone').hidden=!(doneT&&!td.outcome);
  /* Dusk only leads in the evening once today's step is set */
  const dl=eve&&doneT&&!first;$('#openDusk').hidden=first;$('#openDusk').className=dl?'primary':'pill';$('#openGo').className=dl?'pill':'primary';};
$('#openGo').onclick=()=>{score.unlock();score.tick();if(!prefs.tour){prefs.tour=true;savePrefs();Store.track('start_direct');}if(!hasGoal())show('setup');else startFlow();};
$('#openSkip').onclick=()=>{score.unlock();score.tick();tourI=0;show('tour');};
$('#openDone').onclick=()=>{const td=Store.today();if(!td||!td.action)return;Store.update(td.id,{outcome:'done',outcomeAt:new Date().toISOString()});Learn.train(Store.sessions);Store.track('action_outcome',{outcome:'done',same_day:true});score.chime();RENDER.open();};
$('#openTour').onclick=()=>{score.unlock();score.tick();tourI=0;show('tour');};
$('#openPlan').onclick=()=>{score.unlock();score.tick();show('home');};
$('#openDusk').onclick=()=>{score.unlock();score.tick();show('duskIntro');};
function drawTour(){const t=TOUR[tourI],c=$('#tourCard');c.classList.add('swap');
  setTimeout(()=>{$('#trK').textContent=t.k;$('#trH').textContent=t.h;$('#trB').textContent=t.b;c.classList.remove('swap');},c.dataset.ready?220:0);c.dataset.ready='1';
  const d=$('#trDots');d.textContent='';TOUR.forEach((_,i)=>d.append(el('li',i===tourI?'on':'')));
  $('#trBack').style.visibility=tourI?'visible':'hidden';$('#trNext').textContent=tourI===TOUR.length-1?(hasGoal()?'Begin':'Set my goal'):'Next';}
RENDER.tour=()=>{delete $('#tourCard').dataset.ready;drawTour();};
const endTour=()=>{prefs.tour=true;savePrefs();Store.track('tour_done',{at:tourI});if(!hasGoal())show('setup');else startFlow();};
$('#trNext').onclick=()=>{score.tick(true);if(tourI<TOUR.length-1){tourI++;drawTour();}else endTour();};
$('#trBack').onclick=()=>{score.tick();if(tourI>0){tourI--;drawTour();}};
$('#trSkip').onclick=endTour;

/* ---------- breathe ---------- */
const BLEN=()=>B.len||CONFIG.BREATHE_SECONDS;
const B={on:false,t:0,last:0,phase:'',phaseStart:0,raf:0,capI:0,paused:false};
const CAPS=[[2,'Let your shoulders drop. Rest your eyes on the point of light.'],[24,'Breathe in gently through your nose as the gas draws toward the light.'],[48,'And out, slowly, a little longer than the in breath.'],[80,'Now bring your attention to the spot between your brows, as if the light sat there.'],[118,'If your mind wanders, that is fine. Come back to the light.'],[150,'A few more. Notice how you feel now.']];
function paceText(){const per=60/prefs.pace,i=per*CONFIG.INHALE_SHARE;return 'About '+i.toFixed(1)+' seconds in, '+(per-i).toFixed(1)+' out';}
function setPace(v){prefs.pace=Math.round(Math.min(CONFIG.PACE_MAX,Math.max(CONFIG.PACE_MIN,v))*2)/2;savePrefs();$('#paceLab').textContent=prefs.pace.toFixed(1)+' a minute';$('#paceInfo').textContent=paceText();}
$('#slower').onclick=()=>{setPace(prefs.pace-.5);score.tick();};$('#faster').onclick=()=>{setPace(prefs.pace+.5);score.tick(true);};
const sndUI=()=>{$('#sndBtn').textContent=prefs.sound?'Sound on':'Sound off';$('#sndBtn').setAttribute('aria-pressed',prefs.sound);
  $('#binBtn').textContent=prefs.binaural?'Binaural on':'Binaural off';$('#binBtn').setAttribute('aria-pressed',prefs.binaural);
  $('#binBtn').title='A gentle 7.83 Hz binaural layer under the score, for headphones. It may help some people relax.';};
$('#sndBtn').onclick=()=>{prefs.sound=!prefs.sound;savePrefs();score.setOn(prefs.sound);if(prefs.sound){score.unlock();score.start();}sndUI();};
$('#binBtn').onclick=()=>{prefs.binaural=!prefs.binaural;savePrefs();score.setBinaural(prefs.binaural);sndUI();if(prefs.binaural)caption('Binaural layer on. Use headphones. It may help some people relax.');};
function caption(t){const c=$('#caption');c.classList.remove('on');setTimeout(()=>{c.textContent=t;c.classList.add('on');},400);clearTimeout(caption.h);caption.h=setTimeout(()=>c.classList.remove('on'),Math.max(5000,t.split(' ').length*420));}

function startBreathe(){show('breathe');setPace(prefs.pace);sndUI();score.on=prefs.sound;score.binOn=prefs.binaural;
  $('#pacer').hidden=true;$('#brPoint').hidden=true;$('#brfoot').style.visibility='hidden';
  const m=$('#measure');m.hidden=false;$('#meter').hidden=true;$('#mStart').hidden=false;$('#mStart').textContent='Measure';$('#mAgain').hidden=true;$('#mSkip').textContent='Skip';
  $('#mH').textContent='Check your heart first?';
  $('#mBody').textContent='Rest a fingertip gently over the back camera and flash for '+CONFIG.MEASURE_SECONDS+' seconds. We compare it with the end of the session. It is a camera estimate, not a medical reading.';
  /* the heart check is opt in, from the opening screen */
  if(!prefs.heart||!PPG.supported()){m.hidden=true;beginBreath();return;}
  $('#mStart').onclick=()=>measure('before');$('#mSkip').onclick=()=>{if(ppgAbort)ppgAbort.abort();m.hidden=true;Store.track('ppg_skip',{when:'before'});beginBreath();};}
function drawWave(w){const c=$('#mWave');if(!c||!w||w.length<4)return;const x=c.getContext('2d');const W=c.width,H=c.height;x.clearRect(0,0,W,H);
  const n=w.length,sm=w.map((v,i)=>{let a=0,k=0;for(let j=Math.max(0,i-15);j<=Math.min(n-1,i+15);j++){a+=w[j];k++;}return v-a/k;});
  const mx=Math.max(.5,...sm.map(Math.abs));x.strokeStyle='#9FD9C8';x.lineWidth=2;x.beginPath();sm.forEach((v,i)=>{const px=i/(n-1)*W,py=H/2-v/mx*(H/2-4);i?x.lineTo(px,py):x.moveTo(px,py);});x.stroke();}
async function measure(when){const m=$('#measure');$('#meter').hidden=false;$('#mStart').hidden=true;
  $('#mAgain').hidden=false;$('#mAgain').onclick=()=>{if(ppgAbort)ppgAbort.abort();Store.track('ppg_restart',{when});setTimeout(()=>measure(when),450);};$('#mStatus').textContent='Starting the camera';$('#mRing').textContent='';
  ppgAbort=new AbortController();
  const r=await PPG.measure(CONFIG.MEASURE_SECONDS,s=>{const ring=$('#mRing');ring.classList.toggle('ok',s.covered);
    $('#mStatus').textContent=!s.covered?(s.progress>0?'Keep your fingertip still over the camera':'Cover the camera and flash with a fingertip'):s.progress<1?'Hold still. '+Math.ceil(CONFIG.MEASURE_SECONDS*(1-s.progress))+' seconds':'Done';
    ring.textContent=s.bpm||'';drawWave(s.wave);
    if(!s.torch&&!s.covered)$('#mStatus').textContent=(s.progress>0?'Keep your fingertip still. ':'')+'This phone does not let the app turn on the flash, so face a bright lamp or window and rest your fingertip lightly over the back camera.';},ppgAbort.signal);
  ppgAbort=null;if(r===null)return;$('#mAgain').hidden=true;
  if(r.hr)Sky.setPulse(r.hr);const k=when==='before'?{hrBefore:r.hr,hrvBefore:r.rmssd}:{hrAfter:r.hr,hrvAfter:r.rmssd};
  if(r.error){Store.track('ppg_fail',{when,reason:r.error});
    $('#mStatus').textContent=r.error==='denied'?'Camera permission was not given. That is fine.':r.error==='unavailable'?'No camera is available here. That is fine.':'The reading was not clear enough this time.';
    $('#mStart').hidden=false;$('#mStart').textContent='Try again';$('#mSkip').textContent='Continue without it';return;}
  Store.update(session.id,k);Store.track('ppg_ok',{when,quality:r.quality});
  if(when==='before'){m.hidden=true;beginBreath();}else{m.hidden=true;finishBreath();}}

function beginBreath(){$('#pacer').hidden=false;$('#brPoint').hidden=false;$('#brfoot').style.visibility='visible';
  /* by day the light stays bright; from early evening the painting warms and dims a little as you breathe */
  {const hr=new Date().getHours();B.eve=hr>=18||hr<4;document.body.classList.toggle('eve',B.eve);duskLight(0);}
  score.start();B.on=true;B.t=0;B.last=performance.now();B.phase='';B.capI=0;B.fpsN=0;B.fpsT=performance.now();B.fpsSent=false;
  try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(l=>{B.lock=l;}).catch(()=>{});}catch(e){}
  cancelAnimationFrame(B.raf);B.raf=requestAnimationFrame(breathLoop);}
function breathLoop(ms){if(!B.on)return;const now=performance.now(),dt=Math.min(.1,(now-B.last)/1000);B.last=now;if(!document.hidden)B.t+=dt;
  /* how smoothly the nebula runs on this phone, measured over the first ten seconds */
  if(!B.fpsSent&&!document.hidden){B.fpsN++;if(now-B.fpsT>=10000){B.fpsSent=true;Store.track('fps',{fps:Math.round(B.fpsN/((now-B.fpsT)/1000)),dpr:Math.round((devicePixelRatio||1)*10)/10,w:innerWidth});}}
  const per=60/prefs.pace,ins=per*CONFIG.INHALE_SHARE;
  /* the phase clock restarts on each breath so changing pace never jumps */
  if(B.phase===''){B.phase='in';B.phaseStart=B.t;B.per=per;onPhase('in',ins);}
  const pt=B.t-B.phaseStart,curIns=B.per*CONFIG.INHALE_SHARE,curOut=B.per-curIns;
  let v;
  if(B.phase==='in'){const x=Math.min(1,pt/curIns);v=-Math.cos(Math.PI*x);if(pt>=curIns){B.phase='out';B.phaseStart=B.t;onPhase('out',curOut);}}
  else{const x=Math.min(1,pt/curOut);v=Math.cos(Math.PI*x);if(pt>=curOut){B.phase='in';B.phaseStart=B.t;B.per=60/prefs.pace;onPhase('in',B.per*CONFIG.INHALE_SHARE);}}
  Sky.setBreath(v);document.documentElement.style.setProperty('--dkb',((v+1)/2).toFixed(3));
  if(B.eve)duskLight(.5*Math.min(1,B.t/BLEN()));
  const left=Math.max(0,BLEN()-B.t);$('#timeLeft').textContent=Math.floor(left/60)+':'+String(Math.floor(left%60)).padStart(2,'0');
  $('#progBar').style.width=(100*B.t/BLEN()).toFixed(2)+'%';
  if(B.capI<CAPS.length&&B.t>=CAPS[B.capI][0]){caption(CAPS[B.capI][1]);B.capI++;}
  if(B.t>=BLEN()&&B.phase==='out'&&B.t-B.phaseStart>.5){stopBreath(true);return;}
  B.raf=requestAnimationFrame(breathLoop);}
function onPhase(k,dur){const c=$('#brH');c.classList.add('fade');setTimeout(()=>{c.textContent=k==='in'?'Breathe in':'Breathe out';c.classList.remove('fade');},260);
  score.phase(k,dur);try{navigator.vibrate&&matchMedia('(pointer:coarse)').matches&&navigator.vibrate(k==='in'?12:6);}catch(e){}}
function stopBreath(complete){if(!B.on)return;B.on=false;cancelAnimationFrame(B.raf);Sky.setBreath(0);try{B.lock&&B.lock.release();}catch(e){}
  if(!session)return;Store.update(session.id,{breathSec:Math.round(B.t),pace:prefs.pace});Store.track('breathe_done',{sec:Math.round(B.t),complete,pace:prefs.pace});
  if(!complete&&document.body.dataset.screen!=='breathe')return;
  score.chime();
  $('#brPoint').hidden=true;
  const s=Store.today();if(s&&s.hrBefore&&PPG.supported()){$('#pacer').hidden=true;$('#brfoot').style.visibility='hidden';const m=$('#measure');m.hidden=false;$('#meter').hidden=true;
    $('#mH').textContent='Check your heart again?';$('#mBody').textContent='Same as before: a fingertip over the back camera and flash for '+CONFIG.MEASURE_SECONDS+' seconds.';
    $('#mStart').hidden=false;$('#mStart').textContent='Measure';$('#mSkip').textContent='Skip';$('#mStart').onclick=()=>measure('after');$('#mSkip').onclick=()=>{if(ppgAbort)ppgAbort.abort();m.hidden=true;finishBreath();};}
  else finishBreath();}
$('#brDone').onclick=()=>stopBreath(true);
function finishBreath(){score.rest();const s=Store.today();const box=$('#hrRes');box.textContent='';
  if(s&&s.hrBefore&&s.hrAfter){box.hidden=false;
    box.append(el('p','small mute','Heart rate'),el('p','v',s.hrBefore+' to '+s.hrAfter+' bpm'));
    if(s.hrvBefore&&s.hrvAfter)box.append(el('p','small mute','Heart rate variability (RMSSD)'),el('p','v',s.hrvBefore+' to '+s.hrvAfter+' ms'));
    box.append(el('p','fine','A camera estimate for your own interest, not a medical reading. Higher variability after slow breathing is common, but it varies day to day.'));}
  else box.hidden=true;
  $('#afH').textContent=Guide.afterBreath(s);show('after');}
RENDER.after=()=>{$('#toKnow').textContent=(Store.profile||{}).goal?'See your plan':'Now, your goal';};
$('#toKnow').onclick=()=>{score.tick();show('home');};

/* ---------- know ---------- */
RENDER.know=()=>{const p=Store.profile||{};const prof=(KNOW&&KNOW.professions[p.profession])?p.profession:'any';const box=$('#items');box.textContent='';
  if(!KNOW){box.append(el('p','body','The brief could not load. Check your connection and try again.'));return;}
  const P=KNOW.professions[prof];$('#knKick').textContent=P.label+' · '+new Date().toLocaleDateString('en-AU',{weekday:'long',day:'numeric',month:'long'});
  const means=[];
  for(const it of P.items){const a=el('article','item');a.append(el('p','what',it.what));
    const m=el('p','means');const b=el('b',null,'For your goal: ');const sp=el('span',null,it.means);m.append(b,sp);a.append(m);means.push(sp);
    const s=el('p','src');const l=el('a',null,it.source);l.href=it.url;l.target='_blank';l.rel='noopener';l.onclick=()=>Store.track('source_open',{url:it.url});s.append(l,document.createTextNode(', '+it.date));a.append(s);box.append(a);}
  const n=Store.sessions.length;const mv=KNOW.money[(n-1+KNOW.money.length)%KNOW.money.length];const mb=$('#money');mb.textContent='';
  mb.append(el('p','lab','Money move, for learning'),el('p','body',mv.fact),el('p','body mute','A question to ask: '+mv.question),el('p','body mute','A habit: '+mv.habit));
  const s=el('p','fine');const l=el('a',null,mv.source);l.href=mv.url;l.target='_blank';l.rel='noopener';s.append(document.createTextNode(mv.note+' Source: '),l,document.createTextNode(', '+mv.date+'.'));mb.append(s);
  $('#knStatus').textContent=KNOW.status;
  if(p.goal){means.forEach(sp=>sp.classList.add('pending'));Guide2.forGoal(p.goal,P.label,P.items).then(r=>{means.forEach((sp,i)=>{sp.classList.remove('pending');if(r)sp.textContent=r[i];});
    if(r)$('#knStatus').textContent=KNOW.status+' The goal lines are written by the guide from each item; check the source before acting.';});}
  if(session)Store.update(session.id,{knowRead:true,profession:prof});};
$('#toDo').onclick=()=>{score.tick();show('do');};

/* ---------- do ---------- */
const INTENTS=['Steady','Focused','Kind','Brave','Patient'];
RENDER.do=()=>{const p=Store.profile||{};const prof=(KNOW&&KNOW.professions[p.profession])?p.profession:'any';const P=KNOW?KNOW.professions[prof]:{items:[],actions:[],label:''};
  const m=curMile();const mi=p.plan?p.plan.current:0;$('#doMile').textContent=m?'Milestone '+(mi+1)+': '+m.title:'';
  let act=null,intent=null;const upd=()=>{$('#doSave').disabled=!((act||$('#actOwn').value.trim())&&intent);};
  const fill=list=>{const box=$('#actChips');$('#doStatus').after($('#howBox'));box.textContent='';$('#howBox').hidden=true;if(!list.length)return;
    const ranked=Learn.rank(list,Store.sessions,{mile:mi});
    ranked.forEach(({s:x,p:pr},i)=>{const b=el('button','chip step');b.type='button';b.setAttribute('role','radio');b.setAttribute('aria-checked','false');
      b.append(el('span','st',x.step));const meta=el('span','meta','About '+(x.minutes||20)+' min');if(i===0&&list.length>1&&Learn.n>=5)meta.prepend(el('b',null,'Fits how you work · '));b.append(meta);
      b.onclick=()=>{box.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-checked','false'));b.setAttribute('aria-checked','true');act=x;$('#actOwn').value='';score.tick();b.after($('#howBox'));showHow($('#howBox'),x);upd();};box.append(b);});};
  const history=Store.sessions.filter(x=>x.action&&x.day!==dayKey()).slice(-4);
  let more=0;
  async function suggest(feedback){act=null;upd();$('#doMore').disabled=true;$('#doStatus').textContent=feedback?'The guide is finding other steps…':'The guide is picking steps for today…';
    if(!feedback)fill([]);
    const ahead=!feedback&&stepsPending&&stepsPending.key===stepsKey(m)?stepsPending.p:null;stepsPending=null;
    const r=m?await (ahead||askSteps(feedback,m)):null;$('#doMore').disabled=false;
    if(r&&r.crisis){$('#doStatus').textContent='';const a=el('a',null,'find someone to talk to right now');a.href=CONFIG.HELPLINE_URL;a.target='_blank';a.rel='noopener';$('#doStatus').append(document.createTextNode('It sounds like things are heavy. Please '),a,document.createTextNode('.'));return;}
    if(r){fill(r.steps);$('#doStatus').textContent='Tap a step to see how to do it well.';}
    else{fill(templateSteps(p.goal,mi,feedback?++more:0));$('#doStatus').textContent='Starter steps for this milestone. Tap one to see how to do it well. The guide could not be reached, so write your own below if none fit.';}}
  suggest();
  chipGroup($('#intChips'),INTENTS.map(i=>[i,i]),null,v=>{intent=v;upd();});
  $('#doAsk').value='';$('#doMore').onclick=()=>{score.tick();suggest($('#doAsk').value.trim()||'Different options, smaller and more concrete.');};
  $('#actOwn').value='';$('#actOwn').oninput=()=>{if($('#actOwn').value.trim()){act=null;$('#howBox').hidden=true;$$('#actChips .chip').forEach(c=>c.setAttribute('aria-checked','false'));}upd();};upd();
  $('#doSave').onclick=()=>{const own=$('#actOwn').value.trim();const x=own?withHow(p.goal,own):act;const a=x.step;if(!session)session=Store.openToday();
    Store.update(session.id,{action:a,how:{done:x.done,how:x.how,tip:x.tip,minutes:x.minutes},predicted:Math.round(Learn.predict(a,Store.sessions,{mile:mi,own:!!own})*100)/100,actionOwn:!!$('#actOwn').value.trim(),intention:intent,mile:mi,finishedAt:new Date().toISOString()});Store.track('action_set',{own:!!$('#actOwn').value.trim()});
    score.chime();syncMem();Sky.welcome(Store.sessions.filter(x=>x.action).length-1);show('done');};};
RENDER.done=()=>{$('#dnKeep').hidden=!Sync.available||!!Sync.user;payCard();remindCard($('#dnRemind'));const s=Store.today();$('#dnBody').textContent=Guide.closing(s);if(s&&s.how)showHow($('#dnHow'),{step:s.action,...s.how},'Your step, and how to do it well');else $('#dnHow').hidden=true;const st=stats();$('#dnStreak').textContent=st.streak>1?st.streak+' days in a row':'Day one. Come back tomorrow.';};
$('#dnHome').onclick=()=>{bed();show('open');};
/* After a third step, ask once what this is worth. Stated intent runs higher than real payment, so it is a ceiling, not a forecast. */
function payCard(){const box=$('#dnPay');const n=Store.sessions.filter(x=>x.action).length;
  if(prefs.pay||n<3){box.hidden=true;return;}box.hidden=false;const price=CONFIG.PRICE_MONTH;
  $('#payQ').textContent='Breathing Room is free while it is being tested. If it cost $'+price+' a month after a free week, would you keep using it?';
  $('#payThanks').hidden=true;box.querySelector('[role=group]').hidden=false;
  box.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>{const a=b.dataset.pay;prefs.pay={answer:a,at:new Date().toISOString()};savePrefs();Store.track('pay_intent',{answer:a,price,steps:n});score.tick(true);
    box.querySelector('[role=group]').hidden=true;const t=$('#payThanks');t.textContent='Thank you. An honest answer helps decide what this becomes.';t.hidden=false;
    if(a==='yes'&&CONFIG.CHECKOUT_URL){const l=el('a','pill','Start the free week');l.href=CONFIG.CHECKOUT_URL;l.target='_blank';l.rel='noopener';l.onclick=()=>Store.track('checkout_open',{price});t.after(l);}});}

/* ---------- dusk: the evening session ----------
   One arc from lit to dark. Over the session the whole painting is multiplied toward amber and then
   toward black, the breath slows and the out breath lengthens, the words go quiet, and the score thins
   to a drone and then to silence. A single bowl marks the end for closed eyes. */
const DK={on:false,t:0,last:0,phase:'',phaseStart:0,per:0,share:.4,raf:0,capI:0,T:600,thin:-1,hushed:false};
const DUSK_LENS=[[5,'5 minutes'],[10,'10 minutes'],[15,'15 minutes']];
const sm=(a,b,x)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k);};
const mix=(a,b,k)=>a+(b-a)*k;
const rgb=(a,b,k,m=1)=>a.map((v,i)=>Math.round(mix(v,b[i],k)*m)).join(' ');
/* captions by share of the session, so every length tells the same story */
const DCAPS=[[.004,'Let your eyes rest on the point of light. Nothing else to do.'],[.1,'In through your nose. Let the out breath run a little longer each time.'],[.28,'The words go quiet now. Follow the light as it swells and settles.'],[.5,'If thoughts come, let them pass. Come back to the light.'],[.72,'Let your eyes close if they want to. The sound will thin out to silence.'],[.9,'Stay in the dark for a few more breaths. One bowl will mark the end.']];
function duskLight(p){const w=sm(0,.35,p),d=sm(.12,.96,p),st=document.documentElement.style;
  /* the multiply layer: white (no change), then amber, then nearly black */
  $('#duskTint').style.background='rgb('+rgb([255,255,255],[255,146,58],w,1-.9*d)+')';
  st.setProperty('--dkc',rgb([232,203,148],[226,118,56],w));st.setProperty('--dkp',mix(1,.34,d).toFixed(3));
  st.setProperty('--dkt',rgb([238,233,225],[186,124,84],w));st.setProperty('--dkf',mix(1,.42,d).toFixed(3));}
function dkCaption(t){const c=$('#dkCap');c.classList.remove('on');setTimeout(()=>{c.textContent=t;c.classList.add('on');},400);clearTimeout(dkCaption.h);dkCaption.h=setTimeout(()=>c.classList.remove('on'),Math.max(7000,t.split(' ').length*520));}
const dkSndUI=()=>{$('#dkSnd').textContent=prefs.sound?'Sound on':'Sound off';$('#dkSnd').setAttribute('aria-pressed',prefs.sound);};
$('#dkSnd').onclick=()=>{prefs.sound=!prefs.sound;savePrefs();score.setOn(prefs.sound);if(prefs.sound){score.unlock();if(!DK.hushed){score.start();score.setThin(Math.max(0,DK.thin));}}dkSndUI();};
RENDER.duskIntro=()=>{if(!prefs.duskMin)prefs.duskMin=10;chipGroup($('#duskLen'),DUSK_LENS,prefs.duskMin,v=>{prefs.duskMin=v;savePrefs();});};
$('#duskBtn').onclick=()=>{score.unlock();score.tick();show('duskIntro');};
$('#duskBegin').onclick=async()=>{score.unlock();await score.resume();startDusk();};
function startDusk(){DK.T=(prefs.duskMin||10)*60;DK.on=true;DK.t=0;DK.last=performance.now();DK.phase='';DK.capI=0;DK.thin=-1;DK.hushed=false;
  $('#dkEnd').hidden=true;$('#dkFoot').hidden=false;$('#dkPoint').hidden=false;$('#dkPacer').hidden=false;$('#dkH').classList.remove('gone');$('#dkH').textContent='Breathe in';$('#dkCap').classList.remove('on');
  duskLight(0);show('dusk');score.on=prefs.sound;score.binOn=false;score.start();dkSndUI();Store.track('dusk_start',{min:DK.T/60});
  try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(l=>{DK.lock=l;}).catch(()=>{});}catch(e){}
  cancelAnimationFrame(DK.raf);DK.raf=requestAnimationFrame(duskLoop);}
function duskPhase(k,dur,p){const c=$('#dkH');
  if(p<.28){c.classList.add('fade');setTimeout(()=>{c.textContent=k==='in'?'Breathe in':'Breathe out';c.classList.remove('fade');},260);}else c.classList.add('gone');
  score.phase(k,dur);}
function duskLoop(){if(!DK.on)return;const now=performance.now(),dt=Math.min(.1,(now-DK.last)/1000);DK.last=now;if(!document.hidden)DK.t+=dt;
  const p=Math.min(1,DK.t/DK.T),slow=sm(.05,.7,p);
  /* the breath slows by up to a breath and a half a minute, and the out breath takes more of each one */
  const pace=mix(prefs.pace,Math.max(4,prefs.pace-1.5),slow),share=mix(CONFIG.INHALE_SHARE,.34,slow);
  if(DK.phase===''){DK.phase='in';DK.phaseStart=DK.t;DK.per=60/pace;DK.share=share;duskPhase('in',DK.per*share,p);}
  const pt=DK.t-DK.phaseStart,ins=DK.per*DK.share,out=DK.per-ins;let v;
  if(DK.phase==='in'){const x=Math.min(1,pt/ins);v=-Math.cos(Math.PI*x);if(pt>=ins){DK.phase='out';DK.phaseStart=DK.t;duskPhase('out',out,p);}}
  else{const x=Math.min(1,pt/out);v=Math.cos(Math.PI*x);
    if(pt>=out){if(p>=1){endDusk(true);return;}DK.phase='in';DK.phaseStart=DK.t;DK.per=60/pace;DK.share=share;duskPhase('in',DK.per*share,p);}}
  Sky.setBreath(v*(1-.5*sm(.5,1,p)));document.documentElement.style.setProperty('--dkb',((v+1)/2).toFixed(3));
  duskLight(p);
  const th=sm(.2,.85,p);if(!DK.hushed&&Math.abs(th-DK.thin)>.02){DK.thin=th;score.setThin(th);}
  if(p>=.9&&!DK.hushed){DK.hushed=true;score.hush();}
  const left=Math.max(0,DK.T-DK.t);$('#dkLeft').textContent=Math.floor(left/60)+':'+String(Math.floor(left%60)).padStart(2,'0');$('#dkBar').style.width=(100*p).toFixed(2)+'%';
  if(DK.capI<DCAPS.length&&p>=DCAPS[DK.capI][0]){dkCaption(DCAPS[DK.capI][1]);DK.capI++;}
  DK.raf=requestAnimationFrame(duskLoop);}
function endDusk(complete){if(!DK.on)return;DK.on=false;cancelAnimationFrame(DK.raf);Sky.setBreath(0);try{DK.lock&&DK.lock.release();}catch(e){}
  if(DK.t>=30){const s=Store.openToday();Store.update(s.id,{duskSec:Math.round((s.duskSec||0)+DK.t),duskAt:new Date().toISOString()});}
  Store.track('dusk_done',{sec:Math.round(DK.t),complete});
  if(!complete){bed();show('open');return;}
  /* stay dark: the last screen is two lines and a way back */
  score.hush();setTimeout(()=>score.endBowl(),1400);duskLight(1);
  $('#dkPoint').hidden=true;$('#dkFoot').hidden=true;$('#dkPacer').hidden=true;$('#dkEnd').hidden=false;setTimeout(()=>{try{$('#dkEndH').focus({preventScroll:true});}catch(e){}},50);}
$('#dkStop').onclick=()=>endDusk(false);
$('#dkHome').onclick=()=>{bed();show('open');};

/* ---------- start over ----------
   One sheet, two choices: restart today from the heart check, or wipe this device and begin with a new goal. */
function haltSession(){if(ppgAbort){try{ppgAbort.abort();}catch(e){}}
  if(B.on){B.on=false;cancelAnimationFrame(B.raf);try{B.lock&&B.lock.release();}catch(e){}}
  Sky.setBreath(0);$('#measure').hidden=true;$('#mAgain').hidden=true;bed();session=null;}
const sheet=open=>{$('#resetSheet').hidden=!open;if(open)setTimeout(()=>{try{$('#rsH').focus({preventScroll:true});}catch(e){}},50);};
$('#resetBtn').onclick=$('#resetHome').onclick=()=>{score.tick();sheet(true);};
$('#rsCancel').onclick=()=>sheet(false);
$('#resetSheet').onclick=e=>{if(e.target===$('#resetSheet'))sheet(false);};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#resetSheet').hidden)sheet(false);});
$('#rsToday').onclick=()=>{haltSession();const t=Store.today();if(t)Store.removeSession(t.id);syncMem();Learn.train(Store.sessions);Store.track('restart_today');sheet(false);show('open');};
$('#rsAll').onclick=()=>{haltSession();Sync.wipeRemote();Store.wipe();Events.forget();Sky.setMemories([]);try{localStorage.removeItem('br.prefs');}catch(e){}delete prefs.reminder;delete prefs.tour;delete prefs.pay;delete prefs.signed;Learn.train(Store.sessions);sheet(false);show('open');};

/* ---------- optional account ----------
   Signing in saves the goal, plan and history to the person's account so they survive a new phone
   or a cleared browser. Everything still works without it. */
function acctUI(){const box=$('#acct');if(!Sync.available){box.hidden=true;return;}box.hidden=false;const u=Sync.user;
  $('#acctForm').hidden=!!u;$('#acctOut').hidden=!u;$('#acctH').textContent=u?'Your progress is saved':'Keep your progress';
  $('#acctBody').textContent=u?'Signed in as '+u.email+'. Your goal, plan and history are saved to your account and follow you to any device you sign in on.'
    :'Sign in with your email and your goal, plan and history are saved to your account, so a new phone or a cleared browser does not lose them. No password needed.';}
$('#acctForm').onsubmit=async e=>{e.preventDefault();const em=$('#acctEmail').value.trim();if(!em)return;$('#acctSend').disabled=true;$('#acctStatus').textContent='Sending…';
  const r=await Sync.signIn(em);$('#acctSend').disabled=false;$('#acctStatus').textContent=r.ok?'Check your email for a sign-in link, and open it on this device.':r.message;};
$('#acctOut').onclick=async()=>{score.tick();await Sync.signOut();$('#acctStatus').textContent='Signed out. Your progress is still on this device.';acctUI();};
$('#dnKeep').onclick=()=>{score.tick();show('memory');};
Sync.onChange(kind=>{acctUI();if(kind==='auth'&&Sync.user){$('#acctStatus').textContent='';if(!prefs.signed){prefs.signed=true;savePrefs();Store.track('signed_in');}}
  /* the account held something this device did not: redraw whatever is on screen from the joined copy */
  if(kind==='merged'){if(!B.on)session=null;syncMem();Learn.train(Store.sessions);const sc=document.body.dataset.screen;if(['open','home','memory','week','setup'].includes(sc))show(sc==='setup'&&hasGoal()?'open':sc);}});
Sync.init();

/* ---------- week ---------- */
function stats(){const S=Store.sessions.filter(s=>s.breathSec||s.action);const days=new Set(S.map(s=>s.day));
  let streak=0;const d=new Date();if(!days.has(dayKey(d)))d.setDate(d.getDate()-1);while(days.has(dayKey(d))){streak++;d.setDate(d.getDate()-1);}
  const since=new Date();since.setDate(since.getDate()-6);const wk=S.filter(s=>s.day>=dayKey(since));
  const acts=wk.filter(s=>s.action),done=acts.filter(s=>s.outcome==='done').length,partly=acts.filter(s=>s.outcome==='partly').length;
  const hrv=S.filter(s=>s.hrvBefore&&s.hrvAfter).slice(-14).map(s=>({day:s.day,d:s.hrvAfter-s.hrvBefore,a:s.hrvAfter}));
  return {streak,total:S.length,wk,acts:acts.length,done,partly,breathMin:Math.round(wk.reduce((a,s)=>a+(s.breathSec||0),0)/60),hrv,days};}
RENDER.week=()=>{const s=stats();const ol=$('#days');ol.textContent='';
  for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=dayKey(d);const ses=Store.sessions.find(x=>x.day===k);const li=el('li');
    const dot=el('span','dot'+(ses&&ses.action?' on':ses&&ses.breathSec?' half':''));li.append(el('span',null,d.toLocaleDateString('en-AU',{weekday:'narrow'})),dot);
    li.setAttribute('aria-label',d.toLocaleDateString('en-AU',{weekday:'long'})+': '+(ses&&ses.action?'full session':ses&&ses.breathSec?'breathed':'no session'));ol.append(li);}
  const dl=$('#stats');dl.textContent='';const add=(k,v)=>{const d=el('div');d.append(el('dt',null,k),el('dd',null,v));dl.append(d);};
  add('Streak',s.streak+(s.streak===1?' day':' days'));add('Sessions this week',String(s.wk.length));add('Minutes breathing',String(s.breathMin));
  {const since=new Date();since.setDate(since.getDate()-6);const k=dayKey(since);const n=Store.sessions.filter(x=>x.duskSec&&x.day>=k).length;if(n)add('Evenings wound down',String(n));}
  add('Actions done',s.acts?s.done+' of '+s.acts+(s.partly?', '+s.partly+' partly':''):'None yet');
  {const L=$('#learned');L.textContent='';const ins=Learn.insights(Store.sessions);const ro=Learn.returnOdds(Store.sessions);
    L.append(el('h2','h3','What the app has learned about you'));
    if(ins.n<3)L.append(el('p','body',ins.n?'It has '+ins.n+(ins.n===1?' answered step':' answered steps')+' so far. After about a week of Done, Partly or Not yet answers it starts to see your patterns.':'Answer how yesterday’s step went each morning, and it learns which kinds of steps you finish.'));
    else{(ins.lines.length?ins.lines:['No strong pattern yet. Keep answering and it sharpens.']).forEach(t=>L.append(el('p','body',t)));
      const ul=el('ul','bars');ins.rows.forEach(r=>{const li=el('li');li.append(el('span',null,r.label));const bar=el('span','bar');const i=el('i');i.style.width=Math.round(r.rate*100)+'%';bar.append(i);li.append(bar,el('span','small mute',Math.round(r.rate*100)+'%'));ul.append(li);});L.append(ul);}
    L.append(el('p','small mute',ro<.45?'Your rhythm has slipped. Tomorrow the app will offer smaller steps to make coming back easy.':'Odds you are back tomorrow, from your rhythm: '+Math.round(ro*100)+' percent.'));
    L.append(el('p','fine','Learned on this device only, from your own answers. Nothing is sent anywhere.'));}
  const f=$('#trend');f.textContent='';
  if(s.hrv.length>=2){const W=300,H=80,ys=s.hrv.map(x=>x.d),mn=Math.min(0,...ys),mx=Math.max(1,...ys);const pts=s.hrv.map((x,i)=>[i/(s.hrv.length-1)*W,H-8-(x.d-mn)/(mx-mn)*(H-16)]);
    const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('role','img');
    const med=[...ys].sort((a,b)=>a-b)[ys.length>>1];svg.setAttribute('aria-label','HRV change per session, median '+med+' ms');
    const z=document.createElementNS(ns,'line');const zy=H-8-(0-mn)/(mx-mn)*(H-16);z.setAttribute('x1',0);z.setAttribute('x2',W);z.setAttribute('y1',zy);z.setAttribute('y2',zy);z.setAttribute('stroke','rgba(238,233,225,.18)');svg.append(z);
    const pl=document.createElementNS(ns,'polyline');pl.setAttribute('points',pts.map(p=>p.join(',')).join(' '));pl.setAttribute('fill','none');pl.setAttribute('stroke','#9FD9C8');pl.setAttribute('stroke-width','1.5');pl.setAttribute('vector-effect','non-scaling-stroke');svg.append(pl);
    f.append(svg,el('figcaption',null,'Change in HRV across each session. Median change: '+(med>0?'+':'')+med+' ms.'));f.hidden=false;}
  else{f.append(el('figcaption',null,'Measure your heart before and after two sessions to see your breathing trend here.'));}
  $('#suggest').textContent=Guide.weeklySuggestion(s);};

/* ---------- memory ---------- */
const LAB={goal:'90-day goal',profession:'Field',moneyGoal:'Money focus',location:'Where you are',sessionLength:'Preferred session length'};
RENDER.memory=()=>{acctUI();const p=Store.profile||{};const dl=$('#memProfile');dl.textContent='';
  for(const k of Object.keys(LAB)){if(p[k]==null)continue;const row=el('div');const kk=el('div','k');let v=p[k];if(k==='profession')v=(PROFS.find(x=>x[0]===v)||[,v])[1];if(k==='sessionLength')v=v+' minutes';
    kk.append(el('dt',null,LAB[k]),el('dd',null,String(v)));const b=el('button','link','Forget');b.onclick=()=>{Store.forgetProfileField(k);RENDER.memory();};row.append(kk,b);dl.append(row);}
  if(p.plan){const row=el('div');const kk=el('div','k');kk.append(el('dt',null,'Plan'),el('dd',null,p.plan.milestones.map((m,i)=>(i+1)+'. '+m.title+(m.done?' (reached)':'')).join('  ')));
    const b=el('button','link','Edit');b.onclick=()=>show('plan');row.append(kk,b);dl.append(row);}
  if(!dl.children.length)dl.append(el('p','fine','Nothing about you yet.'));
  const ul=$('#memSessions');ul.textContent='';
  for(const s of [...Store.sessions].reverse()){const li=el('li');const k=el('div','k');
    k.append(el('span','small mute',new Date(s.day+'T12:00').toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'})+(s.breathSec?' · breathed '+Math.round(s.breathSec/60)+' min':'')+(s.hrBefore&&s.hrAfter?' · HR '+s.hrBefore+' to '+s.hrAfter:'')+(s.duskSec?' · Dusk '+Math.max(1,Math.round(s.duskSec/60))+' min':'')));
    if(s.action)k.append(el('span',null,s.action+(s.intention?' · '+s.intention:'')+(s.outcome?' · '+({done:'done',partly:'partly',not:'not yet'})[s.outcome]:'')));
    const b=el('button','link','Delete');b.onclick=()=>{Store.removeSession(s.id);syncMem();RENDER.memory();};li.append(k,b);ul.append(li);}
  if(!ul.children.length)ul.append(el('li','fine','No sessions yet.'));};
$('#memExport').onclick=()=>{const a=el('a');a.href=URL.createObjectURL(new Blob([Store.exportJSON()],{type:'application/json'}));a.download='breathing-room-memory.json';document.body.append(a);a.click();a.remove();};
$('#memWipe').onclick=()=>{const b=$('#memWipe');if(b.dataset.confirm){Sync.wipeRemote();Store.wipe();Events.forget();Sky.setMemories([]);try{localStorage.removeItem('br.prefs');}catch(e){}b.textContent='Delete everything';delete b.dataset.confirm;delete prefs.reminder;delete prefs.tour;delete prefs.pay;delete prefs.signed;show('open');return;}
  b.dataset.confirm='1';b.textContent='Tap again to delete everything';setTimeout(()=>{delete b.dataset.confirm;b.textContent='Delete everything';},4000);};


/* ---------- start ---------- */
if('serviceWorker' in navigator&&location.protocol!=='file:'&&!location.hostname.endsWith('claudeusercontent.com'))navigator.serviceWorker.register('sw.js').catch(()=>{});
const qs=new URLSearchParams(location.search);
if(qs.has('demo')){Guide.seedDemo(Store);Learn.train(Store.sessions);}
/* plans made before goal-matched help (v0.1.3) are redrafted once, and a product goal gets the creator brief */
{const p=Store.profile;if(p&&p.goal&&p.plan&&!p.planVer){Store.setProfile({planVer:2,plan:null,...(goalKind(p.goal)==='product'?{profession:'creator'}:{})});}}
score.on=prefs.sound;
/* people who already have a goal have met the app, so they are not walked through the tour unasked */
if(prefs.tour==null&&Store.profile&&Store.profile.goal){prefs.tour=true;savePrefs();}
/* a link ending in #tour replays the first visit opening and tour without touching saved data */
if(location.hash==='#tour')prefs.tour=false;
show(location.hash==='#dusk'?'duskIntro':'open');
Store.track('open',{day:dayKey(),returning:Store.sessions.length>0});
