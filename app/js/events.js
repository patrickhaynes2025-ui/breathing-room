/* Anonymous usage counts, so the people running Breathing Room can see whether anyone comes back.
   Each record is a random ID for this browser, the day, an event name and a few numbers
   (seconds breathed, frame rate, how a step went). It never carries the goal, the plan, the steps
   or an email address: only the fields named in KEEP below can leave the device.
   Records go to one insert-only table in the database (server/br_events.sql). Only the live site
   sends them, and automated browsers are left out so tests do not count as people. */
import {CONFIG} from './config.js';
import {Store,dayKey} from './store.js';

const SEND=new Set(['first_open','visit','start_direct','tour_done','setup_done','plan_set','session_start','breathe_done','action_set','action_outcome',
  'milestone_done','reminder_set','dusk_done','pay_intent','checkout_open','guide','fps','signed_in','restart_today']);
const KEEP=['profession','sec','complete','pace','own','outcome','same_day','via','min','answer','price','kind','ms','source','fps','dpr','w','returning','src','steps','at'];
const inPreview=()=>!!(window.claude&&window.claude.use)||/claude\.ai|claudeusercontent/.test((document.referrer||'')+' '+location.hostname);
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){}return null;};
const forced=()=>ls('br.events')==='force';
let q=[],off=false,timer=null;

function device(){let d=ls('br.device');if(!d){d=(crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36)).slice(0,36);ls('br.device',d);}return d;}
function clean(props){const o={};for(const k of KEEP){const v=props&&props[k];if(v==null)continue;if(typeof v==='number'||typeof v==='boolean')o[k]=v;else if(typeof v==='string')o[k]=v.slice(0,40);}return o;}
function flush(){clearTimeout(timer);timer=null;if(off||!q.length)return;const rows=q;q=[];const key=CONFIG.SUPABASE_ANON_KEY;
  try{fetch(CONFIG.SUPABASE_URL+'/rest/v1/br_events',{method:'POST',keepalive:true,headers:{apikey:key,Authorization:'Bearer '+key,'content-type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(rows)})
    .then(r=>{if(r.status===404||r.status===401||r.status===403)off=true;}).catch(()=>{});}catch(e){}}

export const Events={
  get on(){return !off&&!!CONFIG.EVENTS&&!!CONFIG.SUPABASE_URL&&!!CONFIG.SUPABASE_ANON_KEY&&(forced()||(location.protocol==='https:'&&!inPreview()&&!navigator.webdriver));},
  /* where this person came from: a link like ?t=anna tags a tester or a channel */
  source(){try{const t=new URLSearchParams(location.search).get('t');if(t&&/^[a-z0-9_-]{1,24}$/i.test(t))ls('br.src',t.toLowerCase());}catch(e){}return ls('br.src')||'';},
  add(name,props){if(!this.on||!SEND.has(name))return;q.push({device:device(),day:dayKey(),name,props:clean(props),v:CONFIG.APP_V||''});
    if(q.length>=20)flush();else if(!timer)timer=setTimeout(flush,4000);},
  init(){const src=this.source();Store.onTrack((name,props)=>this.add(name,props));
    addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
    const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
    if(!ls('br.first')){ls('br.first',dayKey());Store.track('first_open',{src});}
    Store.track('visit',{src,returning:Store.sessions.length>0,via:standalone?'installed':'browser'});},
  /* "Delete everything" also gives this browser a new random ID */
  forget(){try{localStorage.removeItem('br.device');localStorage.removeItem('br.first');}catch(e){}}
};
