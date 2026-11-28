/* The guide's voice in v0.1. These lines are written by hand and chosen by simple rules from memory.
   The Claude-powered guide (server/guide-prompt.md) replaces them once the API key and backend exist;
   the screens call the same functions either way. */
import {dayKey} from './store.js';
const pick=a=>a[Math.floor(Math.random()*a.length)];
export const Guide={
  greeting(){const h=new Date().getHours();return h<5?'Still up? A few slow breaths will help':h<12?'Good morning':h<17?'Good afternoon':'Good evening';},
  afterOutcome(o){return o==='done'?'Lovely. That is one more good move behind you.':o==='partly'?'Partly still counts. Today is a fresh one.':'That is all right. Small moves are easier to restart than big ones.';},
  afterBreath(s){return s&&s.breathSec>=150?pick(['Nicely done.','That was three good minutes.','Well breathed.']):'A short one still helps.';},
  closing(s){const a=s&&s.action?'“'+s.action+'”':'your move';return 'Today: '+a+(s&&s.intention?', and to be '+s.intention.toLowerCase()+'.':'.')+' Tomorrow I will ask how it went.';},
  weeklySuggestion(st){
    if(!st.total)return 'Start with one session tomorrow morning. Three minutes of breathing is enough to begin.';
    if(st.acts&&st.done/st.acts<.4)return 'Your actions have been hard to finish this week. Try picking the smallest option tomorrow, one you could do in five minutes.';
    if(st.wk.length<4)return 'You have breathed on '+st.wk.length+' of the last seven days. Linking the session to something you already do each morning, like the first coffee, can make it easier to keep.';
    if(st.hrv.length>=3){const m=[...st.hrv.map(x=>x.d)].sort((a,b)=>a-b)[st.hrv.length>>1];if(m<=0)return 'Your camera readings are not showing a change yet. Try a slower pace, like 5 breaths a minute, and keep the fingertip very still.';}
    return 'A strong week. Keep the same time tomorrow, and try one action that takes a little more courage.';},
  /* ?demo fills a week of believable history so the weekly screen can be reviewed */
  seedDemo(Store){if(Store.sessions.length>2)return;
    const acts=['Message three past clients just to check in','List the ten past clients most likely to refer you','Draft a two-line note offering a free home value update'];
    for(let i=6;i>=1;i--){if(i===4)continue;const d=new Date();d.setDate(d.getDate()-i);const hb=70+Math.round(Math.random()*8),vb=28+Math.round(Math.random()*10);
      Store.sessions.push({id:'demo'+i,day:dayKey(d),startedAt:d.toISOString(),breathSec:180,pace:5.5,hrBefore:hb,hrAfter:hb-3-Math.round(Math.random()*4),hrvBefore:vb,hrvAfter:vb+2+Math.round(Math.random()*9),
        knowRead:true,action:acts[i%3],intention:['Steady','Focused','Kind'][i%3],outcome:i===1?undefined:['done','done','partly','not','done'][i%5]});}
    Store.sessions.forEach(x=>{if(x.id.startsWith('demo'))x.mile=0;});
    Store.setProfile({profession:'real-estate',moneyGoal:'Build a cushion',sessionLength:10,planVer:2,goal:'Close four more deals this quarter than last',plan:{current:0,milestones:[{title:'Twenty past clients back in touch',why:'Most repeat and referral business starts with a simple check in.',done:false},{title:'Two listing appointments a week',why:'Steady appointments are the clearest lead indicator of closed deals.',done:false},{title:'Four extra deals under contract',why:'The goal itself, reached by converting the appointments.',done:false}]}});}
};
