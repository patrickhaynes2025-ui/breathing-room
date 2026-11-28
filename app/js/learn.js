/* On-device learning. A small logistic model per person predicts how likely they are to finish a
   step, from the kind of step, its size, the day, and their recent follow-through. It trains on
   their own Done / Partly / Not yet answers, never leaves the device, and starts from sensible
   priors so day one is not random. A second estimate predicts whether they will be back tomorrow. */
const KINDS=[
  ['reach',/\b(message|email|ask|call|book|dm|talk|post|comment|share|introduc|follow up|reach)/i,'reaching out to people'],
  ['write',/\b(write|draft|outline|note|list|rewrite|journal|jot)/i,'writing'],
  ['research',/\b(search|read|find|research|compare|check|look|study|review)/i,'research'],
  ['build',/\b(build|set up|open|create|design|record|make|sketch|film|code)/i,'making things'],
  ['sell',/\b(price|launch|sell|publish|sales|offer|pitch|list it|go live)/i,'selling and launching'],
  ['plan',/\b(pick|choose|plan|decide|circle|name|set a|prioriti)/i,'deciding and planning']];
export const kindOf=s=>{for(const [k,re] of KINDS)if(re.test(s||''))return k;return 'other';};
const KLABEL=Object.fromEntries(KINDS.map(([k,,l])=>[k,l]).concat([['other','other steps']]));
const NAMES=['bias','reach','write','research','build','sell','plan','size','long','weekend','early','recent','streak','own','mile'];
/* priors: small, concrete, early steps get done more; outreach and launching feel harder */
const PRIOR=[.6,-.35,.15,.25,0,-.3,.2,-.6,-.4,-.15,.2,1.1,.35,.25,-.1];
const LS='br.model';

function feats(step,ctx){const k=kindOf(step);const w=String(step||'').split(/\s+/).length;const d=ctx.date||new Date();
  const wd=d.getDay();return [1,...['reach','write','research','build','sell','plan'].map(x=>k===x?1:0),
    Math.min(1.5,w/14),(ctx.minutes||20)>25?1:0,wd===0||wd===6?1:0,d.getHours()<10?1:0,
    ctx.recent==null?.6:ctx.recent,Math.min(1,(ctx.streak||0)/7),ctx.own?1:0,(ctx.mile||0)/2];}
const sig=z=>1/(1+Math.exp(-z));
const dot=(w,x)=>w.reduce((a,v,i)=>a+v*x[i],0);
const Y={done:1,partly:.6,not:0};

function ctxFor(sessions,day,extra={}){
  const prior=sessions.filter(s=>s.day<day&&s.outcome).slice(-5);
  const recent=prior.length?prior.reduce((a,s)=>a+Y[s.outcome],0)/prior.length:null;
  let streak=0;const days=new Set(sessions.filter(s=>s.day<day&&(s.breathSec||s.action)).map(s=>s.day));
  const d=new Date(day+'T08:00:00');for(let i=1;i<60;i++){const x=new Date(d);x.setDate(x.getDate()-i);if(days.has(x.toISOString().slice(0,10)))streak++;else break;}
  return {recent,streak,...extra};}

export const Learn={
  w:null,n:0,
  load(){try{const m=JSON.parse(localStorage.getItem(LS));if(m&&m.w&&m.w.length===NAMES.length){this.w=m.w;this.n=m.n||0;return;}}catch(e){}this.w=PRIOR.slice();this.n=0;},
  /* refit from every answered step: a few passes of gradient descent, pulled toward the priors */
  train(sessions){if(!this.w)this.load();const data=sessions.filter(s=>s.action&&s.outcome);
    let w=PRIOR.slice();const lr=.25,lam=.08;
    for(let ep=0;ep<60&&data.length;ep++)for(const s of data){
      const x=feats(s.action,{...ctxFor(sessions,s.day,{own:s.actionOwn,mile:s.mile}),date:new Date(s.finishedAt||s.day+'T08:00:00')});
      const g=sig(dot(w,x))-Y[s.outcome];w=w.map((v,i)=>v-lr*(g*x[i]+lam*(v-PRIOR[i]))/Math.max(1,data.length/4));}
    this.w=w;this.n=data.length;try{localStorage.setItem(LS,JSON.stringify({w,n:this.n,at:Date.now()}));}catch(e){}return this;},
  /* chance this person finishes this step today */
  predict(step,sessions,extra={}){if(!this.w)this.load();const day=new Date().toISOString().slice(0,10);
    return sig(dot(this.w,feats(step,{...ctxFor(sessions,day,extra)})));},
  rank(steps,sessions,extra){return steps.map(s=>({s,p:this.predict(typeof s==='string'?s:s.step,sessions,extra)})).sort((a,b)=>b.p-a.p);},
  /* plain-language read of what works for this person, from their own answers */
  insights(sessions){const data=sessions.filter(s=>s.action&&s.outcome);const by={};
    for(const s of data){const k=kindOf(s.action);(by[k]=by[k]||{n:0,y:0});by[k].n++;by[k].y+=Y[s.outcome];}
    const rows=Object.entries(by).filter(([,v])=>v.n>=2).map(([k,v])=>({k,label:KLABEL[k],rate:v.y/v.n,n:v.n})).sort((a,b)=>b.rate-a.rate);
    const out=[];if(rows.length>=2){const hi=rows[0],lo=rows[rows.length-1];
      if(hi.rate-lo.rate>.2)out.push(`You follow through most on ${hi.label} (${Math.round(hi.rate*100)} percent) and least on ${lo.label} (${Math.round(lo.rate*100)} percent).`);}
    const small=data.filter(s=>s.action.split(/\s+/).length<=9),big=data.filter(s=>s.action.split(/\s+/).length>9);
    const r=a=>a.reduce((x,s)=>x+Y[s.outcome],0)/a.length;
    if(small.length>=2&&big.length>=2&&r(small)-r(big)>.15)out.push('Shorter, sharper steps work better for you than big ones.');
    const wk=data.filter(s=>{const d=new Date(s.day+'T08:00:00').getDay();return d===0||d===6;});
    if(wk.length>=2&&data.length-wk.length>=2){const a=r(wk),b=r(data.filter(s=>!wk.includes(s)));if(Math.abs(a-b)>.2)out.push(a>b?'You get more done on weekends.':'Weekdays suit you better than weekends.');}
    return {rows,lines:out,n:data.length};},
  /* likelihood of coming back tomorrow: recent rhythm, follow-through, and gaps */
  returnOdds(sessions){const days=[...new Set(sessions.filter(s=>s.breathSec||s.action).map(s=>s.day))].sort();if(!days.length)return .6;
    const last14=days.filter(d=>(Date.now()-new Date(d+'T12:00:00'))/864e5<14).length;
    const done=sessions.filter(s=>s.outcome).slice(-5);const f=done.length?done.reduce((a,s)=>a+Y[s.outcome],0)/done.length:.6;
    const gap=(Date.now()-new Date(days[days.length-1]+'T12:00:00'))/864e5;
    return sig(-1.2+last14*.28+f*1.4-Math.max(0,gap-1)*.5);},
  /* a short brief for the guide so its suggestions fit this person */
  brief(sessions){const i=this.insights(sessions);return i.n<3?'':'What the app has learned about this person from '+i.n+' answered steps: '+(i.lines.join(' ')||i.rows.map(r=>r.label+' '+Math.round(r.rate*100)+'%').join(', '))+' Favour what works for them, and make harder kinds smaller.';}
};
